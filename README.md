# SIG Provincial – Análisis Territorial y Gestión del Riesgo

Primera estructura del visor web para la Provincia de Buenos Aires.

## Qué incluye esta versión

- Interfaz inicial adaptable a escritorio y celular.
- Mapas de fondo a elección (Argenmap, satélite, OpenStreetMap), mediante Leaflet.
- Panel lateral con buscador de partidos.
- Selección de polígonos, resaltado y zoom automático.
- Estructura preparada para incorporar capas temáticas.

**Estado actual:** el visor publica 135 partidos en `partidos.geojson`, con las islas ya unidas a su partido. No reemplazarlo directamente por la descarga de ARBA (143 elementos): primero hay que unir las islas, agregar `codigo_indec` y simplificar.

## Actualizar la cartografía

1. Abrir el catálogo oficial de Datos Abiertos de la Provincia:  
   https://catalogo.datos.gba.gob.ar/dataset/partidos
2. Descargar el recurso ZIP denominado **“Límites de los partidos”** (ARBA). Verificar que sea la versión más reciente.
3. Descomprimir el ZIP en la computadora.
4. Dentro del contenido, localizar el archivo `.geojson`.
5. Renombrarlo exactamente `partidos.geojson`.
6. Reemplazar `partidos.geojson` en la raíz del repositorio por el archivo descargado.
7. Subir los cambios al repositorio de GitHub.

El visor intenta leer `partidos.geojson` automáticamente. Los nombres de los campos de atributos pueden variar; el código contempla varios nombres habituales, pero habrá que comprobarlos al recibir el archivo oficial.
Para cruzar indicadores usar `codigo_indec` (texto de 5 dígitos; Chascomús 06218 y Lezama 06466). No usar `municipio_id`, que repite 6217 en ambos.

## Publicar en GitHub Pages

1. Crear un repositorio público llamado `sig-provincial`.
2. Subir el contenido de esta carpeta al nivel raíz del repositorio (no subir solamente el ZIP).
3. En GitHub, ingresar en **Settings → Pages**.
4. En **Build and deployment**, elegir **Deploy from a branch**.
5. Seleccionar la rama `main` y la carpeta `/ (root)`.
6. Guardar. GitHub informará la URL de publicación, normalmente:
   `https://humboldt35.github.io/sig-provincial/`

## Agregar o actualizar capas

La forma más simple es abrir `agregar.html` en el sitio publicado (`https://humboldt35.github.io/sig-provincial/agregar.html`). Lee un GeoJSON o un shapefile en ZIP, muestra la vista previa y genera los dos archivos que hay que subir: la capa, a `capas/`, y `capas.json`, a la raíz. No requiere editar código.

Detalle del formato, para editarlo a mano:

Las capas se definen en `capas.json`. Cada una lleva `fuente`, `fecha`, `descargado` y `url`, que alimentan la vista **Metodología**.

- `"tipo": "coropleta"`: colorea los partidos con el campo `indicador` de `indicadores.json` (valores por `codigo_indec`). `cortes` define los rangos y `colores` lleva un color más que `cortes`. Se muestra una por vez.
- `"tipo": "poligono"` y `"tipo": "punto"`: archivos GeoJSON de la carpeta `capas/`.
  Los polígonos y líneas pueden llevar `campo` y `colores` para pintar por categoría, por ejemplo `"campo": "peligro", "colores": {"Alta": "#be1717", "Media": "#e0746c"}`, y `grosor` para el ancho de línea.
  Los puntos pueden llevar `"icono"`: `bomberos`, `hospital`, `puerto`, `atencion`, `vacunas`, `inicial`, `primaria`, `secundaria` y otros. Los dibujos están en `iconos.js`; ahí se agregan más. Los de Salud y Educación son de [Maki](https://github.com/mapbox/maki) y [Temaki](https://github.com/rapideditor/temaki) (CC0). Con más de 350 puntos en pantalla, la capa se ve como puntos chicos hasta acercar el mapa. Sin ícono se ve un círculo de color. Desde el zoom 8, los que se pisan se corren hasta un ancho de ícono; el dato no cambia de lugar.
  Los archivos van en GeoJSON, coordenadas WGS 84 (EPSG:4326), simplificados y sin datos personales ni información reservada.
- `"tipo": "wms"`: capa de un GeoServer u otro servicio WMS con `https`. Lleva `servicio` (dirección) y `capa` (nombre). GitHub Pages no puede alojar GeoServer: necesita un servidor propio.
- `nota`: aclaración que se ve con el botón **i** de la capa y en la vista **Metodología**.
- `"archivo": null`: la capa figura como "en preparación".

## Salud y Educación

- **Salud** (`capas/salud_*.geojson` y `capas/hospitales.geojson`): establecimientos públicos 2025 del Ministerio de Salud, en Datos Abiertos PBA (CC BY 4.0). No están las unidades móviles ni los servicios de traslado, porque no tienen lugar fijo.
- **Educación** (`capas/edu_*.geojson`): WFS del Mapa Escolar, `https://mapaescolar.abc.gob.ar/me/wfs`. El mismo organismo publica sus establecimientos en Datos Abiertos PBA con licencia CC BY 4.0. Se unen las capas estatales y privadas, y no se copian teléfonos ni correos. La capa `nivel_superior_gestion_estatal` trae todos los niveles: hay que filtrar por `nivel = Nivel Superior`.
- Son copias: no se actualizan solas.

## Reemplazar la capa de zonas de Defensa Civil

1. En QGIS, disolver los polígonos por zona (**Vectorial → Herramientas de geoproceso → Disolver**) para que haya uno por zona.
2. Dejar un campo `zona_dc` con el número de zona, de `I` a `XII` (también acepta 1 a 12).
3. **Exportar → Guardar objetos como**: formato GeoJSON, nombre `zonas_dc.geojson`, SRC **EPSG:4326**, `COORDINATE_PRECISION` 5.
4. Subir el archivo a la raíz del repositorio con ese mismo nombre. El color, el límite y el número salen del archivo.

Si los polígonos vienen de OpenStreetMap, su licencia (ODbL) exige el crédito «© colaboradores de OpenStreetMap» en la vista **Metodología**.

El contorno gris de cada partido sale de `partidos.geojson`, y los nombres, de `nombres_partidos.json`.

## Agregar un mapa de fondo

Los mapas de fondo están en `fondos.json`; el primero es el que se ve al abrir. Cada uno lleva `nombre`, `credito` y `capas` (una o más direcciones de teselas XYZ con `https`; si el servicio es TMS, se usa `{-y}`). Son opcionales `zoomMaximo` (el de la primera dirección) y `limites`, el color de los contornos de partidos sobre fondos oscuros.

```json
{"nombre": "Nombre visible", "capas": ["https://servidor/{z}/{x}/{y}.png"], "credito": "Organismo"}
```

Antes de sumar uno, revisar que sus condiciones de uso permitan mostrarlo en un sitio público.

## Alertas del SMN

`.github/workflows/alertas-smn.yml` lee cada media hora el canal de alertas del SMN con `scripts/alertas_smn.py` y guarda el resultado en la rama `alertas-smn`, que contiene un solo archivo y se reemplaza en cada lectura. No modifica `main`.

- Empieza a funcionar cuando el archivo está en `main`. Para la primera lectura: **Actions → Alertas del SMN → Run workflow**.
- Si la subida falla por permisos: **Settings → Actions → General → Workflow permissions → Read and write permissions**.
- GitHub puede demorar las lecturas, y las suspende tras 60 días sin actividad en el repositorio. Con más de 3 horas sin lectura, el visor avisa que puede faltar información.
- Si el canal falla o viene vacío, el visor lo dice y no informa "sin alertas".
- El manejo de las fallas del canal se basa en lo documentado por el [Observatorio Necochea](https://github.com/observatorio-necochea/mapa) (licencia MIT).

## Imágenes de satélite y radar

El recuadro **Satélite** (`satelite.js`) muestra imágenes del GOES-19 que publica [NOAA](https://www.star.nesdis.noaa.gov/GOES/sector.php?sat=G19&sector=ssa) y se renuevan cada 10 minutos. Las de radar y satélite del SMN no se pueden incrustar: su servicio de datos pide una clave, que hay que solicitarle. Con una autorización del SMN se agregan en el mismo lugar. Mientras tanto, los botones abren su sitio.

## Alturas de ríos

La misma tarea lee con `scripts/alturas_rios.py` las últimas alturas que publica el INA y guarda `alturas_rios.json` en la rama `alertas-smn`. Incluye las escalas de Prefectura Naval de los ríos Paraná, Uruguay, Paraguay, Delta y Río de la Plata, y los sensores ubicados en la provincia. Si una de las dos fuentes falla, queda su lectura anterior y la tarea figura con error en **Actions**.

- Si GitHub demora la tarea y el archivo tiene más de 40 minutos, el visor pide las alturas directo al INA. Con las alertas del SMN no se puede: su canal no admite lecturas desde otra página.
- El color compara la altura con los niveles de alerta y evacuación de cada escala. Con más de 48 horas sin medir, la estación se muestra sin dato reciente.
- El INA no indica una licencia para el servicio. Conviene pedirle confirmación: alerta@ina.gob.ar.

## Fuentes y atribución

- Límites de partidos: ARBA, Gobierno de la Provincia de Buenos Aires, catálogo Datos Abiertos PBA. Licencia informada: Creative Commons Atribución 4.0. Consultar metadatos y versión al descargar: https://catalogo.datos.gba.gob.ar/dataset/partidos
- Mapas de fondo: Argenmap, Instituto Geográfico Nacional (https://www.ign.gob.ar); EOxCloudless 2025, de EOX, con datos de Copernicus Sentinel-2 (https://cloudless.eox.at, CC BY-NC-SA 4.0, uso no comercial); y © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
- Biblioteca de mapas: Leaflet 1.9.4. https://leafletjs.com/
- Lectura de shapefiles: shpjs 6.1.0 (`vendor/`). https://github.com/calvinmetcalf/shapefile-js

## Próximas etapas

1. Incorporar y validar el GeoJSON de los 135 partidos.
2. Normalizar identificadores y nombres de partidos.
3. Crear fichas territoriales.
4. Incorporar capas temáticas con sus metadatos, fuentes y fechas.
5. Definir una estrategia de actualización y control de calidad.

## Seguridad y alcance

No incorporar datos personales, información operativa restringida, ubicaciones sensibles ni registros internos no autorizados. GitHub Pages publica los archivos de forma accesible por Internet.

## Cambios en la cartografía publicada

`partidos.geojson` es una versión simplificada (mapshaper, tolerancia de 30 m) para visualización, con las islas ya unidas a su partido y el campo `codigo_indec`. Se corrigieron las superposiciones y huecos que ARBA trae entre partidos vecinos, y `zonas_dc.geojson` sale de esos mismos contornos. No usar para mediciones ni análisis espacial: el original de ARBA está en `datos_originales/`.
