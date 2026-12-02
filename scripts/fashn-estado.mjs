/**
 * Consulta el saldo de la cuenta de FASHN y el estado de predicciones ya
 * creadas. No genera ninguna predicción y, por tanto, no consume créditos.
 *
 *   node scripts/fashn-estado.mjs
 *   node scripts/fashn-estado.mjs f2cbbaa8-674d-422e-9996-2698106f7936 bf61b03f-...
 *
 * Lee FASHN_API_KEY de .env.local. La clave no se imprime nunca.
 */
import fs from "node:fs";

function leerEnv(archivo) {
  if (!fs.existsSync(archivo)) return {};
  const out = {};
  for (const linea of fs.readFileSync(archivo, "utf8").split("\n")) {
    const t = linea.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i < 1) continue;
    out[t.slice(0, i).trim()] = t.slice(i + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = { ...leerEnv(".env.local"), ...process.env };
const CLAVE = env.FASHN_API_KEY;
const BASE = env.FASHN_API_BASE || "https://api.fashn.ai";

if (!CLAVE) {
  console.error("Falta FASHN_API_KEY en .env.local. No se consultó nada.");
  process.exit(1);
}
console.log(`Servidor: ${BASE}`);
console.log(`Clave: configurada (${CLAVE.length} caracteres, no se imprime)\n`);

const cab = { Authorization: `Bearer ${CLAVE}` };

async function pedir(ruta) {
  const r = await fetch(BASE + ruta, { headers: cab });
  const cuerpo = await r.json().catch(() => ({}));
  return { estado: r.status, cuerpo };
}

// ── saldo ──
const c = await pedir("/v1/credits");
if (c.estado === 200 && c.cuerpo.credits) {
  const k = c.cuerpo.credits;
  console.log("SALDO DE LA API");
  console.log(`  total        ${k.total}`);
  console.log(`  suscripción  ${k.subscription}`);
  console.log(`  a demanda    ${k.on_demand}\n`);
} else if (c.estado === 401) {
  console.log("SALDO: la clave no es válida o fue revocada (401).\n");
} else {
  console.log(`SALDO: no se pudo consultar (HTTP ${c.estado}).\n`);
}

// ── estado de predicciones ──
const ids = process.argv.slice(2);
if (ids.length === 0) {
  console.log("Sin identificadores. Para consultar predicciones ya creadas:");
  console.log("  node scripts/fashn-estado.mjs <id> <id> ...");
  process.exit(0);
}

console.log("PREDICCIONES");
for (const id of ids) {
  const r = await pedir(`/v1/status/${encodeURIComponent(id)}`);
  if (r.estado === 404) {
    console.log(`  ${id}  no existe en esta cuenta`);
    continue;
  }
  if (r.estado !== 200) {
    console.log(`  ${id}  no se pudo consultar (HTTP ${r.estado})`);
    continue;
  }
  const s = r.cuerpo.status ?? "desconocido";
  const err = r.cuerpo.error ? ` · ${r.cuerpo.error.name}: ${r.cuerpo.error.message ?? ""}` : "";
  const salida = Array.isArray(r.cuerpo.output) ? `${r.cuerpo.output.length} imagen(es)` : "sin salida";
  console.log(`  ${id}  ${s}${err}  ${s === "completed" ? salida : ""}`);
}

console.log(`
Cómo leerlo:
  completed  terminó y produjo imagen: consumió crédito.
  failed     terminó con error. La documentación de FASHN indica que las
             predicciones fallidas no consumen créditos.
  processing / in_queue / starting  sigue en curso.
  no existe  el identificador no pertenece a esta cuenta, o la consulta de
             estado ya caducó.

El consumo exacto por solicitud no está disponible en la API pública: compara
el saldo de arriba con el que tenías antes, o revísalo en el panel de FASHN.
No confundas los créditos de la aplicación FASHN con los de la API.`);
