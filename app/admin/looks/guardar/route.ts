import { NextResponse } from "next/server";
import { validarLooks } from "@/lib/looks";
import { estadosDeFotos, guardarLooks } from "@/lib/looks-archivo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Guarda los looks editados en el panel. Está bajo /admin, así que el proxy
 * exige la misma contraseña que el resto del panel antes de llegar aquí.
 */
export async function POST(req: Request) {
  /* Sólo JSON y sólo desde la propia tienda: un formulario de otro sitio no
     puede enviar application/json sin una consulta previa que aquí no se
     autoriza, y si el navegador indica el origen, debe ser el mismo. */
  if (!(req.headers.get("content-type") ?? "").includes("application/json")) {
    return NextResponse.json({ ok: false, errores: ["Formato no admitido."] }, { status: 415 });
  }
  const origen = req.headers.get("origin");
  let mismoSitio = true;
  try {
    mismoSitio = !origen || new URL(origen).host === req.headers.get("host");
  } catch {
    mismoSitio = false;
  }
  if (!mismoSitio) return NextResponse.json({ ok: false, errores: ["Origen no permitido."] }, { status: 403 });

  let cuerpo: unknown;
  try {
    cuerpo = await req.json();
  } catch {
    return NextResponse.json({ ok: false, errores: ["El contenido no es JSON válido."] }, { status: 400 });
  }

  const v = validarLooks(cuerpo);
  if (!v.ok) return NextResponse.json({ ok: false, errores: v.errores }, { status: 400 });

  /* El estado de la foto no lo decide el navegador: sale del catálogo. */
  const estados = estadosDeFotos();
  const datos = {
    version: 1 as const,
    looks: v.datos.looks.map((l) => ({ ...l, nombre: l.nombre.trim(), estadoFoto: estados[l.foto] ?? l.estadoFoto })),
  };

  const r = await guardarLooks(datos);
  if (r.ok) return NextResponse.json({ ok: true, ruta: r.ruta, datos });
  if (r.soloLectura) return NextResponse.json({ ok: false, soloLectura: true, datos }, { status: 409 });
  return NextResponse.json({ ok: false, errores: [r.error] }, { status: 500 });
}
