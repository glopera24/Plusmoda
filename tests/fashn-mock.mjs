/**
 * Servidor que imita la API de FASHN para las pruebas.
 *
 * Existe para que la bateria de pruebas ejercite el flujo real del probador
 * —envío, sondeo, resultado, errores y falta de créditos— sin gastar un solo
 * crédito de la cuenta del negocio. Responde con la misma forma que la API
 * documentada: /v1/run, /v1/status/{id} y /v1/credits.
 */
import { createServer } from "node:http";
import { createHash } from "node:crypto";

const PUERTO = Number(process.env.MOCK_PORT || 3105);
const predicciones = new Map();
let contador = 0;

/* Píxel JPEG mínimo, para devolver una imagen válida como resultado. */
const RESULTADO =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";

/* Dimensiones de una imagen en data URI (JPEG o WebP). Sirven para que las
   pruebas comprueben qué fotografía recibió el simulador aunque el servidor
   la haya convertido de WebP a JPEG por el camino. */
function dimensiones(dataUri) {
  const m = /^data:image\/[a-z+]+;base64,(.+)$/.exec(dataUri);
  if (!m) return null;
  const b = Buffer.from(m[1], "base64");
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marca = b[i + 1];
      if (marca >= 0xc0 && marca <= 0xc3) return { ancho: b.readUInt16BE(i + 7), alto: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
    return null;
  }
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const tipo = b.toString("ascii", 12, 16);
    if (tipo === "VP8X") return { ancho: 1 + b.readUIntLE(24, 3), alto: 1 + b.readUIntLE(27, 3) };
    if (tipo === "VP8 ") return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff };
    if (tipo === "VP8L") {
      const v = b.readUInt32LE(21);
      return { ancho: (v & 0x3fff) + 1, alto: ((v >> 14) & 0x3fff) + 1 };
    }
  }
  return null;
}

const huella = (s) => createHash("sha256").update(s).digest("hex");

function json(res, code, body) {
  const s = JSON.stringify(body);
  res.writeHead(code, { "content-type": "application/json", "content-length": Buffer.byteLength(s) });
  res.end(s);
}

createServer((req, res) => {
  const url = new URL(req.url, `http://localhost:${PUERTO}`);
  const auth = req.headers.authorization ?? "";

  /* Sólo en el simulador: qué recibió cada predicción. La API real no tiene
     nada parecido; esto existe para que las pruebas lo comprueben. */
  const inspeccion = url.pathname.match(/^\/_mock\/run\/(.+)$/);
  if (inspeccion) {
    const p = predicciones.get(inspeccion[1]);
    return p ? json(res, 200, p.entrada) : json(res, 404, { error: "desconocida" });
  }

  if (!auth.startsWith("Bearer ") || auth.length < 12) {
    return json(res, 401, { error: { name: "UnauthorizedAccess", message: "clave ausente" } });
  }
  if (auth.includes("clave-revocada")) {
    return json(res, 401, { error: { name: "UnauthorizedAccess", message: "clave revocada" } });
  }

  if (url.pathname === "/v1/credits") {
    const sin = process.env.MOCK_SIN_CREDITOS === "1";
    return json(res, 200, { credits: { total: sin ? 0 : 42, subscription: sin ? 0 : 40, on_demand: sin ? 0 : 2 } });
  }

  /* Escenarios de prueba, activados por cabecera para no reiniciar el
     simulador: una predicción que falla con el código que se pida. */
  const escenario = req.headers["x-mock-escenario"];

  if (url.pathname === "/v1/run" && req.method === "POST") {
    let cuerpo = "";
    req.on("data", (c) => (cuerpo += c));
    req.on("end", () => {
      let p;
      try {
        p = JSON.parse(cuerpo);
      } catch {
        return json(res, 400, { error: { name: "BadRequest", message: "json inválido" } });
      }
      const inputs = p.inputs ?? {};
      const persona = inputs.model_image ?? "";
      const prenda = inputs.product_image ?? inputs.garment_image ?? "";

      /* La persona llega en base64 (la foto de la clienta) o como https
         pública (el resultado de un paso anterior, servido por FASHN). Nunca
         como http ni hacia una dirección local. */
      const personaLocal = /^http:\/\//i.test(persona) || /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]/i.test(persona);
      if (personaLocal || (!persona.startsWith("data:image/") && !/^https:\/\//.test(persona))) {
        return json(res, 400, { error: { name: "InputValidationError", message: "model_image debe ser data URI o https pública" } });
      }
      /* La prenda llega en base64 o como https pública. Lo que nunca puede
         llegar es una dirección local: FASHN descarga la imagen desde sus
         propios servidores y localhost no es alcanzable para ellos. Ese era el
         fallo reportado, así que el simulador lo marca con un identificador
         propio para que la prueba lo detecte. */
      if (/^http:\/\//i.test(prenda) || /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|\/\/(10|192\.168)\./i.test(prenda)) {
        return json(res, 200, { id: `local-${++contador}`, error: null, _origenLocal: true });
      }
      if (!prenda.startsWith("data:image/") && !/^https:\/\//.test(prenda)) {
        return json(res, 400, { error: { name: "InputValidationError", message: "product_image debe ser data URI o https pública" } });
      }
      // El modo se envía explícito: omitirlo se factura al doble.
      if (p.model_name === "tryon-max" && inputs.generation_mode !== "fast") {
        return json(res, 400, { error: { name: "InputValidationError", message: "falta generation_mode" } });
      }

      const id = `mock-${++contador}-${Date.now()}`;
      predicciones.set(id, {
        consultas: 0,
        fallo: process.env.MOCK_FALLO || "",
        entrada: {
          modelo: p.model_name,
          persona: { tipo: persona.startsWith("data:") ? "data" : "https", huella: huella(persona), esResultado: persona === RESULTADO },
          prenda: { tipo: prenda.startsWith("data:") ? "data" : "https", ...(dimensiones(prenda) ?? {}) },
          prompt: inputs.prompt ?? null,
          categoria: inputs.category ?? null,
          modo: inputs.generation_mode ?? inputs.mode ?? null,
        },
      });
      return json(res, 200, { id, error: null });
    });
    return;
  }

  const m = url.pathname.match(/^\/v1\/status\/(.+)$/);
  if (m) {
    const id = m[1];
    /* Identificadores con forma reservada: sirven para ejercitar cada estado
       sin tener que crear antes la predicción. */
    if (id.startsWith("estado-")) {
      const quiere = id.slice("estado-".length).split("-")[0];
      if (quiere === "queue") return json(res, 200, { id, status: "in_queue" });
      if (quiere === "processing") return json(res, 200, { id, status: "processing" });
      if (quiere === "vacio") return json(res, 200, { id, status: "completed", output: [] });
      if (quiere === "imagen") return json(res, 200, { id, status: "completed", output: [RESULTADO] });
      return json(res, 200, { id, status: "failed", error: { name: quiere, message: "simulado" } });
    }
    const p = predicciones.get(id);
    if (!p) return json(res, 404, { error: { name: "NotFound", message: "no existe" } });
    p.consultas += 1;
    if (p.fallo) {
      return json(res, 200, { id, status: "failed", error: { name: p.fallo, message: "simulado" } });
    }
    if (p.consultas === 1) return json(res, 200, { id, status: "in_queue" });
    if (p.consultas === 2) return json(res, 200, { id, status: "processing" });
    return json(res, 200, { id, status: "completed", output: [RESULTADO] });
  }

  return json(res, 404, { error: { name: "NotFound", message: "ruta desconocida" } });
}).listen(PUERTO, () => {
  console.log(`servidor simulado de FASHN en http://localhost:${PUERTO}`);
});
