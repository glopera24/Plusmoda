# Cómo se aplica la separación MAK@RENA / MORELLY en cada capa

Regla de partida: PLUS MODA es la tienda y el carrito es único; los catálogos y sus datos comerciales son independientes. Esto es lo que se implementará en las fases 3 y 4.

## Base de datos

- Tabla `brands` (`makarena`, `morelly`). Toda tabla comercial lleva `brand_id` obligatorio.
- `products`: clave primaria `id` con prefijo de marca, y restricción única sobre (`brand_id`, `prefix`, `number`, `name`). Si dos productos comparten referencia dentro de una marca, se distinguen por nombre (caso BL 426 ZARI / JARDIN).
- `product_appearances`: una fila por aparición en el catálogo, con página, precio, tallas y foto propios.
- `product_price_flags`: precios en conflicto. Un producto con conflicto queda `active = false` y sin precio hasta que el negocio decida.
- Ninguna consulta cruza marcas por referencia o por nombre.

## Páginas y filtros

- Rutas con la marca delante: `/mak-rena/vs-046-espana`, `/morelly/bl-422-rosalia`.
- Cada página de colección consulta solo su marca. El catálogo general muestra ambas, con la marca visible en cada tarjeta y como filtro.
- Solo se muestran filtros con datos reales: marca, categoría (derivada del prefijo, a confirmar), talla y precio. No habrá filtros de color, disponibilidad ni novedades.

## Carrito

Cada línea guarda: `brand`, `productId`, `reference`, `name`, talla, nota de color, cantidad, precio unitario original, precio de esa aparición y la foto de esa página. El total es la suma de precio unitario por cantidad de cada línea. Nunca se promedia, redondea ni se sustituye un precio por el de otra marca.

## Mensaje de WhatsApp

El pedido se agrupa por marca, con un encabezado por marca, y cada producto repite su marca y su referencia. Las clientas no ven un total por marca que cambie los precios; el total general es la suma de las líneas.

```
PEDIDO PLUS MODA

MARCA: MAK@RENA
Producto: ESPAÑA · Ref. VS 046 · Talla 16 · Cant. 1 · $120.000

MARCA: MORELLY
Producto: ROSALIA · Ref. BL 422 · Talla 18 · Cant. 2 · $65.000 c/u · Subtotal $130.000

TOTAL DEL PEDIDO: $250.000
```

## Panel administrativo

- Listados y formularios por marca, con la marca como campo no editable después de crear el producto.
- Un cambio de precio queda registrado con fecha, usuario y valor anterior, y solo afecta a ese producto.
- Los conflictos de la sección 4 del informe aparecen como tareas pendientes.
- Acceso autenticado desde el servidor; no se protege ocultando enlaces.
