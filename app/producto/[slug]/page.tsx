import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { ProductCard } from "@/components/ProductCard";
import { allProducts, productBySlug, related } from "@/lib/products";
import { looksDeProducto } from "@/lib/looks";
import { cop } from "@/lib/format";
import { Photo } from "@/components/Photo";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return allProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) return {};
  const title = `${p.name}${p.reference ? ` ${p.reference}` : ""} · ${p.collection}`;
  const description = `${p.category} ${p.name} de ${p.collection}${p.material ? `, en ${p.material.toLowerCase()}` : ""}${p.price != null ? `. Precio ${"$" + p.price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")} COP` : ""}. Pedido por WhatsApp.`;
  return {
    title,
    description,
    alternates: { canonical: p.href },
    openGraph: { title, description, images: p.images[0] ? [{ url: p.images[0].src }] : undefined, type: "website" },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = productBySlug(slug);
  if (!p) notFound();
  const rel = related(p);
  const enLooks = looksDeProducto(p.id).slice(0, 3);
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${p.name}${p.reference ? ` ${p.reference}` : ""}`,
    sku: p.id,
    brand: { "@type": "Brand", name: p.brandName },
    category: p.category,
    material: p.material ?? undefined,
    image: p.images.map((i) => SITE.url + i.src),
    /* La oferta solo se declara cuando la prenda se puede pedir de verdad.
       Una referencia con un dato pendiente tiene precio, pero no es una oferta
       que podamos atender, y Google exige que lo declarado sea accionable. */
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
  };
  return (
    <>
      <nav aria-label="Ruta" className="container-x pt-6 text-xs uppercase tracking-[0.14em] text-ink/70">
        <Link href="/" className="hover:text-wine">Inicio</Link> / <Link href={`/coleccion/${p.brand}`} className="hover:text-wine">{p.collection}</Link> / <span className="text-ink">{p.name}</span>
      </nav>
      <ProductDetail key={p.id} p={p} />
      {enLooks.length > 0 && (
        <section className="container-x mt-6 border-t border-sand pt-10" aria-labelledby="enlooks" data-testid="ficha-looks">
          <p className="eyebrow">Shop the look</p>
          <h2 id="enlooks" className="display mt-2 text-4xl">Llévala en un look</h2>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {enLooks.map((l) => (
              <li key={l.id}>
                <Link href={l.href} className="group grid grid-cols-[6.5rem_1fr] items-center gap-4">
                  <span className="block border border-sand bg-white p-1 transition group-hover:border-rose">
                    <Photo image={l.imagen} alt={`Look ${l.nombre}`} mode="contain" boxRatio={0.72} thumb sizes="110px" />
                  </span>
                  <span>
                    <span className="display block text-[1.3rem] leading-tight group-hover:text-wine">{l.nombre}</span>
                    <span className="mt-1 block text-sm text-ink/70">{l.prendas.length} prendas · {cop(l.total)}</span>
                    <span className="lnk mt-2 inline-block text-xs uppercase tracking-[0.16em]">Ver el look</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {rel.length > 0 && (
        <section className="container-x mt-6" aria-labelledby="rel">
          <h2 id="rel" className="display text-4xl">Más de {p.collection}</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {rel.map((r) => (<ProductCard key={r.id} p={r} />))}
          </div>
        </section>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
