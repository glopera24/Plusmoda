import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import makarena from "@/data/products-makarena.json";
import morelly from "@/data/products-morelly.json";
import type { EstadoFoto, LooksArchivo } from "./looks";

/**
 * Lectura y escritura de data/looks.json para el panel de administración.
 *
 * LOOKS_DATA_PATH permite apuntar a otro archivo (las pruebas lo usan para no
 * tocar el del repositorio). Si ese archivo todavía no existe, se lee el del
 * repositorio y la primera vez que se guarda se crea.
 */
const REPO = path.join(process.cwd(), "data", "looks.json");

export function rutaLooks(): string {
  return process.env.LOOKS_DATA_PATH || REPO;
}

export async function leerLooks(): Promise<LooksArchivo> {
  const destino = rutaLooks();
  for (const ruta of [destino, REPO]) {
    try {
      return JSON.parse(await fs.readFile(ruta, "utf8")) as LooksArchivo;
    } catch {
      /* siguiente */
    }
  }
  return { version: 1, looks: [] };
}

export type ResultadoGuardar = { ok: true; ruta: string } | { ok: false; soloLectura: true } | { ok: false; soloLectura: false; error: string };

/** Escritura atómica: archivo temporal y renombrado, para no dejarlo a medias. */
export async function guardarLooks(datos: LooksArchivo): Promise<ResultadoGuardar> {
  const ruta = rutaLooks();
  const tmp = `${ruta}.${process.pid}.${Date.now()}.tmp`;
  try {
    await fs.mkdir(path.dirname(ruta), { recursive: true });
    await fs.writeFile(tmp, JSON.stringify(datos, null, 2) + "\n", "utf8");
    await fs.rename(tmp, ruta);
    return { ok: true, ruta: path.relative(process.cwd(), ruta) || ruta };
  } catch (e) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    const code = (e as NodeJS.ErrnoException).code;
    /* En Vercel el disco del despliegue es de solo lectura. */
    if (code === "EROFS" || code === "EACCES" || code === "EPERM") return { ok: false, soloLectura: true };
    return { ok: false, soloLectura: false, error: "No se pudo escribir el archivo de looks." };
  }
}

/** Estado de cada fotografía del catálogo, tal como lo registró la extracción. */
export function estadosDeFotos(): Record<string, EstadoFoto> {
  const out: Record<string, EstadoFoto> = {};
  type Raw = { images: { clean: string | null; catalog: string; clean_status?: string }[] };
  for (const p of [...(makarena as unknown as Raw[]), ...(morelly as unknown as Raw[])]) {
    for (const im of p.images) {
      const src = "/" + (im.clean ?? im.catalog);
      out[src] = im.clean ? (im.clean_status === "ok" ? "limpia" : "ajustada") : "catalogo";
    }
  }
  return out;
}
