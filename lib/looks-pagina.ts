import { cop } from "./format";
import type { Look } from "./looks";
import { SITE } from "./site";

/** Rango de tallas numéricas de un conjunto de looks, tal como vienen del catálogo. */
export function rangoTallas(looks: Look[]): string | null {
  const n = looks
    .flatMap((l) => l.prendas.flatMap((p) => p.sizes))
    .map((t) => Number(t))
    .filter((x) => Number.isFinite(x));
  if (!n.length) return null;
  const min = Math.min(...n);
  const max = Math.max(...n);
  return min === max ? String(min) : `${min}–${max}`;
}

export function descripcionLook(l: Look): string {
  const prendas = l.prendas.map((p) => `${p.reference ?? ""} ${p.name}`.trim()).join(" y ");
  return `Look de ${l.collection}: ${prendas}. Conjunto por ${cop(l.total)} en precios del catálogo, con tallas, probador virtual y pedido por WhatsApp.`;
}

/** Datos estructurados de un look: migas y la lista de sus prendas. */
export function ldLook(l: Look) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE.url + "/" },
        { "@type": "ListItem", position: 2, name: "Shop the Look", item: SITE.url + "/shop-the-look" },
        { "@type": "ListItem", position: 3, name: l.nombre, item: SITE.url + l.href },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: l.nombre,
      url: SITE.url + l.href,
      image: SITE.url + l.imagen.src,
      numberOfItems: l.prendas.length,
      itemListElement: l.prendas.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": "Product",
          name: `${p.name}${p.reference ? ` ${p.reference}` : ""}`,
          sku: p.id,
          url: SITE.url + p.href,
          brand: { "@type": "Brand", name: p.brandName },
          image: p.images.map((im) => SITE.url + im.src),
          /* Igual que en la ficha: la oferta sólo se declara si se puede pedir. */
          ...(p.orderable && p.price != null && {
            offers: {
              "@type": "Offer",
              priceCurrency: "COP",
              price: p.price,
              url: SITE.url + p.href,
              availability: "https://schema.org/InStock",
              seller: { "@type": "Organization", name: "PLUS MODA" },
            },
          }),
        },
      })),
    },
  ];
}
