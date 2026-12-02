"use client";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";
import { cartTotal, groupByBrand } from "@/lib/whatsapp";
import { BRANDS } from "@/lib/site";

/** Carrito lateral: se abre al agregar una prenda y desde el icono del encabezado. */
export function CartDrawer() {
  const { lines, drawer, closeDrawer, setQty, remove } = useCart();
  if (!drawer) return null;
  const grupos = groupByBrand(lines);
  const total = cartTotal(lines);

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Tu pedido" data-testid="cart-drawer">
      <button className="absolute inset-0 bg-ink/50" aria-label="Cerrar el carrito" onClick={closeDrawer} />
      <div className="relative flex h-full w-[92%] max-w-md flex-col bg-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-sand px-5 py-4">
          <h2 className="display text-2xl">Tu pedido</h2>
          <button onClick={closeDrawer} aria-label="Cerrar" className="flex h-11 w-11 items-center justify-center" data-testid="cart-drawer-close">
            <X size={20} aria-hidden />
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <ShoppingBag size={34} aria-hidden className="text-[color:var(--color-rose-ink)]" />
            <p className="display text-2xl">Tu carrito está vacío</p>
            <p className="text-sm text-ink/70">Agrega prendas de MAK@RENA o MORELLY y las reunimos en un solo pedido.</p>
            <Link href="/catalogo" onClick={closeDrawer} className="btn btn-wine">Ver el catálogo</Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              {grupos.map((g) => (
                <section key={g.brand} aria-label={BRANDS[g.brand].collection}>
                  <h3 className="mt-5 text-[0.6rem] font-medium uppercase tracking-[0.24em] text-[color:var(--color-rose-ink)]">
                    {BRANDS[g.brand].collection}
                  </h3>
                  {g.lines.map((l) => (
                    <div key={l.key} className="grid grid-cols-[4.6rem_1fr] gap-3 border-b border-sand py-4" data-testid="drawer-line">
                      <Link href={l.href} onClick={closeDrawer} className="block bg-air">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={l.image} alt={l.name} loading="lazy" data-photo="producto" className="h-auto w-full object-contain" />
                      </Link>
                      <div className="min-w-0">
                        <Link href={l.href} onClick={closeDrawer} className="display block text-lg leading-tight transition hover:text-[color:var(--color-rose-ink)]">
                          {l.name}
                        </Link>
                        <p className="mt-0.5 text-[0.58rem] uppercase tracking-[0.2em] text-ink/70">
                          {l.reference ?? "Sin referencia"} · Talla {l.size}
                        </p>
                        {l.look && <p className="mt-0.5 text-xs text-ink/70" data-testid="cart-line-look">Del look {l.look}</p>}
                        <p className="mt-1 text-sm font-medium text-wine">{cop(l.price)}</p>
                        <div className="mt-2 flex items-center gap-3">
                          <span className="inline-flex items-center border border-ink/15">
                            <button className="flex h-8 w-8 items-center justify-center" aria-label="Menos" onClick={() => setQty(l.key, l.qty - 1)}>
                              <Minus size={13} aria-hidden />
                            </button>
                            <span className="min-w-7 text-center text-sm">{l.qty}</span>
                            <button className="flex h-8 w-8 items-center justify-center" aria-label="Más" onClick={() => setQty(l.key, l.qty + 1)}>
                              <Plus size={13} aria-hidden />
                            </button>
                          </span>
                          <button className="text-xs text-ink/70 underline underline-offset-4 transition hover:text-wine" onClick={() => remove(l.key)}>
                            Quitar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </section>
              ))}
            </div>

            <div className="border-t border-sand px-5 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-ink/70">Total</span>
                <span className="display text-2xl text-wine" data-testid="drawer-total">{cop(total)}</span>
              </div>
              <p className="mt-1 text-xs text-ink/70">El envío se acuerda por WhatsApp. No hay pago en línea.</p>
              <Link href="/carrito" onClick={closeDrawer} className="btn btn-wine mt-4 w-full">Revisar y enviar el pedido</Link>
              <button onClick={closeDrawer} className="mt-3 w-full text-xs uppercase tracking-[0.18em] text-ink/70 transition hover:text-wine">
                Seguir viendo prendas
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
