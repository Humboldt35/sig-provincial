// Alertas del SMN. Las lee una tarea de GitHub (.github/workflows/alertas-smn.yml) y las guarda en la rama alertas-smn.
// Regla: si no se pudo leer, o la lectura es vieja, el visor nunca dice que no hay alertas.
const SMN = 'https://www.smn.gob.ar/alertas';
const VIEJA = 3 * 3600e3; // lectura con más de 3 horas: se avisa que puede faltar información
const COLOR_ALERTA = {Extrema:'#be1717', Severa:'#e87a1d', Moderada:'#f2c62b', Menor:'#74c9e3', 'Sin informar':'#838383'};
const GRAVEDAD = Object.keys(COLOR_ALERTA);
let alertas = null, grupoAlertas = null, archivoAlertas = null;
const fechaHora = t => new Date(t).toLocaleString('es-AR', {timeZone:'America/Argentina/Buenos_Aires', weekday:'short', day:'numeric', month:'numeric', hour:'2-digit', minute:'2-digit', hour12:false});
const vigentes = () => (alertas?.alertas || []).filter(a => !a.fin || new Date(a.fin) > new Date()).sort((a, b) => GRAVEDAD.indexOf(a.severidad) - GRAVEDAD.indexOf(b.severidad) || (a.inicio || '').localeCompare(b.inicio || ''));
const alertasDePartido = codigo => vigentes().filter(a => a.partidos.includes(codigo));
function problemaAlertas() {
  if (!alertas) return 'No se pudieron leer las alertas del SMN.';
  if (!(Date.now() - new Date(alertas.leido) < VIEJA)) return `La última lectura es de ${fechaHora(alertas.leido)}. Puede haber alertas más nuevas.`;
  return {
    vacio: 'El canal de datos del SMN no está entregando mensajes. Puede haber alertas que acá no se ven.',
    atrasado: 'El canal de datos del SMN puede estar atrasado: no trae mensajes nuevos en las últimas 16 horas.',
    incompleto: 'No se pudieron leer todos los mensajes del SMN. Puede faltar alguna alerta.'
  }[alertas.estado] || (alertas.estado === 'ok' ? '' : 'No se pudo interpretar el estado de las alertas.');
}
const periodo = a => (a.inicio && new Date(a.inicio) > new Date() ? `Desde ${fechaHora(a.inicio)}` : 'En curso') + (a.fin ? `, hasta ${fechaHora(a.fin)}` : '');
const nombrePartido = codigo => { const f = parties.find(x => x.properties.codigo_indec === codigo); return f ? getPartyName(f) : codigo; };

function dibujarAlertas() {
  const lista = vigentes(), problema = problemaAlertas(), caja = document.getElementById('alertas'), boton = document.getElementById('verAlertas');
  boton.hidden = false; boton.classList.toggle('activo', lista.length > 0);
  boton.textContent = lista.length ? `Alertas del SMN: ${lista.length}` : problema ? 'Alertas del SMN: sin datos' : 'Alertas del SMN: 0';
  caja.innerHTML = ''; agregar(caja, 'h2', 'Alertas vigentes del SMN en la provincia');
  if (problema) agregar(caja, 'p', problema).className = 'alerta-problema';
  if (!lista.length && !problema) agregar(caja, 'p', 'El canal de datos del SMN no informa alertas para la provincia.');
  lista.forEach(a => {
    const d = agregar(caja, 'article'); d.className = 'alerta'; d.style.borderColor = COLOR_ALERTA[a.severidad] || '#838383';
    agregar(d, 'h3', `${a.tipo === 'Alerta' ? '' : a.tipo + ': '}${a.titular || a.evento}`);
    agregar(d, 'p', `${a.severidad === 'Sin informar' ? 'Severidad sin informar' : 'Severidad ' + a.severidad.toLowerCase()}. ${periodo(a)}.`).className = 'alerta-dato';
    if (a.descripcion) agregar(d, 'p', a.descripcion);
    const nombres = a.partidos.map(nombrePartido).sort((x, y) => x.localeCompare(y, 'es')), det = agregar(d, 'details');
    agregar(det, 'summary', nombres.length === 1 ? 'Alcanza a 1 partido, en todo o en parte' : `Alcanza a ${nombres.length} partidos, en todo o en parte`); agregar(det, 'p', nombres.join(', ') + '.');
  });
  const sin = alertas?.sin_ubicar || [];
  if (sin.length) {
    const det = agregar(caja, 'details'); agregar(det, 'summary', `Mensajes del SMN que no traen zona en el mapa, de cualquier provincia: ${sin.length}`);
    sin.forEach(x => agregar(det, 'p', x.texto));
  }
  const pie = agregar(caja, 'p', (alertas ? `Leído el ${fechaHora(alertas.leido)}. ` : '') + 'Fuente: Servicio Meteorológico Nacional, CC BY 4.0. '); pie.className = 'muted';
  const a = agregar(pie, 'a', 'Confirmá siempre en el sitio del SMN'); a.href = SMN; a.target = '_blank'; a.rel = 'noopener';
  if (grupoAlertas) {
    grupoAlertas.clearLayers();
    [...lista].reverse().filter(x => x.geometria).forEach(x => { const color = COLOR_ALERTA[x.severidad] || '#838383'; L.geoJSON(x.geometria, {pane:'areas', interactive:false, style:{renderer:lienzo, color, weight:2, fillColor:color, fillOpacity:.4}}).addTo(grupoAlertas); });
  }
  if (selectedLayer) mostrarFicha(selectedLayer.feature);
  dibujarLeyenda();
}
async function leerAlertas() {
  if (!archivoAlertas) return;
  try {
    const d = await leer(archivoAlertas);
    if (!Array.isArray(d.alertas) || isNaN(new Date(d.leido))) throw new Error('formato');
    alertas = d;
  } catch { /* queda la lectura anterior, con su hora */ }
  dibujarAlertas();
}
function iniciarAlertas(c) { archivoAlertas = c.archivo; leerAlertas(); setInterval(leerAlertas, 10 * 60e3); }
function capaAlertas() { grupoAlertas = L.layerGroup(); setTimeout(dibujarAlertas); return grupoAlertas; }
document.getElementById('verAlertas').addEventListener('click', () => { mostrarVista('pronostico'); document.getElementById('alertas').scrollIntoView(); });
