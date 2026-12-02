import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { probe } from "./image-probe";
import { urlPublicaDe, validarBasePublica } from "./url-publica";

/**
 * Lee del disco la fotografía de una prenda del catálogo y la devuelve como
 * data URI, lista para enviar al probador.
 *
 * Se hace así, y no pasando una URL, porque enviar una URL obliga a que la
 * tienda sea accesible desde los servidores de FASHN. En desarrollo la tienda
 * corre en localhost y no lo es, y eso provocaba ImageLoadError en todas las
 * pruebas. Leyendo el archivo, el probador funciona igual en local que en
 * producción.
 *
 * La ruta se resuelve siempre dentro de `public/images` y se comprueba que no
 * se salga de ahí: el identificador del producto viene del catálogo, pero la
 * comprobación evita que un cambio futuro abra un paso de directorios.
 */

const RAIZ = path.join(process.cwd(), "public");
const PERMITIDO = path.join(RAIZ, "images");

export type PrendaParaEnviar =
  | { modo: "base64"; valor: string; tipo: string; bytes: number; convertida: boolean }
  | { modo: "url"; valor: string; tipo: string; bytes: number; convertida: false };

function fallo(nombre: string, detalle?: string) {
  return Object.assign(new Error(detalle ?? nombre), { nombre, detalle });
}

/**
 * Resuelve la fotografía de la prenda contra el origen público configurado en
 * `FASHN_PUBLIC_BASE_URL` (por ejemplo un túnel HTTPS mientras la tienda corre
 * en local) y comprueba que FASHN podrá descargarla antes de crear la
 * predicción. Si no responde, no se crea nada: así no se gasta un crédito en
 * una generación que iba a fallar.
 *
 * Las direcciones que usa la tienda para mostrar sus fotografías no se tocan;
 * este origen se usa exclusivamente en la llamada al probador.
 */
export async function prepararPrendaRemota(src: string): Promise<PrendaParaEnviar> {
  const v = validarBasePublica(process.env.FASHN_PUBLIC_BASE_URL);
  if (!v.ok) throw fallo("GarmentOriginError", v.motivo);

  const url = urlPublicaDe(v.base, src);

  let r: Response;
  try {
    /* GET con Range en lugar de HEAD: algunos túneles y CDN no responden HEAD,
       y con Range basta un trozo para confirmar que la imagen está ahí. */
    r = await fetch(url, {
      method: "GET",
      headers: { Range: "bytes=0-2047", Accept: "image/*" },
      cache: "no-store",
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw fallo("GarmentOriginError", `el origen público no respondió (host ${v.host})`);
  }

  if (r.status !== 200 && r.status !== 206) {
    throw fallo("GarmentOriginError", `el origen público respondió ${r.status} (host ${v.host})`);
  }

  const tipo = (r.headers.get("content-type") ?? "").split(";")[0].trim();
  const trozo = new Uint8Array(await r.arrayBuffer());
  const s = probe(trozo);
  if (!tipo.startsWith("image/") && !s) {
    throw fallo("GarmentOriginError", `el origen público no devolvió una imagen (content-type ${tipo || "ausente"})`);
  }

  const total = Number(
    (r.headers.get("content-range") ?? "").split("/")[1] ?? r.headers.get("content-length") ?? 0,
  );

  return { modo: "url", valor: url, tipo: s?.tipo ?? tipo, bytes: Number.isFinite(total) ? total : 0, convertida: false };
}

/** true si hay un origen público válido configurado. */
export function hayOrigenPublico(): boolean {
  return validarBasePublica(process.env.FASHN_PUBLIC_BASE_URL).ok;
}

export async function prepararPrenda(src: string): Promise<PrendaParaEnviar> {
  const absoluta = path.resolve(RAIZ, "." + src);
  if (!absoluta.startsWith(PERMITIDO + path.sep)) {
    throw Object.assign(new Error("GarmentReadError"), { nombre: "GarmentReadError" });
  }

  let buf: Buffer;
  try {
    buf = await fs.readFile(absoluta);
  } catch {
    throw Object.assign(new Error("GarmentReadError"), { nombre: "GarmentReadError" });
  }

  const s = probe(new Uint8Array(buf));
  if (!s) {
    throw Object.assign(new Error("GarmentReadError"), { nombre: "GarmentReadError" });
  }

  /* Las fotos del catálogo son WebP. La documentación de FASHN no publica la
     lista de formatos aceptados, así que si sharp está disponible se envía
     JPEG, que es el formato que todos los proveedores admiten. Si no lo está,
     se envía el WebP tal cual: sharp es una dependencia opcional y el probador
     no puede depender de que esté compilada en la máquina. */
  if (s.tipo === "image/webp") {
    try {
      /* Especificador en variable a propósito: sharp es una dependencia
         opcional y puede no estar compilada en la máquina. Así TypeScript no
         la exige en tiempo de compilación y el fallo, si lo hay, es en
         ejecución y queda capturado. */
      const modulo = "sharp";
      const { default: sharp } = (await import(/* webpackIgnore: true */ modulo)) as {
        default: (b: Buffer) => { jpeg: (o: { quality: number }) => { toBuffer: () => Promise<Buffer> } };
      };
      const jpeg = await sharp(buf).jpeg({ quality: 92 }).toBuffer();
      return {
        modo: "base64",
        valor: `data:image/jpeg;base64,${jpeg.toString("base64")}`,
        tipo: "image/jpeg",
        bytes: jpeg.byteLength,
        convertida: true,
      };
    } catch {
      // sharp no disponible: seguimos con el archivo original.
    }
  }

  return {
    modo: "base64",
    valor: `data:${s.tipo};base64,${buf.toString("base64")}`,
    tipo: s.tipo,
    bytes: buf.byteLength,
    convertida: false,
  };
}
