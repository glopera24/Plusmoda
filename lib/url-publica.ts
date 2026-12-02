/**
 * Validación del origen público desde el que FASHN descarga la fotografía de
 * la prenda (`FASHN_PUBLIC_BASE_URL`).
 *
 * Los servidores de FASHN descargan la imagen por su cuenta, así que sólo
 * sirve una dirección accesible desde internet. Una dirección local o privada
 * no falla de forma evidente: FASHN responde ImageLoadError y el mensaje
 * aparece del lado de la clienta. Por eso el origen se rechaza aquí, antes de
 * crear la predicción, y no se descubre después.
 *
 * Sin dependencias ni `server-only` a propósito: las pruebas lo importan
 * directamente.
 */

export interface BaseValida {
  ok: true;
  /** Origen normalizado, sin barra final. */
  base: string;
  host: string;
}
export interface BaseInvalida {
  ok: false;
  /** Explicación para el registro del servidor, nunca para la clienta. */
  motivo: string;
}

/* Rangos que no son alcanzables desde internet. */
const LOCAL = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1", "[::1]"]);

function esPrivada(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, "").toLowerCase();
  if (LOCAL.has(h)) return true;
  if (h.endsWith(".local") || h.endsWith(".localhost") || h.endsWith(".internal")) return true;
  if (!h.includes(".") && !h.includes(":")) return true; // nombre de máquina de la red interna
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true; // enlace local
  if (/^(fc|fd)[0-9a-f]{2}:/.test(h) || h.startsWith("fe80:")) return true; // IPv6 privada
  return false;
}

export function validarBasePublica(valor: string | undefined | null): BaseValida | BaseInvalida {
  const bruto = (valor ?? "").trim();
  if (!bruto) return { ok: false, motivo: "FASHN_PUBLIC_BASE_URL sin valor" };

  let u: URL;
  try {
    u = new URL(bruto);
  } catch {
    return { ok: false, motivo: "FASHN_PUBLIC_BASE_URL no es una dirección válida" };
  }

  if (u.protocol !== "https:") {
    return { ok: false, motivo: `el origen debe ser https, recibido ${u.protocol.replace(":", "")}` };
  }
  if (esPrivada(u.hostname)) {
    return { ok: false, motivo: "el origen apunta a una dirección local o privada, inalcanzable para FASHN" };
  }
  if (u.search || u.hash) {
    return { ok: false, motivo: "el origen no debe llevar parámetros ni fragmento" };
  }

  const base = (u.origin + u.pathname).replace(/\/+$/, "");
  return { ok: true, base, host: u.hostname };
}

/** Compone la dirección pública de una ruta relativa del catálogo. */
export function urlPublicaDe(base: string, src: string): string {
  return base + (src.startsWith("/") ? src : "/" + src);
}

/** Última barrera antes de enviar: nada local sale hacia FASHN. */
export function esAptaParaFashn(valor: string): boolean {
  if (valor.startsWith("data:image/")) return true;
  const v = validarBasePublica(valor.split("?")[0]);
  return v.ok;
}
