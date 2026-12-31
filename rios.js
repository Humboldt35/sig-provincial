// Alturas de ríos del INA. Las lee la misma tarea de GitHub que las alertas y quedan en la rama alertas-smn.
const ESTADO_RIO = {
  evacuacion: {texto:'En nivel de evacuación o más', color:'#be1717'}, alerta: {texto:'En nivel de alerta', color:'#e87a1d'},
  normal: {texto:'Debajo del nivel de alerta', color:'#22a954'}, sinNivel: {texto:'Sin nivel de referencia', color:'#1f3464'}, viejo: {texto:'Sin dato reciente', color:'#9a9a9a'}
};
const SIN_MEDIR = 48 * 3600e3;
const TENDENCIA = {crece:'↑ crece', baja:'↓ baja', permanece:'= estable'};
let rios = null, grupoRios = null, archivoRios = null;
const metros = v => v == null ? '–' : v.toLocaleString('es-AR', {minimumFractionDigits:2, maximumFractionDigits:2}) + ' m';
function estadoRio(e) {
  if (Date.now() - new Date(e.fecha) > SIN_MEDIR) return 'viejo';
  if (e.evacuacion != null && e.altura >= e.evacuacion) return 'evacuacion';
  if (e.alerta != null && e.altura >= e.alerta) return 'alerta';
  return e.alerta == null && e.evacuacion == null ? 'sinNivel' : 'normal';
}
function rotuloRio(e) {
  const caja = document.createElement('div'), linea = t => agregar(caja, 'div', t);
  agregar(caja, 'b', e.nombre); if (e.rio) linea('Río o curso: ' + e.rio);
  linea(`Altura: ${metros(e.altura)}${TENDENCIA[e.tendencia] ? ' ' + TENDENCIA[e.tendencia] : ''}`);
  if (e.alerta != null) linea('Alerta: ' + metros(e.alerta)); if (e.evacuacion != null) linea('Evacuación: ' + metros(e.evacuacion));
  linea(ESTADO_RIO[estadoRio(e)].texto); linea(`Medido: ${fechaHora(e.fecha)}. ${e.red}`);
  return caja;
}
function dibujarRios() {
  const caja = document.getElementById('rios'), abiertas = rios && caja.querySelector('details') ? [...caja.querySelectorAll('details[open]')].map(d => d.dataset.cuenca) : ['Paraná', 'Delta del Paraná', 'Uruguay'];
  caja.innerHTML = ''; agregar(caja, 'h2', 'Alturas de los ríos');
  if (!rios) agregar(caja, 'p', 'No se pudieron leer las alturas de los ríos. Consultalas en el sitio del INA.').className = 'alerta-problema';
  else {
    if (!(Date.now() - new Date(rios.leido) < VIEJA)) agregar(caja, 'p', `La última lectura es de ${fechaHora(rios.leido)}. Puede haber mediciones más nuevas.`).className = 'alerta-problema';
    agregar(caja, 'p', 'Cada altura se mide desde el cero de su propia escala. Los niveles de alerta y evacuación son valores de referencia, no una orden de evacuar.');
    ['Paraná', 'Delta del Paraná', 'Uruguay', 'Paraguay', 'Río de la Plata', 'Otros', 'Otras mediciones en la provincia'].forEach(cuenca => {
      const lista = rios.estaciones.filter(e => e.cuenca === cuenca); if (!lista.length) return;
      const cuantas = k => lista.filter(e => estadoRio(e) === k).length, ev = cuantas('evacuacion'), al = cuantas('alerta');
      const d = agregar(caja, 'details'); d.dataset.cuenca = cuenca; d.open = abiertas.includes(cuenca);
      agregar(d, 'summary', `${cuenca}: ${lista.length} ${lista.length === 1 ? 'estación' : 'estaciones'}` + (ev ? `, ${ev} en nivel de evacuación` : '') + (al ? `, ${al} en nivel de alerta` : ''));
      const marco = agregar(d, 'div'); marco.className = 'tabla-marco'; marco.tabIndex = 0; marco.setAttribute('role', 'region'); marco.setAttribute('aria-label', 'Alturas: ' + cuenca);
      const t = agregar(marco, 'table'), cabeza = agregar(agregar(t, 'thead'), 'tr'), cuerpo = agregar(t, 'tbody');
      ['Estación', 'Río o curso', 'Altura', 'Tendencia', 'Alerta', 'Evacuación', 'Estado', 'Medido'].forEach(x => { agregar(cabeza, 'th', x).scope = 'col'; });
      lista.forEach(e => {
        const k = estadoRio(e), tr = agregar(cuerpo, 'tr'), b = agregar(agregar(tr, 'td'), 'button', e.nombre); b.type = 'button';
        b.addEventListener('click', () => verEstacion(e));
        [e.rio || '–', metros(e.altura), TENDENCIA[e.tendencia] || '–', metros(e.alerta), metros(e.evacuacion)].forEach(x => agregar(tr, 'td', x));
        const td = agregar(tr, 'td'), punto = agregar(td, 'span'); punto.className = 'legend-swatch punto'; punto.style.background = ESTADO_RIO[k].color; td.append(ESTADO_RIO[k].texto);
        agregar(tr, 'td', fechaHora(e.fecha));
      });
    });
  }
  const pie = agregar(caja, 'p', (rios ? `Leído el ${fechaHora(rios.leido)}. ` : '') + 'Fuente: Instituto Nacional del Agua, con escalas de Prefectura Naval y otras redes. Datos sin validar. '); pie.className = 'muted';
  const a = agregar(pie, 'a', 'Ver el mapa del INA'); a.href = 'https://alerta.ina.gob.ar/pub/mapa'; a.target = '_blank'; a.rel = 'noopener';
  if (grupoRios) {
    grupoRios.clearLayers();
    const orden = ['viejo', 'sinNivel', 'normal', 'alerta', 'evacuacion']; // las más altas quedan arriba
    [...(rios?.estaciones || [])].sort((x, y) => orden.indexOf(estadoRio(x)) - orden.indexOf(estadoRio(y))).forEach(e => {
      const m = L.circleMarker([e.lat, e.lon], {pane:'puntos', renderer:svgPuntos, radius:7, color:'#ffffff', weight:2, fillColor:ESTADO_RIO[estadoRio(e)].color, fillOpacity:1}).bindTooltip(rotuloRio(e));
      m.idEstacion = e.id; m.addTo(grupoRios);
    });
  }
}
async function verEstacion(e) {
  mostrarVista('mapa'); map.setView([e.lat, e.lon], 9);
  const casilla = [...casillas].find(([c]) => c.tipo === 'rios')?.[1];
  if (casilla && !casilla.checked) { casilla.checked = true; casilla.dispatchEvent(new Event('change')); }
  setTimeout(() => grupoRios?.eachLayer(m => { if (m.idEstacion === e.id) m.openTooltip(); }), 500);
}
async function leerRios() {
  try {
    const d = await leer(archivoRios);
    if (!Array.isArray(d.estaciones) || isNaN(new Date(d.leido))) throw new Error('formato');
    rios = d;
  } catch { /* queda la lectura anterior, con su hora */ }
  dibujarRios();
}
function iniciarRios(c) { archivoRios = c.archivo; leerRios(); setInterval(leerRios, 10 * 60e3); }
function capaRios() { grupoRios = L.layerGroup(); setTimeout(dibujarRios); return grupoRios; }
