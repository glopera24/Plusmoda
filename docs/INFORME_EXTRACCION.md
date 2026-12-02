# PLUS MODA · FASE 2 · Informe de extracción

Fecha: 24 de noviembre de 2026. Fuente única de cada marca: su propio catálogo PDF. MAK@RENA se extrajo solo de `Catalogo_Makarena_sep_2026.pdf` y MORELLY solo de `Catalogo_pdf.pdf`. Los dos procesos corrieron por separado, con carpetas, scripts de salida e identificadores distintos.

## 1. Resultado por marca

| | MAK@RENA CURVY | MORELLY |
|---|---|---|
| Páginas del catálogo | 43 (1 portada) | 79 (1 portada) |
| Páginas con etiquetas de producto | 42 | 78 |
| Etiquetas detectadas por OCR | 74 | 108 |
| Etiquetas que se escaparon y se leyeron a ojo | 1 | 3 |
| Apariciones de producto (etiqueta + foto) | 75 | 110 |
| Referencias únicas (productos) | 46 | 89 |
| Con fotografía del catálogo | 46 | 89 |
| Con recorte limpio (sin etiqueta, con la cara de la modelo) | 42 | 43 |
| Solo con la foto del catálogo, etiqueta incluida | 4 | 46 |
| Con precio único confirmado | 46 | 87 |
| Con rango de tallas único | 44 | 89 |
| Con material | 46 | 89 |
| Bloqueados por inconsistencia | 2 | 2 |

Ningún producto está marcado como verificado ni activo. La lectura la contrasté yo contra cada etiqueta en 16 hojas de verificación visual; falta la validación de quien conoce el catálogo impreso.

## 2. Cómo se extrajo

1. Las páginas son un JPEG por hoja (2806 × 3508 px, 300 ppi) sin capa de texto, así que se leyeron con OCR.
2. Cada etiqueta se ancla en su palabra "Tallas" y se lee la región completa. En MORELLY la letra es blanca sobre un recuadro gris translúcido; se binariza la imagen para que el OCR la lea.
3. Se comparó cada lectura con su recorte de etiqueta. Se corrigieron a mano 46 casos entre ambas marcas (prefijos que el OCR no vio, precios no leídos, telas con ruido, etiquetas pequeñas). Las correcciones están en `corrections.json` y `manual_labels.json` de cada marca, con la página de origen.
4. El nombre del producto, la tela y el rango de tallas se normalizaron solo en ortografía (tildes, espacios). No se cambió ningún valor.

## 3. Reglas de separación aplicadas

- Identificador de producto: `marca-prefijo-número` (por ejemplo `makarena-vs-046`, `morelly-bl-422`). Dos productos de marcas distintas nunca comparten identificador.
- Comprobado por script: ids únicos, todas las imágenes de un producto están en la carpeta de su marca y el texto de un catálogo no contiene la otra marca.
- Referencia repetida dentro de una marca: se agrupa, y cada aparición conserva su página, su precio y su fotografía. Las repetidas (16 en MAK@RENA, 12 en MORELLY) aparecen en páginas distintas, con fotos distintas, y coinciden en nombre, tela y tallas salvo los casos de la sección 4.
- Contradicción de precio dentro de una marca: no se eligió ninguno. El producto queda con `price: null`, los valores vistos en `prices_seen` y el estado `bloqueado_por_inconsistencia`.
- Referencias o nombres iguales entre marcas: se registran aparte y no se unen (sección 6).

## 4. Inconsistencias que necesitan una decisión del negocio

### Precio distinto para la misma referencia (MORELLY)

| Referencia | Página 17 | Página 41 | Página 53 | Página 75 | Página 76 |
|---|---|---|---|---|---|
| BL 224 GABY (seda fría) | | $80.000 | | $75.000 | $80.000 |
| BL 423 ROY (mallatex) | $60.000 | | $70.000 | | |

En GABY, el $75.000 aparece sobre una blusa guinda; los $80.000 sobre una negra con pedrería y una blanca estampada. Puede ser un precio por variante y no un error. En ROY, la página 17 muestra una malla estampada de manga larga y la 53 otra estampada rosa. Queda pendiente saber cuál vale.

### Rango de tallas distinto para la misma referencia (MAK@RENA)

| Referencia | Páginas con 10 a 24 | Páginas con 10 a 26 |
|---|---|---|
| FL 302 PRAGA | 12, 15 | 26 |
| PL 115 VIOLETA | 34 | 29, 36 |

### Misma referencia, dos productos distintos (MORELLY)

BL 426 se usa para ZARI (página 4: ojalillo y algodón, tallas 10 a 24, $90.000) y para JARDIN (página 28: satín spandex, tallas 10 a 22, $70.000). Tienen nombre, tela, tallas y precio diferentes, así que se registraron como `morelly-bl-426-zari` y `morelly-bl-426-jardin`.

### Datos a confirmar contra el catálogo impreso

- MORELLY BL 233 MARCELA, $30.000 (una sola aparición), y BL 026 TOP, $20.000 (una sola aparición): precios muy por debajo del resto, que va de $50.000 a $150.000. Se leyeron con claridad, pero conviene confirmarlos.
- MORELLY BS 602 ELENA: el prefijo impreso parece "Bs", distinto de los demás (BL, BD). Confirmar si es BL.
- MAK@RENA CINTURÓN: no tiene referencia ni prefijo. Aparece en tres páginas (5, 9, 18) con el mismo precio, $30.000. Se registró como un producto sin referencia.

## 5. Lo que el catálogo no trae

- Colores: todo dice "Colores varios", "Colores: Varios", "Color único" o "Único". No existe ninguna lista de colores, así que el campo `colors` quedó vacío y `colors_text` guarda lo impreso. En la tienda no habrá selector de color con datos del catálogo.
- Tallas: vienen como rango ("10 a 24") o, en ocho referencias de MORELLY, agrupadas ("10/12, 14/16, 18/20 y 22/24"). `sizes_inferred` expande los rangos de 2 en 2 (10, 12, 14…) y es una inferencia mía. Los grupos no se expandieron.
- Inventario, ventas, categorías y novedades: no existen. Las categorías solo pueden salir del prefijo (BL blusa, PL pantalón, VS vestido, CJ conjunto, SH short, FL falda, CH chaqueta, BD body). Es una suposición pendiente de confirmar.
- Descripciones: el catálogo no las trae.

## 6. Colisiones entre marcas (solo informativas)

- Misma referencia: CJ 201 es PRIMAVERAL en MAK@RENA y BRUMA en MORELLY.
- Mismo nombre: CAROLA es PL 111 en MAK@RENA y PL 042 en MORELLY.

Ninguna se unió ni se comparó.

## 7. Fotografías

Las etiquetas del catálogo están impresas sobre la foto, y no existen fotos limpias separadas. Para cada página se generan dos archivos:

- `*-limpia.webp`: la ventana más grande de la foto que no toca ninguna etiqueta y conserva la cara de la modelo. Es un recorte; no se pintó, difuminó ni retocó ningún píxel.
- `*-catalogo.webp`: la fotografía completa tal como sale en el catálogo, con sus etiquetas.

El recorte limpio se acepta solo si dos detectores de rostro coinciden y la ventana los incluye. En MAK@RENA hay recorte limpio en 36 de 42 páginas, y en MORELLY en 37 de 78, porque allí las etiquetas son más grandes y están más cerca de la cara. Los productos sin recorte limpio traen `image_has_catalog_label: true`.

Una foto muestra a veces dos o tres referencias (un top con un pantalón). Cada ficha la usa con su propio precio y la lista `look_with` indica con qué otras referencias de la misma marca comparte la foto.

Recortes aceptados con la cara muy pegada al borde, que conviene mirar: MORELLY p. 6, 69 y 76.

## 8. Archivos

```
data/products-makarena.json      46 productos de MAK@RENA
data/products-morelly.json       89 productos de MORELLY
data/extraction_summary.json     cifras de este informe
data/<marca>/labels_clean.json   cada etiqueta con página y coordenadas
data/<marca>/corrections.json    correcciones manuales con su clave página-ranura
images/<marca>/*.webp            fotografías (limpia y de catálogo)
scripts/                         código de extracción, reproducible
```

Campos clave de cada producto: `id`, `brand`, `collection`, `reference`, `name`, `price` (null si hay conflicto), `prices_seen`, `material`, `sizes_text`, `sizes_inferred`, `colors_text`, `images[]` (con `page`, `catalog`, `clean`, `look_with`), `appearances[]`, `flags[]`, `review_status`, `active: false`, `verified: false`.
