import { NextResponse } from "next/server";
import { productById } from "@/lib/products";
import { lookPorId } from "@/lib/looks";
import { hayOrigenPublico, prepararPrenda, prepararPrendaRemota, type PrendaParaEnviar } from "@/lib/prenda";
import {
  configurado,
  creditos,
  crearPrediccion,
  describirError,
  estadoPrediccion,
  motivoNoDisponible,
  validarFoto,
  type OpcionesPrediccion,
} from "@/lib/fashn";
import type { Product } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Una generación simultánea por visitante, para no disparar el consumo. */
const enCurso = new Map<string, number>();
const VENTANA_MS = 90_000;

/** La consulta de estado libera el turno en cuanto la predicción termina. */
export function liberarTurno(ip: string) {
  enCurso.delete(ip);
}
export function turnoDe(req: Request) {
  return quien(req);
}

function quien(req: Request) {
  const h = req.headers;
  return (h.get("x-forwarded-for") ?? h.get("x-real-ip") ?? "anon").split(",")[0].trim();
}

/**
 * Cómo se prueba un look completo.
 *
 * - "look": una generación con la fotografía editorial del look, en la que la
 *   modelo ya lleva el conjunto. Es lo prioritario: una sola generación.
 * - "prenda": una generación por prenda; cada paso parte del resultado del
 *   anterior. Es la alternativa garantizada por la API, porque Try-On Max
 *   recibe una imagen de producto por generación.
 *
 * Se cambia con FASHN_LOOK_MODO sin tocar código. La clienta, además, puede
 * pasar a "prenda" desde el resultado si el conjunto completo no la convence.
 */
function modoLook(): "look" | "prenda" {
  return process.env.FASHN_LOOK_MODO === "prenda" ? "prenda" : "look";
}

/* Indicaciones para el modelo. Los tipos salen de la categoría verificada del
   catálogo (prefijo de la referencia); si no hay tipo claro, no se indica. */
const TIPO: Record<string, { prompt: string; categoria: OpcionesPrediccion["categoria"] }> = {
  blusas: { prompt: "the top (blouse)", categoria: "tops" },
  bodys: { prompt: "the bodysuit", categoria: "tops" },
  chaquetas: { prompt: "the jacket", categoria: "tops" },
  pantalones: { prompt: "the trousers", categoria: "bottoms" },
  faldas: { prompt: "the skirt", categoria: "bottoms" },
  shorts: { prompt: "the shorts", categoria: "bottoms" },
  vestidos: { prompt: "the dress", categoria: "one-pieces" },
  conjuntos: { prompt: "the full set", categoria: "one-pieces" },
};

function indicacionPrenda(p: Product): OpcionesPrediccion {
  const t = TIPO[p.categorySlug];
  if (!t) return { categoria: "auto" };
  return {
    prompt: `Apply only ${t.prompt} shown in the product image. Keep the rest of what the person is wearing, her face, body, pose and background unchanged.`,
    categoria: t.categoria,
  };
}

const INDICACION_LOOK: OpcionesPrediccion = {
  prompt:
    "Dress the person in the complete outfit worn in the product image, every garment, keeping fit and length. Keep her face, body, pose and background unchanged.",
  categoria: "auto",
};

export async function GET() {
  const motivo = motivoNoDisponible();
  if (motivo) return NextResponse.json({ disponible: false, motivo }, { status: 200 });
  const c = await creditos();
  if (c && c.total <= 0) {
    return NextResponse.json({ disponible: false, motivo: describirError("OutOfCredits").mensaje }, { status: 200 });
  }
  /* El saldo se expone solo cuando el panel interno está protegido con
     contraseña, y nunca la clave. */
  const saldo = c && process.env.ADMIN_PASSWORD ? { creditos: c.total } : {};
  return NextResponse.json({ disponible: true, modoLook: modoLook(), ...saldo }, { status: 200 });
}

/** Lee y valida la fotografía de la clienta. Devuelve la respuesta de error o el data URI. */
async function leerFoto(foto: FormDataEntryValue | null): Promise<{ error: NextResponse } | { dataUri: string; bytes: number; tipo: string }> {
  if (!(foto instanceof File)) {
    return { error: NextResponse.json({ error: "Falta la fotografía." }, { status: 400 }) };
  }
  const bytes = new Uint8Array(await foto.arrayBuffer());
  const v = validarFoto(bytes);
  if (!v.ok) return { error: NextResponse.json({ error: v.mensaje }, { status: 400 }) };
  return {
    dataUri: `data:${v.tipo};base64,${Buffer.from(bytes).toString("base64")}`,
    bytes: bytes.byteLength,
    tipo: v.tipo,
  };
}

/**
 * Tramo común a todas las generaciones: turno por visitante, saldo, imagen de
 * la prenda y creación. Se llama con todo lo demás ya validado, para que una
 * petición mal formada no bloquee el turno de la clienta.
 */
async function lanzar(
  req: Request,
  persona: string,
  srcPrenda: string,
  opciones: OpcionesPrediccion,
  etiqueta: string,
  extra: Record<string, unknown> = {},
) {
  const ip = quien(req);
  const ahora = Date.now();
  const previo = enCurso.get(ip);
  if (previo && ahora - previo < VENTANA_MS) {
    return NextResponse.json({ error: "Ya tienes una prueba en curso. Espera a que termine." }, { status: 429 });
  }

  const c = await creditos();
  if (c && c.total <= 0) {
    const d = describirError("OutOfCredits");
    console.warn(`[tryon] ${d.tecnico}`);
    return NextResponse.json({ error: d.mensaje, codigo: "OutOfCredits" }, { status: 402 });
  }

  /* Dos formas de darle la prenda a FASHN:

     - Con FASHN_PUBLIC_BASE_URL configurada (un túnel HTTPS mientras la tienda
       corre en local, o el dominio en producción), se envía la dirección
       pública y se comprueba antes que responda.
     - Sin ella, se lee el archivo del catálogo y se envía en base64. Es el
       modo por defecto porque no depende de que la tienda sea alcanzable
       desde internet.

     En ningún caso se compone una dirección local: `crearPrediccion` lo
     rechaza como último filtro. */
  let prenda: PrendaParaEnviar;
  try {
    prenda = hayOrigenPublico() ? await prepararPrendaRemota(srcPrenda) : await prepararPrenda(srcPrenda);
  } catch (e) {
    const nombre = (e as { nombre?: string }).nombre ?? "GarmentReadError";
    const detalle = (e as { detalle?: string }).detalle;
    const d = describirError(nombre);
    console.error(`[tryon] ${detalle ?? d.tecnico} ${etiqueta} ruta=${srcPrenda}`);
    return NextResponse.json({ error: d.mensaje, codigo: nombre, configuracion: d.configuracion }, { status: 500 });
  }

  try {
    enCurso.set(ip, ahora);
    const p = await crearPrediccion(persona, prenda.valor, opciones);
    /* Nunca se registra la imagen ni parte de ella: solo el identificador de
       la predicción, qué se probó y el tamaño de lo enviado. */
    console.info(
      `[tryon] creada ${p.id} ${etiqueta} prenda=${prenda.modo}/${prenda.tipo} ${Math.round(prenda.bytes / 1024)} kB` +
        `${prenda.convertida ? " (convertida a JPEG)" : ""} persona=${persona.startsWith("data:") ? "foto" : "resultado-previo"}`,
    );
    return NextResponse.json({ id: p.id, estado: p.estado, ...extra }, { status: 202 });
  } catch (e) {
    enCurso.delete(ip);
    const nombre = (e as { nombre?: string }).nombre ?? "InternalServerError";
    const d = describirError(nombre);
    console.warn(`[tryon] fallo al crear: ${d.tecnico}`);
    return NextResponse.json(
      { error: d.mensaje, codigo: nombre, reintentable: d.reintentable, configuracion: d.configuracion },
      { status: nombre === "NetworkError" ? 504 : 502 },
    );
  }
}

export async function POST(req: Request) {
  const motivo = motivoNoDisponible();
  if (motivo) return NextResponse.json({ error: motivo, configuracion: true }, { status: 503 });
  if (!configurado()) {
    return NextResponse.json({ error: "El probador está pendiente de configuración.", configuracion: true }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "No pudimos leer la fotografía." }, { status: 400 });
  }

  const consentimiento = String(form.get("consentimiento") ?? "");
  if (consentimiento !== "si") {
    return NextResponse.json({ error: "Falta la autorización para procesar la fotografía." }, { status: 400 });
  }

  const lookId = String(form.get("lookId") ?? "");
  if (lookId) return probarLook(req, form, lookId);

  /* ── Una prenda desde su ficha ─────────────────────────────────────────
     La prenda la resuelve el servidor desde el identificador del producto.
     El navegador nunca indica qué imagen se envía, así que no puede pedir una
     prenda de otra colección ni una URL ajena. */
  const productId = String(form.get("productId") ?? "");
  const producto = productId ? productById(productId) : undefined;
  if (!producto) {
    return NextResponse.json({ error: "No reconocemos esa prenda." }, { status: 400 });
  }
  const imagen = producto.images[0];
  if (!imagen) {
    return NextResponse.json({ error: "Esa prenda no tiene fotografía disponible." }, { status: 400 });
  }

  const f = await leerFoto(form.get("foto"));
  if ("error" in f) return f.error;

  return lanzar(req, f.dataUri, imagen.src, {}, `producto=${producto.id} foto=${f.tipo} ${Math.round(f.bytes / 1024)} kB`);
}

/* ── Un look ─────────────────────────────────────────────────────────────── */
async function probarLook(req: Request, form: FormData, lookId: string) {
  const look = lookPorId(lookId);
  if (!look) return NextResponse.json({ error: "No reconocemos ese look." }, { status: 400 });

  const pedido = String(form.get("modo") ?? "");
  const modo = pedido === "look" || pedido === "prenda" ? pedido : modoLook();

  if (modo === "look") {
    const f = await leerFoto(form.get("foto"));
    if ("error" in f) return f.error;
    return lanzar(req, f.dataUri, look.foto, INDICACION_LOOK, `look=${look.id} modo=look`, {
      modo: "look",
      pasos: 1,
    });
  }

  /* Prenda por prenda. El paso 0 parte de la fotografía de la clienta; los
     siguientes, del resultado del paso anterior, que el servidor obtiene de
     FASHN con el identificador de esa predicción. */
  const paso = Number(form.get("paso") ?? 0);
  if (!Number.isInteger(paso) || paso < 0 || paso >= look.prendas.length) {
    return NextResponse.json({ error: "Paso no válido." }, { status: 400 });
  }
  const prenda = look.prendas[paso];
  const imagen = prenda.images[0];
  if (!imagen) return NextResponse.json({ error: "Esa prenda no tiene fotografía disponible." }, { status: 400 });

  let persona: string;
  if (paso === 0) {
    const f = await leerFoto(form.get("foto"));
    if ("error" in f) return f.error;
    persona = f.dataUri;
  } else {
    const base = String(form.get("base") ?? "");
    if (!/^[A-Za-z0-9._-]{4,128}$/.test(base)) {
      return NextResponse.json({ error: "Falta el resultado del paso anterior." }, { status: 400 });
    }
    try {
      const previa = await estadoPrediccion(base);
      const salida = previa.estado === "completed" ? previa.salida?.[0] : undefined;
      if (!salida) {
        return NextResponse.json({ error: "El paso anterior todavía no tiene resultado." }, { status: 409 });
      }
      persona = salida;
    } catch (e) {
      const nombre = (e as { nombre?: string }).nombre ?? "InternalServerError";
      const d = describirError(nombre);
      return NextResponse.json({ error: d.mensaje, codigo: nombre, reintentable: d.reintentable }, { status: 502 });
    }
  }

  return lanzar(req, persona, imagen.src, indicacionPrenda(prenda), `look=${look.id} modo=prenda paso=${paso + 1}/${look.prendas.length} producto=${prenda.id}`, {
    modo: "prenda",
    paso,
    pasos: look.prendas.length,
  });
}
