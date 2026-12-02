"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Minus, Plus, ShoppingBag, X, ZoomIn } from "lucide-react";
import { Photo, photoAlt } from "./Photo";
import { TryOn } from "./TryOn";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";
import { inquiryUrl } from "@/lib/whatsapp";
import type { Product } from "@/lib/types";

export function ProductDetail({ p }: { p: Product }) {
  const { add } = useCart();
  const [idx, setIdx] = useState(0);
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState(false);
  const [zoom, setZoom] = useState(false);
  const img = p.images[idx] ?? p.images[0];

  useEffect(() => {
    document.body.style.overflow = zoom ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [zoom]);

  const submit = () => {
    if (!size) {
      setErr(true);
      return;
    }
    add(p, size, qty);
  };

  return (
    <>
      <div className="container-x grid grid-cols-1 gap-10 py-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-10">
        {/* Galería: la fotografía se ve completa en todos los tamaños. */}
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          {p.images.length > 1 && (
            <ul className="flex gap-2 sm:w-[4.6rem] sm:flex-col" aria-label="Fotografías">
              {p.images.map((im, i) => (
                <li key={im.src}>
                  <button
                    type="button"
                    onClick={() => setIdx(i)}
                    aria-label={`Ver fotografía ${i + 1}`}
                    aria-current={i === idx}
                    className={`block w-16 border bg-air p-0.5 transition sm:w-full ${
                      i === idx ? "border-rose" : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={im.small} alt="" width={im.w} height={im.h} loading="lazy" data-photo="producto" className="h-auto w-full object-contain" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setZoom(true)}
              aria-label="Ampliar la fotografía"
              className="group relative block w-full cursor-zoom-in bg-air"
            >
              {img && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img.src}
                  srcSet={`${img.small} 320w, ${img.thumb} 640w, ${img.src} ${img.w}w`}
                  sizes="(max-width: 1024px) 94vw, 52vw"
                  alt={photoAlt(p)}
                  width={img.w}
                  height={img.h}
                  fetchPriority="high"
                  data-photo="producto"
                  data-testid="main-image"
                  className="mx-auto h-auto max-h-[80vh] w-auto max-w-full object-contain"
                />
              )}
              <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center bg-ivory/90 text-wine opacity-0 transition group-hover:opacity-100">
                <ZoomIn size={16} aria-hidden />
              </span>
            </button>
            {img?.label && (
              <p className="bg-wine px-4 py-2.5 text-xs leading-relaxed text-ivory/90">
                Fotografía tomada del catálogo impreso, con su etiqueta. Se muestra completa, sin recortar.
              </p>
            )}
            <p className="mt-2.5 text-[0.68rem] text-ink/70">
              Página {p.catalogPages.join(", ")} del catálogo de {p.brandName} · toca la foto para ampliarla
            </p>
          </div>
        </div>

        <div>
          <p className="eyebrow">{p.collection}</p>
          <h1 className="display mt-2.5 text-[2.6rem] leading-[1.02] md:text-[3.6rem]" data-testid="product-name">
            {p.name}
          </h1>
          <p className="mt-2.5 text-[0.62rem] uppercase tracking-[0.2em] text-ink/70" data-testid="product-ref">
            Ref. {p.reference ?? "sin referencia"} · {p.category}
          </p>
          <p className="display mt-6 text-[2rem] text-wine" data-testid="product-price">
            {p.price != null ? cop(p.price) : "Precio por confirmar"}
          </p>
          <p className="mt-1 text-xs text-ink/70">Precio en pesos colombianos según el catálogo de {p.brandName}.</p>

          {p.pendingReason && (
            <p className="mt-6 border-l-2 border-rose bg-white px-4 py-3.5 text-sm leading-relaxed" data-testid="pending-note">
              {p.pendingReason} Escríbenos por WhatsApp y te confirmamos el dato antes de pedir.
            </p>
          )}

          {p.orderable ? (
            <>
              <fieldset className="mt-8 border-0 p-0">
                <legend className="mb-3 p-0 text-[0.68rem] font-medium uppercase tracking-[0.18em]">
                  Talla {size ? <span className="text-[color:var(--color-rose-ink)]">· {size}</span> : <span className="text-ink/70">(elige una)</span>}
                </legend>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Talla">
                  {p.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={size === s}
                      onClick={() => {
                        setSize(s);
                        setErr(false);
                      }}
                      data-testid={`size-${s}`}
                      className={`min-h-11 min-w-[3rem] border px-4 py-2 text-sm transition ${
                        size === s ? "border-wine bg-wine text-ivory" : "border-ink/20 hover:border-rose"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                {err && (
                  <p role="alert" className="mt-2.5 text-sm text-wine" data-testid="size-error">
                    Elige una talla para agregar al carrito.
                  </p>
                )}
                <p className="mt-3 text-xs leading-relaxed text-ink/70">
                  Catálogo: tallas {p.sizesText}.{" "}
                  {p.sizes.every((s) => /^\d+$/.test(s))
                    ? "Mostramos las tallas pares del rango."
                    : "Estas prendas se piden por par de tallas."}{" "}
                  <Link href="/tallas" className="border-b border-powder text-[color:var(--color-rose-ink)] transition hover:border-rose">
                    ¿Cuál es mi talla?
                  </Link>
                </p>
              </fieldset>

              <div className="mt-6 flex flex-wrap items-center gap-3.5">
                <div className="flex items-center border border-ink/20" role="group" aria-label="Cantidad">
                  <button type="button" className="flex h-12 w-12 items-center justify-center" aria-label="Menos" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                    <Minus size={15} aria-hidden />
                  </button>
                  <span className="w-9 text-center text-sm" data-testid="qty">{qty}</span>
                  <button type="button" className="flex h-12 w-12 items-center justify-center" aria-label="Más" onClick={() => setQty((q) => Math.min(99, q + 1))}>
                    <Plus size={15} aria-hidden />
                  </button>
                </div>
                <button type="button" onClick={submit} className="btn btn-wine flex-1 sm:flex-none sm:min-w-[16rem]" data-testid="add-to-cart">
                  <ShoppingBag size={17} aria-hidden /> Agregar al carrito
                </button>
              </div>
            </>
          ) : (
            <a
              href={inquiryUrl(p, "Necesito confirmar el dato pendiente antes de pedir.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-wine mt-8"
              data-testid="inquire"
            >
              <MessageCircle size={17} aria-hidden /> Consultar por WhatsApp
            </a>
          )}

          <TryOn producto={p} />

          <dl className="mt-9 border-t border-sand text-sm">
            {(
              [
                ["Colección", p.collection],
                ["Referencia", p.reference ?? "Sin referencia"],
                ["Tipo", p.category],
                ["Tela", p.material ?? "Por confirmar"],
                [
                  "Colores",
                  p.colorsText === "varios"
                    ? "Varios. Consulta los disponibles por WhatsApp."
                    : p.colorsText === "único"
                      ? "Color único"
                      : p.colorsText,
                ],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-sand py-3">
                <dt className="text-ink/70">{k}</dt>
                <dd className="m-0">{v}</dd>
              </div>
            ))}
          </dl>

          {p.lookWith.length > 0 && (
            <p className="mt-5 text-sm leading-relaxed text-ink/70">
              En la misma fotografía también aparece:{" "}
              {p.lookWith.map((lw, i) => (
                <span key={lw.text}>
                  {i > 0 && ", "}
                  {lw.href ? (
                    <Link href={lw.href} className="border-b border-sand transition hover:border-rose hover:text-[color:var(--color-rose-ink)]">
                      {lw.text}
                    </Link>
                  ) : (
                    lw.text
                  )}
                </span>
              ))}
              .
            </p>
          )}

          <div className="mt-8 border-t border-sand">
            {[
              ["Envío y entrega", "El envío se acuerda por WhatsApp al confirmar el pedido. Las condiciones y tarifas están pendientes de definición comercial, así que no publicamos un valor que luego cambie."],
              ["Cambios", "La política de cambios está pendiente de definición. Consúltala por WhatsApp antes de pedir."],
              ["Cómo pedir", "Agrega las prendas al carrito, revisa tallas y cantidades y pulsa el botón de WhatsApp. Se abre el chat con tu pedido escrito: referencias, tallas, cantidades, precios y total. Tú lo envías y ahí confirmamos disponibilidad y pago."],
            ].map(([t, d]) => (
              <details key={t} className="group border-b border-sand">
                <summary className="flex cursor-pointer items-center justify-between py-4 text-[0.66rem] font-medium uppercase tracking-[0.18em]">
                  {t}
                  <span aria-hidden className="text-xl text-[color:var(--color-rose-ink)] transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="pb-4 text-sm leading-relaxed text-ink/70">{d}</p>
              </details>
            ))}
          </div>

          <p className="mt-6 text-xs leading-relaxed text-ink/70">
            Tu pedido no se envía hasta que presiones el botón de WhatsApp en el carrito. La disponibilidad, el color y
            el pago se confirman por ese chat.
          </p>
        </div>
      </div>

      {zoom && img && (
        <div className="fixed inset-0 z-[80] grid place-items-center p-3" role="dialog" aria-modal="true" aria-label={`${p.name} ampliada`}>
          <button className="absolute inset-0 bg-ink/85" aria-label="Cerrar" onClick={() => setZoom(false)} />
          <button
            onClick={() => setZoom(false)}
            aria-label="Cerrar"
            className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center bg-ivory text-ink"
          >
            <X size={20} aria-hidden />
          </button>
          {/* Ampliar es ver la foto más grande, nunca recortada. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.src}
            alt={photoAlt(p)}
            width={img.w}
            height={img.h}
            data-photo="producto"
            data-testid="zoom-image"
            className="relative max-h-[94vh] w-auto max-w-[96vw] object-contain"
          />
        </div>
      )}
    </>
  );
}

/** Vista rápida: la ficha esencial sin salir del catálogo. */
export function QuickViewContent({ p, onClose }: { p: Product; onClose: () => void }) {
  const { add } = useCart();
  const [size, setSize] = useState<string | null>(p.sizes.length === 1 ? p.sizes[0] : null);
  const img = p.images[0];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr]">
      <div className="bg-air">{img && <Photo image={img} alt={photoAlt(p)} sizes="(max-width: 640px) 92vw, 34vw" />}</div>
      <div className="p-6 sm:p-8">
        <p className="eyebrow">{p.collection}</p>
        <h2 className="display mt-2 text-[1.9rem] leading-tight">{p.name}</h2>
        <p className="mt-1.5 text-[0.6rem] uppercase tracking-[0.2em] text-ink/70">
          Ref. {p.reference ?? "sin referencia"}
        </p>
        <p className="display mt-4 text-2xl text-wine">{p.price != null ? cop(p.price) : "Precio por confirmar"}</p>

        {p.orderable ? (
          <>
            <div className="mt-5 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Talla">
              {p.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={size === s}
                  onClick={() => setSize(s)}
                  className={`min-h-10 min-w-11 border px-3 py-1.5 text-sm transition ${
                    size === s ? "border-wine bg-wine text-ivory" : "border-ink/20 hover:border-rose"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              className="btn btn-wine mt-5 w-full"
              data-testid="quick-add"
              onClick={() => {
                if (!size) return;
                add(p, size, 1);
                onClose();
              }}
              aria-disabled={!size}
            >
              <ShoppingBag size={16} aria-hidden /> Agregar al carrito
            </button>
            {!size && <p className="mt-2 text-xs text-ink/70">Elige una talla para continuar.</p>}
          </>
        ) : (
          <p className="mt-5 border-l-2 border-rose bg-ivory px-3.5 py-3 text-sm">{p.pendingReason}</p>
        )}

        <Link href={p.href} className="lnk mt-6 inline-block" onClick={onClose}>
          Ver la ficha completa
        </Link>
      </div>
    </div>
  );
}
