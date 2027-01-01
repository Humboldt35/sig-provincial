const map = L.map('map', {zoomControl:true, scrollWheelZoom:true}).setView([-36.6,-60.2], 6);
// Mapas de fondo: se agregan en fondos.json. El primero es el que se ve al abrir.
const credito = ' · Partidos: ARBA (CC BY 4.0), geometría simplificada';
fetch('fondos.json', {cache:'no-cache'}).then(r => r.json()).then(lista => {
  const selector = L.control.layers(null, null, {position:'topright'}).addTo(map);
  lista.forEach((f, i) => {
    const capas = f.capas.map((u, n) => L.tileLayer(u, {maxZoom:19, maxNativeZoom:(!n && f.zoomMaximo) || 18, attribution:f.credito + credito}));
    const fondo = capas.length > 1 ? L.layerGroup(capas) : capas[0];
    capas.forEach((c, n) => c.setZIndex(n + 1)); selector.addBaseLayer(fondo, f.nombre); if (!i) fondo.addTo(map);
    fondo.on('add', () => { Object.assign(styleDefault, f.limites ? {color:f.limites, weight:1.6, fillOpacity:0.04} : {color:'#4f7f86', weight:1.15, fillOpacity:0.24}); pintarPartidos(); });
  });
}).catch(e => console.info('SIG Provincial: no se pudo leer fondos.json', e.message));

const provinceBounds = L.latLngBounds([[-41.2,-63.5],[-33.2,-56.5]]);
const styleDefault = {color:'#4f7f86', weight:1.15, opacity:0.9, fillColor:'#cae7ea', fillOpacity:0.24};
const styleHover = {color:'#000000', weight:2.2, fillColor:'#74cbd8', fillOpacity:0.55};
let partyLayer = null;
let parties = [];
let selectedLayer = null;
let coropleta = null;      // capa de capas.json que colorea los partidos (una por vez)
let indicadores = null;    // valores por codigo_indec, de indicadores.json
let coropletas = [];
const activas = new Set(); // capas encendidas, para la leyenda

const capaZonas = () => [...activas].find(c => c.tipo === 'zonas');
const formato = (v, c) => v == null ? c.sinDato : v.toLocaleString('es-AR', {minimumFractionDigits: c.decimales, maximumFractionDigits: c.decimales}) + (c.unidad ? ' ' + c.unidad : '');
const valor = (feature, c) => indicadores?.[feature.properties.codigo_indec]?.[c.indicador] ?? null;
function estiloPartido(feature) {
  const zonas = capaZonas();
  if (!coropleta) return zonas ? {color:'#7d7d7d', weight:0.9, opacity:1, fillOpacity:0} : styleDefault;
  const v = valor(feature, coropleta);
  const i = coropleta.cortes.filter(k => v >= k).length;
  return {color:'#333333', weight:0.8, opacity:0.9, fillColor: v == null ? '#ffffff' : coropleta.colores[i], fillOpacity: v == null ? 0.6 : 0.8};
}
const estiloElegido = () => coropleta ? {color:'#000000', weight:3.2} : {color:'#000000', weight:2.8, fillColor:'#00aec3', fillOpacity:0.62};
function mostrarFicha(feature) {
  const p = feature.properties;
  document.getElementById('selectedInfo').textContent = [`Código INDEC: ${p.codigo_indec}`, `Zona de Defensa Civil ${p.zona_dc}`, ...p.sectores_insulares].join(' · ');
  const dl = document.getElementById('selectedData'); dl.innerHTML = '';
  const avisos = document.getElementById('selectedAlerts'); avisos.innerHTML = '';
  alertasDePartido(p.codigo_indec).forEach(a => { const e = agregar(avisos, 'p', `${a.tipo} del SMN: ${a.titular || a.evento}. ${periodo(a)}.`); e.style.borderColor = COLOR_ALERTA[a.severidad] || '#838383'; });
  if (indicadores) coropletas.forEach(c => { agregar(dl, 'dt', c.nombre); agregar(dl, 'dd', formato(valor(feature, c), c)); });
}
function pintarPartidos() { rellenoZonas?.setStyle({fillOpacity: coropleta ? 0 : 0.85});
  if (!partyLayer) return;
  partyLayer.setStyle(estiloPartido);
  if (selectedLayer) { selectedLayer.setStyle(estiloElegido()); selectedLayer.bringToFront(); mostrarFicha(selectedLayer.feature); }
}

const status = document.getElementById('dataStatus');
const notice = document.getElementById('loadingNotice');
const search = document.getElementById('partySearch');
const results = document.getElementById('searchResults');

function getPartyName(feature) {
  const p = feature.properties || {};
  const keys = ['partido','Partido','nombre','Nombre','NAM','nam','name','NOMBRE','nom','municipio_nombre'];
  for (const key of keys) if (p[key] !== undefined && p[key] !== null && String(p[key]).trim()) return String(p[key]).trim();
  return 'Partido sin nombre';
}
function normalize(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); }
function selectFeature(layer, feature) {
  if (selectedLayer) partyLayer.resetStyle(selectedLayer);
  selectedLayer = layer;
  layer.setStyle(estiloElegido()); layer.bringToFront();
  const name = getPartyName(feature);
  document.getElementById('selectedName').textContent = name;
  mostrarFicha(feature); guardarEstado();
  if (layer.getBounds) map.fitBounds(layer.getBounds(), {padding:[35,35],maxZoom:10});
}
function onEachFeature(feature, layer) {
  const name = getPartyName(feature);
  layer.bindTooltip(() => (coropleta ? `${name}: ${formato(valor(feature, coropleta), coropleta)}` : name) + (capaZonas() ? ` · Zona ${feature.properties.zona_dc}` : ''), {sticky:true});
  layer.on({
    mouseover: () => { if (layer !== selectedLayer) layer.setStyle(coropleta ? {color:'#000000', weight:2.2} : styleHover); },
    mouseout: () => { if (layer !== selectedLayer) partyLayer.resetStyle(layer); },
    click: () => selectFeature(layer, feature)
  });
}
function renderResults(query) {
  results.innerHTML = '';
  if (!query.trim()) return;
  const found = parties.filter(f => normalize(getPartyName(f)).includes(normalize(query))).slice(0,12);
  found.forEach(feature => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'search-result';
    button.textContent = getPartyName(feature);
    button.addEventListener('click', () => {
      const layer = partyLayer.getLayers().find(l => l.feature === feature);
      if (layer) selectFeature(layer, feature);
      results.innerHTML = ''; search.value = getPartyName(feature);
    });
    results.appendChild(button);
  });
  if (!found.length) {
    const empty = document.createElement('div'); empty.className='muted small';
    empty.textContent='No se encontraron coincidencias.'; results.appendChild(empty);
  }
}
search.addEventListener('input', e => renderResults(e.target.value));

fetch('partidos.geojson', {cache: 'no-cache'})
  .then(response => { if (!response.ok) throw new Error('No se encontró partidos.geojson'); return response.json(); })
  .then(data => {
    if (!data.features || !data.features.length) throw new Error('El archivo GeoJSON todavía no contiene polígonos.');
    parties = data.features;
    partyLayer = L.geoJSON(data, {style:estiloPartido,onEachFeature}).addTo(map);
    map.fitBounds(partyLayer.getBounds(), {padding:[20,20]});
    notice.style.display='none';
    status.textContent = `${parties.length} partidos cargados`;
    restaurarEstado(); dibujarTabla();
    document.querySelector('.map-subtitle').textContent = `División político-administrativa · ${parties.length} partidos`;
  })
  .catch(err => {
    status.textContent = 'No se cargaron los partidos';
    notice.textContent = 'No se pudieron cargar los partidos. Recargá la página; si sigue igual, revisá que partidos.geojson esté publicado.';
    console.info('SIG Provincial:', err.message);
  });

document.getElementById('resetView').addEventListener('click', () => {
  if (partyLayer && partyLayer.getLayers().length) map.fitBounds(partyLayer.getBounds(), {padding:[20,20]});
  else map.fitBounds(provinceBounds);
  if (selectedLayer && partyLayer) partyLayer.resetStyle(selectedLayer);
  selectedLayer = null;
  document.getElementById('selectedName').textContent='Ninguno';
  document.getElementById('selectedInfo').textContent='Seleccioná un polígono en el mapa o buscá un partido.';
  document.getElementById('selectedData').innerHTML=''; document.getElementById('selectedAlerts').innerHTML='';
  search.value=''; results.innerHTML=''; guardarEstado();
});

// Capas: se agregan en capas.json. Tipos: coropleta (colorea partidos con indicadores.json), poligono, punto, zonas (polígonos con número), wms (GeoServer), alertas (SMN, ver alertas.js), rios (INA, ver rios.js).
// Sin tipo, se usa el comportamiento original (color fijo o por campo).
const panel = document.getElementById('capas');
const casillas = new Map(); // capa -> casilla

// El enlace guarda las capas encendidas y el partido elegido: #capas=...&partido=06609
const clave = c => normalize(c.nombre).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const inicial = new URLSearchParams(location.hash.slice(1));
let restaurado = false;
function guardarEstado() {
  if (!restaurado) return;
  const q = [], capas = [...casillas].filter(([, i]) => i.checked).map(([c]) => clave(c));
  if (capas.length) q.push('capas=' + capas.join(','));
  if (selectedLayer) q.push('partido=' + selectedLayer.feature.properties.codigo_indec);
  history.replaceState(null, '', q.length ? '#' + q.join('&') : location.pathname + location.search);
}
function restaurarEstado() {
  if (restaurado || !partyLayer || !casillas.size) return;
  const pedidas = (inicial.get('capas') || '').split(',');
  const partido = partyLayer.getLayers().find(l => l.feature.properties.codigo_indec === inicial.get('partido'));
  restaurado = true;
  casillas.forEach((i, c) => { if (pedidas.includes(clave(c)) && !i.disabled) { i.checked = true; i.closest('details').open = true; i.dispatchEvent(new Event('change')); } });
  if (partido) selectFeature(partido, partido.feature);
}
// Los polígonos van en un lienzo que no recibe clics, para poder elegir el partido de abajo.
Object.assign(map.createPane('areas').style, {zIndex:420, pointerEvents:'none'});
const lienzo = L.canvas({pane:'areas'});
map.createPane('puntos').style.zIndex = 450;
// El color de las zonas va debajo de los partidos.
Object.assign(map.createPane('relleno').style, {zIndex:390, pointerEvents:'none'});
const lienzoRelleno = L.canvas({pane:'relleno'});
let rellenoZonas = null;
const ROMANOS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const numeroZona = v => { const t = String(v ?? '').trim().toUpperCase().replace(/^ZONA\s*/, ''); return /^\d+(\.0+)?$/.test(t) ? ROMANOS[parseInt(t, 10)] || t : t; };
const anillos = g => g.type === 'Polygon' ? [g.coordinates[0]] : g.type === 'MultiPolygon' ? g.coordinates.map(p => p[0]) : [];
// Busca el campo de la zona (el de capas.json o, si no está, uno cuyos valores sean todos números de zona) y revisa las coordenadas.
function prepararZonas(c, datos) {
  datos.features = (datos.features || []).filter(f => f.geometry && anillos(f.geometry).length);
  if (!datos.features.length) throw new Error('el archivo no tiene polígonos');
  const [x, y] = anillos(datos.features[0].geometry)[0][0];
  if (Math.abs(x) > 180 || Math.abs(y) > 90) throw new Error('exportala en EPSG:4326');
  const campos = Object.keys(datos.features[0].properties || {}), esZona = k => datos.features.every(f => c.colores[numeroZona(f.properties[k])]);
  const campo = campos.find(k => k.toLowerCase() === c.campo.toLowerCase() && esZona(k)) || campos.find(k => /zona/i.test(k) && esZona(k)) || campos.find(k => typeof datos.features[0].properties[k] === 'string' && esZona(k));
  if (!campo) throw new Error(`falta el campo ${c.campo}, con valores de I a XII`);
  datos.features.forEach(f => { f.properties.zona = numeroZona(f.properties[campo]); });
}
// Un número por zona y otro por cada parte separada que tenga al menos el 10 % de la parte mayor.
function rotulosDeZonas(datos) {
  if (datos.features.every(f => Array.isArray(f.properties.rotulos))) return datos.features.flatMap(f => f.properties.rotulos.map(p => [p, f.properties.zona]));
  const area = a => Math.abs(a.reduce((t, p, i) => { const q = a[(i + 1) % a.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) / 2), zonas = {};
  datos.features.forEach(f => anillos(f.geometry).forEach(a => (zonas[f.properties.zona] ||= []).push([area(a), a])));
  return Object.entries(zonas).flatMap(([zona, partes]) => { const mayor = Math.max(...partes.map(p => p[0])); return partes.filter(p => p[0] >= mayor * 0.1).map(p => [centroVisual(p[1]), zona]); });
}
// Punto interior más alejado del borde, sobre una grilla: alcanza para ubicar un rótulo.
function centroVisual(anillo) {
  const a = anillo.filter((_, i) => i % Math.ceil(anillo.length / 400) === 0), xs = a.map(p => p[0]), ys = a.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), dx = Math.max(...xs) - x0, dy = Math.max(...ys) - y0; let mejor = [-1, y0 + dy / 2, x0 + dx / 2];
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) {
    const x = x0 + dx * i / 30, y = y0 + dy * j / 30; let dentro = false, d = Infinity;
    a.forEach((p, k) => {
      const q = a[(k + 1) % a.length], ux = q[0] - p[0], uy = q[1] - p[1];
      if ((p[1] > y) !== (q[1] > y) && x < ux * (y - p[1]) / uy + p[0]) dentro = !dentro;
      const t = Math.max(0, Math.min(1, ((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(p[0] + t * ux - x, p[1] + t * uy - y));
    });
    if (dentro && d > mejor[0]) mejor = [d, y, x];
  }
  return [mejor[1], mejor[2]];
}
function agregar(padre, etiqueta, texto) {
  const e = document.createElement(etiqueta); e.textContent = texto || ''; padre.appendChild(e); return e;
}
async function leer(archivo) { const r = await fetch(archivo, {cache:'no-cache'}); if (!r.ok) throw new Error(archivo); return r.json(); }
function rotuloPunto(c, p) {
  const caja = document.createElement('div');
  c.campos.forEach(([k, t]) => { if (p[k] != null) agregar(caja, t ? 'div' : 'b', (t ? t + ': ' : '') + p[k]); });
  return caja;
}
async function crearCapa(c) {
  if (c.tipo === 'alertas') return capaAlertas();
  if (c.tipo === 'rios') return capaRios();
  if (c.tipo === 'wms') return L.tileLayer.wms(c.servicio, {pane:'areas', layers:c.capa, format:'image/png', transparent:true, opacity:0.75});
  const datos = await leer(c.archivo);
  if (c.tipo === 'poligono') return L.geoJSON(datos, {pane:'areas', interactive:false, style: f => { const color = c.colores?.[f.properties[c.campo]] || c.color; return {renderer:lienzo, color, weight: c.grosor || 0.8, fillColor:color, fillOpacity:0.55}; }});
  if (c.tipo === 'zonas') {
    // Color y límite salen del archivo de zonas. Se puede reemplazar por uno exportado de QGIS: basta un campo con el número de zona.
    prepararZonas(c, datos);
    const nombresPartidos = await leer('nombres_partidos.json');
    const numeros = rotulosDeZonas(datos).map(([p, zona]) => L.tooltip(p, {permanent:true, direction:'center', className:'rotulo', content:zona}));
    const nombres = L.layerGroup();
    const ubicar = () => {
      nombres.clearLayers();
      if (map.getZoom() < 7) return;
      const grados = map.getSize().x / (map.getBounds().getEast() - map.getBounds().getWest());
      const puntos = numeros.map(n => map.latLngToLayerPoint(n.getLatLng()));
      parties.forEach(f => {
        const [lat, lon, ancho] = nombresPartidos[f.properties.codigo_indec], nombre = getPartyName(f), mitad = nombre.length * 3.2;
        if (ancho * grados < mitad * 2 + 4) return;
        const q = map.latLngToLayerPoint([lat, lon]), choca = puntos.some(n => Math.abs(n.x - q.x) < mitad + 14 && Math.abs(n.y - q.y) < 17);
        nombres.addLayer(L.tooltip([lat, lon], {permanent:true, direction:'center', className:'rotulo-partido', content:nombre, offset:[0, choca ? 17 : 0]}));
      });
    };
    const limites = L.geoJSON(datos, {pane:'areas', interactive:false, style: () => ({renderer:lienzo, color:c.color, weight:2.6, lineJoin:'round', fill:false})});
    rellenoZonas = L.geoJSON(datos, {pane:'relleno', interactive:false, style: f => ({renderer:lienzoRelleno, stroke:false, fillColor:c.colores[f.properties.zona] || '#dddddd', fillOpacity: coropleta ? 0 : 0.85})});
    const grupo = L.layerGroup([rellenoZonas, limites, nombres, ...numeros]);
    grupo.on('add', () => { ubicar(); map.on('zoomend', ubicar); }).on('remove', () => map.off('zoomend', ubicar));
    return grupo;
  }
  if (c.tipo === 'punto') return L.geoJSON(datos, {pointToLayer:(f, p) => marca(p, c.color, c.icono).bindTooltip(rotuloPunto(c, f.properties))});
  return L.geoJSON(datos, {interactive: !c.colores,
    style: f => c.colores ? {color: c.color, weight: 2, fillColor: c.colores[f.properties[c.campo]], fillOpacity: 0.6} : {color: c.color, weight: 2},
    onEachFeature: (f, l) => { if (c.campo) l.bindTooltip(f.properties[c.campo], {permanent: true, direction: 'center', className: 'rotulo'}); },
    pointToLayer: (f, p) => L.circleMarker(p, {radius: 6})});
}
function dibujarLeyenda() {
  const caja = document.querySelector('.map-legend'); caja.innerHTML = '';
  const fila = (color, texto, clase, icono) => { const d = agregar(caja, 'div'), m = agregar(d, 'span'); m.className = 'legend-swatch ' + (clase || ''); if (color) m.style.background = color; if (ICONOS[icono]) { m.classList.add('con-icono'); m.style.setProperty('--color', color); m.innerHTML = dibujoIcono(icono); } agregar(d, 'span', texto); };
  if (coropleta) {
    const c = coropleta, k = c.cortes, n = v => v.toLocaleString('es-AR');
    agregar(caja, 'b', c.nombre + (c.unidad ? `, ${c.unidad}` : '')); agregar(caja, 'small', c.fecha);
    c.colores.forEach((color, i) => fila(color, i === 0 ? `Menos de ${n(k[0])}` : i === k.length ? `${n(k[i-1])} o más` : c.decimales ? `${n(k[i-1])} a menos de ${n(k[i])}` : `${n(k[i-1])} a ${n(k[i]-1)}`));
    if (parties.some(f => valor(f, c) == null)) fila('#ffffff', c.sinDato);
  } else fila('', 'Límites de partidos');
  activas.forEach(c => {
    if (c.tipo === 'alertas') {
      const niveles = [...new Set(vigentes().filter(a => a.geometria).map(a => a.severidad))];
      agregar(caja, 'b', c.nombre); niveles.forEach(n => fila(COLOR_ALERTA[n], 'Severidad: ' + n.toLowerCase()));
      if (!niveles.length) agregar(caja, 'small', problemaAlertas() ? 'Sin datos confiables' : 'Ninguna en la provincia'); return;
    }
    if (c.tipo === 'rios') { agregar(caja, 'b', c.nombre); Object.values(ESTADO_RIO).forEach(e => fila(e.color, e.texto, 'punto')); Object.entries(TENDENCIA).forEach(([k, t]) => fila('#5f6f79', 'El nivel ' + (k === 'permanece' ? 'está ' : '') + t.slice(2), 'punto', k)); return; }
    if (c.tipo === 'wms') {
      agregar(caja, 'b', c.nombre); const m = agregar(caja, 'img'); m.alt = 'Referencias de ' + c.nombre; m.onerror = () => m.remove();
      m.src = c.servicio + '?' + new URLSearchParams({service:'WMS', version:'1.1.1', request:'GetLegendGraphic', format:'image/png', layer:c.capa}); return;
    }
    if (c.tipo === 'zonas') {
      agregar(caja, 'b', c.nombre); if (coropleta) { fila('#ffffff', 'Límite de zona', 'zona'); return; }
      const antes = caja.children.length; Object.entries(c.colores).forEach(([z, color]) => fila(color, z));
      const doble = agregar(caja, 'section'); doble.className = 'doble'; doble.append(...[...caja.children].slice(antes, -1)); return;
    }
    if (c.tipo === 'poligono' && c.colores) { agregar(caja, 'b', c.nombre); Object.entries(c.colores).forEach(([categoria, color]) => fila(color, categoria)); }
    else fila(c.color, c.nombre, c.tipo === 'punto' ? 'punto' : '', c.icono);
  });
}
function listarFuentes(grupos) {
  const caja = document.getElementById('fuentesCapas');
  grupos.flatMap(g => g.capas).filter(c => c.fuente).forEach(c => {
    agregar(caja, 'h3', c.nombre);
    const p = agregar(caja, 'p', `${c.fuente}. Datos: ${c.fecha}. Descarga: ${c.descargado}. `);
    if (/^https:/.test(c.url)) { const a = agregar(p, 'a', 'Ver origen'); a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; }
    if (c.nota) agregar(caja, 'p', c.nota).className = 'muted';
  });
}
// Espera a que estén cargados los demás archivos .js, que este bloque usa.
const documentoListo = new Promise(r => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r) : r());
Promise.all([leer('capas.json'), documentoListo]).then(([grupos]) => {
  coropletas = grupos.flatMap(g => g.capas).filter(c => c.tipo === 'coropleta');
  listarFuentes(grupos);
  const smn = grupos.flatMap(g => g.capas).find(c => c.tipo === 'alertas'); if (smn) iniciarAlertas(smn);
  const rios = grupos.flatMap(g => g.capas).find(c => c.tipo === 'rios'); if (rios) iniciarRios(rios);
  // Los valores se leen al inicio porque también alimentan la ficha del partido.
  leer('indicadores.json').then(d => { indicadores = d; pintarPartidos(); dibujarTabla(); }).catch(() => {});
  grupos.forEach(g => {
    const d = agregar(panel, 'details'); d.open = ['Territorio', 'Amenazas'].includes(g.grupo);
    agregar(d, 'summary', g.grupo);
    g.capas.forEach(c => {
      const fila = agregar(d, 'div'); fila.className = 'capa';
      const l = agregar(fila, 'label'), i = agregar(l, 'input'); i.type = 'checkbox'; i.disabled = !c.archivo && !c.servicio;
      if (ICONOS[c.icono]) { const m = agregar(l, 'span'); m.className = 'legend-swatch punto con-icono'; m.style.background = c.color; m.style.setProperty('--color', c.color); m.innerHTML = dibujoIcono(c.icono); }
      agregar(l, 'span', c.nombre + (i.disabled ? ' (en preparación)' : ''));
      casillas.set(c, i);
      if (c.fuente) {
        const b = agregar(fila, 'button', 'i'), t = agregar(d, 'p', [`Fuente: ${c.fuente}.`, `Datos: ${c.fecha}.`, c.nota].filter(Boolean).join(' '));
        b.type = 'button'; b.setAttribute('aria-label', 'Información de ' + c.nombre); b.setAttribute('aria-expanded', 'false'); t.className = 'capa-info'; t.hidden = true;
        b.addEventListener('click', () => { t.hidden = !t.hidden; b.setAttribute('aria-expanded', String(!t.hidden)); });
      }
      let capa;
      i.addEventListener('change', async () => {
        if (c.tipo === 'coropleta') {
          try {
            if (!indicadores) indicadores = await leer('indicadores.json');
            if (i.checked) coropletas.forEach(x => { if (x !== c) casillas.get(x).checked = false; });
            coropleta = coropletas.find(x => casillas.get(x).checked) || null;
            pintarPartidos(); dibujarLeyenda(); guardarEstado();
          } catch { i.checked = false; l.lastChild.textContent = c.nombre + ' (no se pudo cargar)'; }
          return;
        }
        if (!i.checked) { if (capa) map.removeLayer(capa); activas.delete(c); if (c.tipo === 'zonas') pintarPartidos(); dibujarLeyenda(); guardarEstado(); return; }
        try {
          if (!capa) capa = await crearCapa(c);
          if (i.checked) { capa.addTo(map); if (c.tipo) activas.add(c); if (c.tipo === 'zonas') pintarPartidos(); dibujarLeyenda(); guardarEstado(); }
        } catch (e) { i.checked = false; l.lastChild.textContent = `${c.nombre} (no se pudo cargar${c.tipo === 'zonas' ? ': ' + e.message : ''})`; }
      });
    });
  });
  restaurarEstado(); dibujarTabla();
}).catch(() => agregar(panel, 'p', 'No se pudo leer capas.json.'));

// Vista Datos: tabla de partidos, ordenable y descargable
let orden = ['nombre', 1];
const columnas = () => [...coropletas, {nombre:'Hospitales con internación', indicador:'hospitales', decimales:0, sinDato:'Sin dato'}, {nombre:'Cuarteles de bomberos', indicador:'cuarteles', decimales:0, sinDato:'Sin dato'}];
function dibujarTabla() {
  if (!indicadores || !parties.length || !coropletas.length) return;
  const tabla = document.getElementById('tabla'), cols = columnas(), [k, sentido] = orden, porClave = cols.find(c => c.indicador === k);
  const filas = [...parties].sort((a, b) => {
    const nombre = getPartyName(a).localeCompare(getPartyName(b), 'es');
    if (!porClave) return sentido * nombre;
    const x = valor(a, porClave), y = valor(b, porClave);
    return x == null ? (y == null ? nombre : 1) : y == null ? -1 : sentido * (x - y) || nombre;
  });
  tabla.innerHTML = '';
  const cabeza = agregar(agregar(tabla, 'thead'), 'tr'), cuerpo = agregar(tabla, 'tbody');
  [{nombre:'Partido', indicador:'nombre'}, ...cols].forEach(c => {
    const th = agregar(cabeza, 'th'), activo = c.indicador === k, b = agregar(th, 'button', c.nombre + (c.unidad ? ` (${c.unidad})` : '') + (activo ? (sentido > 0 ? ' ↑' : ' ↓') : ''));
    th.scope = 'col'; th.setAttribute('aria-sort', activo ? (sentido > 0 ? 'ascending' : 'descending') : 'none'); b.type = 'button';
    b.addEventListener('click', () => { orden = [c.indicador, activo ? -sentido : c.indicador === 'nombre' ? 1 : -1]; dibujarTabla(); });
  });
  filas.forEach(f => {
    const tr = agregar(cuerpo, 'tr'), b = agregar(agregar(tr, 'td'), 'button', getPartyName(f)); b.type = 'button';
    b.addEventListener('click', () => { mostrarVista('mapa'); const l = partyLayer.getLayers().find(x => x.feature === f); selectFeature(l, f); });
    cols.forEach(c => agregar(tr, 'td', formato(valor(f, c), {...c, unidad:''})));
  });
}
document.getElementById('descargar').addEventListener('click', () => {
  if (!indicadores) return;
  const cols = columnas(), celda = t => /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  const lineas = [['codigo_indec', 'partido', ...cols.map(c => c.indicador)], ...parties.map(f => [f.properties.codigo_indec, getPartyName(f), ...cols.map(c => valor(f, c) ?? '')])];
  const a = document.createElement('a'); a.download = 'sig-provincial-partidos.csv';
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lineas.map(l => l.map(x => celda(String(x))).join(',')).join('\r\n')], {type:'text/csv'})); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
document.getElementById('compartir').addEventListener('click', async e => {
  const b = e.currentTarget, texto = b.textContent;
  try { await navigator.clipboard.writeText(location.href); b.textContent = 'Enlace copiado'; } catch { b.textContent = 'Copialo de la barra de direcciones'; }
  setTimeout(() => { b.textContent = texto; }, 2500);
});

function mostrarVista(v) {
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-pressed', x.dataset.vista === v));
  const w = document.getElementById('windy');
  if (v === 'pronostico') mostrarSatelite();
  if (v === 'pronostico' && !w.src) w.src = 'https://embed.windy.com/embed2.html?lat=-36.6&lon=-60.2&zoom=5&overlay=wind';
  ['datos', 'pronostico', 'fuentes'].forEach(id => { document.getElementById(id).hidden = v !== id; });
}
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => mostrarVista(b.dataset.vista)));
