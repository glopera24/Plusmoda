"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";
import { inquiryUrl } from "@/lib/whatsapp";
import type { Product, ProductImage } from "@/lib/types";
import { Photo, photoAlt } from "@/components/Photo";
import { TryOnLook } from "./TryOnLook";

export interface LookEscena {
  id: string;
  nombre: string;
  collection: string;
  pagina: number;
  imagen: ProductImage;
  prendas: Product[];
  total: number;
}

/* Vuelo de la foto hacia el carrito al añadir. Decorativo: se omite si la
   clienta pidió reducir el movimiento. */
function volarAlCarrito(origen: HTMLElement | null) {
  if (!origen || typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const destino = document.querySelector<HTMLElement>('[data-testid="cart-link"]');
  const img = origen.querySelector("img");
  if (!destino || !img) return;
  const a = img.getBoundingClientRect();
  const b = destino.getBoundingClientRect();
  const f = img.cloneNode() as HTMLImageElement;
  f.removeAttribute("srcset");
  f.removeAttribute("data-photo");
  f.setAttribute("aria-hidden", "true");
  Object.assign(f.style, {
    position: "fixed",
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    objectFit: "contain",
    zIndex: "80",
    pointerEvents: "none",
    transition: "all .75s cubic-bezier(.5,-0.12,.45,1)",
  });
  document.body.appendChild(f);
  requestAnimationFrame(() => {
    Object.assign(f.style, {
      left: `${b.left + b.width / 2 - 12}px`,
      top: `${b.top + b.height / 2 - 16}px`,
      width: "24px",
      height: "32px",
      opacity: "0.2",
    });
  });
  setTimeout(() => f.remove(), 800);
}

export function LookStage({ look, titulo = "h2" }: { look: LookEscena; titulo?: "h1" | "h2" }) {
  const { add, addLook } = useCart();
  const [tallas, setTallas] = useState<Record<string, string>>({});
  const [cant, setCant] = useState<Record<string, number>>({});
  const [falta, setFalta] = useState<string[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const foto = useRef<HTMLElement>(null);
  const filas = useRef<Record<string, HTMLElement | null>>({});

  const vendibles = look.prendas.filter((p) => p.orderable);
  const porConfirmar = look.prendas.filter((p) => !p.orderable);
  const materiales = [...new Set(look.prendas.map((p) => p.material).filter(Boolean))].join(" · ");
  const Titulo = titulo;

  const cantidad = (id: string) => cant[id] ?? 1;

  function elegirTalla(id: string, t: string) {
    setTallas((s) => ({ ...s, [id]: t }));
    setFalta((f) => f.filter((x) => x !== id));
  }

  function anadirPrenda(p: Product) {
    const t = tallas[p.id];
    if (!t) {
      setFalta([p.id]);
      setAviso(`Elige la talla de ${p.name}.`);
      filas.current[p.id]?.querySelector<HTMLButtonElement>("[data-talla]")?.focus();
      return;
    }
    setAviso(null);
    add(p, t, cantidad(p.id));
    volarAlCarrito(filas.current[p.id]);
  }

  function anadirConjunto() {
    const sinTalla = vendibles.filter((p) => !tallas[p.id]);
    if (sinTalla.length) {
      setFalta(sinTalla.map((p) => p.id));
      setAviso(`Elige la talla de ${sinTalla.map((p) => p.name).join(" y ")}.`);
      filas.current[sinTalla[0].id]?.querySelector<HTMLButtonElement>("[data-talla]")?.focus();
      return;
    }
    const n = addLook(
      vendibles.map((p) => ({ p, size: tallas[p.id], qty: cantidad(p.id) })),
      look.nombre,
    );
    setFalta([]);
    setAviso(
      n && porConfirmar.length
        ? `${porConfirmar.map((p) => p.name).join(" y ")} tiene las tallas por confirmar: consúltala por WhatsApp.`
        : null,
    );
    if (n) volarAlCarrito(foto.current);
  }

  return (
    <section className="grid gap-10 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:gap-14" aria-label={`Look ${look.nombre}`}>
      {/* La foto se muestra completa: el ancho máximo del marco sale de su
          proporción real para que quepa en la altura de la pantalla sin
          recortarla, y el marco se ajusta a ella sin dejar franjas. */}
      <figure
        ref={foto}
        className="mx-auto w-full self-start border border-sand bg-white p-2.5 lg:sticky lg:top-24"
        style={{ maxWidth: `calc(78vh * ${look.imagen.ar} + 1.25rem)` }}
        data-testid="look-foto"
      >
        <Photo image={look.imagen} alt={`Look ${look.nombre}, ${look.collection}`} priority sizes="(max-width: 1024px) 100vw, 55vw" />
        <figcaption className="flex justify-between gap-4 px-1 pt-3 text-[0.6rem] uppercase tracking-[0.2em] text-[color:var(--color-rose-ink)]">
          <span>{look.collection}</span>
          {look.pagina > 0 && <span>Catálogo · página {look.pagina}</span>}
        </figcaption>
      </figure>

      <div>
        <p className="eyebrow">{look.collection} · Shop the look</p>
        <Titulo className="display mt-3 text-[2.3rem] leading-[1.02] md:text-[3rem]" data-testid="look-nombre">
          {look.nombre}
        </Titulo>
        {materiales && <p className="mt-2 text-sm text-ink/70">{materiales}</p>}

        <div id="prendas-del-look" className="mt-7 scroll-mt-28 border-t border-sand">
          {look.prendas.map((p) => {
            const otra = p.images.find((im) => im.src !== look.imagen.src);
            const pide = falta.includes(p.id);
            return (
              <article
                key={p.id}
                ref={(el) => {
                  filas.current[p.id] = el;
                }}
                className="grid grid-cols-[4.6rem_1fr] gap-4 border-b border-sand py-5"
                data-testid="look-prenda"
                data-producto={p.id}
              >
                <Link href={p.href} className="block self-start border border-sand bg-white p-1" aria-label={`Ver la ficha de ${p.name}`}>
                  {otra ? (
                    <Photo image={otra} alt={photoAlt(p)} thumb sizes="80px" />
                  ) : (
                    <span className="grid aspect-[3/4] place-items-center px-1 text-center text-[0.5rem] uppercase leading-relaxed tracking-[0.14em] text-[color:var(--color-rose-ink)]">
                      Se ve en la foto del look
                    </span>
                  )}
                </Link>
                <div>
                  <p className="text-[0.6rem] uppercase tracking-[0.2em] text-[color:var(--color-rose-ink)]">{p.reference}</p>
                  <div className="flex items-baseline justify-between gap-4">
                    <Link href={p.href} className="display text-[1.45rem] hover:text-wine">{p.name}</Link>
                    <span className="display whitespace-nowrap text-[1.25rem]" data-testid="look-prenda-precio">
                      {p.price != null ? cop(p.price) : "Por confirmar"}
                    </span>
                  </div>
                  {p.material && <p className="mt-0.5 text-xs text-ink/70">{p.material}</p>}

                  {p.orderable ? (
                    <>
                      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={`Talla de ${p.name}`}>
                        {p.sizes.map((t) => (
                          <button
                            key={t}
                            type="button"
                            data-talla={t}
                            aria-pressed={tallas[p.id] === t}
                            aria-label={`Talla ${t} de ${p.name}`}
                            onClick={() => elegirTalla(p.id, t)}
                            className={`h-10 min-w-10 border px-2 text-xs transition ${
                              tallas[p.id] === t
                                ? "border-wine bg-wine text-ivory"
                                : pide
                                  ? "border-wine/60 text-ink hover:border-wine"
                                  : "border-ink/25 text-ink hover:border-wine"
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        <div className="flex items-center border border-ink/25" role="group" aria-label={`Cantidad de ${p.name}`}>
                          <button type="button" className="flex h-10 w-10 items-center justify-center text-wine" aria-label={`Quitar una unidad de ${p.name}`} onClick={() => setCant((c) => ({ ...c, [p.id]: Math.max(1, cantidad(p.id) - 1) }))}>
                            <Minus size={14} aria-hidden />
                          </button>
                          <span className="min-w-8 text-center text-sm" data-testid="look-cantidad">{cantidad(p.id)}</span>
                          <button type="button" className="flex h-10 w-10 items-center justify-center text-wine" aria-label={`Añadir una unidad de ${p.name}`} onClick={() => setCant((c) => ({ ...c, [p.id]: Math.min(99, cantidad(p.id) + 1) }))}>
                            <Plus size={14} aria-hidden />
                          </button>
                        </div>
                        <button type="button" className="lnk text-[0.68rem] uppercase tracking-[0.16em]" onClick={() => anadirPrenda(p)} data-testid="look-anadir-prenda">
                          Añadir solo esta prenda
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="mt-3 text-sm text-ink/75">
                      {p.pendingReason ?? "Dato por confirmar."}{" "}
                      <a className="lnk" href={inquiryUrl(p, `La vi en el look ${look.nombre}.`)} target="_blank" rel="noopener noreferrer">
                        Consultar por WhatsApp
                      </a>
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-6 flex items-baseline justify-between gap-4">
          <span className="text-[0.62rem] uppercase tracking-[0.22em] text-[color:var(--color-rose-ink)]">Total del conjunto</span>
          <span className="display text-[2.1rem]" data-testid="look-total">{cop(look.total)}</span>
        </div>
        {porConfirmar.length > 0 && (
          <p className="mt-1 text-xs text-ink/70">
            Incluye {porConfirmar.length === 1 ? "una prenda" : `${porConfirmar.length} prendas`} con tallas por confirmar, que se consulta por WhatsApp.
          </p>
        )}

        <div className="mt-6 grid gap-3">
          <TryOnLook look={{ id: look.id, nombre: look.nombre, collection: look.collection, prendas: look.prendas }} />
          {vendibles.length > 0 && (
            <button type="button" className="btn btn-line w-full" onClick={anadirConjunto} data-testid="look-anadir-conjunto">
              <ShoppingBag size={16} aria-hidden />
              {porConfirmar.length ? "Añadir las prendas disponibles" : "Añadir el conjunto completo"}
            </button>
          )}
        </div>
        {aviso && (
          <p className="mt-3 text-sm text-wine" role="status" data-testid="look-aviso">
            {aviso}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-ink/70">
          Precios del catálogo. La disponibilidad y el envío se confirman por WhatsApp, como en el resto de la tienda.
        </p>
      </div>
    </section>
  );
}
