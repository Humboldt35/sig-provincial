// Símbolos de las capas de puntos. En capas.json se eligen con "icono". Dibujos propios, en un cuadro de 24 x 24.
// "fill" usa el blanco del símbolo; var(--color) es el color de la capa, para los calados.
const ICONOS = {
  bomberos: '<path d="M2.5 6.2h11M2.5 9h11M5 6.2V9M8 6.2V9M11 6.2V9" fill="none" stroke="#fff" stroke-width="1.3"/><path d="M1.5 10.5h13V8H19l3.5 4.2v5.3h-21z" fill="#fff"/><path d="M16.3 9.7h2l2 2.6h-4z" fill="var(--color)"/><g fill="#fff" stroke="var(--color)" stroke-width="1.4"><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></g>',
  hospital: '<path d="M6 4h4v6h4V4h4v16h-4v-6h-4v6H6z" fill="#fff"/>',
  puerto: '<g fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.5V20M8 10.5h8M4 13.5c.4 4 3.6 6.5 8 6.5s7.6-2.5 8-6.5"/></g>',
  crece: '<path d="M12 3.5 20 12h-5v8.5H9V12H4z" fill="#fff"/>',
  baja: '<path d="M12 20.5 4 12h5V3.5h6V12h5z" fill="#fff"/>',
  permanece: '<path d="M4 7h16v3.6H4zM4 13.4h16V17H4z" fill="#fff"/>'
};
const dibujoIcono = nombre => ICONOS[nombre] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[nombre]}</svg>` : '';
// Tamaño del círculo según el zoom. Los íconos con dibujo aparecen desde el zoom 8; las flechas de los ríos, siempre.
const TAMANOS = {6:12, 7:15, 8:20, 9:24, 10:28, 11:32};
function ajustarMarcas() {
  const z = Math.round(map.getZoom()), t = TAMANOS[Math.min(11, Math.max(6, z))], caja = map.getContainer();
  caja.style.setProperty('--marca', t + 'px'); caja.style.setProperty('--marca-rio', Math.max(16, t - 2) + 'px');
  caja.classList.toggle('sin-iconos', z < 8);
}
map.on('zoomend', ajustarMarcas); ajustarMarcas();
function marca(lugar, color, icono, clase = '', orden = 0) {
  return L.marker(lugar, {pane:'puntos', keyboard:false, zIndexOffset:orden, icon: L.divIcon({className:'ancla', iconSize:[0, 0], html:`<span class="marca-punto ${clase}" style="--color:${/^#[0-9a-f]{3,8}$/i.test(color) ? color : '#1f3464'}">${dibujoIcono(icono)}</span>`})});
}
