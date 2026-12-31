// Imágenes del satélite GOES-19 publicadas por NOAA. Cada imagen trae su fecha y hora (UTC) al pie.
const NOAA = 'https://cdn.star.nesdis.noaa.gov/GOES19/ABI/SECTOR/ssa/';
const PRODUCTOS = [
  {nombre:'Color', carpeta:'GEOCOLOR', texto:'Color real de día e infrarrojo de noche.'},
  {nombre:'Topes nubosos', carpeta:'13', texto:'Infrarrojo. Los colores marcan las nubes más frías y altas, que suelen acompañar a las tormentas.'}
];
let producto = PRODUCTOS[0];
function mostrarSatelite() {
  const imagen = document.getElementById('satImagen'), texto = document.getElementById('satTexto'), url = NOAA + producto.carpeta + '/1800x1080.jpg';
  document.querySelectorAll('#productos button').forEach((b, i) => b.setAttribute('aria-pressed', String(PRODUCTOS[i] === producto)));
  imagen.alt = `Imagen satelital del sur de Sudamérica: ${producto.nombre.toLowerCase()}`;
  document.getElementById('satEnlace').href = url;
  texto.textContent = `${producto.texto} Satélite GOES-19, imagen de NOAA. La hora al pie es UTC: restale 3 para la hora argentina. Tocá la imagen para ampliarla.`;
  imagen.onerror = () => { texto.textContent = 'No se pudo cargar la imagen satelital. Consultala en el sitio del SMN.'; };
  imagen.src = url + '?t=' + Math.floor(Date.now() / 600e3); // cambia cada 10 minutos
}
PRODUCTOS.forEach(p => { const b = agregar(document.getElementById('productos'), 'button', p.nombre); b.type = 'button'; b.addEventListener('click', () => { producto = p; mostrarSatelite(); }); });
setInterval(() => { if (!document.getElementById('pronostico').hidden) mostrarSatelite(); }, 10 * 60e3);
