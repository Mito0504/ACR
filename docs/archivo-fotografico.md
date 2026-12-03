# Archivo fotográfico

Cloud Storage guarda un máster privado por foto, identificado por el SHA-256 de sus bytes. Dos copias idénticas comparten el mismo máster. El archivo es independiente de los despliegues de Cloud Run.

Los JPEG compatibles se convierten a JPEG XL reversible. El importador verifica que el JPEG reconstruido coincide byte por byte con el recibido, incluidos sus metadatos. Para los demás archivos prueba Brotli y conserva el original intacto si comprimirlo aporta poco ahorro. Los JPEG de más de 32 MiB o 32 megapíxeles también toman esa vía. El ahorro se mide sobre los archivos de cada lote.

## Archivar un lote

La herramienta recorre subcarpetas y admite JPEG, PNG, TIFF, WebP, AVIF y GIF. Se ejecuta desde una máquina con Node.js 22 o posterior, las dependencias de ACR y `cjxl` y `djxl` (paquete `libjxl-tools` en Debian). Cloud Run incluye el decodificador en su imagen.

Use una identidad de Google Cloud con acceso a los objetos del bucket y configure sus credenciales predeterminadas. `GCS_BUCKET_NAME` es el mismo bucket privado que usa el servicio `acr`. Con `CONTENT_DIR` y sin `GCS_BUCKET_NAME` se puede ensayar en un directorio local.

```bash
GCS_BUCKET_NAME=<bucket> npm run --silent fotos:archivar -- /ruta/a/fotos > indice.ndjson
```

El índice contiene una línea por archivo con su ruta, SHA-256, URL de recuperación, dimensiones y tamaño original y archivado. Guárdelo con la exportación. Las URL de originales privados requieren entrar al panel `/Mito0504`. Si algún archivo falla, el comando sale con error y ese archivo queda señalado en el índice. Al repetir el comando se reutilizan los másteres ya guardados. Use `--concurrencia 2` para procesar dos fotos a la vez si la máquina tiene memoria para ambas.

## Vincular al catálogo

Seleccione las fotos que se pueden publicar con un CSV de vínculos. `archivo` es la ruta relativa a la carpeta del lote y `obra_id` es el identificador de la ficha. El importador acepta también las columnas `alt`, `credito`, `licencia`, `licencia_url` y `origen`. Con `publicar_original` en `1`, cualquier visitante puede recuperar el archivo exacto con sus metadatos. Con `0` o vacío, se publican solo las vistas WebP.

```csv
archivo,obra_id,publicar_original,credito,licencia
coleccion/obra-01.jpg,obra-01,0,Colección de PINCEL,
coleccion/obra-02.jpg,obra-02,1,Archivo de la institución,CC0
```

```bash
GCS_BUCKET_NAME=<bucket> npm run --silent fotos:archivar -- /ruta/a/fotos \
  --catalogo exportacion.csv --vinculos vinculos.csv \
  --salida catalogo-con-fotos.json > indice.ndjson
```

Si las fichas ya están en la selección incluida en ACR, se puede omitir `--catalogo`. Importe el JSON resultante desde el panel de catálogo. Si supera el límite de carga de 13 MB, impórtelo por partes, empezando por los registros de artistas.

La galería usa miniaturas WebP de hasta 640 píxeles y la ficha una vista WebP de hasta 2048. El visor solicita el original autorizado al ampliar. Si el navegador requiere una descarga, como con TIFF, el visor ofrece el archivo original junto a la vista WebP. Los originales se recuperan por separado. Cloud Run transmite el archivo solicitado y elimina los temporales de reconstrucción al cerrarse la respuesta.
