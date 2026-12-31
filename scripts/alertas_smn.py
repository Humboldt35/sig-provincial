"""Lee las alertas del Servicio Meteorológico Nacional y guarda las que alcanzan a la provincia.

Uso: python3 scripts/alertas_smn.py SALIDA.json [ANTERIOR.json]

Canal: https://ssl.smn.gob.ar/CAP/AR.php (CAP 1.2; el canal declara licencia CC BY 4.0).
Lo corre .github/workflows/alertas-smn.yml. El navegador no puede leer el canal directamente (no envía CORS).

El manejo de las fallas conocidas del canal (respuesta en HTML, canal vacío o atrasado, hora de emisión
adelantada) sigue lo documentado por el Observatorio Necochea (https://github.com/observatorio-necochea/mapa, MIT).
Regla general: una falla del canal nunca se informa como "sin alertas".
"""
import datetime as dt
import json
import re
import sys
import time
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

from shapely.geometry import Polygon, mapping, shape
from shapely.ops import unary_union

CANAL = "https://ssl.smn.gob.ar/CAP/AR.php"
ORIGEN = re.compile(r"https?://[a-z0-9.-]+\.smn\.gob\.ar/")  # las alertas por calor salen de forms.smn.gob.ar
NS = "{urn:oasis:names:tc:emergency:cap:1.2}"
SEVERIDAD = {"Minor": "Menor", "Moderate": "Moderada", "Severe": "Severa", "Extreme": "Extrema"}
HORA_AR = dt.timezone(dt.timedelta(hours=-3))
ATRASO = dt.timedelta(hours=16)  # el SMN renueva alertas a las 6 y a las 18, con demoras de hasta unas 4 horas
MINIMO = 0.005  # parte del partido que tiene que cubrir la alerta, para descartar roces de borde
ABREVIATURAS = {"GRAL": "GENERAL", "CNEL": "CORONEL", "CAP": "CAPITAN", "STA": "SANTA", "A": "ADOLFO", "ALTE": "ALMIRANTE", "ALMTE": "ALMIRANTE", "FCIO": "FLORENCIO"}


def bajar(url, intentos=3):
    if not ORIGEN.match(url):
        raise ValueError("dirección ajena al SMN: " + url)
    for n in range(intentos):
        try:
            pedido = urllib.request.Request(url, headers={"User-Agent": "visor-sig/1.0"})
            with urllib.request.urlopen(pedido, timeout=40) as r:
                datos = r.read(5_000_000)
            if b"<!ENTITY" in datos:
                raise ValueError("XML con entidades, no se procesa")
            return datos
        except OSError:
            if n == intentos - 1:
                raise
            time.sleep(5 * (n + 1))


def enlaces(contenido):
    """Mensajes publicados, {dirección: texto del canal}. El SMN responde a veces en RSS y a veces en HTML."""
    try:
        canal = ET.fromstring(contenido)
        if canal.find("channel") is not None:
            textos = {}
            for i in canal.iter("item"):
                url = (i.findtext("link") or "").strip()
                if url.endswith(".xml"):
                    textos[url] = ". ".join(filter(None, ((i.findtext(e) or "").strip(" >\n") for e in ("title", "description"))))
            return textos
    except ET.ParseError:
        pass
    html = contenido.decode("utf-8", "replace")
    hallados = dict.fromkeys(re.findall(r'href="(https?://[^"\s]+/feeds/CAP/[^"\s]+\.xml)"', html), "")
    if hallados or "Sin Avisos Meteorologicos" in html:
        return hallados
    raise ValueError("la respuesta no es el canal del SMN")


def hora(texto):
    try:
        t = dt.datetime.fromisoformat(texto or "")
        return t if t.tzinfo else t.replace(tzinfo=HORA_AR)
    except ValueError:
        return None


def desde_utc(t):
    """Hora de Greenwich que vino marcada como argentina."""
    return t.replace(tzinfo=dt.timezone.utc).astimezone(HORA_AR)


def iso(t):
    return t.astimezone(HORA_AR).replace(microsecond=0).isoformat() if t else None


def normal(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().upper()
    return " ".join(ABREVIATURAS.get(p, p) for p in re.sub(r"[^A-Z0-9 ]", " ", s).split())


def nombrados(zona, por_nombre):
    """Partidos que un aviso a corto plazo nombra: "BUENOS AIRES: Lobería - Necochea - ..."."""
    m = re.search(r"BUENOS AIRES\s*:\s*([^:]*?)(?:$|\s+[A-ZÁÉÍÓÚÑ ]{4,}:)", zona or "", re.S)
    return {por_nombre[n] for n in map(normal, re.split(r"\s+-\s+|,", m.group(1))) if n in por_nombre} if m else set()


def leer_mensaje(url, crudo, partidos, por_nombre, ahora, previa):
    """Devuelve (hora de emisión, alertas de la provincia, si se pudo ubicar) de un mensaje CAP."""
    raiz = ET.fromstring(crudo)
    t = lambda nodo, e: (nodo.findtext(NS + e) or "").strip()
    emitido, corrida = hora(t(raiz, "sent")), bool(previa and previa.get("hora_corregida"))
    if emitido and (corrida or emitido - ahora > dt.timedelta(minutes=10)):
        emitido, corrida = desde_utc(emitido), True
    if t(raiz, "msgType") == "Cancel" or t(raiz, "status") not in ("Actual", ""):
        return emitido, [], True
    aviso, salida, ubicado = "/avisocortoplazo/" in url, [], False
    for n, info in enumerate(raiz.findall(NS + "info")):
        formas, codigos = [], set()
        for area in info.findall(NS + "area"):
            for p in area.findall(NS + "polygon"):
                puntos = [tuple(map(float, par.split(",")))[::-1] for par in (p.text or "").split()]
                if len(puntos) >= 4:
                    formas.append(Polygon(puntos).buffer(0))
            codigos |= nombrados(t(area, "areaDesc"), por_nombre)
        zona = unary_union(formas) if formas else None
        if zona is not None and not zona.is_empty:
            codigos |= {k for k, g in partidos.items() if g.intersects(zona) and g.intersection(zona).area > MINIMO * g.area}
        ubicado = ubicado or zona is not None or any(t(a, "areaDesc") for a in info.findall(NS + "area") if aviso)
        fin = hora(t(info, "expires"))
        if fin and corrida and aviso:
            fin = desde_utc(fin)  # en los avisos el fin se calcula sobre la emisión
        if not codigos or (fin and fin <= ahora):
            continue
        salida.append({
            "id": f"{t(raiz, 'identifier') or url}#{n}", "tipo": "Aviso a corto plazo" if aviso else "Alerta",
            "evento": t(info, "event"), "titular": t(info, "headline"), "descripcion": t(info, "description"),
            "severidad": SEVERIDAD.get(t(info, "severity"), "Sin informar"), "emitido": iso(emitido),
            "inicio": iso(hora(t(info, "onset")) if not aviso else emitido), "fin": iso(fin), "partidos": sorted(codigos), "url": url,
            **({"hora_corregida": True} if corrida else {}),
            "geometria": mapping(zona.simplify(0.005)) if zona is not None and not zona.is_empty else None})
    return emitido, salida, ubicado


def main(salida, anterior=None):
    ahora = dt.datetime.now(dt.timezone.utc)
    fs = json.load(open("partidos.geojson", encoding="utf-8"))["features"]
    partidos = {f["properties"]["codigo_indec"]: shape(f["geometry"]).buffer(0) for f in fs}
    por_nombre = {normal(f["properties"]["municipio_nombre"]): f["properties"]["codigo_indec"] for f in fs}
    por_nombre |= {"9 DE JULIO": "06588", "25 DE MAYO": "06854"}
    try:
        previo = json.load(open(anterior, encoding="utf-8")) if anterior else {}
    except (OSError, ValueError):
        previo = {}
    previas = {}
    for a in previo.get("alertas", []):
        previas.setdefault(a["url"], []).append(a)
    vigente = lambda a: not a["fin"] or hora(a["fin"]) > ahora

    lista = None
    for n in range(3):
        try:
            lista = enlaces(bajar(CANAL))
            break
        except (OSError, ValueError) as e:
            print(f"::warning::Lectura {n + 1} del canal: {e}")
            time.sleep(20 if n < 2 else 0)
    if lista is None:
        print("::error::No se pudo leer el canal del SMN. Se conserva la lectura anterior.")
        return 1

    def uno(url):
        try:
            return url, leer_mensaje(url, bajar(url), partidos, por_nombre, ahora, (previas.get(url) or [None])[0])
        except (OSError, ValueError, ET.ParseError) as e:
            print(f"::warning::{url}: {e}")
            return url, None

    alertas, fallas, ultimo, sin_ubicar = [], 0, None, []
    with ThreadPoolExecutor(4) as hilos:
        for url, r in hilos.map(uno, lista):
            if (r is None or not r[2]) and lista[url]:  # sin polígono: queda el texto, que suele nombrar la ciudad
                sin_ubicar.append({"texto": lista[url], "url": url})
            elif r is None or not r[2]:
                fallas += 1
            if r is None:
                alertas += [a for a in previas.get(url, []) if vigente(a)]
                continue
            alertas += r[1]
            if r[0] and (ultimo is None or r[0] > ultimo):
                ultimo = r[0]
    if not lista:  # un canal vacío no prueba que las alertas se hayan levantado
        estado, alertas = "vacio", [a for a in previo.get("alertas", []) if vigente(a)]
    elif fallas:
        estado = "incompleto"
    elif ultimo is None or ahora - ultimo > ATRASO:
        estado = "atrasado"
    else:
        estado = "ok"
    json.dump({"fuente": "Servicio Meteorológico Nacional (SMN), República Argentina", "licencia": "CC BY 4.0", "canal": CANAL,
               "leido": iso(ahora), "estado": estado, "ultimo_mensaje": iso(ultimo) or previo.get("ultimo_mensaje"),
               "sin_ubicar": sin_ubicar, "alertas": sorted(alertas, key=lambda a: (a["inicio"] or "", a["id"]))},
              open(salida, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{len(lista)} mensajes en el canal, {fallas} sin leer, {len(alertas)} para la provincia, {len(sin_ubicar)} sin ubicar, estado {estado}, último {iso(ultimo)}")
    return 0


if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:3]))
