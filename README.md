# arte.cr

Pinacoteca digital y revista del arte costarricense. Es un rediseño de [PINCEL](http://www.artecostarica.cr) (Pinacoteca Costarricense Electrónica) y sitio hermano de [historia.cr](https://historia.cr): comparte con este su arquitectura (Next.js en Cloud Run, contenido en Cloud Storage, panel exclusivo del administrador), su tipografía editorial y su sistema de movimiento, con una identidad visual propia.

© Emiliano Céspedes-Pol. Textos bajo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.es); cada imagen conserva el crédito y la licencia de su ficha.

## Qué incluye

**Funciones de PINCEL**. Se reconocen las variantes `/index.php/…`, los parámetros de búsqueda históricos y los enlaces identificados a fichas del catálogo disponible.

| Sección | Dirección |
| --- | --- |
| Galería de retratos, índice A–Z y artistas extranjeros | `/artistas`, `/artistas/{letra}` |
| Perfil y obras de un artista, paginadas | `/artistas/{artista}` |
| Ficha de obra: autor, título, técnica y soporte, año, medidas, temática, otros datos, palabras clave, visor con zoom | `/artistas/{artista}/{obra}` |
| Obras por título | `/obras-por-titulo?titulo=` |
| Obras por año (cronología por décadas) | `/obras-por-anio?desde=&hasta=&orden=` |
| Palabras clave | `/palabras-clave`, `/palabras-clave/{palabra}` |
| Técnicas (árbol de dos niveles) | `/tecnicas`, `/tecnicas/{familia}/{variante}` |
| Temáticas | `/tematicas`, `/tematicas/{tematica}` |
| Búsqueda avanzada (artista, técnica, temática, palabras clave, años, título y texto libre) | `/busqueda-avanzada` |
| Acerca de, créditos, contacto con vista previa y enlaces de interés | `/acerca-de-pincel`, `/creditos`, `/contacto` |

**Nuevo en arte.cr:**

- **Revista** (`/revista`): ensayos sobre obras y artistas, como los artículos de historia.cr. Cada ensayo se vincula a obras y artistas del catálogo. Aparece en sus fichas, muestra una ficha técnica lateral e inserta fichas de obra en el texto con `{{obra:identificador}}`.
- **Recorridos** (`/recorridos`): selecciones comentadas de obras.
- **Panel editorial** (acceso directo del editor). Edita fichas de obras y artistas, categorías, portada, navegación y páginas informativas. Incluye vista previa, historial, restauración y edición desde la ficha para quien haya iniciado sesión. También administra ensayos, importaciones y mensajes.
- **Importador del catálogo** desde FileMaker o PINCEL (CSV o JSON), con revisión previa y respaldo automático.
- Modo claro y **modo galería** (oscuro), obra al azar, mapa del sitio.

## Diseño

- **Paleta «Taller»**: lienzo crudo `#f7f3ec`, negro humo `#1f1a15`, verde veronés `#1d5c55` (enlaces y acciones) y siena tostada `#b4532a` (rótulos y años). Firma visual: un filete de cinco pigmentos (`Paleta`), en lugar del filete tricolor de historia.cr.
- **Tipografía**: Instrument Serif para titulares y Source Serif 4 para la lectura larga (las de historia.cr), con DM Sans para la interfaz.
- **Gramática de pinacoteca**: las obras se muestran en un *paspartú* y sus datos en una *cartela* o ficha técnica.
- **Movimiento y desplazamiento**: es el mismo sistema que historia.cr (`src/components/Motion.tsx`, `src/app/globals.css`):
  - titulares que emergen y entradas escalonadas;
  - bloques que aparecen al desplazarse (`data-reveal`);
  - la cabecera gana sombra al bajar;
  - la imagen principal deriva al salir de la pantalla;
  - las citas se llenan de tinta mientras se leen;
  - barra de progreso de lectura e índice lateral que sigue la sección activa;
  - transición compartida entre la miniatura y la imagen principal de la obra;
  - botón para volver arriba.
  
  Propio de arte.cr: el paspartú se abre al entrar en pantalla y las barras de décadas crecen al cargar. Todo se desactiva con «reducir movimiento» y al imprimir.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # ADMIN_USERNAME y ADMIN_PASSWORD para el panel
npm run demo:cargar          # opcional: ensayos de ejemplo en content/ (solo desarrollo)
npm run dev                  # http://localhost:3000
npm test                     # pruebas del importador
npm run build && npm start   # producción
```

Sin `GCS_BUCKET_NAME`, el contenido editable (ensayos, revisiones, importaciones y mensajes) vive en `content/`, que git ignora. En producción vive en un bucket privado de Cloud Storage. El acceso pasa siempre por `src/lib/storage.ts`.

## Catálogo

`data/catalogo.json` contiene la selección documentada inicial. `data/museos-cr.json` añade obras con referencias institucionales y licencias de reproducción. Las importaciones se guardan en el bucket (`catalogo/catalogo.json`) y se combinan con esa selección. Los identificadores importados reemplazan a los de la base. Para revisar o convertir una exportación sin publicarla, ejecute:

```bash
npm run catalogo:revisar -- exportacion.csv
npm run catalogo:importar -- exportacion.csv salida.json
```

Para publicarla, súbala en el catálogo del panel editorial: primero se revisa y después se aplica. Las columnas reconocidas están en `src/lib/catalog-import.ts`.

Las imágenes de PINCEL llevan marca de agua y derechos de autor. Incorpórelas solo con permiso y consigne el crédito y la licencia en cada ficha.

Para lotes de originales de alta resolución, consulte el [archivo fotográfico](docs/archivo-fotografico.md). Conserva los originales recuperables en Cloud Storage y genera las vistas ligeras del catálogo.

La [revisión de arte.cr](docs/revision.md) documenta las fuentes del catálogo, la compatibilidad con PINCEL y las pruebas del visor y del panel.

## Despliegue

Ver [`docs/despliegue.md`](docs/despliegue.md): Cloud Run, bucket, secretos y dominio `arte.cr` en NIC.cr.
