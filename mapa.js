const map = L.map('map', {zoomControl:true, scrollWheelZoom:true}).setView([-36.6,-60.2], 6);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors · Partidos: ARBA (CC BY 4.0), geometría simplificada'
}).addTo(map);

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

const formato = (v, c) => v == null ? c.sinDato : v.toLocaleString('es-AR', {minimumFractionDigits: c.decimales, maximumFractionDigits: c.decimales}) + (c.unidad ? ' ' + c.unidad : '');
const valor = (feature, c) => indicadores?.[feature.properties.codigo_indec]?.[c.indicador] ?? null;
function estiloPartido(feature) {
  if (!coropleta) return styleDefault;
  const v = valor(feature, coropleta);
  const i = coropleta.cortes.filter(k => v >= k).length;
  return {color:'#333333', weight:0.8, opacity:0.9, fillColor: v == null ? '#ffffff' : coropleta.colores[i], fillOpacity: v == null ? 0.6 : 0.8};
}
const estiloElegido = () => coropleta ? {color:'#000000', weight:3.2} : {color:'#000000', weight:2.8, fillColor:'#00aec3', fillOpacity:0.62};
function mostrarFicha(feature) {
  const p = feature.properties;
  document.getElementById('selectedInfo').textContent = [`Código INDEC: ${p.codigo_indec}`, `Zona de Defensa Civil ${p.zona_dc}`, ...p.sectores_insulares].join(' · ');
  const dl = document.getElementById('selectedData'); dl.innerHTML = '';
  if (indicadores) coropletas.forEach(c => { agregar(dl, 'dt', c.nombre); agregar(dl, 'dd', formato(valor(feature, c), c)); });
}
function pintarPartidos() {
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
  mostrarFicha(feature);
  if (layer.getBounds) map.fitBounds(layer.getBounds(), {padding:[35,35],maxZoom:10});
}
function onEachFeature(feature, layer) {
  const name = getPartyName(feature);
  layer.bindTooltip(() => coropleta ? `${name}: ${formato(valor(feature, coropleta), coropleta)}` : name, {sticky:true});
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
  document.getElementById('selectedData').innerHTML='';
  search.value=''; results.innerHTML='';
});

// Capas: se agregan en capas.json. Tipos: coropleta (colorea partidos con indicadores.json), poligono, punto, wms (GeoServer).
// Sin tipo, se usa el comportamiento original (color fijo o por campo).
const panel = document.getElementById('capas');
// Los polígonos van en un lienzo que no recibe clics, para poder elegir el partido de abajo.
Object.assign(map.createPane('areas').style, {zIndex:420, pointerEvents:'none'});
const lienzo = L.canvas({pane:'areas'});
map.createPane('puntos').style.zIndex = 450;
const svgPuntos = L.svg({pane:'puntos'});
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
  if (c.tipo === 'wms') return L.tileLayer.wms(c.servicio, {pane:'areas', layers:c.capa, format:'image/png', transparent:true, opacity:0.75});
  const datos = await leer(c.archivo);
  if (c.tipo === 'poligono') return L.geoJSON(datos, {pane:'areas', interactive:false, style: f => { const color = c.colores?.[f.properties[c.campo]] || c.color; return {renderer:lienzo, color, weight: c.grosor || 0.8, fillColor:color, fillOpacity:0.55}; }});
  if (c.tipo === 'punto') return L.geoJSON(datos, {pointToLayer:(f, p) => L.circleMarker(p, {pane:'puntos', renderer:svgPuntos, radius:7, color:'#ffffff', weight:2, fillColor:c.color, fillOpacity:1}).bindTooltip(rotuloPunto(c, f.properties))});
  return L.geoJSON(datos, {interactive: !c.colores,
    style: f => c.colores ? {color: c.color, weight: 2, fillColor: c.colores[f.properties[c.campo]], fillOpacity: 0.6} : {color: c.color, weight: 2},
    onEachFeature: (f, l) => { if (c.campo) l.bindTooltip(f.properties[c.campo], {permanent: true, direction: 'center', className: 'rotulo'}); },
    pointToLayer: (f, p) => L.circleMarker(p, {radius: 6})});
}
function dibujarLeyenda() {
  const caja = document.querySelector('.map-legend'); caja.innerHTML = '';
  const fila = (color, texto, clase) => { const d = agregar(caja, 'div'), m = agregar(d, 'span'); m.className = 'legend-swatch ' + (clase || ''); if (color) m.style.background = color; agregar(d, 'span', texto); };
  if (coropleta) {
    const c = coropleta, k = c.cortes, n = v => v.toLocaleString('es-AR');
    agregar(caja, 'b', c.nombre + (c.unidad ? `, ${c.unidad}` : '')); agregar(caja, 'small', c.fecha);
    c.colores.forEach((color, i) => fila(color, i === 0 ? `Menos de ${n(k[0])}` : i === k.length ? `${n(k[i-1])} o más` : c.decimales ? `${n(k[i-1])} a menos de ${n(k[i])}` : `${n(k[i-1])} a ${n(k[i]-1)}`));
    if (parties.some(f => valor(f, c) == null)) fila('#ffffff', c.sinDato);
  } else fila('', 'Límites de partidos');
  activas.forEach(c => {
    if (c.tipo === 'wms') {
      agregar(caja, 'b', c.nombre); const m = agregar(caja, 'img'); m.alt = 'Referencias de ' + c.nombre; m.onerror = () => m.remove();
      m.src = c.servicio + '?' + new URLSearchParams({service:'WMS', version:'1.1.1', request:'GetLegendGraphic', format:'image/png', layer:c.capa}); return;
    }
    if (c.tipo === 'poligono' && c.colores) { agregar(caja, 'b', c.nombre); Object.entries(c.colores).forEach(([categoria, color]) => fila(color, categoria)); }
    else fila(c.color, c.nombre, c.tipo === 'punto' ? 'punto' : '');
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
leer('capas.json').then(grupos => {
  coropletas = grupos.flatMap(g => g.capas).filter(c => c.tipo === 'coropleta');
  listarFuentes(grupos);
  // Los valores se leen al inicio porque también alimentan la ficha del partido.
  leer('indicadores.json').then(d => { indicadores = d; pintarPartidos(); }).catch(() => {});
  const casillas = new Map();
  grupos.forEach(g => {
    const d = agregar(panel, 'details'); d.open = ['Territorio', 'Amenazas'].includes(g.grupo);
    agregar(d, 'summary', g.grupo);
    g.capas.forEach(c => {
      const l = agregar(d, 'label'), i = agregar(l, 'input'); i.type = 'checkbox'; i.disabled = !c.archivo && !c.servicio;
      agregar(l, 'span', c.nombre + (i.disabled ? ' (en preparación)' : ''));
      casillas.set(c, i);
      let capa;
      i.addEventListener('change', async () => {
        if (c.tipo === 'coropleta') {
          try {
            if (!indicadores) indicadores = await leer('indicadores.json');
            if (i.checked) coropletas.forEach(x => { if (x !== c) casillas.get(x).checked = false; });
            coropleta = coropletas.find(x => casillas.get(x).checked) || null;
            pintarPartidos(); dibujarLeyenda();
          } catch { i.checked = false; l.lastChild.textContent = c.nombre + ' (no se pudo cargar)'; }
          return;
        }
        if (!i.checked) { if (capa) map.removeLayer(capa); activas.delete(c); dibujarLeyenda(); return; }
        try {
          if (!capa) capa = await crearCapa(c);
          if (i.checked) { capa.addTo(map); if (c.tipo) activas.add(c); dibujarLeyenda(); }
        } catch { i.checked = false; l.lastChild.textContent = c.nombre + ' (no se pudo cargar)'; }
      });
    });
  });
}).catch(() => agregar(panel, 'p', 'No se pudo leer capas.json.'));

document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
  const v = b.dataset.vista;
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const p = document.getElementById('pronostico'), w = document.getElementById('windy');
  if (v === 'pronostico' && !w.src) w.src = 'https://embed.windy.com/embed2.html?lat=-36.6&lon=-60.2&zoom=5&overlay=wind';
  p.hidden = v !== 'pronostico';
  document.getElementById('fuentes').hidden = v !== 'fuentes';
}));
