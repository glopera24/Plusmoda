/**
 * Genera la variante pequeña (320 px de ancho) de cada fotografía.
 *
 * El catálogo ya traía la original (hasta 1400 px) y una miniatura de 640 px.
 * En un móvil, una tarjeta mide unos 170 px, así que servir 640 px significa
 * descargar cuatro veces los píxeles necesarios. Con la variante de 320 px y
 * `srcset`, el navegador elige la más liviana que le sirve.
 *
 * Requiere `sharp`. Si no está instalado, el script avisa y no falla el build:
 * las variantes ya generadas viven en el repositorio.
 */
import fs from "node:fs";
import path from "node:path";

const RAIZ = "public/images";
const ANCHO = 320;
const SUFIJO = "-s.webp";

let sharp;
try {
  ({ default: sharp } = await import("sharp"));
} catch {
  console.log("sharp no está instalado: no se generan variantes nuevas.");
  process.exit(0);
}

let creadas = 0;
let existentes = 0;

for (const marca of fs.readdirSync(RAIZ)) {
  const dir = path.join(RAIZ, marca);
  if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith(".webp")) continue;
    if (f.endsWith("-t.webp") || f.endsWith(SUFIJO)) continue;
    const origen = path.join(dir, f);
    const destino = path.join(dir, f.replace(/\.webp$/, SUFIJO));
    if (fs.existsSync(destino)) {
      existentes++;
      continue;
    }
    const meta = await sharp(origen).metadata();
    if ((meta.width ?? 0) <= ANCHO) {
      fs.copyFileSync(origen, destino);
    } else {
      await sharp(origen).resize({ width: ANCHO }).webp({ quality: 78 }).toFile(destino);
    }
    creadas++;
  }
}
console.log(`variantes de ${ANCHO} px: ${creadas} nuevas, ${existentes} ya estaban`);
