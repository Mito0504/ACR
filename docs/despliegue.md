# Despliegue de arte.cr en Google Cloud Run

Mismo esquema que historia.cr:

| Pieza | Uso |
| --- | --- |
| Cloud Run | Servidor Next.js (`standalone`), servicio `acr`. |
| Cloud Storage | Bucket privado con versiones: ensayos, revisiones, importaciones del catálogo y mensajes. |
| Secret Manager | `ARTE_ADMIN_USERNAME`, `ARTE_ADMIN_PASSWORD`, `ARTE_SESSION_SECRET`. |
| Cloud Build | El activador de `main` usa Buildpacks. El despliegue directo con `gcloud run deploy --source` usa el `Dockerfile`. |

El servicio usa su propia cuenta de servicio (`acr-run@…`), sin claves JSON. En Cloud Run, sin `GCS_BUCKET_NAME` el contenedor no arranca (`scripts/arranque.mjs`). En ese caso el despliegue falla y sigue atendiendo la revisión anterior.

## 1. Requisitos

- `gcloud` con sesión iniciada (`gcloud auth login`) y un proyecto con facturación. Puede ser el mismo de historia.cr.
- Rol *Owner*, o los roles de administración de Cloud Run, Storage, IAM, Secret Manager y Cloud Build.

## 2. Simulación y despliegue

El activador de GitHub toma Node.js 22 de `project.toml`. Ejecuta `npm run gcp-build` para preparar Next.js en modo autónomo, sus archivos estáticos y el decodificador JPEG XL. Cloud Run inicia ese paquete con `scripts/serve.mjs`.

```bash
scripts/gcp/deploy-cloudrun.sh --project <proyecto> --region us-central1 --dry-run
scripts/gcp/deploy-cloudrun.sh --project <proyecto> --region us-central1 --site-url https://arte.cr
```

El script es idempotente y hace lo siguiente:

- activa las APIs;
- crea el bucket `<proyecto>-contenido`, privado y con versiones;
- crea la cuenta de servicio y le da permiso sobre el bucket;
- crea los secretos que falten, con una contraseña aleatoria;
- despliega el servicio;
- comprueba `/api/salud`.

Termina con la URL `https://acr-….run.app` para revisión.

Para obtener la contraseña del panel:

```bash
gcloud secrets versions access latest --secret ARTE_ADMIN_PASSWORD --project <proyecto>
```

## 3. Dominio arte.cr (NIC.cr)

1. **Verifique el dominio** en [Google Search Console](https://search.google.com/search-console) con la misma cuenta de Google que despliega. Search Console le da un registro TXT; créelo en NIC.cr (Administrar dominio → DNS).
2. **Mapee el dominio**:
   ```bash
   scripts/gcp/deploy-cloudrun.sh --project <proyecto> --site-url https://arte.cr --domain arte.cr
   ```
   Al final, el script imprime los registros que hay que crear. Normalmente son:
   - `arte.cr`: cuatro registros **A** (`216.239.32.21`, `216.239.34.21`, `216.239.36.21`, `216.239.38.21`) y cuatro **AAAA** (`2001:4860:4802:32::15`, `…34::15`, `…36::15`, `…38::15`).
   - `www.arte.cr`: un **CNAME** a `ghs.googlehosted.com.`
   
   Use siempre los valores que imprime el comando.
3. **Cree esos registros** en el panel de NIC.cr. Si los servidores de nombres del dominio no son los de NIC, créelos donde esté la zona.
4. Google emite el certificado HTTPS solo. Suele tardar entre 15 minutos y unas horas después de que el DNS se propaga. Compruébelo con:
   ```bash
   gcloud beta run domain-mappings describe --domain arte.cr --region us-central1
   ```

## 4. Contenido inicial

- **Ensayos.** El sitio arranca sin ensayos en producción. Escríbalos desde el panel editorial. Los ejemplos de `datos-demo/` son solo para desarrollo; para subirlos de todos modos, cópielos a `gs://<bucket>/articulos/`.
- **Catálogo.** La selección versionada aparece desde el primer despliegue. Las exportaciones de FileMaker o PINCEL se importan desde el catálogo del panel editorial.
