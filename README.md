# PLUS MODA · tienda en línea

Boutique de moda femenina curvy y plus size. Dos colecciones independientes —MAK@RENA CURVY y MORELLY—
en un solo carrito. Los pedidos se arman en la web y se envían por WhatsApp al 573219776089; no hay pago en línea.

Stack: Next.js 16 (App Router), React 19, TypeScript estricto, Tailwind CSS 4, lucide-react y Playwright.

---

## Ejecutar en local

Requiere Node 20 o superior.

```bash
npm install
cp .env.example .env.local     # ajusta lo que necesites; todo es opcional
npm run build
npm start                      # http://localhost:3000
```

Modo desarrollo: `npm run dev`.

## Pruebas

```bash
npm run check:data                  # integridad de datos, fotos y medidas
npm run lint                        # tsc --noEmit
npx playwright install chromium     # una vez, si no tienes Chrome instalado
npm run build && npm test           # 244 pruebas en escritorio, tableta, móvil y probador
```

Con un Chrome ya instalado: `CHROME_PATH=/usr/bin/google-chrome npm test`.
Capturas de revisión visual: `SHOTS=1 npx playwright test shots` (se guardan en `shots/`).

Las pruebas del probador virtual **no tocan la API real de FASHN ni consumen créditos**: `playwright.config.ts`
levanta una segunda instancia de la tienda apuntando a `tests/fashn-mock.mjs`, que imita las respuestas
documentadas de la API.

## Estructura

```
app/
  page.tsx                  inicio
  catalogo/                 catálogo completo con buscador y filtros
  coleccion/[brand]/        MAK@RENA y MORELLY, retícula editorial
  producto/[slug]/          135 fichas estáticas
  lookbook/                 conjuntos reales del catálogo
  tallas/                   cómo medirte y rangos disponibles
  consejos/[slug]/          cuatro artículos de ayuda
  carrito/ contacto/ admin/
  api/tryon/                probador virtual, solo servidor
components/
  Photo.tsx                 fotografía de producto, siempre completa
  Grids.tsx                 retícula justificada y retícula editorial
  ProductCard.tsx  CatalogView.tsx  ProductDetail.tsx  QuickView.tsx
  Header.tsx  Footer.tsx  CartDrawer.tsx  TryOn.tsx  MedirSvg.tsx
lib/
  products.ts               lee los JSON de cada marca y los normaliza; nunca los mezcla
  slug.ts                   slug descriptivo de cada ficha
  nav.ts  lookbook.ts  consejos.ts  cart.tsx  whatsapp.ts  fashn.ts  image-probe.ts
data/
  products-makarena.json    46 productos
  products-morelly.json     89 productos
  image-dims.json           medidas reales de las 669 imágenes
public/images/<marca>/      fotografías: original, 640 px (-t) y 320 px (-s)
scripts/                    check-data.mjs, variantes-imagen.mjs, make-images.py
tests/                      store, fotos, tienda-nueva, accesibilidad, tryon, shots
docs/                       informes de extracción, arquitectura y entrega
```

---

## Las reglas del proyecto, y cómo están implementadas

### Las fotografías no se recortan

Es la regla innegociable. Ninguna fotografía de producto se recorta, se deforma ni se reencuadra, en
ninguna vista ni en ningún tamaño de pantalla.

- `components/Photo.tsx` usa `object-fit: contain` y dimensiona el hueco con la proporción real del archivo,
  que viene de `data/image-dims.json`. La foto llena su hueco exacto: ni recorte, ni banda de color.
- El **catálogo general** usa una retícula justificada: todas las filas comparten altura de fotografía y cada
  tarjeta toma el ancho que esa altura exige para su proporción. Filas alineadas, fotos completas.
- Las **colecciones** usan retícula editorial de altura libre, cada foto a su proporción natural.
- `tests/fotos.spec.ts` falla si alguien reintroduce un recorte: comprueba `object-fit`, que la proporción
  pintada coincida con la real dentro del 2 %, que ningún antepasado recorte con escala más `overflow` oculto,
  y que las fotos de una misma fila midan lo mismo de alto.

### No se inventa información comercial

El catálogo no trae colores, inventario, descripciones ni fecha de ingreso, así que la tienda no los muestra.
Donde otras tiendas pondrían «Novedades», aquí dice «Primeras páginas del catálogo», que es el único criterio
real disponible. La guía de tallas enseña a medirse pero **no publica equivalencias de centímetros a talla**,
porque ninguno de los dos catálogos trae una tabla de medidas corporales.

### Las dos marcas no se mezclan

Cada marca usa solo los datos y las fotos de su propio catálogo. Los identificadores llevan la marca
(`makarena-vs-046`, `morelly-bl-426-zari`). Referencias iguales en marcas distintas (CJ 201, nombre CAROLA)
son productos distintos y nunca se agrupan. BL 426 de MORELLY son dos productos (ZARI y JARDIN).
`npm run check:data` y las pruebas lo verifican.

### Datos resueltos por el negocio

MORELLY BL 224 GABY ($80.000) y BL 423 ROY ($70.000) tenían precios contradictorios en su propio catálogo.
El negocio confirmó el valor el 29 de noviembre de 2026 y queda registrado en el JSON con la bandera
`price_resolved_by_business`, junto a los precios impresos y la fecha. `check:data` rechaza un precio
resuelto que no esté entre los vistos.

### Pendientes de decisión comercial

Dos referencias siguen en estado seguro, sin carrito y con consulta por WhatsApp, porque su catálogo imprime
dos rangos de tallas distintos: **MAK@RENA FL 302 PRAGA** y **PL 115 VIOLETA**. Para habilitarlas, corrige
`sizes_text` y `sizes_inferred` en `data/products-makarena.json`, quita su `blocking_flags` y vuelve a compilar.

---

## Direcciones de las fichas

Las 135 fichas usan direcciones descriptivas: `/producto/espana-makarena-vs-046`. El slug es
`nombre-marca-referencia`, en minúsculas y sin tildes; la arroba de MAK@RENA se resuelve como `a`.
El identificador interno del producto no cambió: sigue siendo la clave de los JSON, del carrito y del pedido.

Cada dirección anterior (`/producto/makarena-vs-046`) redirige con **301 permanente** a la nueva.
Las redirecciones se generan en `next.config.ts` a partir de los propios datos, así que no hay una lista
que mantener a mano. `docs/URLS.md` trae la tabla completa.

## SEO

- Título, descripción y canonical propios por página.
- Datos estructurados: `OnlineStore` y `WebSite` (inicio), `Product` con `Offer` (fichas),
  `CollectionPage` + `ItemList` + `BreadcrumbList` (catálogo y colecciones), `Article` (consejos y guía de
  tallas), `FAQPage` (contacto).
- La oferta solo se declara cuando la prenda se puede pedir de verdad. Una referencia con un dato pendiente
  tiene precio impreso, pero no es una oferta que podamos atender.
- `sitemap.xml` con 147 direcciones y `robots.txt` que excluye `/admin` y `/carrito`.
- Sin texto oculto, sin bloques de palabras clave y sin páginas creadas para posicionar variantes.
- Define `NEXT_PUBLIC_SITE_URL` con el dominio real antes de publicar.

## Rendimiento y accesibilidad

- Tres resoluciones por fotografía (320, 640 y hasta 1400 px) servidas con `srcset` y `sizes`: en un móvil la
  tarjeta descarga 320 px en lugar de 1400.
- `width` y `height` en cada imagen reservan el espacio exacto antes de cargar, lo que evita el salto de
  maquetación que penaliza Core Web Vitals.
- Un solo `h1` por página, jerarquía de títulos sin saltos, puntos de referencia, salto al contenido y
  nombre accesible en todos los controles.
- Contraste WCAG AA verificado por script en 11 rutas: el palo de rosa `#B97886` se queda en 3,27:1 sobre
  marfil, así que el texto pequeño usa `--color-rose-ink` `#99636F` (4,56:1), y sobre rosa arena el acento
  pasa al vino (5,78:1).
- Zonas táctiles de 44 px en el encabezado.

---

## Probador virtual

Desactivado por defecto (`FASHN_ENABLED=0`). La configuración, el modo túnel
para desarrollo y las pruebas están en [docs/PROBADOR.md](docs/PROBADOR.md).

## Panel interno (/admin)

Solo lectura: conteos, productos por confirmar, fotos con etiqueta y la tabla completa. Está desactivado
(404) mientras `ADMIN_PASSWORD` esté vacía. Con contraseña exige HTTP Basic sobre HTTPS y envía `noindex`.
Los precios y las tallas se editan en los JSON, no desde la web.

## Publicar en Vercel (cuando lo autorices)

1. Sube el proyecto a un repositorio de GitHub.
2. En vercel.com, «Add New → Project» e importa el repositorio. El framework se detecta solo.
3. En «Environment Variables» define `NEXT_PUBLIC_SITE_URL` con la URL final, `NEXT_PUBLIC_WHATSAPP_NUMBER`
   y, si corresponde, horario, analítica, `ADMIN_PASSWORD` y las variables de FASHN.
4. Deploy. Después, en «Domains», agrega el dominio y apunta los registros DNS que Vercel indique.

Las imágenes pesan unos 47 MB en total; el plan gratuito de Vercel las admite.

## Pendientes que dependen del negocio

- Tallas definitivas de MAK@RENA FL 302 PRAGA y PL 115 VIOLETA.
- Políticas de envíos, cambios y privacidad. Sin la de privacidad no se debe activar el probador.
- Horario de atención (`NEXT_PUBLIC_STORE_HOURS`; no se inventó).
- Confirmar contra el catálogo impreso: MORELLY BL 233 MARCELA ($30.000) y BL 026 TOP ($20.000), muy por
  debajo del resto; el prefijo «BS 602 ELENA»; y el cinturón de MAK@RENA, que no trae referencia.
- Confirmar que las categorías derivadas del prefijo son las que usa el negocio.
- Fotos limpias para las 50 referencias que hoy muestran la foto del catálogo con su etiqueta.
- Lista de colores por prenda, si se quiere selector de color.

## Publicar

GitHub, Vercel, el dominio plusmoda.com.co y la lista de verificación previa:
[docs/DESPLIEGUE.md](docs/DESPLIEGUE.md).

## Shop the Look

31 conjuntos publicados, armados con prendas del catálogo, con carrito,
WhatsApp, probador virtual y panel en `/admin/looks`. Datos, decisiones y
pruebas en [docs/SHOP-THE-LOOK.md](docs/SHOP-THE-LOOK.md).
