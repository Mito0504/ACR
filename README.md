# arte.cr

Pinacoteca digital y revista del arte costarricense. El catálogo se consulta por artista, título, año, técnica, tema y palabras clave. Las fichas enlazan a perfiles, exposiciones, artículos y fuentes. El sitio incluye una cronología por décadas, un visor de imágenes con zoom y un panel editorial.

## Desarrollo

Requiere Node.js 22.13 o posterior.

```sh
npm ci
npm run dev
npm run check
npm run build
```

El servidor local escucha en `http://127.0.0.1:4173`. Para activar el panel autónomo, define una contraseña aleatoria de al menos 24 caracteres en `EDITORIAL_PASSWORD` en una copia de `.env.example` llamada `.env`. Si lo sirves detrás de un proxy HTTPS, fija `EDITORIAL_ORIGIN` con el origen público completo. SQLite conserva los artículos locales en `.local/editorial.sqlite` o en la ruta que indique `EDITORIAL_DB`.

## Panel editorial

En `/editorial`, crea un artículo, vincúlalo a una obra o artista y edita el texto en Markdown. Puedes guardar un borrador, previsualizarlo y publicarlo cuando esté listo. Las referencias usan una línea por fuente con el formato `Título | https://...`. El historial permite cargar una versión anterior y guardarla de nuevo. El enlace permanente se mantiene al editar.

El despliegue de Sites usa el inicio de sesión de ChatGPT y la variable de entorno `EDITORIAL_EMAIL` para autorizar la cuenta editora. `SITES_ORIGIN` debe contener el origen principal del sitio. El Worker usa la base D1 `DB` y las migraciones versionadas de `drizzle/`. El sitio y el entorno local tienen bases de datos independientes.

## Catálogo y procedencia

`data/catalog.json` incluye una selección inicial documentada. Las fichas citan al Teatro Nacional de Costa Rica, al Museo Nacional, al Repositorio Digital del CIICLA, a Wikimedia Commons y a otras fuentes según la pieza. Los archivos de `public/media/` usan las licencias consignadas en las fichas de origen. Las imágenes de terceros con licencia Creative Commons conservan la atribución, el enlace a la licencia y la indicación de los ajustes de formato o encuadre.

La migración integral de Pincel requiere una exportación de sus registros y las referencias de imágenes que puedan incorporarse al nuevo sitio. El importador admite JSON en el mismo formato de `data/catalog.json`, con cualquiera de las listas `artists`, `works` y `exhibitions`. Los identificadores son permanentes. Cada obra incluye sus fuentes y puede asociar a uno o varios artistas. Las imágenes pueden ser archivos locales en `public/media/` o URLs HTTPS, con texto alternativo, crédito y licencia. Si una imagen aún no está disponible, puede omitirse la propiedad `image`.

```sh
npm run catalogo:importar -- exportacion.json --revisar
npm run catalogo:importar -- exportacion.json
```

La revisión detecta identificadores duplicados, asociaciones sin ficha y archivos de imagen faltantes. La importación agrega las fichas al catálogo versionado. Ejecuta `npm run check` y vuelve a compilar y desplegar para publicar las nuevas fichas. Los artículos que se guardan desde el panel viven en la base editorial y aparecen al guardar o publicar desde el sitio.

## Despliegue

`npm run build` genera `dist/server/index.js`, el módulo Worker para Sites. El artefacto también contiene el manifiesto y las migraciones. La rama `main` de ACR conserva el código fuente.
