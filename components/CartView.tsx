"use client";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, Trash2, MessageCircle } from "lucide-react";
import { useCart } from "@/lib/cart";
import { cop } from "@/lib/format";
import { BRANDS } from "@/lib/site";
import { cartTotal, groupByBrand, lineTotal, orderUrl } from "@/lib/whatsapp";

export function CartView() {
  const { lines, ready, setQty, setSize, remove, clear } = useCart();
  const [c, setC] = useState({ name: "", city: "", notes: "" });

  if (!ready) return <div className="container-x py-24 text-center text-ink/70">Cargando tu carrito…</div>;

  if (lines.length === 0)
    return (
      <div className="container-x py-24 text-center" data-testid="cart-empty">
        <p className="display text-5xl">Tu carrito está vacío</p>
        <p className="mt-3 text-ink/70">Explora las colecciones y agrega las prendas que te gusten.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/coleccion/makarena" className="btn btn-wine">MAK@RENA CURVY</Link>
          <Link href="/coleccion/morelly" className="btn btn-line">MORELLY</Link>
        </div>
      </div>
    );

  const groups = groupByBrand(lines);
  const total = cartTotal(lines);
  const items = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <div className="container-x grid grid-cols-1 gap-12 py-10 lg:grid-cols-[1.6fr_1fr]">
      <div>
        {groups.map((g) => (
          <section key={g.brand} className="mb-10" aria-labelledby={`g-${g.brand}`} data-testid={`group-${g.brand}`}>
            <div className="flex items-baseline justify-between border-b border-ink pb-2">
              <h2 id={`g-${g.brand}`} className="display text-3xl text-wine">{BRANDS[g.brand].collection}</h2>
              <p className="text-sm text-ink/70">Subtotal {cop(cartTotal(g.lines))}</p>
            </div>
            <ul className="divide-y divide-sand">
              {g.lines.map((l) => (
                <li key={l.key} className="grid grid-cols-[5.5rem_1fr] gap-4 py-5 sm:grid-cols-[7rem_1fr]" data-testid="cart-line">
                  <Link href={l.href} className="block bg-air">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={l.image} alt={l.name} data-photo="producto" className="h-auto w-full object-contain" />
                  </Link>
                  <div className="flex flex-col">
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="text-[0.7rem] uppercase tracking-[0.16em] text-ink/70">{l.reference ?? "Sin referencia"}</p>
                        <Link href={l.href} className="display text-2xl hover:text-wine">{l.name}</Link>
                        <p className="text-xs text-ink/70">{l.brandName}{l.look ? ` · Del look ${l.look}` : ""}</p>
                      </div>
                      <p className="whitespace-nowrap text-sm font-medium" data-testid="line-total">{cop(lineTotal(l))}</p>
                    </div>
                    <div className="mt-auto flex flex-wrap items-end gap-4 pt-4">
                      <label className="text-xs text-ink/70">
                        Talla
                        <select
                          value={l.size}
                          onChange={(e) => setSize(l.key, e.target.value)}
                          className="mt-1 block border border-ink/30 bg-ivory px-3 py-2 text-sm"
                          data-testid="line-size"
                        >
                          {l.sizes.map((s) => (<option key={s} value={s}>{s}</option>))}
                        </select>
                      </label>
                      <div className="flex items-center border border-ink/30" role="group" aria-label={`Cantidad de ${l.name}`}>
                        <button type="button" className="p-2.5" aria-label="Menos" onClick={() => setQty(l.key, l.qty - 1)}><Minus size={14} /></button>
                        <span className="w-8 text-center text-sm" data-testid="line-qty">{l.qty}</span>
                        <button type="button" className="p-2.5" aria-label="Más" onClick={() => setQty(l.key, l.qty + 1)}><Plus size={14} /></button>
                      </div>
                      <p className="text-xs text-ink/70">{cop(l.price)} c/u</p>
                      <button type="button" onClick={() => remove(l.key)} className="ml-auto flex items-center gap-1 text-xs underline underline-offset-4 hover:text-wine" data-testid="line-remove">
                        <Trash2 size={14} aria-hidden /> Quitar
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <button type="button" onClick={clear} className="text-sm underline underline-offset-4 hover:text-wine" data-testid="clear-cart">Vaciar carrito</button>
      </div>

      <aside className="h-fit border border-sand bg-white/60 p-6 lg:sticky lg:top-28" aria-label="Resumen del pedido">
        <h2 className="display text-3xl">Resumen</h2>
        <dl className="mt-4 space-y-2 text-sm">
          {groups.map((g) => (
            <div key={g.brand} className="flex justify-between"><dt>{BRANDS[g.brand].name}</dt><dd>{cop(cartTotal(g.lines))}</dd></div>
          ))}
          <div className="flex justify-between border-t border-ink pt-3 text-base font-medium">
            <dt>Total ({items} {items === 1 ? "prenda" : "prendas"})</dt>
            <dd data-testid="cart-total">{cop(total)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-ink/70">Suma de los precios individuales del catálogo. No incluye envío.</p>

        <div className="mt-6 space-y-3">
          <label className="block text-xs text-ink/70">Tu nombre (opcional)
            <input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} maxLength={80} autoComplete="name" className="mt-1 w-full border border-ink/30 bg-ivory px-3 py-2.5 text-sm" data-testid="c-name" />
          </label>
          <label className="block text-xs text-ink/70">Ciudad (opcional)
            <input value={c.city} onChange={(e) => setC({ ...c, city: e.target.value })} maxLength={60} autoComplete="address-level2" className="mt-1 w-full border border-ink/30 bg-ivory px-3 py-2.5 text-sm" data-testid="c-city" />
          </label>
          <label className="block text-xs text-ink/70">Notas (colores, dudas)
            <textarea value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} maxLength={400} rows={3} className="mt-1 w-full border border-ink/30 bg-ivory px-3 py-2.5 text-sm" data-testid="c-notes" />
          </label>
        </div>

        <a href={orderUrl(lines, c)} target="_blank" rel="noopener noreferrer" className="btn btn-wine mt-6 w-full" data-testid="send-whatsapp">
          <MessageCircle size={18} aria-hidden /> Enviar pedido por WhatsApp
        </a>
        <p className="mt-3 text-xs leading-relaxed text-ink/70">
          Se abrirá WhatsApp con tu pedido escrito. No se envía hasta que lo envíes tú. La disponibilidad y el pago se confirman por ese chat.
        </p>
      </aside>
    </div>
  );
}
