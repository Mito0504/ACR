# Archivo fotográfico

Cloud Storage guarda un máster privado por foto, identificado por el SHA-256 de sus bytes. Dos copias idénticas comparten el mismo máster. El archivo es independiente de los despliegues de Cloud Run.

Los JPEG compatibles se convierten a JPEG XL reversible. El importador verifica que el JPEG reconstruido coincide byte por byte con el recibido, incluidos sus metadatos. Para los demás archivos prueba Brotli y, si se proporciona el compresor en Rust, también Zstandard. Conserva la variante verificada de menor tamaño o el archivo intacto cuando el ahorro es pequeño. Los JPEG de más de 32 MiB o 32 megapíxeles también toman esa vía.

## Archivar un lote

La herramienta recorre subcarpetas y admite JPEG, PNG, TIFF, WebP, AVIF y GIF. Se ejecuta desde una máquina con Node.js 22.15 o posterior, las dependencias de ACR y `cjxl` y `djxl` (paquete `libjxl-tools` en Debian). Cloud Run incluye los decodificadores JPEG XL y Zstandard.

Use una identidad de Google Cloud con acceso a los objetos del bucket y configure sus credenciales predeterminadas. `GCS_BUCKET_NAME` es el mismo bucket privado que usa el servicio `acr`. Con `CONTENT_DIR` y sin `GCS_BUCKET_NAME` se puede ensayar en un directorio local.

```bash
GCS_BUCKET_NAME=<bucket> npm run --silent fotos:archivar -- /ruta/a/fotos > indice.ndjson
```

El índice contiene una línea por archivo con su ruta, SHA-256, URL de recuperación, dimensiones y tamaño original y archivado. Guárdelo con la exportación. La recuperación requiere una sesión editorial activa. Si algún archivo falla, el comando sale con error y ese archivo queda señalado en el índice. Al repetir el comando se reutilizan los másteres ya guardados. Use `--concurrencia 2` para procesar dos fotos a la vez si la máquina tiene memoria para ambas.

Para probar Zstandard, compile el compresor y páselo al importador. En una prueba de un TIFF, Zstandard redujo 12 863 102 bytes a 6 137 689 y conservó el SHA-256 al restaurar. Mida cada lote con los tamaños del índice.

```bash
cargo build --release --locked --manifest-path herramientas/compactar/Cargo.toml
GCS_BUCKET_NAME=<bucket> npm run --silent fotos:archivar -- /ruta/a/fotos \
  --compresor-rust herramientas/compactar/target/release/acr-compactar > indice.ndjson
```

## Vincular al catálogo

Seleccione las fotos cuyas vistas se pueden publicar con un CSV de vínculos. `archivo` es la ruta relativa a la carpeta del lote y `obra_id` es el identificador de la ficha. El importador acepta también `alt`, `credito`, `licencia`, `licencia_url` y `origen`. Las exportaciones antiguas con `publicar_original` se pueden seguir importando. La recuperación del máster siempre requiere autenticación editorial.

```csv
archivo,obra_id,credito,licencia
coleccion/obra-01.jpg,obra-01,Colección de PINCEL,
coleccion/obra-02.jpg,obra-02,Archivo de la institución,CC0
```

```bash
GCS_BUCKET_NAME=<bucket> npm run --silent fotos:archivar -- /ruta/a/fotos \
  --catalogo exportacion.csv --vinculos vinculos.csv \
  --salida catalogo-con-fotos.json > indice.ndjson
```

Si las fichas ya están en la selección incluida en ACR, se puede omitir `--catalogo`. Importe el JSON resultante desde el panel de catálogo. Si supera el límite de carga de 13 MB, impórtelo por partes, empezando por los registros de artistas.

La galería y las fichas tienen vistas WebP completas de hasta 560 píxeles por lado, con marca de agua. Para las fotos de mayor tamaño, el visor monta teselas con marca y solicita más detalle solo al ampliar. Genera las teselas en carpetas temporales por nivel y por prefijo de su identificador. Cada instancia de Cloud Run conserva como máximo 256 archivos o 12 MiB de teselas. Cloud Storage conserva el máster privado, la miniatura marcada y la vista marcada que alimenta el visor. El panel transmite el máster solicitado y elimina los temporales de reconstrucción al cerrarse la respuesta.
