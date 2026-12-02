import { NextResponse } from "next/server";
import { configurado, describirError, estadoPrediccion } from "@/lib/fashn";
import { liberarTurno, turnoDe } from "../route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Consulta de estado. El navegador sondea esta ruta, nunca a FASHN. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!configurado()) {
    return NextResponse.json({ error: "El probador está pendiente de configuración." }, { status: 503 });
  }
  if (!/^[A-Za-z0-9._-]{4,128}$/.test(id)) {
    return NextResponse.json({ error: "Identificador no válido." }, { status: 400 });
  }
  try {
    const p = await estadoPrediccion(id);
    if (p.estado === "failed" || p.estado === "completed") liberarTurno(turnoDe(req));
    if (p.estado === "failed") {
      const nombre = p.error?.nombre ?? "PipelineError";
      const d = describirError(nombre);
      console.warn(`[tryon] ${id} falló · ${d.tecnico}`);
      return NextResponse.json(
        { estado: "failed", error: d.mensaje, codigo: nombre, reintentable: d.reintentable, configuracion: d.configuracion },
        { status: 200 },
      );
    }
    if (p.estado === "completed") {
      const imagen = p.salida?.[0] ?? null;
      if (!imagen) {
        const d = describirError("EmptyResult");
        console.warn(`[tryon] ${id} · ${d.tecnico}`);
        return NextResponse.json({ estado: "failed", error: d.mensaje, codigo: "EmptyResult", reintentable: true }, { status: 200 });
      }
      console.info(`[tryon] ${id} completada`);
      return NextResponse.json({ estado: "completed", imagen }, { status: 200 });
    }
    return NextResponse.json({ estado: p.estado }, { status: 200 });
  } catch (e) {
    liberarTurno(turnoDe(req));
    const nombre = (e as { nombre?: string }).nombre ?? "InternalServerError";
    const d = describirError(nombre);
    console.warn(`[tryon] ${id} · ${d.tecnico}`);
    return NextResponse.json(
      { estado: "failed", error: d.mensaje, codigo: nombre, reintentable: d.reintentable, configuracion: d.configuracion },
      { status: 200 },
    );
  }
}
