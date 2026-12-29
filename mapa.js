const map = L.map('map', {zoomControl:true, scrollWheelZoom:true}).setView([-36.6,-60.2], 6);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

const provinceBounds = L.latLngBounds([[-41.2,-63.5],[-33.2,-56.5]]);
const styleDefault = {color:'#567b7d', weight:1.15, opacity:0.9, fillColor:'#b8d1cf', fillOpacity:0.24};
const styleHover = {color:'#173f55', weight:2.2, fillColor:'#78a9a4', fillOpacity:0.55};
let partyLayer = null;
let parties = [];
let selectedLayer = null;
let islandCount = 0;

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
function getPartyKey(feature) {
  const properties = feature.properties || {};
  const name = properties.partido_key || getPartyName(feature).replace(/^Islas(?: de)?\s+/i, '');
  return normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
function groupIslandFeatures(features) {
  const partiesByKey = new Map();
  const islands = [];
  for (const feature of features) {
    if (normalize(getPartyName(feature)).startsWith('islas ')) {
      islands.push(feature);
      continue;
    }
    const key = getPartyKey(feature);
    if (partiesByKey.has(key)) throw new Error(`Partido duplicado: ${getPartyName(feature)}`);
    feature.properties = feature.properties || {};
    feature.properties.partido_key = key;
    feature.properties.sectores_insulares = [];
    partiesByKey.set(key, feature);
  }
  for (const island of islands) {
    const key = getPartyKey(island);
    const party = partiesByKey.get(key);
    if (!party) throw new Error(`No se encontró el partido para ${getPartyName(island)}`);
    if (party.geometry.type !== 'MultiPolygon' || island.geometry.type !== 'MultiPolygon') {
      throw new Error(`Geometría inesperada para ${getPartyName(island)}`);
    }
    party.geometry.coordinates.push(...island.geometry.coordinates);
    party.properties.sectores_insulares.push(getPartyName(island));
  }
  islandCount = islands.length;
  return Array.from(partiesByKey.values());
}

function selectFeature(layer, feature) {
  if (selectedLayer) partyLayer.resetStyle(selectedLayer);
  selectedLayer = layer;
  layer.setStyle({color:'#173f55',weight:2.8,fillColor:'#e0a84c',fillOpacity:0.62});
  const name = getPartyName(feature);
  document.getElementById('selectedName').textContent = name;
  document.getElementById('selectedInfo').textContent = 'Partido seleccionado en el mapa. Las fichas e indicadores se incorporarán en próximas etapas.';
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

fetch('partidos.geojson')
  .then(response => { if (!response.ok) throw new Error('No se encontró partidos.geojson'); return response.json(); })
  .then(data => {
    if (!data.features || !data.features.length) throw new Error('El archivo GeoJSON todavía no contiene polígonos.');
    parties = groupIslandFeatures(data.features);
    partyLayer = L.geoJSON({...data,features:parties}, {style:()=>styleDefault,onEachFeature}).addTo(map);
    map.fitBounds(partyLayer.getBounds(), {padding:[20,20]});
    notice.style.display='none';
    status.textContent = `${parties.length} partidos${islandCount ? ` (${islandCount} sectores insulares integrados)` : ''} cargados`;
    document.querySelector('.map-subtitle').textContent = `División político-administrativa · ${parties.length} partidos`;
  })
  .catch(err => {
    status.textContent = 'Pendiente: incorporar GeoJSON';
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
