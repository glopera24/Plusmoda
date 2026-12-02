import type { Metadata } from "next";
import Link from "next/link";
import { CatalogView } from "@/components/CatalogView";
import { allProducts } from "@/lib/products";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Catálogo de ropa curvy y plus size",
  description:
    "Las 135 prendas de MAK@RENA CURVY y MORELLY: blusas, vestidos, pantalones, conjuntos y bodys en tallas 10 a 26. Filtra por tipo, talla, precio y tela.",
  alternates: { canonical: "/catalogo" },
  openGraph: { title: "Catálogo completo | PLUS MODA", type: "website" },
};

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const products = allProducts();
  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Catálogo completo de PLUS MODA",
      url: `${SITE.url}/catalogo`,
      isPartOf: { "@type": "WebSite", name: "PLUS MODA", url: SITE.url },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: products.length,
        itemListElement: products.slice(0, 60).map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${p.name}${p.reference ? ` ${p.reference}` : ""}`,
          url: SITE.url + p.href,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE.url },
        { "@type": "ListItem", position: 2, name: "Catálogo", item: `${SITE.url}/catalogo` },
      ],
    },
  ];
  return (
    <>
      <nav aria-label="Ruta" className="container-x pt-6 text-[0.6rem] uppercase tracking-[0.18em] text-ink/70">
        <Link href="/" className="transition hover:text-[color:var(--color-rose-ink)]">Inicio</Link>
        {" / "}
        <span className="text-ink">Catálogo</span>
      </nav>
      <section className="container-x pb-4 pt-8">
        <p className="eyebrow">Catálogo</p>
        <h1 className="display mt-2 text-[2.8rem] leading-[1.02] md:text-6xl">Todas las prendas</h1>
        <p className="mt-3 max-w-xl text-ink/70">
          {products.length} referencias de dos colecciones independientes. Cada una conserva su propio precio y sus propias tallas.
        </p>
      </section>
      <CatalogView products={products} initial={sp} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
