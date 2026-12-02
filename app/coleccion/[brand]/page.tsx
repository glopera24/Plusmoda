import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CatalogView } from "@/components/CatalogView";
import { Photo, photoAlt } from "@/components/Photo";
import { productsByBrand } from "@/lib/products";
import { looksByBrand } from "@/lib/lookbook";
import { BRANDS, SITE } from "@/lib/site";
import type { BrandSlug } from "@/lib/types";

export function generateStaticParams() {
  return [{ brand: "makarena" }, { brand: "morelly" }];
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const b = BRANDS[brand as BrandSlug];
  if (!b) return {};
  const list = productsByBrand(b.slug);
  const tipos = [...new Set(list.map((p) => p.category.toLowerCase()))].slice(0, 4).join(", ");
  return {
    title: `${b.collection}, moda curvy y plus size`,
    description: `${list.length} referencias de ${b.collection} en PLUS MODA: ${tipos}. ${b.blurb} Pedidos por WhatsApp en Colombia.`,
    alternates: { canonical: b.path },
    openGraph: {
      title: `${b.collection} | PLUS MODA`,
      description: b.blurb,
      type: "website",
      images: list[0]?.images[0] ? [{ url: list[0].images[0].src }] : undefined,
    },
  };
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ brand: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { brand } = await params;
  const b = BRANDS[brand as BrandSlug];
  if (!b) notFound();
  const sp = await searchParams;
  const products = productsByBrand(b.slug);
  const hero = products.find((p) => p.orderable && !p.images[0]?.label) ?? products[0];
  const looks = looksByBrand(b.slug);
  const tallas = [...new Set(products.map((p) => p.sizesText).filter((x): x is string => !!x))].sort();

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: `${b.collection} en PLUS MODA`,
      url: SITE.url + b.path,
      description: b.blurb,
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
        { "@type": "ListItem", position: 2, name: b.collection, item: SITE.url + b.path },
      ],
    },
  ];

  return (
    <>
      <nav aria-label="Ruta" className="container-x pt-6 text-[0.6rem] uppercase tracking-[0.18em] text-ink/70">
        <Link href="/" className="transition hover:text-[color:var(--color-rose-ink)]">Inicio</Link>
        {" / "}
        <span className="text-ink">{b.collection}</span>
      </nav>

      <section className="container-x grid items-center gap-8 pb-10 pt-6 md:grid-cols-[1.25fr_1fr] md:gap-14 lg:pb-14">
        <div>
          <p className="eyebrow">Colección</p>
          <h1 className="display mt-3 text-[2.9rem] leading-[1.01] text-wine md:text-[4.4rem]">{b.collection}</h1>
          <p className="mt-5 max-w-[44ch] text-lg leading-relaxed text-ink/70">{b.blurb}</p>
          <p className="mt-6 text-[0.62rem] uppercase tracking-[0.2em] text-[color:var(--color-rose-ink)]">
            {products.length} referencias · precios y tallas propios de esta colección
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {tallas.map((t) => (
              <span key={t} className="border border-sand bg-white/60 px-3 py-1.5 text-xs text-wine">Tallas {t}</span>
            ))}
          </div>
          {looks.length > 0 && (
            <Link href="/lookbook" className="lnk mt-7 inline-block">
              Ver {looks.length} conjuntos de esta colección
            </Link>
          )}
        </div>
        {hero && (
          <div className="bg-air">
            <Photo image={hero.images[0]} alt={photoAlt(hero)} priority sizes="(max-width: 768px) 92vw, 38vw" />
          </div>
        )}
      </section>

      <CatalogView products={products} lockedBrand={b.slug} initial={sp} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
