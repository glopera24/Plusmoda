#!/usr/bin/env node
/**
 * Genera data/looks.json a partir del propio catálogo.
 *
 *   node scripts/generar-looks.mjs            crea el archivo si no existe
 *   node scripts/generar-looks.mjs --fusionar añade looks nuevos y conserva
 *                                             lo editado desde el panel
 *
 * Un look es una página del catálogo en la que la modelo lleva dos o más
 * referencias de la misma colección. No se inventa ninguna combinación: la
 * extracción de los PDF registró qué referencias aparecen juntas en cada foto.
 *
 * Se publican (activo: true) sólo los que tienen fotografía retocada y
 * verificada, sin el precio impreso del catálogo. El resto queda preparado e
 * inactivo: los de foto "ajustada" pueden activarse desde el panel tras
 * revisarlos; los de foto de catálogo, cuando se retoque.
 */
import fs from "node:fs";
import path from "node:path";

const RAIZ = process.cwd();
const DESTINO = path.join(RAIZ, "data", "looks.json");
const FUSIONAR = process.argv.includes("--fusionar");

const MARCAS = { makarena: "MAK@RENA", morelly: "MORELLY" };

/* Orden de dentro hacia fuera. Es el orden en que se aplican las prendas
   cuando la prueba va prenda por prenda: la chaqueta, la última. */
const CAPA = { BD: 0, BL: 1, VS: 2, CJ: 2, PL: 3, FL: 3, SH: 3, CH: 4 };
const capa = (ref) => CAPA[(ref ?? "").split(" ")[0]] ?? 5;

function slugify(s) {
  return s
    .replace(/@/g, "a")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ñ/g, "n")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

function construir() {
  const looks = [];
  for (const marca of Object.keys(MARCAS)) {
    const lista = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", `products-${marca}.json`), "utf8"));
    const paginas = new Map();

    for (const p of lista) {
      if (!p.reference) continue; // accesorios sin referencia: no son vendibles
      for (const im of p.images ?? []) {
        if (!paginas.has(im.page)) {
          /* "limpia": retocada y verificada. "ajustada": retocada con el
             encuadre corregido a mano; se prepara pero no se publica sola. */
          const estadoFoto = im.clean ? (im.clean_status === "ok" ? "limpia" : "ajustada") : "catalogo";
          paginas.set(im.page, { foto: im.clean ?? im.catalog, estadoFoto, productos: [] });
        }
        const g = paginas.get(im.page);
        if (!g.productos.some((x) => x.id === p.id)) g.productos.push(p);
      }
    }

    for (const [pagina, g] of [...paginas.entries()].sort((a, b) => a[0] - b[0])) {
      if (g.productos.length < 2) continue;
      const productos = [...g.productos].sort((a, b) => capa(a.reference) - capa(b.reference));
      looks.push({
        id: `${marca}-p${String(pagina).padStart(2, "0")}`,
        marca,
        pagina,
        nombre: productos.map((p) => p.name).join(" + "),
        foto: "/" + g.foto,
        estadoFoto: g.estadoFoto,
        productos: productos.map((p) => p.id),
        activo: g.estadoFoto === "limpia",
        destacado: false,
      });
    }
  }

  /* Slugs únicos y estables: salen del nombre inicial y no cambian aunque el
     nombre se edite después, para no romper enlaces compartidos. */
  const usados = new Set();
  for (const l of looks) {
    let s = `${slugify(l.nombre)}-${l.marca}`;
    if (usados.has(s)) s = `${s}-p${l.pagina}`;
    usados.add(s);
    l.slug = s;
  }

  /* Orden inicial: publicados primero, alternando colecciones para que el
     carrusel no arranque con una sola marca; luego los preparados. */
  const activos = { makarena: [], morelly: [] };
  for (const l of looks.filter((x) => x.activo)) activos[l.marca].push(l);
  const intercalados = [];
  while (activos.makarena.length || activos.morelly.length) {
    if (activos.makarena.length) intercalados.push(activos.makarena.shift());
    if (activos.morelly.length) intercalados.push(activos.morelly.shift());
  }
  const ordenados = [...intercalados, ...looks.filter((x) => !x.activo)];
  ordenados.forEach((l, i) => (l.orden = i + 1));

  // Un look destacado por colección para abrir la portada de Shop the Look.
  for (const marca of Object.keys(MARCAS)) {
    const primero = ordenados.find((l) => l.activo && l.marca === marca);
    if (primero) primero.destacado = true;
  }

  return ordenados.map(({ id, slug, nombre, marca, pagina, foto, estadoFoto, productos, activo, destacado, orden }) => ({
    id, slug, nombre, marca, pagina, foto, estadoFoto, productos, activo, destacado, orden,
  }));
}

const nuevos = construir();

let salida;
if (fs.existsSync(DESTINO) && FUSIONAR) {
  const previo = JSON.parse(fs.readFileSync(DESTINO, "utf8"));
  const porId = new Map(previo.looks.map((l) => [l.id, l]));
  const anadidos = nuevos.filter((l) => !porId.has(l.id));
  let orden = Math.max(0, ...previo.looks.map((l) => l.orden ?? 0));
  for (const l of anadidos) l.orden = ++orden;
  salida = { version: 1, looks: [...previo.looks, ...anadidos] };
  console.log(`Fusionado: ${anadidos.length} looks nuevos, ${previo.looks.length} conservados tal como estaban.`);
} else if (fs.existsSync(DESTINO)) {
  console.error("data/looks.json ya existe. Usa --fusionar para añadir looks nuevos sin perder lo editado.");
  process.exit(1);
} else {
  salida = { version: 1, looks: nuevos };
}

fs.writeFileSync(DESTINO, JSON.stringify(salida, null, 2) + "\n");
const activos = salida.looks.filter((l) => l.activo).length;
console.log(`data/looks.json · ${salida.looks.length} looks · ${activos} publicados · ${salida.looks.length - activos} preparados`);
