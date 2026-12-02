# Shop the Look

Conjuntos completos que se compran prenda a prenda o de una vez, con probador
virtual. Vive en `/shop-the-look` (portada) y `/shop-the-look/<look>` (una
página por look), y se administra en `/admin/looks`.

## De dónde salen los looks

No hay ninguna combinación inventada. La extracción de los catálogos PDF
registró qué referencias lleva la modelo en cada foto (`look_with`). Un look
es una página del catálogo en la que aparecen dos o más referencias de la
misma colección: **58 looks**, todos resueltos contra productos existentes.

| Estado | Looks | Por qué |
| --- | --- | --- |
| Publicados | 31 (MAK@RENA 19, MORELLY 12) | foto retocada y verificada (`limpia`) |
| Preparados | 3 | foto retocada con encuadre corregido a mano (`ajustada`): revisar y activar desde el panel |
| Preparados | 24 | sólo existe la foto del catálogo con el precio impreso (`catalogo`) |

Tres de los publicados (`vania-praga`, `dubai-violeta`, `paula-violeta`)
llevan una prenda que el catálogo marca con tallas en conflicto. La tienda la
muestra con su precio y un enlace de consulta por WhatsApp, y «Añadir el
conjunto» añade sólo las prendas con tallas confirmadas, avisándolo.

## Datos

`data/looks.json` guarda, por look: `id` y `slug` estables, `nombre`
comercial, colección, página del catálogo, foto, estado de la foto, la lista
ordenada de **identificadores** de producto, `activo`, `destacado` y `orden`.
Precio, tallas, referencia y fotos se leen siempre del catálogo: un cambio de
precio en el catálogo llega solo a los looks. El total del conjunto se calcula
con esos precios.

- `node scripts/generar-looks.mjs` crea el archivo desde el catálogo.
- `npm run looks:fusionar` añade looks nuevos (por ejemplo, tras retocar fotos
  o añadir páginas) y conserva todo lo editado en el panel.
- `npm run check:data` valida que cada prenda exista, que ningún look mezcle
  colecciones, que la foto sea de una de sus prendas y que las direcciones no
  se repitan.

## Panel `/admin/looks`

Protegido con la misma contraseña que `/admin`. Permite crear looks, darles
nombre, elegir prendas del catálogo (sólo de la misma colección, entre 2 y 6),
ordenarlas, elegir la fotografía editorial entre las fotos del catálogo de
esas prendas, ordenar los looks, publicarlos o no y destacarlos. El servidor
vuelve a validar todo antes de guardar.

- La dirección de un look no cambia al renombrarlo, para no romper enlaces.
- El orden de las prendas es el de la ficha y el de la prueba prenda por
  prenda: de dentro hacia fuera (body o blusa, luego pantalón o falda,
  chaqueta al final).
- Guardar escribe `data/looks.json` cuando el disco lo permite. En Vercel no
  lo permite: el panel descarga el archivo para subirlo al repositorio (ver
  `docs/DESPLIEGUE.md`).

## Carrito y WhatsApp

Es el carrito de siempre. «Añadir el conjunto» exige talla en cada prenda y
añade una línea por prenda con su referencia, talla, cantidad y precio del
catálogo. Cada línea recuerda de qué look viene; el mensaje de WhatsApp lo
indica al final de la línea:

```
*MAK@RENA CURVY*
1. BL 008 SAHARA | Talla 16 | 1 x $100.000 = $100.000 | Look: SAHARA + VALENTINA
2. SH 035 VALENTINA | Talla 16 | 2 x $100.000 = $200.000 | Look: SAHARA + VALENTINA
Subtotal MAK@RENA: $300.000

*TOTAL: $300.000* (precios del catálogo, sin envío)
```

## Probador del look

Reutiliza la infraestructura del probador de prenda: la misma ruta
`/api/tryon`, la misma validación de la foto, el mismo turno por visitante, la
misma comprobación de saldo, el mismo origen de imágenes y el mismo filtro que
impide enviar direcciones locales a FASHN. No hay una segunda integración.

### La decisión técnica

Try-On Max, el modelo contratado, recibe **una** imagen de producto por
generación. Por eso hay dos modos, y el código usa el primero por defecto:

1. **`look`** — una generación con la fotografía editorial del look como
   imagen de producto. En esas fotos la modelo ya lleva el conjunto completo,
   y se acompaña de una indicación para aplicar todas las prendas. Un crédito.
2. **`prenda`** — una generación por prenda; cada paso parte del resultado
   del anterior. El servidor obtiene ese resultado preguntando a FASHN por la
   predicción previa: el navegador nunca indica qué imagen se envía. Cada paso
   lleva una indicación del tipo de prenda (blusa, pantalón, falda…), tomada de
   la categoría verificada del catálogo. Un crédito por prenda.

Si el resultado del modo `look` no muestra el conjunto completo, o la
generación falla por un motivo que no sea de configuración, la clienta puede
pasar al modo `prenda` con un botón. **Nada se genera solo**: cada generación
empieza cuando ella pulsa.

Cuando hagas la primera prueba real decidirás con datos. Si el modo `look`
no da buenos resultados con estas fotos, cambia `FASHN_LOOK_MODO=prenda` en el
entorno y el probador empieza directamente prenda por prenda, sin tocar
código.

### Privacidad

- La fotografía de la clienta vive en la memoria de la pestaña mientras
  navega entre looks. No se escribe en `localStorage`, cookies ni en el
  servidor. Se descarta al cerrar la pestaña o con «Olvidar mi foto».
- Para cada prueba se reenvía al servidor, que la valida y la manda a FASHN en
  base64 sin guardarla. En los registros sólo constan el identificador de la
  predicción, el look y el tamaño de lo enviado.
- El consentimiento se pide explícitamente y cubre las pruebas de esa sesión;
  cambiar de foto exige consentir de nuevo.

## Pruebas

| Archivo | Qué comprueba | Servidor |
| --- | --- | --- |
| `tests/looks.spec.ts` | 31 publicados y 27 preparados; prendas existentes y de una sola colección; foto, orden, precios y total de los 31 looks; 404 de preparados; sitemap; tallas; prenda sola; conjunto con cantidades; mensaje de WhatsApp exacto; prenda por confirmar; foto sin recorte; sin desborde; navegación; enlace desde la ficha; probador apagado sin llamadas | tienda publicada, en escritorio, tablet y móvil |
| `tests/tryon-looks.spec.ts` | consentimiento obligatorio; el modo `look` envía la foto editorial (comprobado por sus dimensiones) y la foto de la clienta intacta (por su huella); el modo `prenda` encadena el paso 2 sobre el resultado del paso 1; reutilización de la foto al cambiar de look; olvidar la foto; validaciones del servidor; fallo del proveedor sin reintento automático | simulador de FASHN |
| `tests/admin-looks.spec.ts` | credenciales; listado; renombrar y publicar; crear un look; rechazo de colecciones mezcladas, prendas inexistentes, otros orígenes y otros formatos; que `data/looks.json` no se toque | tienda publicada, archivo temporal |
