// Arranque en producción: en Cloud Run (K_SERVICE) exige el bucket, para no
// servir un sitio sin artículos ni perder lo que se guarde en el disco
// efímero del contenedor. Si falta, el despliegue falla y sigue la revisión anterior.
if (process.env.K_SERVICE && !process.env.GCS_BUCKET_NAME && process.env.ARTE_PERMITIR_SIN_BUCKET !== "1") {
  console.error("arte.cr: falta GCS_BUCKET_NAME en Cloud Run; no se inicia el servidor.");
  process.exit(1);
}
await import("./server.js");
