# Revisión de arte.cr

## Compatibilidad con PINCEL

Se revisaron 50 páginas públicas de PINCEL, entre índices, búsquedas, fichas y páginas institucionales. Se incorporaron el índice por letra, los identificadores históricos en los filtros, los enlaces de Drupal a fichas y categorías identificadas, el botón para compartir, las páginas amigas y la vista previa de contacto. La tabla `data/pincel.json` registra 359 identificadores de artistas, 47 técnicas y variantes, 24 temáticas y los enlaces de obra verificados. El importador conserva el identificador de PINCEL cuando viene en la exportación. [PINCEL](http://www.artecostarica.cr/)

## Colecciones y derechos

Las diez fichas incorporadas recogen pinturas y piezas precolombinas. Cada una indica la institución o colección, la fuente de la identificación y la licencia de la reproducción. El retrato de José María Alfaro Zamora sigue la fecha de la ficha de la Asamblea Legislativa, que documenta la firma y el año 1878. [Museo Nacional](https://www.museocostarica.go.cr/nuestro-trabajo/colecciones/historia/obras-de-arte/) · [Museo Histórico Cultural Juan Santamaría](https://museojuansantamaria.go.cr/coleccion-de-obras-de-arte/) · [Museo del Jade](https://museodeljade.grupoins.com/audioguias/audioguiaespanol/) · [Teatro Nacional](https://www.teatronacional.go.cr/Galeria/coleccion-detalle/113/el-arte) · [Asamblea Legislativa](https://www.asamblea.go.cr/sd/Publicaciones_T_C/Pinacoteca%20Asamblea%20Legislativa.pdf#page=87)

El acceso histórico que publicó la UCR para el inventario general devolvió 503. La consulta de capturas de ese acceso en Wayback Machine tampoco devolvió una ficha. Se usaron las fichas institucionales accesibles y reproducciones con licencia comprobable. La galería señala las autorías anónimas y los perfiles cuyo retrato aún falta. [Referencia de la UCR al portal](https://accionsocial.ucr.ac.cr/node/29147) · [Gestión de colecciones estatales del MAC](https://www.mac.go.cr/es/servicios/gestion-de-colecciones-estatales)

## Pruebas de escritorio y móvil

| Prueba | Resultado |
| --- | --- |
| Portada, galería, índices, búsqueda, obra, ensayo, créditos y contacto | 13 rutas en Chromium a 320, 390, 768 y 1440 píxeles. Cada ruta conservó su encabezado y quedó dentro del ancho de pantalla. La portada mostró cinco obras. |
| Visor en escritorio y móvil | Teclado, foco al cerrar, pellizco y restablecimiento de zoom. La primera vista pidió solo el nivel inicial. La foto de prueba pasó de 16 teselas a 36 y 100 al solicitar detalle. |
| Ráfagas de teselas | Se corrigieron huecos al ampliar mediante una cola acotada y la reutilización de imágenes por nivel. El visor mostró todas las teselas visibles tras el cambio. |
| Contacto | La vista previa mostró los valores sin enviar una solicitud de guardado. |
| Edición | Se comprobó el inicio de sesión, la vista previa, la conservación de los cambios ante un error de validación, la publicación y la restauración de una ficha. También se probaron la subida de un retrato y una portada. |
| Rastreo | HTML con ficha y datos estructurados, direcciones canónicas, sitemap con páginas de colección y `llms.txt` con las rutas públicas. |

## Seguridad y almacenamiento

Las descargas de JPEG XL y Zstandard se compararon con el SHA-256 de los archivos originales. La vista anónima devolvió 404 incluso con un antiguo indicador de original público, en solicitudes GET y HEAD. Los enlaces públicos muestran copias WebP de hasta 560 píxeles con marca de agua. El visor usa teselas marcadas en carpetas temporales y el acceso a los másteres exige una sesión firmada.

La comprobación en Cloud Run detectó un fallo de fuentes en el sello. Se sustituyeron las letras rasterizadas por contornos de la tipografía del sitio y se verificó la marca en una compilación sin fuentes del sistema. Las vistas guardadas con el sello anterior pueden recibir el sello corregido al consultarse.

El panel usa cookies `HttpOnly`, `Secure` y `SameSite=Strict` para la sesión. El inicio de sesión y la descarga usan `no-store` y cabeceras de exclusión de índices. Se verificaron también las cabeceras contra incrustación en otros sitios. Los límites de intentos de acceso y contacto se aplican por instancia de Cloud Run.

El compresor en Rust redujo el TIFF de prueba de 12 863 102 a 6 137 689 bytes y se verificó la restauración exacta. En el emulador de Cloud Storage se comprobó la lectura de JSON compactado con gzip y el guardado simultáneo mediante precondiciones por generación. Las ocho pruebas automatizadas pasaron con las herramientas de JPEG XL instaladas. `npm audit --omit=dev` informó cero avisos para las dependencias de producción examinadas. La carga de los más de 20 000 másteres depende de la exportación y las imágenes de origen.
