"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Download, Info, Sparkles, Trash2, Upload, X } from "lucide-react";
import type { Product } from "@/lib/types";

type Paso = "guia" | "foto" | "listo" | "procesando" | "resultado" | "error" | "nodisponible";

const AVISO =
  "La imagen generada es una simulación visual mediante inteligencia artificial. No garantiza las medidas, la talla ni el ajuste real de la prenda.";

/**
 * Probador virtual.
 *
 * La fotografía de la clienta vive solo en memoria mientras dura la sesión:
 * nunca se escribe en localStorage ni se sube a la tienda. Se envía al
 * servidor, que la valida y la reenvía a FASHN, y el botón de eliminar la
 * borra de inmediato.
 */
export function TryOn({ producto }: { producto: Product }) {
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState<Paso>("guia");
  const [consentimiento, setConsentimiento] = useState(false);
  const [previa, setPrevia] = useState<string | null>(null);
  const [resultado, setResultado] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [reintentable, setReintentable] = useState(false);
  const archivo = useRef<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const sondeo = useRef<ReturnType<typeof setTimeout> | null>(null);
  /* Candado contra el doble clic: una acción de la clienta, una generación.
     Cada generación cuesta un crédito, así que no basta con ocultar el botón. */
  const enVuelo = useRef(false);

  const limpiar = () => {
    if (previa) URL.revokeObjectURL(previa);
    archivo.current = null;
    setPrevia(null);
    setResultado(null);
    setMensaje(null);
    setReintentable(false);
    setConsentimiento(false);
    enVuelo.current = false;
    setPaso("foto");
  };

  useEffect(() => {
    document.body.style.overflow = abierto ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto]);

  useEffect(() => {
    return () => {
      if (sondeo.current) clearTimeout(sondeo.current);
      if (previa) URL.revokeObjectURL(previa);
    };
  }, [previa]);

  async function abrir() {
    setAbierto(true);
    const r = await fetch("/api/tryon").then((x) => x.json()).catch(() => null);
    if (r && r.disponible === false) {
      setMensaje(r.motivo);
      setPaso("nodisponible");
    }
  }

  function elegir(f: File | undefined) {
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) {
      setMensaje("La fotografía pesa más de 10 MB. Prueba con una más liviana.");
      return;
    }
    if (previa) URL.revokeObjectURL(previa);
    archivo.current = f;
    setPrevia(URL.createObjectURL(f));
    setMensaje(null);
    setPaso("listo");
  }

  async function generar() {
    if (!archivo.current || !consentimiento || enVuelo.current) return;
    enVuelo.current = true;
    setPaso("procesando");
    setMensaje(null);
    setReintentable(false);
    const fd = new FormData();
    fd.set("foto", archivo.current);
    fd.set("productId", producto.id);
    fd.set("consentimiento", "si");
    try {
      const r = await fetch("/api/tryon", { method: "POST", body: fd });
      const j = await r.json();
      if (!r.ok || !j.id) {
        enVuelo.current = false;
        setMensaje(j.error ?? "No pudimos iniciar la prueba.");
        setReintentable(Boolean(j.reintentable));
        /* Un fallo de configuración no es culpa de la clienta: no le ofrecemos
           reintentar algo que va a volver a fallar. */
        setPaso(j.configuracion ? "nodisponible" : "error");
        return;
      }
      consultar(j.id, 0);
    } catch {
      enVuelo.current = false;
      setMensaje("No pudimos conectar con el probador. Revisa tu conexión e inténtalo de nuevo.");
      setReintentable(true);
      setPaso("error");
    }
  }

  function consultar(id: string, intento: number) {
    if (intento > 60) {
      enVuelo.current = false;
      setMensaje("La prueba está tardando más de lo normal. Inténtalo de nuevo.");
      setReintentable(true);
      setPaso("error");
      return;
    }
    sondeo.current = setTimeout(async () => {
      try {
        const j = await fetch(`/api/tryon/${encodeURIComponent(id)}`).then((x) => x.json());
        if (j.estado === "completed" && j.imagen) {
          enVuelo.current = false;
          setResultado(j.imagen);
          setPaso("resultado");
          return;
        }
        if (j.estado === "failed") {
          enVuelo.current = false;
          setMensaje(j.error ?? "No pudimos generar la prueba.");
          setReintentable(Boolean(j.reintentable));
          /* Nunca se reintenta sola una generación fallida: cada intento cuesta. */
          setPaso(j.configuracion ? "nodisponible" : "error");
          return;
        }
        consultar(id, intento + 1);
      } catch {
        consultar(id, intento + 1);
      }
    }, 1500);
  }

  const prenda = producto.images[0];

  return (
    <>
      <button
        onClick={abrir}
        data-testid="tryon-open"
        className="mt-4 flex w-full items-center gap-3.5 bg-gradient-to-r from-wine to-[#8a5665] px-5 py-4 text-left text-ivory transition hover:brightness-110"
      >
        <Sparkles size={24} aria-hidden className="flex-none" />
        <span>
          <span className="block text-[0.68rem] font-medium uppercase tracking-[0.2em]">Probarme esta prenda</span>
          <span className="block text-[0.78rem] text-ivory/75">Sube tu foto y mira cómo te queda</span>
        </span>
      </button>
      <p className="mt-2 text-xs leading-relaxed text-ink/70">
        Simulación con inteligencia artificial. No determina la talla ni el ajuste real.
      </p>

      {abierto && (
        <div className="fixed inset-0 z-[70] grid place-items-center p-2 sm:p-6" role="dialog" aria-modal="true" aria-label="Probador virtual">
          <button className="absolute inset-0 bg-ink/70 backdrop-blur-sm" aria-label="Cerrar el probador" onClick={() => setAbierto(false)} />
          <div
            className={`relative grid max-h-[94vh] w-full grid-cols-1 overflow-auto bg-ivory shadow-2xl ${
              paso === "guia" ? "max-w-3xl" : "max-w-5xl lg:grid-cols-2"
            }`}
          >
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar"
              className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center bg-ivory/80"
              data-testid="tryon-close"
            >
              <X size={20} aria-hidden />
            </button>

            <div className="p-6 sm:p-9">
              <p className="eyebrow">Probador PLUS MODA</p>
              <h2 className="display mt-2 text-[2rem] leading-tight md:text-[2.5rem]">
                Pruébate <em>{producto.name}</em>
              </h2>
              <p className="mt-2 text-sm text-ink/70">
                {producto.collection} · Ref. {producto.reference ?? "sin referencia"}
              </p>

              {(paso === "guia" || paso === "foto") && (
                <input
                  ref={input}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  data-testid="tryon-file"
                  onChange={(e) => elegir(e.target.files?.[0])}
                />
              )}

              {paso === "guia" && (
                <>
                  <h3 className="display mt-8 border-t border-sand pt-7 text-[1.6rem] leading-tight">¡Queremos que te veas increíble!</h3>
                  <p className="mt-2 text-sm text-ink/70">
                    Para lograr una prueba virtual más realista, sigue estas recomendaciones antes de subir tu foto.
                  </p>

                  <div className="mt-7 grid gap-7 sm:grid-cols-[minmax(0,15rem)_1fr] sm:items-start">
                    <figure className="mx-auto w-full max-w-[11.5rem] border border-sand bg-white p-1.5 sm:mx-0 sm:max-w-none">
                      {/* Proporción original 848×1264, sin recortes ni deformación. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/probador/guia-foto.jpg"
                        alt="Ejemplo de fotografía: mujer de cuerpo completo, de frente, con buena luz y fondo liso."
                        width={848}
                        height={1264}
                        loading="lazy"
                        decoding="async"
                        className="h-auto w-full object-contain"
                        data-testid="tryon-guia-foto"
                      />
                      <figcaption className="px-1 pb-0.5 pt-1.5 text-center text-[0.56rem] font-medium uppercase tracking-[0.16em] text-wine">
                        Ejemplo de referencia
                      </figcaption>
                    </figure>

                    <div>
                    <ul className="space-y-2.5 text-sm text-ink/75">
                      {[
                        "Fotografía de cuerpo completo.",
                        "Mira de frente a la cámara.",
                        "Brazos ligeramente separados del torso.",
                        "Buena iluminación.",
                        "Fondo limpio y sencillo.",
                        "Una sola persona en la fotografía.",
                        "Evita filtros, fotos borrosas y poses extremas.",
                      ].map((x) => (
                        <li key={x} className="flex gap-2.5">
                          <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-rose" />
                          {x}
                        </li>
                      ))}
                    </ul>
                    <button className="btn btn-wine mt-7 w-full sm:w-auto" onClick={() => setPaso("foto")} data-testid="tryon-guia-ok">
                      <Upload size={16} aria-hidden /> Entendido, quiero subir mi foto
                    </button>
                    </div>
                  </div>
                </>
              )}

              {paso === "nodisponible" && (
                <div className="mt-7">
                  <p className="border-l-2 border-rose bg-white px-4 py-3 text-sm" data-testid="tryon-nodisponible">
                    {mensaje ?? "El probador virtual todavía no está activo en esta tienda."}
                  </p>
                  <p className="mt-4 text-sm text-ink/70">
                    Mientras tanto, podemos ayudarte a elegir tu talla por WhatsApp.
                  </p>
                  <Link href="/tallas" className="btn btn-line btn-sm mt-5">Cómo medirte</Link>
                </div>
              )}

              {paso === "foto" && (
                <>
                  <div className="mt-7 border border-dashed border-rose bg-white p-7 text-center">
                    <Upload size={30} aria-hidden className="mx-auto text-rose" />
                    <h3 className="display mt-3 text-xl">Sube una foto tuya</h3>
                    <p className="mx-auto mt-1.5 max-w-[34ch] text-sm text-ink/70">
                      JPG, PNG o WebP, hasta 10 MB. Se procesa en el momento y no queda guardada en la tienda.
                    </p>
                    <button className="btn btn-wine btn-sm mt-5" onClick={() => input.current?.click()}>
                      Elegir fotografía
                    </button>
                  </div>
                  <ul className="mt-5 space-y-2 text-sm text-ink/70">
                    {[
                      "De frente, cuerpo entero o de la cintura hacia arriba.",
                      "Buena luz y fondo sencillo.",
                      "Ropa ajustada al cuerpo: funciona mejor que ropa muy holgada.",
                      "Una sola persona en la fotografía.",
                    ].map((x) => (
                      <li key={x} className="flex gap-2.5">
                        <span aria-hidden className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-rose" />
                        {x}
                      </li>
                    ))}
                  </ul>
                  {mensaje && <p className="mt-4 text-sm text-wine">{mensaje}</p>}
                </>
              )}

              {paso === "listo" && (
                <>
                  <label className="mt-7 flex items-start gap-3 border border-sand bg-white px-4 py-3.5 text-sm">
                    <input
                      type="checkbox"
                      checked={consentimiento}
                      onChange={(e) => setConsentimiento(e.target.checked)}
                      className="mt-1 h-4 w-4 flex-none accent-[#68434D]"
                      data-testid="tryon-consent"
                    />
                    <span className="text-ink/75">
                      Autorizo que mi fotografía se envíe al servicio de probador virtual para generar esta simulación,
                      y entiendo que no se almacena de forma permanente.
                    </span>
                  </label>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button className="btn btn-wine" onClick={generar} disabled={!consentimiento} data-testid="tryon-generate">
                      <Sparkles size={16} aria-hidden /> Generar mi prueba
                    </button>
                    <button className="btn btn-line" onClick={limpiar}>Cambiar foto</button>
                  </div>
                  <Aviso />
                </>
              )}

              {paso === "procesando" && (
                <>
                  <h3 className="display mt-7 text-xl">Preparando tu prueba</h3>
                  <p className="mt-2 text-sm text-ink/70">
                    Suele tardar entre 10 y 30 segundos. Puedes dejar esta ventana abierta.
                  </p>
                  <Aviso />
                </>
              )}

              {paso === "resultado" && (
                <>
                  <p className="mt-7 text-sm text-ink/70">
                    Así se vería {producto.reference ? `${producto.reference} ` : ""}
                    {producto.name} de {producto.brandName}. Si te gusta, elige tu talla y agrégala al pedido.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button className="btn btn-wine" onClick={() => setAbierto(false)}>Elegir talla</button>
                    {resultado && (
                      <a
                        className="btn btn-line"
                        href={resultado}
                        download={`plusmoda-${producto.slug}.jpg`}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="tryon-download"
                      >
                        <Download size={16} aria-hidden /> Descargar
                      </a>
                    )}
                    <button className="btn btn-line" onClick={generar} data-testid="tryon-again">Probar otra vez</button>
                  </div>
                  <button
                    className="mt-5 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-ink/70 transition hover:text-wine"
                    onClick={limpiar}
                    data-testid="tryon-delete"
                  >
                    <Trash2 size={14} aria-hidden /> Eliminar mi fotografía
                  </button>
                  <Aviso />
                </>
              )}

              {paso === "error" && (
                <>
                  <p className="mt-7 border-l-2 border-wine bg-white px-4 py-3 text-sm" data-testid="tryon-error">
                    {mensaje}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    {reintentable && (
                      <button className="btn btn-wine btn-sm" onClick={generar} data-testid="tryon-retry">
                        Reintentar
                      </button>
                    )}
                    <button className="btn btn-line btn-sm" onClick={limpiar}>Cambiar foto</button>
                  </div>
                </>
              )}
            </div>

            <div className={`relative min-h-[20rem] place-items-center bg-air p-5 ${paso === "guia" ? "hidden" : "grid"}`}>
              {paso === "procesando" ? (
                <div className="text-center">
                  <span className="mx-auto mb-4 block h-10 w-10 animate-spin rounded-full border-2 border-powder border-t-wine" />
                  <p className="text-[0.62rem] uppercase tracking-[0.2em] text-wine">Generando</p>
                  <p className="mt-1 text-xs text-ink/70">Resolución 1K · una imagen</p>
                </div>
              ) : resultado ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resultado} alt="Resultado de la prueba virtual" className="max-h-[70vh] w-auto object-contain" data-testid="tryon-result" />
              ) : previa ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previa} alt="Tu fotografía" className="max-h-[70vh] w-auto object-contain" data-testid="tryon-preview" />
              ) : (
                <p className="max-w-[24ch] text-center text-sm text-wine">Aquí aparecerá tu fotografía</p>
              )}

              {prenda && (
                <figure className="absolute right-4 top-4 w-20 border-2 border-white bg-white shadow-lg">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={prenda.small} alt="" width={prenda.w} height={prenda.h} data-photo="producto" className="h-auto w-full object-contain" />
                  <figcaption className="px-1 py-0.5 text-center text-[0.5rem] font-medium uppercase tracking-[0.12em] text-wine">
                    {producto.reference ?? producto.name}
                  </figcaption>
                </figure>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Aviso() {
  return (
    <p className="mt-6 flex gap-2.5 bg-wine px-4 py-3 text-[0.78rem] leading-relaxed text-ivory">
      <Info size={16} aria-hidden className="mt-0.5 flex-none text-powder" />
      <span>{AVISO}</span>
    </p>
  );
}
