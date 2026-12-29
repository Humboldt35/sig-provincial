# SIG Provincial – Análisis Territorial y Gestión del Riesgo

Primera estructura del visor web para la Provincia de Buenos Aires.

## Qué incluye esta versión

- Interfaz inicial adaptable a escritorio y celular.
- Mapa base OpenStreetMap mediante Leaflet.
- Panel lateral con buscador de partidos.
- Selección de polígonos, resaltado y zoom automático.
- Estructura preparada para incorporar capas temáticas.

**Estado actual:** el GeoJSON atribuido a ARBA contiene 143 elementos: 135 partidos y 8 sectores insulares separados. Al cargarlo, el visor agrega cada sector insular a la geometría multipoligonal de su partido padre, y muestra 135 partidos en el mapa y la búsqueda.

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
El visor genera la clave canónica `partido_key` a partir del nombre normalizado y la usa para agrupar los sectores insulares. El campo original `municipio_id` se conserva, pero en esta versión está repetido entre partidos y sus islas, y también entre Chascomús y Lezama. Para unir indicadores del proyecto, usar `partido_key`; no usar `municipio_id` hasta verificarlo con la fuente oficial.

## Publicar en GitHub Pages

1. Crear un repositorio público llamado `sig-provincial`.
2. Subir el contenido de esta carpeta al nivel raíz del repositorio (no subir solamente el ZIP).
3. En GitHub, ingresar en **Settings → Pages**.
4. En **Build and deployment**, elegir **Deploy from a branch**.
5. Seleccionar la rama `main` y la carpeta `/ (root)`.
6. Guardar. GitHub informará la URL de publicación, normalmente:
   `https://humboldt35.github.io/sig-provincial/`

## Fuentes y atribución

- Límites de partidos: ARBA, Gobierno de la Provincia de Buenos Aires, catálogo Datos Abiertos PBA. Licencia informada: Creative Commons Atribución 4.0. Consultar metadatos y versión al descargar: https://catalogo.datos.gba.gob.ar/dataset/partidos
- Mapa base: © OpenStreetMap contributors. https://www.openstreetmap.org/copyright
- Biblioteca de mapas: Leaflet 1.9.4. https://leafletjs.com/

## Próximas etapas

1. Incorporar y validar el GeoJSON de los 135 partidos.
2. Normalizar identificadores y nombres de partidos.
3. Crear fichas territoriales.
4. Incorporar capas temáticas con sus metadatos, fuentes y fechas.
5. Definir una estrategia de actualización y control de calidad.

## Seguridad y alcance

No incorporar datos personales, información operativa restringida, ubicaciones sensibles ni registros internos no autorizados. GitHub Pages publica los archivos de forma accesible por Internet.
