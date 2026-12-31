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
  layer.setStyle({color:'#000000',weight:2.8,fillColor:'#00aec3',fillOpacity:0.62});
  const name = getPartyName(feature);
  document.getElementById('selectedName').textContent = name;
  document.getElementById('selectedInfo').textContent = [`Código INDEC: ${feature.properties.codigo_indec}`, `Zona de Defensa Civil ${feature.properties.zona_dc}`, ...feature.properties.sectores_insulares].join(' · ');
  if (layer.getBounds) map.fitBounds(layer.getBounds(), {padding:[35,35],maxZoom:10});
}
function onEachFeature(feature, layer) {
  const name = getPartyName(feature);
  layer.bindTooltip(name, {sticky:true});
  layer.on({
    mouseover: () => { if (layer !== selectedLayer) layer.setStyle(styleHover); },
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
    partyLayer = L.geoJSON(data, {style:()=>styleDefault,onEachFeature}).addTo(map);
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
  search.value=''; results.innerHTML='';
});

// Capas: se agregan en capas.json indicando el archivo GeoJSON
const panel = document.getElementById('capas');
function agregar(padre, etiqueta, texto) {
  const e = document.createElement(etiqueta); e.textContent = texto || ''; padre.appendChild(e); return e;
}
fetch('capas.json', {cache: 'no-cache'}).then(r => r.json()).then(grupos => grupos.forEach(g => {
  const d = agregar(panel, 'details'); d.open = g.grupo === 'Territorio';
  agregar(d, 'summary', g.grupo);
  g.capas.forEach(c => {
    const l = agregar(d, 'label'), i = agregar(l, 'input'); i.type = 'checkbox'; i.disabled = !c.archivo;
    agregar(l, 'span', c.nombre + (c.archivo ? '' : ' (en preparación)'));
    let capa;
    i.addEventListener('change', async () => {
      if (!i.checked) { if (capa) map.removeLayer(capa); return; }
      try {
        if (!capa) {
          const r = await fetch(c.archivo, {cache: 'no-cache'}); if (!r.ok) throw new Error();
          capa = L.geoJSON(await r.json(), {interactive: !c.colores,
            style: f => c.colores ? {color: c.color, weight: 2, fillColor: c.colores[f.properties[c.campo]], fillOpacity: 0.6} : {color: c.color, weight: 2},
            onEachFeature: (f, l) => { if (c.campo) l.bindTooltip(f.properties[c.campo], {permanent: true, direction: 'center', className: 'rotulo'}); },
            pointToLayer: (f, p) => L.circleMarker(p, {radius: 6})});
        }
        if (i.checked) capa.addTo(map);
      } catch { i.checked = false; l.lastChild.textContent = c.nombre + ' (no se pudo cargar)'; }
    });
  });
})).catch(() => agregar(panel, 'p', 'No se pudo leer capas.json.'));

document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => {
  const v = b.dataset.vista;
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const p = document.getElementById('pronostico'), w = document.getElementById('windy');
  if (v === 'pronostico' && !w.src) w.src = 'https://embed.windy.com/embed2.html?lat=-36.6&lon=-60.2&zoom=5&overlay=wind';
  p.hidden = v !== 'pronostico';
  document.getElementById('fuentes').hidden = v !== 'fuentes';
}));
