"""Guarda la última altura de los ríos que publica el Instituto Nacional del Agua (INA).

Uso: python3 scripts/alturas_rios.py salida.json
Toma las escalas de Prefectura Naval de toda la cuenca del Plata en Argentina y los demás sensores
ubicados en la provincia de Buenos Aires o en su borde. Si el servicio falla, termina con error y no escribe nada.
"""
import json
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

from shapely.geometry import Point, shape
from shapely.ops import unary_union

SERVICIO = ("https://alerta.ina.gob.ar/geoserver/public2/wfs?service=WFS&version=2.0.0&request=GetFeature"
            "&typeNames=public2:ultimas_alturas_con_timeseries&outputFormat=application/json"
            "&propertyName=geom,unid,nombre,rio,tabla,valor,tendencia,fecha,nivel_de_alerta,nivel_de_evacuacion")
ARGENTINA = timezone(timedelta(hours=-3))
CADUCA = timedelta(days=10)  # las estaciones que no miden hace más tiempo no se guardan
RED = {"alturas_prefe": "Prefectura Naval", "estaciones_shn": "Servicio de Hidrografía Naval"}
# Código de río del INA para las escalas de Prefectura: (cuenca, nombre del río)
RIOS = {
    "IGUAZU": ("Paraná", "Iguazú"), "PARANAMED": ("Paraná", "Paraná"), "PARANAINF": ("Paraná", "Paraná"),
    "BARRANQUERAS": ("Paraná", "Riacho Barranqueras"), "SANJAVIER": ("Paraná", "San Javier"),
    "VICTORIA": ("Paraná", "Riacho Victoria"),
    "BARADERO": ("Delta del Paraná", "Baradero"), "PARANADELASPALMAS": ("Delta del Paraná", "Paraná de las Palmas"),
    "LATINTA": ("Delta del Paraná", "La Tinta"), "CANALGAFOTRE": ("Delta del Paraná", "Canal Gafotre"),
    "PARANAIBICUY": ("Delta del Paraná", "Paraná Ibicuy"), "GUALEGUAY": ("Delta del Paraná", "Gualeguay"),
    "PARANAGUAZU": ("Delta del Paraná", "Paraná Guazú"), "LUJAN": ("Delta del Paraná", "Luján"),
    "CHANA": ("Delta del Paraná", "Chaná"),
    "URUGUAY": ("Uruguay", "Uruguay"), "PARAGUAY": ("Paraguay", "Paraguay"),
    "RIODELAPLATA": ("Río de la Plata", "Río de la Plata"),
}


def numero(v):
    return None if v is None else round(float(v), 2)


def bajar():
    for intento in range(3):
        try:
            pedido = urllib.request.Request(SERVICIO, headers={"User-Agent": "sig-provincial"})
            with urllib.request.urlopen(pedido, timeout=60) as r:
                return json.load(r)["features"]
        except Exception as e:  # noqa: BLE001
            print(f"Intento {intento + 1}: {e}", file=sys.stderr)
            time.sleep(5 * (intento + 1))
    return None


def convertir(features, provincia, ahora):
    estaciones = []
    for f in features:
        p = f["properties"]
        if p.get("valor") is None or not p.get("fecha") or not f.get("geometry"):
            continue
        fecha = datetime.fromisoformat(p["fecha"].replace("Z", "+00:00"))
        lon, lat = f["geometry"]["coordinates"][:2]
        prefectura = p["tabla"] == "alturas_prefe"
        if ahora - fecha > CADUCA or fecha > ahora + timedelta(hours=1):
            continue
        if not prefectura and not provincia.contains(Point(lon, lat)):
            continue
        rio = (p.get("rio") or "").strip()
        if prefectura:
            cuenca, rio = RIOS.get(rio.upper().replace(" ", ""), ("Otros", rio.capitalize()))
        else:
            cuenca = "Otras mediciones en la provincia"
        valor, alerta, evacuacion = (numero(p.get(k)) for k in ("valor", "nivel_de_alerta", "nivel_de_evacuacion"))
        estaciones.append({
            "id": p["unid"], "nombre": p["nombre"].strip(), "rio": rio, "cuenca": cuenca,
            "red": RED.get(p["tabla"], "Sensor automático"), "lat": round(lat, 4), "lon": round(lon, 4),
            "altura": valor, "tendencia": p.get("tendencia"), "alerta": alerta, "evacuacion": evacuacion,
            "fecha": fecha.astimezone(ARGENTINA).isoformat(timespec="minutes"),
        })
    return sorted(estaciones, key=lambda e: e["id"])  # el INA numera las escalas de aguas arriba a aguas abajo


def main(salida):
    ahora = datetime.now(timezone.utc)
    features = bajar()
    if features is None:
        return 1
    partidos = json.loads((Path(__file__).parent.parent / "partidos.geojson").read_text(encoding="utf-8"))
    provincia = unary_union([shape(f["geometry"]).buffer(0.03) for f in partidos["features"]])
    estaciones = convertir(features, provincia, ahora)
    if sum(e["red"] == "Prefectura Naval" for e in estaciones) < 20:  # lo normal son más de 70
        print(f"Respuesta incompleta: {len(estaciones)} estaciones", file=sys.stderr)
        return 1
    Path(salida).write_text(json.dumps({
        "fuente": "Instituto Nacional del Agua (INA), Alerta Hidrológico de la Cuenca del Plata",
        "url": "https://alerta.ina.gob.ar/pub/mapa", "leido": ahora.astimezone(ARGENTINA).isoformat(timespec="seconds"),
        "estaciones": estaciones}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{len(estaciones)} estaciones")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
