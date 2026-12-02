import "server-only";
import { esAptaParaFashn } from "./url-publica";
import { probe } from "./image-probe";

/**
 * Cliente de FASHN para el probador virtual.
 *
 * Todo ocurre en el servidor. La clave nunca sale de aquí y el navegador solo
 * ve un identificador de predicción. La fotografía de la clienta viaja como
 * data URI en base64, no como URL pública: según la documentación de FASHN,
 * una entrada en base64 se borra al terminar la petición, mientras que una URL
 * obligaría a alojar la imagen de una persona en un sitio accesible.
 *
 * Documentación: https://docs.fashn.ai/api-overview/api-fundamentals
 */

export const FASHN_BASE = process.env.FASHN_API_BASE || "https://api.fashn.ai";
export const MODELO = process.env.FASHN_MODEL || "tryon-max";

/** Límites publicados para tryon-max, aplicados antes de gastar un crédito. */
export const LIMITES = {
  bytes: 10 * 1024 * 1024,
  minLado: 15,
  arMin: 1 / 16,
  arMax: 16,
  tipos: ["image/jpeg", "image/png", "image/webp"] as const,
};

export type EstadoFashn = "starting" | "in_queue" | "processing" | "completed" | "failed";

export interface Prediccion {
  id: string;
  estado: EstadoFashn;
  salida?: string[];
  error?: { nombre: string; mensaje: string };
}

/** Errores que la documentación marca como transitorios: solo estos se reintentan. */
const REINTENTABLES = new Set([
  "RateLimitExceeded",
  "ConcurrencyLimitExceeded",
  "InternalServerError",
  "ThirdPartyError",
  "UnavailableError",
  "PipelineError",
]);

export function esReintentable(nombre: string | undefined) {
  return !!nombre && REINTENTABLES.has(nombre);
}

export function configurado() {
  return Boolean(process.env.FASHN_API_KEY) && process.env.FASHN_ENABLED === "1";
}

/** Por qué el probador no está disponible, en palabras que la clienta entienda. */
export function motivoNoDisponible(): string | null {
  if (process.env.FASHN_ENABLED !== "1") {
    return "El probador virtual todavía no está activo en esta tienda.";
  }
  if (!process.env.FASHN_API_KEY) {
    return "El probador virtual está pendiente de configuración.";
  }
  return null;
}

function cabeceras() {
  return {
    Authorization: `Bearer ${process.env.FASHN_API_KEY}`,
    "Content-Type": "application/json",
  };
}

export interface Creditos {
  total: number;
  suscripcion: number;
  aDemanda: number;
}

export async function creditos(): Promise<Creditos | null> {
  try {
    const r = await fetch(`${FASHN_BASE}/v1/credits`, {
      headers: { Authorization: `Bearer ${process.env.FASHN_API_KEY}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { credits?: { total?: number; subscription?: number; on_demand?: number } };
    if (!j.credits) return null;
    return {
      total: j.credits.total ?? 0,
      suscripcion: j.credits.subscription ?? 0,
      aDemanda: j.credits.on_demand ?? 0,
    };
  } catch {
    return null;
  }
}

/**
 * Valida la fotografía de la clienta. Se hace en el servidor y antes de
 * cualquier llamada a FASHN, para no gastar créditos en una imagen inválida.
 */
export function validarFoto(bytes: Uint8Array): { ok: true; tipo: string } | { ok: false; mensaje: string } {
  if (bytes.byteLength === 0) return { ok: false, mensaje: "La fotografía llegó vacía." };
  if (bytes.byteLength > LIMITES.bytes) {
    return { ok: false, mensaje: "La fotografía pesa más de 10 MB. Prueba con una más liviana." };
  }
  const s = probe(bytes);
  if (!s) return { ok: false, mensaje: "El archivo no es una fotografía JPG, PNG o WebP." };
  if (!LIMITES.tipos.includes(s.tipo)) {
    return { ok: false, mensaje: "El formato no es compatible. Usa JPG, PNG o WebP." };
  }
  if (s.ancho < LIMITES.minLado || s.alto < LIMITES.minLado) {
    return { ok: false, mensaje: "La fotografía es demasiado pequeña." };
  }
  const ar = s.ancho / s.alto;
  if (ar < LIMITES.arMin || ar > LIMITES.arMax) {
    return { ok: false, mensaje: "La fotografía es demasiado alargada." };
  }
  return { ok: true, tipo: s.tipo };
}

/**
 * Envía la predicción.
 *
 * Las DOS imágenes viajan como data URI en base64:
 *
 * - La de la clienta, porque una entrada en base64 se borra al terminar la
 *   petición y no obliga a alojar la foto de una persona en ningún sitio.
 * - La de la prenda, porque enviarla como URL exige que la tienda sea
 *   accesible desde los servidores de FASHN. En desarrollo la tienda corre en
 *   localhost y FASHN no puede descargarla: esa era la causa de los
 *   ImageLoadError. En base64 funciona igual en local que en producción, y
 *   deja de depender de NEXT_PUBLIC_SITE_URL.
 *
 * `generation_mode` va explícito: omitirlo en tryon-max se factura como
 * `balanced`, el doble que `fast`.
 */
/** Indicación de qué aplicar, para cuando la imagen de producto trae varias prendas. */
export interface OpcionesPrediccion {
  /** Try-On Max: texto opcional que guía la generación */
  prompt?: string;
  /** Try-On v1.6: qué prenda de la imagen aplicar */
  categoria?: "auto" | "tops" | "bottoms" | "one-pieces";
}

/**
 * Crea una predicción.
 *
 * `persona` es la fotografía de la clienta en base64, o bien, en la prueba
 * encadenada de un look, la imagen que FASHN devolvió en el paso anterior.
 * Esa dirección la obtiene el servidor consultando la predicción previa; el
 * navegador nunca la indica.
 */
export async function crearPrediccion(persona: string, prenda: string, opciones: OpcionesPrediccion = {}): Promise<Prediccion> {
  /* Barrera final: la persona y la prenda sólo salen como data URI o como
     https pública. Si alguna vez un cambio volviera a componer una dirección
     local, el probador falla aquí con un error de configuración en lugar de
     mandar localhost a FASHN. */
  if (!persona.startsWith("data:image/") && !esAptaParaFashn(persona)) {
    throw Object.assign(new Error("InputValidationError"), { nombre: "InputValidationError" });
  }
  if (!esAptaParaFashn(prenda)) {
    throw Object.assign(new Error("GarmentOriginError"), { nombre: "GarmentOriginError" });
  }

  const prompt = opciones.prompt?.trim().slice(0, 300);
  const cuerpo =
    MODELO === "tryon-max"
      ? {
          model_name: "tryon-max",
          inputs: {
            model_image: persona,
            product_image: prenda,
            ...(prompt ? { prompt } : {}),
            generation_mode: "fast",
            resolution: "1k",
            num_images: 1,
            output_format: "jpeg",
          },
        }
      : {
          model_name: "tryon-v1.6",
          inputs: {
            model_image: persona,
            garment_image: prenda,
            category: opciones.categoria ?? "auto",
            mode: "performance",
            num_samples: 1,
            output_format: "jpeg",
          },
        };

  let r: Response;
  try {
    r = await fetch(`${FASHN_BASE}/v1/run`, {
      method: "POST",
      headers: cabeceras(),
      body: JSON.stringify(cuerpo),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    // No llegamos a FASHN: ni se creó predicción ni se gastó crédito.
    throw Object.assign(new Error("NetworkError"), { nombre: "NetworkError", estado: 0 });
  }

  const j = (await r.json().catch(() => ({}))) as { id?: string; error?: unknown };
  if (!r.ok || !j.id) {
    const nombre = nombreDeError(j.error, r.status);
    throw Object.assign(new Error(nombre), { nombre, estado: r.status });
  }
  return { id: j.id, estado: "starting" };
}

export async function estadoPrediccion(id: string): Promise<Prediccion> {
  let r: Response;
  try {
    r = await fetch(`${FASHN_BASE}/v1/status/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${process.env.FASHN_API_KEY}` },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw Object.assign(new Error("NetworkError"), { nombre: "NetworkError", estado: 0 });
  }
  const j = (await r.json().catch(() => ({}))) as {
    id?: string;
    status?: EstadoFashn;
    output?: string[];
    error?: unknown;
  };
  if (!r.ok) {
    const nombre = nombreDeError(j.error, r.status);
    throw Object.assign(new Error(nombre), { nombre, estado: r.status });
  }
  return {
    id: j.id ?? id,
    estado: j.status ?? "processing",
    salida: j.output,
    error: j.error ? { nombre: nombreDeError(j.error, 0), mensaje: mensajeDeError(j.error) } : undefined,
  };
}

function nombreDeError(e: unknown, status: number): string {
  if (e && typeof e === "object" && "name" in e && typeof (e as { name: unknown }).name === "string") {
    return (e as { name: string }).name;
  }
  if (status === 401) return "UnauthorizedAccess";
  if (status === 429) return "RateLimitExceeded";
  if (status >= 500) return "InternalServerError";
  return "BadRequest";
}

function mensajeDeError(e: unknown): string {
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") {
    return (e as { message: string }).message;
  }
  return "";
}

/**
 * Mensaje para la clienta y pista para quien mantiene la tienda.
 *
 * `mensaje` es lo que se ve en pantalla: nunca expone detalles del proveedor
 * ni credenciales. `tecnico` viaja en la respuesta solo para el registro del
 * servidor y la consola del desarrollador, y no contiene imágenes ni claves.
 *
 * Importante: un fallo al cargar la imagen de la PRENDA no es culpa de la
 * fotografía de la clienta, y decírselo así la manda a cambiar una foto que
 * estaba bien. Por eso los dos casos tienen mensajes distintos.
 */
export interface ErrorProbador {
  mensaje: string;
  tecnico: string;
  reintentable: boolean;
  /** true cuando lo que falla es la configuración de la tienda, no la clienta */
  configuracion: boolean;
}

export function describirError(nombre: string): ErrorProbador {
  switch (nombre) {
    case "OutOfCredits":
      return {
        mensaje: "El probador se quedó sin saldo. Avísanos por WhatsApp y lo reactivamos.",
        tecnico: "OutOfCredits: la cuenta de FASHN no tiene créditos.",
        reintentable: false,
        configuracion: true,
      };
    case "UnauthorizedAccess":
      return {
        mensaje: "El probador está pendiente de configuración.",
        tecnico: "UnauthorizedAccess: FASHN_API_KEY ausente, mal copiada o revocada.",
        reintentable: false,
        configuracion: true,
      };
    case "GarmentOriginError":
      return {
        mensaje: "El probador está pendiente de configuración. Escríbenos por WhatsApp y te ayudamos con tu talla.",
        tecnico: "GarmentOriginError: el origen público de las fotografías (FASHN_PUBLIC_BASE_URL) no es válido o no responde",
        reintentable: false,
        configuracion: true,
      };
    case "GarmentReadError":
      return {
        mensaje: "No pudimos preparar esta prenda para el probador. Inténtalo con otra o escríbenos.",
        tecnico: "GarmentReadError: no se pudo leer el archivo de la prenda en public/images.",
        reintentable: false,
        configuracion: true,
      };
    case "ImageLoadError":
      return {
        mensaje: "No pudimos procesar las imágenes de esta prueba. Inténtalo de nuevo en un minuto.",
        tecnico:
          "ImageLoadError: FASHN no pudo descargar o decodificar una de las imágenes. " +
          "Si la prenda se envía por URL, comprueba FASHN_PUBLIC_BASE_URL con «npm run fashn:tunel»: " +
          "una dirección local, o un túnel caído o con acceso restringido, no son alcanzables desde FASHN.",
        reintentable: false,
        configuracion: true,
      };
    case "ContentModerationError":
      return {
        mensaje: "No pudimos procesar esa fotografía. Prueba con otra en la que se vea bien tu figura.",
        tecnico: "ContentModerationError: la imagen de entrada no pasó el filtro de contenido.",
        reintentable: false,
        configuracion: false,
      };
    case "InputValidationError":
      return {
        mensaje: "La fotografía no cumple los requisitos. Usa una nítida, de frente, de cuerpo entero o medio cuerpo.",
        tecnico: "InputValidationError: algún parámetro o imagen no cumple el esquema del modelo.",
        reintentable: false,
        configuracion: false,
      };
    case "RateLimitExceeded":
    case "ConcurrencyLimitExceeded":
      return {
        mensaje: "Hay muchas pruebas en curso. Espera unos segundos y vuelve a intentarlo.",
        tecnico: `${nombre}: límite de peticiones o de concurrencia alcanzado.`,
        reintentable: true,
        configuracion: false,
      };
    case "NetworkError":
      return {
        mensaje: "No pudimos conectar con el probador. Revisa tu conexión e inténtalo de nuevo.",
        tecnico: "NetworkError: la petición a FASHN no llegó a completarse.",
        reintentable: true,
        configuracion: false,
      };
    case "Timeout":
      return {
        mensaje: "La prueba está tardando más de lo normal. Inténtalo de nuevo.",
        tecnico: "Timeout: se agotó la espera del sondeo de estado.",
        reintentable: true,
        configuracion: false,
      };
    case "EmptyResult":
      return {
        mensaje: "La prueba terminó sin imagen. Inténtalo de nuevo.",
        tecnico: "EmptyResult: FASHN devolvió completed sin ninguna salida.",
        reintentable: true,
        configuracion: false,
      };
    case "ThirdPartyError":
    case "UnavailableError":
    case "PipelineError":
    case "InternalServerError":
      return {
        mensaje: "No pudimos generar la prueba en este momento. Inténtalo de nuevo en un minuto.",
        tecnico: `${nombre}: fallo transitorio del proveedor.`,
        reintentable: true,
        configuracion: false,
      };
    default:
      return {
        mensaje: "No pudimos generar la prueba en este momento. Inténtalo de nuevo en un minuto.",
        tecnico: `${nombre}: error no catalogado.`,
        reintentable: false,
        configuracion: false,
      };
  }
}

/** Compatibilidad: solo el texto que ve la clienta. */
export function mensajeAmable(nombre: string): string {
  return describirError(nombre).mensaje;
}
