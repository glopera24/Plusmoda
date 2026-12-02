// Verifica la separación por marca y la integridad de los datos antes de publicar.
import fs from "node:fs";
const load = (b) => JSON.parse(fs.readFileSync(`data/products-${b}.json`, "utf8"));
const mak = load("makarena"), mor = load("morelly");
const errs = [];
const ids = new Set();
for (const [brand, list] of [["makarena", mak], ["morelly", mor]]) {
  for (const p of list) {
    if (!p.id.startsWith(brand + "-")) errs.push(`id sin prefijo de marca: ${p.id}`);
    if (ids.has(p.id)) errs.push(`id duplicado: ${p.id}`);
    ids.add(p.id);
    for (const im of p.images) {
      for (const f of [im.clean, im.catalog].filter(Boolean)) {
        if (!f.includes(`/${brand}/`)) errs.push(`${p.id}: foto de otra marca ${f}`);
        if (!fs.existsSync("public/" + f)) errs.push(`${p.id}: falta ${f}`);
        if (!fs.existsSync("public/" + f.replace(".webp", "-t.webp"))) errs.push(`${p.id}: falta miniatura de ${f}`);
        if (!fs.existsSync("public/" + f.replace(".webp", "-s.webp"))) errs.push(`${p.id}: falta la variante de 320 px de ${f}`);
      }
    }
  }
}
// Toda foto declarada tiene medidas conocidas: la retícula justificada las necesita.
const dims = JSON.parse(fs.readFileSync("data/image-dims.json", "utf8"));
for (const [brand, list] of [["makarena", mak], ["morelly", mor]]) {
  for (const p of list) {
    for (const im of p.images) {
      for (const f of [im.clean, im.catalog].filter(Boolean)) {
        const d = dims["/" + f.replace(/^images\//, "images/")];
        if (!d) errs.push(`${p.id}: sin medidas para ${f}`);
        else if (!(d[0] > 0 && d[1] > 0)) errs.push(`${p.id}: medidas inválidas en ${f}`);
      }
    }
    // Un precio resuelto por el negocio debe ser uno de los impresos en el catálogo.
    const res = (p.flags ?? []).find((f) => f.type === "price_resolved_by_business");
    if (res && !p.prices_seen.includes(p.price)) {
      errs.push(`${p.id}: el precio ${p.price} no está entre los vistos ${p.prices_seen.join(", ")}`);
    }
    if (res && (p.blocking_flags ?? []).includes("price_conflict")) {
      errs.push(`${p.id}: precio resuelto pero sigue bloqueado`);
    }
  }
}

console.log(`MAK@RENA ${mak.length} + MORELLY ${mor.length} = ${mak.length + mor.length}`);
if (mak.length + mor.length !== 135) errs.push("el total no es 135");
const bloq = [...mak, ...mor].filter((p) => (p.blocking_flags ?? []).length).map((p) => p.id);
console.log(`Pendientes de decisión comercial: ${bloq.length ? bloq.join(", ") : "ninguno"}`);

// ── Shop the Look ─────────────────────────────────────────────────────────
// Un look sólo relaciona productos existentes: no los duplica ni los inventa.
const avisos = [];
if (!fs.existsSync("data/looks.json")) {
  errs.push("falta data/looks.json (genéralo con node scripts/generar-looks.mjs)");
} else {
  const archivo = JSON.parse(fs.readFileSync("data/looks.json", "utf8"));
  const catalogo = new Map([...mak.map((p) => [p.id, { ...p, brand: "makarena" }]), ...mor.map((p) => [p.id, { ...p, brand: "morelly" }])]);
  const idsLook = new Set();
  const slugs = new Set();
  if (archivo.version !== 1 || !Array.isArray(archivo.looks)) errs.push("data/looks.json: formato no válido");
  for (const l of archivo.looks ?? []) {
    const d = `look ${l.id}`;
    if (idsLook.has(l.id)) errs.push(`${d}: identificador repetido`);
    idsLook.add(l.id);
    if (slugs.has(l.slug)) errs.push(`${d}: dirección repetida ${l.slug}`);
    slugs.add(l.slug);
    if (!String(l.nombre ?? "").trim()) errs.push(`${d}: sin nombre`);
    if (!Array.isArray(l.productos) || l.productos.length < 2 || l.productos.length > 6) errs.push(`${d}: debe tener entre 2 y 6 prendas`);
    const fotos = new Set();
    for (const id of l.productos ?? []) {
      const p = catalogo.get(id);
      if (!p) { errs.push(`${d}: la prenda ${id} no existe en el catálogo`); continue; }
      if (p.brand !== l.marca) errs.push(`${d}: mezcla colecciones (${id})`);
      for (const im of p.images) fotos.add("/" + (im.clean ?? im.catalog));
    }
    if (!fotos.has(l.foto)) errs.push(`${d}: la foto ${l.foto} no es de ninguna de sus prendas`);
    else if (!fs.existsSync("public" + l.foto)) errs.push(`${d}: falta el archivo ${l.foto}`);
    if (l.activo && l.estadoFoto !== "limpia") avisos.push(`${d}: publicado con foto ${l.estadoFoto}`);
  }
  const pub = (archivo.looks ?? []).filter((l) => l.activo);
  const porMarca = (m) => pub.filter((l) => l.marca === m).length;
  console.log(`Looks: ${archivo.looks.length} · publicados ${pub.length} (MAK@RENA ${porMarca("makarena")}, MORELLY ${porMarca("morelly")}) · preparados ${archivo.looks.length - pub.length}`);
  if (avisos.length) console.log("Avisos de looks:\n  " + avisos.join("\n  "));
}

if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log("Datos OK: ids únicos con marca, fotos de su propia marca, archivos presentes, medidas conocidas y looks coherentes con el catálogo.");
