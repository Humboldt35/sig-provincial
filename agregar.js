// Prepara una capa: genera el GeoJSON y el capas.json actualizado para subirlos a GitHub.
const REPO = 'https://github.com/humboldt35/sig-provincial';
const PALETA = ['#be1717', '#1f3464', '#22a954', '#592673', '#00aec3', '#838383', '#74c9e3', '#111111'];
const MAX_CATEGORIAS = 12, LIMITE_MB = 5;
const $ = id => document.getElementById(id);
const crear = (padre, etiqueta, texto) => { const e = document.createElement(etiqueta); if (texto) e.textContent = texto; padre.appendChild(e); return e; };
const mapa = L.map('vista').fitBounds([[-41.2, -63.5], [-33.2, -56.5]]);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap contributors'}).addTo(mapa);
let datos = null, tipo = null, dibujo = null, grupos = [];
const origen = () => document.querySelector('[name=origen]:checked').value;
const avisar = (texto, mal) => { $('estado').textContent = texto; $('estado').className = mal ? 'mal' : ''; };
const esWeb = u => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

fetch('capas.json', {cache: 'no-cache'}).then(r => { if (!r.ok) throw 0; return r.json(); }).then(g => {
  grupos = g; g.forEach(x => { crear($('grupo'), 'option', x.grupo).value = x.grupo; });
}).catch(() => avisar('No se pudo leer la lista de capas. Recargá la página.', true));

const coordenadas = function* (g) {
  if (!g) return;
  if (g.type === 'GeometryCollection') { for (const x of g.geometries) yield* coordenadas(x); return; }
  const bajar = function* (c) { if (typeof c[0] === 'number') yield c; else for (const x of c) yield* bajar(x); };
  yield* bajar(g.coordinates);
};
function revisar(d) {
  if (d?.type === 'Feature') d = {type: 'FeatureCollection', features: [d]};
  if (d?.type !== 'FeatureCollection' || !Array.isArray(d.features)) throw Error('El archivo no es una capa GeoJSON.');
  d.features = d.features.filter(f => f.geometry);
  if (!d.features.length) throw Error('La capa no tiene elementos con geometría.');
  let fuera = 0, total = 0;
  for (const f of d.features) for (const [x, y] of coordenadas(f.geometry)) { total++; if (!(x > -76 && x < -50 && y > -57 && y < -20)) fuera++; }
  if (fuera > total * 0.01) throw Error('Las coordenadas no caen en la Argentina. Exportá la capa en WGS 84 (EPSG:4326), o incluí el archivo .prj en el ZIP.');
  const puntos = d.features.filter(f => /Point/.test(f.geometry.type)).length;
  if (puntos && puntos < d.features.length) throw Error('La capa mezcla puntos con líneas o polígonos. Separala en dos archivos.');
  return [d, puntos ? 'punto' : 'poligono'];
}
const campos = () => [...new Set(datos.features.flatMap(f => Object.keys(f.properties || {})))];
const valores = k => [...new Set(datos.features.map(f => f.properties?.[k]).filter(v => v != null && v !== '').map(String))];
const colores = () => Object.fromEntries([...$('categorias').querySelectorAll('input')].map(i => [i.dataset.valor, i.value]));

function dibujar(ajustar) {
  if (dibujo) mapa.removeLayer(dibujo);
  dibujo = null;
  if (origen() === 'wms' || !datos) return;
  const k = $('campo').value, c = colores(), color = f => c[f.properties?.[k]] || $('color').value;
  dibujo = L.geoJSON(datos, {interactive: false, renderer: L.canvas(),
    style: f => ({color: color(f), weight: 1.5, fillColor: color(f), fillOpacity: .55}),
    pointToLayer: (f, p) => L.circleMarker(p, {radius: 6, color: '#fff', weight: 1.5, fillColor: $('color').value, fillOpacity: 1})}).addTo(mapa);
  if (ajustar) mapa.fitBounds(dibujo.getBounds(), {padding: [20, 20], maxZoom: 12});
}
function prepararCampos() {
  $('porCategoria').hidden = tipo === 'punto'; $('deTexto').hidden = tipo !== 'punto';
  $('campo').length = 1; $('categorias').innerHTML = ''; $('textos').innerHTML = '';
  campos().forEach(k => {
    const n = valores(k).length;
    if (n && n <= MAX_CATEGORIAS) crear($('campo'), 'option', `${k} (${n} ${n === 1 ? 'valor' : 'valores'})`).value = k;
    const l = crear($('textos'), 'label'); l.className = 'op';
    const i = crear(l, 'input'); i.type = 'checkbox'; i.value = k; crear(l, 'span', k);
  });
}
$('archivo').addEventListener('change', async e => {
  const a = e.target.files[0]; datos = tipo = null; $('salida').hidden = true; dibujar(); if (!a) return avisar('');
  avisar('Leyendo el archivo…');
  try {
    let d;
    if (/\.zip$/i.test(a.name)) {
      d = await shp(await a.arrayBuffer());
      if (Array.isArray(d)) { if (d.length > 1) throw Error('El ZIP trae más de una capa. Dejá una sola.'); d = d[0]; }
    } else d = JSON.parse(await a.text());
    [datos, tipo] = revisar(d);
    if (!$('nombre').value) $('nombre').value = a.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ');
    prepararCampos(); dibujar(true);
    avisar(`${datos.features.length.toLocaleString('es-AR')} elementos leídos.`);
  } catch (err) { datos = null; avisar(err instanceof SyntaxError ? 'El archivo no es un GeoJSON válido.' : err.message || 'No se pudo leer el archivo.', true); }
});
document.querySelectorAll('[name=origen]').forEach(r => r.addEventListener('change', () => {
  const w = origen() === 'wms'; $('de-archivo').hidden = w; $('de-wms').hidden = !w; $('estilo').hidden = w; $('salida').hidden = true; avisar(''); dibujar();
}));
$('probar').addEventListener('click', () => {
  if (!esWeb($('servicio').value) || !$('capaWms').value.trim()) return avisar('Completá la dirección, que tiene que empezar con https://, y el nombre de la capa.', true);
  if (dibujo) mapa.removeLayer(dibujo);
  let fallo = false; avisar('Consultando el servicio…');
  dibujo = L.tileLayer.wms($('servicio').value.split('?')[0], {layers: $('capaWms').value.trim(), format: 'image/png', transparent: true})
    .on('load', () => { if (!fallo) avisar('El servicio respondió. Comprobá que la capa se vea en el mapa.'); }).on('tileerror', () => { fallo = true; avisar('El servicio no devolvió la imagen. Revisá la dirección y el nombre de la capa.', true); }).addTo(mapa);
});
$('campo').addEventListener('change', () => {
  $('categorias').innerHTML = '';
  if ($('campo').value) valores($('campo').value).forEach((v, n) => {
    const l = crear($('categorias'), 'label'), i = crear(l, 'input'); i.type = 'color'; i.value = PALETA[n % PALETA.length]; i.dataset.valor = v; crear(l, 'span', v);
  });
  dibujar();
});
$('categorias').addEventListener('input', () => dibujar()); $('color').addEventListener('input', () => dibujar());

const descarga = (padre, nombre, texto) => { const a = crear(padre, 'a', 'Descargar ' + nombre); a.className = 'boton'; a.download = nombre; a.href = URL.createObjectURL(new Blob([texto], {type: 'application/json'})); };
const enlace = (padre, texto, url) => { const a = crear(padre, 'a', texto); a.href = url; a.target = '_blank'; a.rel = 'noopener'; };
$('f').addEventListener('input', () => { $('salida').hidden = true; });
$('f').addEventListener('submit', e => {
  e.preventDefault();
  const w = origen() === 'wms', nombre = $('nombre').value.trim(), url = $('url').value.trim();
  if (!grupos.length) return avisar('No se pudo leer la lista de capas. Recargá la página.', true);
  if (!w && !datos) { avisar('Primero elegí un archivo.', true); return $('archivo').focus(); }
  if (w && (!esWeb($('servicio').value) || !$('capaWms').value.trim())) return avisar('Completá la dirección, que tiene que empezar con https://, y el nombre de la capa.', true);
  if (url && !esWeb(url)) { avisar('El enlace a la fuente tiene que empezar con https://.', true); return $('url').focus(); }
  const archivo = nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.geojson';
  if (archivo === '.geojson') return avisar('El nombre de la capa necesita al menos una letra o un número.', true);
  const nueva = JSON.parse(JSON.stringify(grupos)), lista = nueva.find(g => g.grupo === $('grupo').value).capas;
  const igual = c => c.nombre.toLowerCase() === nombre.toLowerCase(), otra = nueva.flatMap(g => g.capas).find(c => igual(c) && !lista.includes(c));
  if (otra || (!w && nueva.flatMap(g => g.capas).some(c => c.archivo === 'capas/' + archivo && !igual(c)))) return avisar('Ya hay una capa con ese nombre. Cambialo para no reemplazarla.', true);
  const c = {nombre}; let texto = null;
  if (w) Object.assign(c, {tipo: 'wms', servicio: $('servicio').value.split('?')[0], capa: $('capaWms').value.trim()});
  else {
    const k = $('campo').value, quedan = tipo === 'punto' ? [...$('textos').querySelectorAll(':checked')].map(i => i.value) : k ? [k] : [];
    Object.assign(c, {tipo, archivo: 'capas/' + archivo, color: $('color').value});
    if (tipo === 'punto') c.campos = quedan.map((q, n) => [q, n ? q : '']); else if (k) Object.assign(c, {campo: k, colores: colores()});
    const r6 = x => Array.isArray(x) ? x.map(r6) : Math.round(x * 1e6) / 1e6;
    const geo = g => g.type === 'GeometryCollection' ? {type: g.type, geometries: g.geometries.map(geo)} : {type: g.type, coordinates: r6(g.coordinates)};
    texto = JSON.stringify({type: 'FeatureCollection', features: datos.features.map(f => ({type: 'Feature', properties: Object.fromEntries(quedan.filter(q => f.properties?.[q] != null).map(q => [q, f.properties[q]])), geometry: geo(f.geometry)}))});
  }
  const hoy = new Date().toLocaleDateString('es-AR', {day: '2-digit', month: '2-digit', year: 'numeric'});
  Object.assign(c, {fuente: $('fuente').value.trim().replace(/\.$/, ''), fecha: $('fecha').value.trim(), descargado: hoy});
  if (url) c.url = url; if ($('nota').value.trim()) c.nota = $('nota').value.trim();
  const i = lista.findIndex(igual); if (i < 0) lista.push(c); else lista[i] = c;
  const pasos = $('pasos'); pasos.innerHTML = '';
  if (texto) {
    const mb = new Blob([texto]).size / 1e6, p = crear(pasos, 'li', `Descargá la capa (${mb.toLocaleString('es-AR', {maximumFractionDigits: 1})} MB). `);
    enlace(p, 'Subila a la carpeta capas en GitHub', REPO + '/upload/main/capas'); crear(p, 'span', ' y confirmá con Commit changes.'); crear(p, 'br'); descarga(p, archivo, texto);
    if (mb > LIMITE_MB) crear(p, 'p', 'Es un archivo pesado y va a tardar en abrir en celulares. Conviene simplificar la geometría en QGIS antes de subirlo.').className = 'aviso';
  }
  const p = crear(pasos, 'li', `Descargá la lista de capas${i < 0 ? '' : ', que reemplaza la entrada existente con ese nombre'}. `);
  enlace(p, 'Subila a la raíz del repositorio', REPO + '/upload/main'); crear(p, 'span', ' con el mismo nombre, capas.json.'); crear(p, 'br'); descarga(p, 'capas.json', JSON.stringify(nueva, null, 1));
  crear(pasos, 'li', 'Esperá unos minutos a que GitHub actualice el sitio y abrí el visor. Si vas a agregar otra capa, recargá esta página recién después, para que la lista incluya esta.');
  avisar(''); $('salida').hidden = false; $('salida').scrollIntoView({behavior: 'smooth'});
});
