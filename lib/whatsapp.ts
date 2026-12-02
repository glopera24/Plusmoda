import { cop } from "./format";
import { BRANDS, whatsappUrl } from "./site";
import type { BrandSlug, CartLine, Product } from "./types";

export interface Customer {
  name?: string;
  city?: string;
  notes?: string;
}

export function lineTotal(l: CartLine) {
  return l.price * l.qty;
}

export function cartTotal(lines: CartLine[]) {
  return lines.reduce((s, l) => s + lineTotal(l), 0);
}

export function groupByBrand(lines: CartLine[]) {
  const order: BrandSlug[] = ["makarena", "morelly"];
  return order
    .map((b) => ({ brand: b, lines: lines.filter((l) => l.brand === b) }))
    .filter((g) => g.lines.length > 0);
}

export function buildOrderMessage(lines: CartLine[], c: Customer = {}): string {
  const out: string[] = [];
  out.push("Hola PLUS MODA, quiero hacer este pedido. Entiendo que la disponibilidad y el pago se confirman por este chat.");
  if (c.name?.trim()) out.push(`Nombre: ${c.name.trim()}`);
  if (c.city?.trim()) out.push(`Ciudad: ${c.city.trim()}`);
  out.push("");
  for (const g of groupByBrand(lines)) {
    out.push(`*${BRANDS[g.brand].collection}*`);
    g.lines.forEach((l, i) => {
      const ref = l.reference ?? "Sin referencia";
      const look = l.look ? ` | Look: ${l.look}` : "";
      out.push(`${i + 1}. ${ref} ${l.name} | Talla ${l.size} | ${l.qty} x ${cop(l.price)} = ${cop(lineTotal(l))}${look}`);
    });
    out.push(`Subtotal ${BRANDS[g.brand].name}: ${cop(cartTotal(g.lines))}`);
    out.push("");
  }
  out.push(`*TOTAL: ${cop(cartTotal(lines))}* (precios del catálogo, sin envío)`);
  if (c.notes?.trim()) {
    out.push("");
    out.push(`Notas: ${c.notes.trim()}`);
  }
  return out.join("\n");
}

export function orderUrl(lines: CartLine[], c: Customer = {}) {
  return whatsappUrl(buildOrderMessage(lines, c));
}

export function inquiryUrl(p: Pick<Product, "brandName" | "collection" | "reference" | "name"> & { price?: number | null }, topic = "") {
  const msg = `Hola PLUS MODA, quiero consultar por ${p.collection}: ${p.reference ?? "sin referencia"} ${p.name}.${topic ? " " + topic : ""}`;
  return whatsappUrl(msg);
}
