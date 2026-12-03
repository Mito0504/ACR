#!/usr/bin/env bash
# Despliegue de arte.cr en Cloud Run, con el contenido en un bucket privado de
# Cloud Storage y las credenciales del panel en Secret Manager (como historia.cr).
#
#   scripts/gcp/deploy-cloudrun.sh --project <proyecto> [--region us-central1] \
#     [--service acr] [--bucket <proyecto>-arte-cr] [--site-url https://arte.cr] \
#     [--domain arte.cr] [--tag revision] [--dry-run]
#
# Con --tag, la versión nueva se despliega sin tráfico en https://<tag>---<servicio>…run.app
# (la URL principal sigue sirviendo la revisión anterior hasta mover el tráfico).
#
# Es idempotente: crea solo lo que falta. Nunca borra ni sobrescribe contenido
# ni secretos existentes. Con --dry-run muestra los comandos sin ejecutarlos.
set -euo pipefail

PROJECT="" REGION="us-central1" SERVICE="acr" BUCKET="" SITE_URL="" DOMAIN="" TAG="" DRY=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --project) PROJECT="$2"; shift 2 ;;
    --region) REGION="$2"; shift 2 ;;
    --service) SERVICE="$2"; shift 2 ;;
    --bucket) BUCKET="$2"; shift 2 ;;
    --site-url) SITE_URL="$2"; shift 2 ;;
    --domain) DOMAIN="$2"; shift 2 ;;
    --tag) TAG="$2"; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    *) echo "Opción desconocida: $1" >&2; exit 2 ;;
  esac
done
[[ -n "$PROJECT" ]] || { echo "Falta --project" >&2; exit 2; }
BUCKET="${BUCKET:-${PROJECT}-contenido}"
SA="${SERVICE}-run@${PROJECT}.iam.gserviceaccount.com"

run() { if [[ $DRY == 1 ]]; then printf '+'; printf ' %q' "$@"; echo; else "$@"; fi; }
exists() { [[ $DRY == 1 ]] && return 1; "$@" >/dev/null 2>&1; }

echo "== Proyecto $PROJECT · región $REGION · servicio $SERVICE · bucket gs://$BUCKET"

echo "== 1. APIs"
run gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com storage.googleapis.com --project "$PROJECT"

echo "== 2. Bucket privado con control de versiones"
if ! exists gcloud storage buckets describe "gs://$BUCKET" --project "$PROJECT"; then
  run gcloud storage buckets create "gs://$BUCKET" --project "$PROJECT" --location "$REGION" \
    --uniform-bucket-level-access --public-access-prevention
fi
run gcloud storage buckets update "gs://$BUCKET" --versioning --project "$PROJECT"

echo "== 3. Cuenta de servicio del servicio (sin claves JSON)"
if ! exists gcloud iam service-accounts describe "$SA" --project "$PROJECT"; then
  run gcloud iam service-accounts create "${SERVICE}-run" --display-name "arte.cr (Cloud Run)" --project "$PROJECT"
fi
run gcloud storage buckets add-iam-policy-binding "gs://$BUCKET" --member "serviceAccount:$SA" \
  --role roles/storage.objectAdmin --project "$PROJECT" >/dev/null

echo "== 4. Secretos del panel (se crean solo si no existen; el valor nunca se imprime)"
for name in ARTE_ADMIN_USERNAME ARTE_ADMIN_PASSWORD ARTE_SESSION_SECRET; do
  if ! exists gcloud secrets describe "$name" --project "$PROJECT"; then
    case "$name" in
      ARTE_ADMIN_USERNAME) value="Mito0504" ;;
      *) value="$(head -c 32 /dev/urandom | base64 | tr -d '/+=\n' | head -c 40)" ;;
    esac
    if [[ $DRY == 1 ]]; then echo "+ gcloud secrets create $name (valor generado)"; else
      printf '%s' "$value" | gcloud secrets create "$name" --data-file=- --replication-policy automatic --project "$PROJECT" >/dev/null
    fi
  fi
  run gcloud secrets add-iam-policy-binding "$name" --member "serviceAccount:$SA" \
    --role roles/secretmanager.secretAccessor --project "$PROJECT" >/dev/null
done

echo "== 5. Compilación (Cloud Build) y despliegue"
TRAFFIC=()
[[ -n "$TAG" ]] && TRAFFIC=(--no-traffic --tag "$TAG")
ENV_VARS="GCS_BUCKET_NAME=$BUCKET"
[[ -n "$SITE_URL" ]] && ENV_VARS="$ENV_VARS,SITE_URL=$SITE_URL"
run gcloud run deploy "$SERVICE" --source . --project "$PROJECT" --region "$REGION" \
  --service-account "$SA" --allow-unauthenticated --memory 512Mi --cpu 1 --min-instances 0 --max-instances 4 \
  --set-env-vars "$ENV_VARS" \
  --set-secrets "ADMIN_USERNAME=ARTE_ADMIN_USERNAME:latest,ADMIN_PASSWORD=ARTE_ADMIN_PASSWORD:latest,SESSION_SECRET=ARTE_SESSION_SECRET:latest" \
  "${TRAFFIC[@]}"

if [[ $DRY == 1 ]]; then URL="https://$SERVICE-…run.app"
elif [[ -n "$TAG" ]]; then URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --project "$PROJECT" --format json | python3 -c 'import json,sys;t=sys.argv[1];print(next(x["url"] for x in json.load(sys.stdin)["status"]["traffic"] if x.get("tag")==t))' "$TAG")"
else URL="$(gcloud run services describe "$SERVICE" --region "$REGION" --project "$PROJECT" --format 'value(status.url)')"; fi
echo "== Servicio: $URL"
if [[ $DRY == 0 ]]; then curl -fsS "$URL/api/salud" && echo; fi

if [[ -n "$DOMAIN" ]]; then
  echo "== 6. Dominio $DOMAIN (requiere el dominio verificado en Search Console con esta cuenta)"
  for d in "$DOMAIN" "www.$DOMAIN"; do
    if ! exists gcloud beta run domain-mappings describe --domain "$d" --region "$REGION" --project "$PROJECT"; then
      run gcloud beta run domain-mappings create --service "$SERVICE" --domain "$d" --region "$REGION" --project "$PROJECT"
    fi
  done
  echo "== Registros DNS que hay que crear en NIC.cr:"
  for d in "$DOMAIN" "www.$DOMAIN"; do
    run gcloud beta run domain-mappings describe --domain "$d" --region "$REGION" --project "$PROJECT" \
      --format 'table(status.resourceRecords[].name,status.resourceRecords[].type,status.resourceRecords[].rrdata)'
  done
fi

echo "Contraseña del panel: gcloud secrets versions access latest --secret ARTE_ADMIN_PASSWORD --project $PROJECT"
