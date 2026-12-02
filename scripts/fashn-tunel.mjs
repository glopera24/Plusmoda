#!/usr/bin/env node
/**
 * Comprueba que el origen público (túnel HTTPS o dominio) sirve las
 * fotografías del catálogo tal como las descargará FASHN.
 *
 *   npm run fashn:tunel
 *   npm run fashn:tunel https://xxxx-3000.use2.devtunnels.ms
 *
 * Sin argumento toma FASHN_PUBLIC_BASE_URL de .env.local. No llama a FASHN,
 * no crea predicciones y no gasta créditos: sólo descarga dos imágenes.
 */
import fs from "node:fs";
import path from "node:path";

function env(clave) {
  for (const archivo of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), archivo);
    if (!fs.existsSync(p)) continue;
    for (const linea of fs.readFileSync(p, "utf8").split("\n")) {
      const m = linea.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && m[1] === clave) return m[2].replace(/^["']|["']$/g, "").trim();
    }
  }
  return process.env[clave] ?? "";
}

const LOCAL = /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|^https?:\/\/(10|192\.168)\.|^https?:\/\/172\.(1[6-9]|2\d|3[01])\./i;

/* Misma resolución que usa la tienda: se prefiere la foto limpia y, si no
   existe, la de catálogo. */
function primeraFoto(archivo) {
  const lista = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", archivo), "utf8"));
  for (const p of lista) {
    const img = (p.images ?? [])[0];
    const ruta = img?.clean ?? img?.catalog;
    if (ruta) return { producto: `${p.reference ?? ""} ${p.name ?? p.id}`.trim(), src: "/" + ruta.replace(/^\/+/, "") };
  }
  return null;
}

const base = (process.argv[2] || env("FASHN_PUBLIC_BASE_URL") || "").replace(/\/+$/, "");

if (!base) {
  console.error("Falta el origen público. Pásalo como argumento o define FASHN_PUBLIC_BASE_URL en .env.local.");
  process.exit(1);
}
if (!base.startsWith("https://")) {
  console.error(`El origen debe ser https. Recibido: ${base.split("://")[0]}://…`);
  process.exit(1);
}
if (LOCAL.test(base)) {
  console.error("El origen apunta a una dirección local o privada. FASHN descarga la imagen desde sus servidores y no puede alcanzarla.");
  process.exit(1);
}

console.log(`Origen público: ${base}\n`);

const objetivos = [
  ["MORELLY", primeraFoto("products-morelly.json")],
  ["MAK@RENA", primeraFoto("products-makarena.json")],
];

let fallos = 0;
for (const [marca, foto] of objetivos) {
  if (!foto) {
    console.log(`${marca}: no se encontró ninguna fotografía en el catálogo`);
    fallos++;
    continue;
  }
  const url = base + foto.src;
  try {
    const r = await fetch(url, { headers: { Accept: "image/*" }, redirect: "follow", signal: AbortSignal.timeout(20_000) });
    const bytes = (await r.arrayBuffer()).byteLength;
    const tipo = (r.headers.get("content-type") ?? "").split(";")[0];
    const ok = r.status === 200 && tipo.startsWith("image/") && bytes > 1024;
    console.log(`${ok ? "OK  " : "MAL "} ${marca} · ${foto.producto}`);
    console.log(`     ${foto.src}`);
    console.log(`     HTTP ${r.status} · ${tipo || "sin content-type"} · ${Math.round(bytes / 1024)} kB`);
    if (!ok) {
      fallos++;
      if (r.status === 401 || r.status === 403) {
        console.log("     El túnel pide autenticación. Cambia su acceso a público en Visual Studio / 'devtunnel access --anonymous'.");
      } else if (tipo.startsWith("text/html")) {
        console.log("     Devolvió HTML, no una imagen: es la página de inicio de sesión del túnel.");
      }
    }
  } catch (e) {
    fallos++;
    console.log(`MAL  ${marca} · ${foto.producto}`);
    console.log(`     ${url.replace(base, "«origen»")}`);
    console.log(`     No respondió: ${e.name === "TimeoutError" ? "tiempo de espera agotado" : e.message}`);
  }
  console.log("");
}

if (fallos) {
  console.log(`${fallos} de ${objetivos.length} comprobaciones fallaron. El probador mostrará un error de configuración y no creará predicciones.`);
  process.exit(1);
}
console.log("Las dos marcas se descargan correctamente. El túnel sirve para el probador mientras siga activo y con acceso público.");
