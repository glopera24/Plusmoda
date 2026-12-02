# PLUS MODA · Informe de entrega

Fecha: 29 de noviembre de 2026. Proyecto completo, compilando y con las pruebas en verde.

## 1. Resultado de la verificación

| Comprobación | Resultado |
|---|---|
| `npm run check:data` | Correcto. 46 + 89 = 135 productos, ids únicos con marca, fotos en la carpeta de su marca, 669 imágenes con medidas conocidas |
| `npm run lint` (`tsc --noEmit`) | Sin errores. TypeScript estricto |
| `npm run build` | Correcto. 153 páginas, 135 fichas estáticas |
| `npm test` (Playwright) | **244 pruebas correctas**, 33 omitidas (las de captura, abiertas con `SHOTS=1`) |

Las 244 pruebas corren en cuatro configuraciones: escritorio (1366×850), tableta (820×1180), móvil (390×844)
y una instancia aparte para el probador virtual contra un servidor simulado.

### Qué cubren las pruebas

| Archivo | Qué verifica |
|---|---|
| `store.spec.ts` | Separación de marcas, las 135 fichas, productos por confirmar, buscador, filtros combinados, carrito, persistencia, pedido por WhatsApp, URLs y redirecciones, SEO, seguridad y responsive |
| `fotos.spec.ts` | Que ninguna fotografía se recorte ni se deforme, en 7 rutas y 3 pantallas |
| `tienda-nueva.spec.ts` | Menú amplio, vista rápida, carrito lateral, lookbook, guía de tallas, consejos, datos estructurados e imágenes responsivas |
| `accesibilidad.spec.ts` | Jerarquía de títulos, puntos de referencia, nombres accesibles, contraste WCAG AA y zonas táctiles, en 11 rutas |
| `tryon.spec.ts` | Flujo completo del probador, validaciones del servidor, privacidad de la foto y que la clave nunca llegue al navegador |
| `tryon-desactivado.spec.ts` | Que con el probador apagado se avise con claridad y no se pueda forzar una generación |

## 2. Defectos encontrados y corregidos durante el desarrollo

Las pruebas no se escribieron para confirmar que todo estaba bien: encontraron problemas reales.

| Defecto | Cómo se encontró | Corrección |
|---|---|---|
| Fotografías deformadas en móvil al limitarse el ancho de la tarjeta | `fotos.spec.ts` | La proporción manda sobre la altura: si el ancho se limita, la altura baja con él |
| Una fila de dos fotos muy verticales se estiraba a 852 px | medición de la retícula | Techo de crecimiento de 1,34 veces la altura base |
| Paneles de marca de más de 1.100 px de alto | revisión visual | La fotografía pasa a una columna propia, completa, junto al texto |
| Enlaces de talla del menú anunciados solo como «26» | `accesibilidad.spec.ts` | `aria-label` con talla y colección |
| Texto a opacidad 35 % y 50 %: 1,95:1 y 2,86:1 de contraste | `accesibilidad.spec.ts` | Opacidad mínima de 70 %, que da 5,27:1 |
| Palo de rosa `#B97886` en texto pequeño: 3,27:1 | `accesibilidad.spec.ts` | `--color-rose-ink` `#99636F` (4,56:1); sobre rosa arena el acento pasa al vino |
| Buscador y carrito reducidos a 21 px en el encabezado móvil | `accesibilidad.spec.ts` | En móvil el encabezado es menú · logotipo · carrito; el buscador vive en el cajón |
| El guardia de concurrencia del probador bloqueaba peticiones inválidas | `tryon.spec.ts` | Se evalúa tras validar y se libera cuando la predicción termina |

## 3. Qué se construyó, por módulos

**Módulo 0 · Datos.** GABY a $80.000 y ROY a $70.000, con el origen de la decisión registrado en el JSON.
Productos bloqueados: de 4 a 2.

**Módulo 1 · Sistema de diseño.** Paleta del brief, Cormorant Garamond y Jost, escala tipográfica, botones y
estados. Todo en un bloque `@theme`.

**Módulo 2 · Fotografía.** Componente `Photo`, retícula justificada en el catálogo, retícula editorial en las
colecciones, eliminación de los seis `object-cover` y del zoom que recortaba, y pruebas que lo blindan.

**Módulo 3 · Navegación.** Menú amplio por marca con tipos de prenda, tallas y fotografías, todo desde el
catálogo. Logotipo centrado, cajón móvil de dos niveles y pie reorganizado.

**Módulo 4 · Inicio y colecciones.** Ritmo editorial: portada, dos universos, primeras páginas del catálogo,
vitrinas por colección, tipos de prenda, banda del probador, lookbook y cómo comprar.

**Módulo 5 · Ficha, vista rápida y carrito lateral.** Galería con ampliación sin recorte, acordeón de
información, vista rápida desde la tarjeta y carrito lateral que se abre al agregar.

**Módulo 6 · URLs, rutas nuevas y SEO.** 135 direcciones descriptivas con 301 desde las anteriores, lookbook,
guía de medidas, cuatro artículos de consejos y datos estructurados completos.

**Módulo 7 · Probador virtual FASHN.** Rutas de servidor seguras, validación de la fotografía, control de
créditos, sondeo de estado, reintentos solo en errores transitorios y modal completo. Desactivado hasta que
se configure.

## 4. Lo que deliberadamente no se hizo

- No se inventaron colores, inventario, descripciones, medidas, horarios ni políticas.
- No se publicaron equivalencias de centímetros a talla: ningún catálogo trae tabla de medidas corporales.
  Además, el archivo de referencia se contradecía a sí mismo (93 cm era talla 10 en una tabla y «10-12» en otra).
- No se consumió ni un crédito real de FASHN.
- No se publicó ni se desplegó nada.
- Las dos referencias con tallas contradictorias siguen en estado seguro, sin detener el resto del proyecto.

## 5. Pendiente de decisión comercial

1. Tallas definitivas de MAK@RENA FL 302 PRAGA y PL 115 VIOLETA.
2. Políticas de envíos, cambios y privacidad. Sin la de privacidad no se debe activar el probador.
3. Horario de atención.
4. Confirmar contra el catálogo impreso: MORELLY BL 233 MARCELA, BL 026 TOP, el prefijo de BS 602 ELENA y el
   cinturón sin referencia.
5. Confirmar que las categorías derivadas del prefijo son las que usa el negocio.
