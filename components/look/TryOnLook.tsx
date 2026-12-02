"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Layers, Sparkles, Trash2, Upload, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { useSesionProbador } from "./SesionProbador";

type Paso = "guia" | "listo" | "procesando" | "resultado" | "error" | "nodisponible";
type Modo = "look" | "prenda";

const AVISO =
  "La imagen generada es una simulación visual mediante inteligencia artificial. No garantiza las medidas, la talla ni el ajuste real de las prendas.";

const RECOMENDACIONES = [
  "Fotografía de cuerpo completo.",
  "Mira de frente a la cámara.",
  "Brazos ligeramente separados del torso.",
  "Buena iluminación.",
  "Fondo limpio y sencillo.",
  "Una sola persona en la fotografía.",
  "Evita filtros, fotos borrosas y poses extremas.",
];

interface FalloPrueba {
  mensaje: string;
  reintentable: boolean;
  configuracion: boolean;
}

interface Resultado {
  etiqueta: string;
  imagen: string;
}

export interface LookParaProbar {
  id: string;
  nombre: string;
  collection: string;
  prendas: Pick<Product, "id" | "reference" | "name">[];
}

/**
 * Probador de un look completo.
 *
 * Reutiliza la infraestructura del probador de prenda (/api/tryon, la misma
 * validación, el mismo turno por visitante y el mismo filtro de orígenes) y
 * la fotografía de la sesión, para que la clienta no tenga que subirla otra
 * vez al cambiar de look.
 *
 * Primero intenta el conjunto en una generación con la fotografía editorial
 * del look. Si no convence o falla, la clienta puede pedir la prueba prenda
 * por prenda: cada paso es una generación real que parte del anterior.
 * Ninguna generación empieza sin que ella pulse el botón.
 */
export function TryOnLook({ look }: { look: LookParaProbar }) {
  const sesion = useSesionProbador();
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState<Paso>("guia");
  const [modoInicial, setModoInicial] = useState<Modo>("look");
  const [modo, setModo] = useState<Modo>("look");
  const [progreso, setProgreso] = useState<{ actual: number; total: number } | null>(null);
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [fallo, setFallo] = useState<FalloPrueba | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  /* Candado contra el doble clic: una acción de la clienta, una generación. */
  const enVuelo = useRef(false);
  /* Al cerrar el probador se deja de consultar. */
  const cancelado = useRef(false);

  useEffect(() => {
    if (!abierto) return;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && cerrar();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", esc);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  useEffect(() => () => {
    cancelado.current = true;
  }, []);

  async function abrir() {
    cancelado.current = false;
    setAbierto(true);
    setFallo(null);
    setResultados([]);
    setProgreso(null);
    setPaso(sesion.foto ? "listo" : "guia");
    const r = await fetch("/api/tryon").then((x) => x.json()).catch(() => null);
    if (r && r.disponible === false) {
      setFallo({ mensaje: r.motivo, reintentable: false, configuracion: true });
      setPaso("nodisponible");
      return;
    }
    if (r?.modoLook === "prenda") setModoInicial("prenda");
  }

  function cerrar() {
    cancelado.current = true;
    enVuelo.current = false;
    setAbierto(false);
  }

  function elegir(f: File | undefined) {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      setAviso("La fotografía pesa más de 10 MB. Prueba con una más liviana.");
      return;
    }
    setAviso(null);
    sesion.guardar(f);
    setResultados([]);
    setPaso("listo");
  }

  async function crear(campos: Record<string, string>, conFoto: boolean): Promise<string> {
    const fd = new FormData();
    fd.set("lookId", look.id);
    fd.set("consentimiento", "si");
    for (const [k, v] of Object.entries(campos)) fd.set(k, v);
    if (conFoto && sesion.foto) fd.set("foto", sesion.foto);
    let r: Response;
    try {
      r = await fetch("/api/tryon", { method: "POST", body: fd });
    } catch {
      throw { mensaje: "No pudimos conectar con el probador. Revisa tu conexión e inténtalo de nuevo.", reintentable: true, configuracion: false };
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.id) {
      throw {
        mensaje: j.error ?? "No pudimos iniciar la prueba.",
        reintentable: Boolean(j.reintentable),
        configuracion: Boolean(j.configuracion),
      } satisfies FalloPrueba;
    }
    return j.id as string;
  }

  async function esperar(id: string): Promise<string> {
    for (let intento = 0; intento <= 60; intento++) {
      await new Promise((ok) => setTimeout(ok, 1500));
      if (cancelado.current) throw { mensaje: "", reintentable: false, configuracion: false, cancelada: true };
      let j: { estado?: string; imagen?: string; error?: string; reintentable?: boolean; configuracion?: boolean };
      try {
        j = await fetch(`/api/tryon/${encodeURIComponent(id)}`).then((x) => x.json());
      } catch {
        continue;
      }
      if (j.estado === "completed" && j.imagen) return j.imagen;
      if (j.estado === "failed") {
        throw {
          mensaje: j.error ?? "No pudimos generar la prueba.",
          reintentable: Boolean(j.reintentable),
          configuracion: Boolean(j.configuracion),
        } satisfies FalloPrueba;
      }
    }
    throw { mensaje: "La prueba está tardando más de lo normal. Inténtalo de nuevo.", reintentable: true, configuracion: false };
  }

  async function generar(m: Modo) {
    if (!sesion.foto || !sesion.consentida || enVuelo.current) return;
    enVuelo.current = true;
    cancelado.current = false;
    setModo(m);
    setFallo(null);
    setResultados([]);
    setPaso("procesando");

    try {
      if (m === "look") {
        setProgreso({ actual: 1, total: 1 });
        const id = await crear({ modo: "look" }, true);
        const imagen = await esperar(id);
        setResultados([{ etiqueta: "Conjunto completo", imagen }]);
      } else {
        const total = look.prendas.length;
        const hechos: Resultado[] = [];
        let base = "";
        for (let i = 0; i < total; i++) {
          setProgreso({ actual: i + 1, total });
          const campos: Record<string, string> = { modo: "prenda", paso: String(i) };
          if (i > 0) campos.base = base;
          const id = await crear(campos, i === 0);
          const imagen = await esperar(id);
          const p = look.prendas[i];
          hechos.push({ etiqueta: `Paso ${i + 1} · ${p.reference ?? ""} ${p.name}`.replace(/\s+/g, " "), imagen });
          setResultados([...hechos]);
          base = id;
        }
      }
      setPaso("resultado");
    } catch (e) {
      const f = e as FalloPrueba & { cancelada?: boolean };
      if (f.cancelada) return;
      setFallo(f);
      /* Un fallo de configuración no es culpa de la clienta: no se le ofrece
         reintentar algo que va a volver a fallar. */
      setPaso(f.configuracion ? "nodisponible" : "error");
    } finally {
      enVuelo.current = false;
      setProgreso(null);
    }
  }

  function irA(ancla: string) {
    cerrar();
    requestAnimationFrame(() => document.getElementById(ancla)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const final = resultados[resultados.length - 1]?.imagen ?? null;
  const variasPrendas = look.prendas.length > 1;

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        data-testid="look-tryon-open"
        className="flex w-full items-center gap-3.5 bg-gradient-to-r from-wine to-[#8a5665] px-5 py-4 text-left text-ivory transition hover:brightness-110"
      >
        <Sparkles size={24} aria-hidden className="flex-none" />
        <span>
          <span className="block text-[0.68rem] font-medium uppercase tracking-[0.2em]">Pruébate este look</span>
          <span className="block text-[0.78rem] text-ivory/75">
            {sesion.foto ? "Con la fotografía que ya subiste" : "Sube tu foto y mira el conjunto puesto"}
          </span>
        </span>
      </button>

      {abierto && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-2 sm:p-6" role="dialog" aria-modal="true" aria-label={`Probador del look ${look.nombre}`}>
          <button className="absolute inset-0 bg-ink/70 backdrop-blur-sm" aria-label="Cerrar el probador" onClick={cerrar} />
          <div
            className={`relative grid max-h-[94vh] w-full grid-cols-1 overflow-auto bg-ivory shadow-2xl ${
              paso === "guia" ? "max-w-3xl" : "max-w-5xl lg:grid-cols-2"
            }`}
          >
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center bg-ivory/80"
              data-testid="look-tryon-close"
            >
              <X size={20} aria-hidden />
            </button>

            <div className="p-6 sm:p-9">
              <p className="eyebrow">Probador PLUS MODA · {look.collection}</p>
              <h2 className="display mt-2 text-[2rem] leading-tight md:text-[2.4rem]">
                Pruébate <em>{look.nombre}</em>
              </h2>
              <p className="mt-2 text-sm text-ink/70">
                {look.prendas.map((p) => `${p.reference ?? ""} ${p.name}`.trim()).join(" · ")}
              </p>

              <input
                ref={input}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                data-testid="look-tryon-file"
                onChange={(e) => {
                  elegir(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              {paso === "guia" && (
                <>
                  <h3 className="display mt-8 border-t border-sand pt-7 text-[1.6rem] leading-tight">¡Queremos que te veas increíble!</h3>
                  <p className="mt-2 text-sm text-ink/70">
                    Para lograr una prueba virtual más realista, sigue estas recomendaciones antes de subir tu foto.
                  </p>
                  <div className="mt-7 grid gap-7 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-start">
                    <figure className="mx-auto w-full max-w-[11.5rem] border border-sand bg-white p-1.5 sm:mx-0 sm:max-w-none">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/probador/guia-foto.jpg"
                        alt="Ejemplo de fotografía: mujer de cuerpo completo, de frente, con buena luz y fondo liso."
                        width={848}
                        height={1264}
                        loading="lazy"
                        decoding="async"
                        className="h-auto w-full object-contain"
                      />
                      <figcaption className="px-1 pb-0.5 pt-1.5 text-center text-[0.56rem] font-medium uppercase tracking-[0.16em] text-wine">
                        Ejemplo de referencia
                      </figcaption>
                    </figure>
                    <div>
                      <ul className="space-y-2.5 text-sm text-ink/75">
                        {RECOMENDACIONES.map((x) => (
                          <li key={x} className="flex gap-2.5">
                            <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-rose" />
                            {x}
                          </li>
                        ))}
                      </ul>
                      <button type="button" className="btn btn-wine mt-7 w-full sm:w-auto" onClick={() => input.current?.click()} data-testid="look-tryon-guia-ok">
                        <Upload size={16} aria-hidden /> Entendido, quiero subir mi foto
                      </button>
                      {aviso && <p className="mt-3 text-sm text-wine" role="alert">{aviso}</p>}
                    </div>
                  </div>
                </>
              )}

              {paso === "listo" && (
                <>
                  {sesion.previa && (
                    <p className="mt-7 border-t border-sand pt-6 text-sm text-ink/75" data-testid="look-tryon-reusar">
                      Usaremos la fotografía que subiste en esta sesión.{" "}
                      <button type="button" className="lnk" onClick={() => input.current?.click()}>Cambiar foto</button>
                    </p>
                  )}
                  {aviso && <p className="mt-3 text-sm text-wine" role="alert">{aviso}</p>}

                  <label className="mt-6 flex items-start gap-3 text-sm leading-relaxed text-ink/80">
                    <input
                      type="checkbox"
                      className="mt-1 h-4 w-4 flex-none accent-[color:var(--color-wine)]"
                      checked={sesion.consentida}
                      onChange={(e) => sesion.consentir(e.target.checked)}
                      data-testid="look-tryon-consent"
                    />
                    <span>
                      Autorizo que mi fotografía se procese con inteligencia artificial para las pruebas de esta sesión.
                      No se guarda en la tienda ni se usa para entrenar modelos, y se descarta al cerrar la pestaña.
                    </span>
                  </label>

                  <button
                    type="button"
                    className="btn btn-wine mt-6 w-full"
                    disabled={!sesion.consentida || !sesion.foto}
                    onClick={() => generar(modoInicial)}
                    data-testid="look-tryon-generate"
                  >
                    <Sparkles size={16} aria-hidden /> {modoInicial === "look" ? "Probar el look completo" : "Probar el look prenda por prenda"}
                  </button>
                  <p className="mt-3 text-xs leading-relaxed text-ink/70">{AVISO}</p>
                </>
              )}

              {paso === "procesando" && (
                <div className="mt-8 border-t border-sand pt-7" aria-live="polite" data-testid="look-tryon-progreso">
                  <p className="display text-2xl">{modo === "look" ? "Generando el conjunto completo…" : "Probando prenda por prenda…"}</p>
                  {progreso && progreso.total > 1 && (
                    <p className="mt-2 text-sm text-ink/75">
                      Prenda {progreso.actual} de {progreso.total}: {look.prendas[progreso.actual - 1]?.reference} {look.prendas[progreso.actual - 1]?.name}
                    </p>
                  )}
                  <p className="mt-3 text-sm text-ink/70">Suele tardar entre 10 y 30 segundos por generación. No cierres esta ventana.</p>
                  <div className="mt-6 h-1 w-full overflow-hidden bg-sand">
                    <div
                      className="h-full bg-wine transition-[width] duration-700"
                      style={{ width: `${progreso ? Math.max(8, ((progreso.actual - 0.5) / progreso.total) * 100) : 8}%` }}
                    />
                  </div>
                </div>
              )}

              {paso === "resultado" && final && (
                <div className="mt-7 border-t border-sand pt-6">
                  <p className="text-sm text-ink/80">
                    {modo === "look"
                      ? "Generado con inteligencia artificial a partir de tu foto y de la fotografía del look."
                      : `Generado con inteligencia artificial en ${resultados.length} pasos: cada prenda se aplicó sobre el resultado anterior.`}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink/70">{AVISO}</p>
                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    <a className="btn btn-line" href={final} download={`plusmoda-look-${look.id}.jpg`} target="_blank" rel="noopener noreferrer" data-testid="look-tryon-download">
                      <Download size={16} aria-hidden /> Descargar
                    </a>
                    <button type="button" className="btn btn-wine" onClick={() => irA("prendas-del-look")}>
                      Elegir tallas y comprar
                    </button>
                  </div>
                  {modo === "look" && variasPrendas && (
                    <button
                      type="button"
                      className="mt-5 inline-flex items-center gap-2 text-left text-sm text-wine underline decoration-rose/70 underline-offset-4 transition hover:decoration-wine"
                      onClick={() => generar("prenda")}
                      data-testid="look-tryon-prendas"
                    >
                      <Layers size={15} aria-hidden /> ¿No ves el conjunto completo? Pruébalo prenda por prenda
                    </button>
                  )}
                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    <button type="button" className="lnk" onClick={() => irA("looks")} data-testid="look-tryon-otro">
                      Probar otro look con la misma foto
                    </button>
                    <button
                      type="button"
                      className="lnk inline-flex items-center gap-1.5"
                      onClick={() => {
                        sesion.olvidar();
                        cerrar();
                      }}
                      data-testid="look-tryon-olvidar"
                    >
                      <Trash2 size={14} aria-hidden /> Olvidar mi foto
                    </button>
                  </div>
                </div>
              )}

              {paso === "error" && fallo && (
                <div className="mt-7 border-t border-sand pt-6" role="alert" data-testid="look-tryon-error">
                  <p className="text-sm text-wine">{fallo.mensaje}</p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    {fallo.reintentable && (
                      <button type="button" className="btn btn-wine" onClick={() => generar(modo)} data-testid="look-tryon-retry">
                        Intentar de nuevo
                      </button>
                    )}
                    {modo === "look" && variasPrendas && (
                      <button type="button" className="btn btn-line" onClick={() => generar("prenda")} data-testid="look-tryon-prendas">
                        <Layers size={16} aria-hidden /> Probar prenda por prenda
                      </button>
                    )}
                    <button type="button" className="btn btn-line" onClick={() => input.current?.click()}>
                      Usar otra foto
                    </button>
                  </div>
                </div>
              )}

              {paso === "nodisponible" && (
                <div className="mt-7 border-t border-sand pt-6" data-testid="look-tryon-nodisponible">
                  <p className="text-sm text-ink/80">{fallo?.mensaje ?? "El probador no está disponible en este momento."}</p>
                  <button type="button" className="btn btn-line mt-5" onClick={() => irA("prendas-del-look")}>
                    Ver las prendas del look
                  </button>
                </div>
              )}
            </div>

            {paso !== "guia" && (
              <div className="relative grid min-h-[20rem] place-items-center bg-air p-5">
                {paso === "resultado" && final ? (
                  <figure className="w-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={final} alt={`Tu prueba del look ${look.nombre}`} className="mx-auto max-h-[70vh] w-auto max-w-full object-contain" data-testid="look-tryon-result" />
                    {resultados.length > 1 && (
                      <ol className="mt-4 grid grid-cols-2 gap-3" data-testid="look-tryon-pasos">
                        {resultados.map((r) => (
                          <li key={r.etiqueta} className="border border-sand bg-ivory p-1.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={r.imagen} alt={r.etiqueta} className="mx-auto h-auto max-h-40 w-auto max-w-full object-contain" />
                            <span className="mt-1 block text-[0.6rem] uppercase tracking-[0.14em] text-[color:var(--color-rose-ink)]">{r.etiqueta}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </figure>
                ) : sesion.previa ? (
                  <figure className="w-full text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sesion.previa} alt="Tu fotografía" className="mx-auto max-h-[60vh] w-auto max-w-full object-contain" data-testid="look-tryon-preview" />
                    <figcaption className="mt-3 text-[0.6rem] uppercase tracking-[0.16em] text-[color:var(--color-rose-ink)]">Tu fotografía · sólo en esta pestaña</figcaption>
                  </figure>
                ) : (
                  <p className="text-sm text-ink/70">Aquí aparecerá tu fotografía.</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
