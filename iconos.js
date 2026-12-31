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
const TAMANOS = {6:10, 7:12, 8:17, 9:20, 10:24, 11:28};
function ajustarMarcas() {
  const z = Math.round(map.getZoom()), t = TAMANOS[Math.min(11, Math.max(6, z))], caja = map.getContainer();
  caja.style.setProperty('--marca', t + 'px'); caja.style.setProperty('--marca-rio', Math.max(14, t - 1) + 'px');
  caja.classList.toggle('sin-iconos', z < 8);
}
map.on('zoomend', ajustarMarcas); ajustarMarcas();
// Con varias capas encendidas, los íconos que se pisan se corren apenas, hasta un ancho de ícono, para que se vean todos.
// El lugar real no cambia: al acercar el mapa, cada uno vuelve a su punto.
const marcas = new Set();
let separacion = 0;
function separarMarcas() {
  const z = map.getZoom(), t = parseFloat(map.getContainer().style.getPropertyValue('--marca')), tope = t, celda = t;
  const lista = [...marcas].map((m, i) => { const p = map.project(m.getLatLng(), z); return {m, x0:p.x, y0:p.y, x:p.x, y:p.y, i}; });
  for (let vuelta = 0; z >= 8 && vuelta < 14; vuelta++) {
    const grilla = new Map(); let choques = 0;
    lista.forEach(a => { const k = Math.floor(a.x / celda) + ',' + Math.floor(a.y / celda); grilla.has(k) ? grilla.get(k).push(a) : grilla.set(k, [a]); });
    lista.forEach(a => {
      const cx = Math.floor(a.x / celda), cy = Math.floor(a.y / celda);
      for (let u = cx - 1; u <= cx + 1; u++) for (let v = cy - 1; v <= cy + 1; v++) (grilla.get(u + ',' + v) || []).forEach(b => {
        if (b.i <= a.i) return;
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= t) return;
        if (d < 0.5) { const g = (a.i * 2.4 + b.i) % 6.283; dx = Math.cos(g); dy = Math.sin(g); d = 1; } // mismo lugar: dirección fija
        const e = (t - d) / 2 / d; a.x -= dx * e; a.y -= dy * e; b.x += dx * e; b.y += dy * e; choques++;
      });
    });
    lista.forEach(a => { const dx = a.x - a.x0, dy = a.y - a.y0, d = Math.hypot(dx, dy); if (d > tope) { a.x = a.x0 + dx * tope / d; a.y = a.y0 + dy * tope / d; } });
    if (!choques) break;
  }
  lista.forEach(a => { const s = a.m.getElement()?.firstChild; if (s) { s.style.left = (a.x - a.x0).toFixed(1) + 'px'; s.style.top = (a.y - a.y0).toFixed(1) + 'px'; } });
}
const pedirSeparacion = () => { clearTimeout(separacion); separacion = setTimeout(separarMarcas, 30); };
map.on('zoomend', pedirSeparacion);
function marca(lugar, color, icono, clase = '', orden = 0) {
  const m = L.marker(lugar, {pane:'puntos', keyboard:false, zIndexOffset:orden, icon: L.divIcon({className:'ancla', iconSize:[0, 0], html:`<span class="marca-punto ${clase}" style="--color:${/^#[0-9a-f]{3,8}$/i.test(color) ? color : '#1f3464'}">${dibujoIcono(icono)}</span>`})});
  m.on('add', () => { marcas.add(m); pedirSeparacion(); }).on('remove', () => { marcas.delete(m); pedirSeparacion(); });
  return m;
}
