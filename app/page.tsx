import Link from "next/link";
import { ArrowRight, MessageCircle, MousePointerClick, ShoppingBag } from "lucide-react";
import { Photo, photoAlt } from "@/components/Photo";
import { ProductCard } from "@/components/ProductCard";
import { Reveal } from "@/components/Reveal";
import { JustifiedGrid } from "@/components/Grids";
import { allProducts, productsByBrand } from "@/lib/products";
import { looks } from "@/lib/lookbook";
import { BRANDS, SITE } from "@/lib/site";
import type { BrandSlug, Product } from "@/lib/types";

/** Prendas con foto limpia y datos completos: las que mejor representan la tienda. */
function vitrina(brand: BrandSlug) {
  return productsByBrand(brand).filter((p) => p.orderable && !p.images[0]?.label);
}
/** Orden del catálogo impreso. Es el único criterio real de "primero": no hay fecha de ingreso. */
function porPagina(list: Product[]) {
  return [...list].sort((a, b) => (a.catalogPages[0] ?? 99) - (b.catalogPages[0] ?? 99));
}

export default function Home() {
  const mak = vitrina("makarena");
  const mor = vitrina("morelly");
  const total = allProducts().length;
  const categorias = [...new Map(allProducts().map((p) => [p.categorySlug, p])).values()]
    .map((p) => ({
      slug: p.categorySlug,
      label: p.category,
      n: allProducts().filter((q) => q.categorySlug === p.categorySlug).length,
    }))
    .sort((a, b) => b.n - a.n);

  const heroA = mak[3] ?? mak[0];
  const heroB = mor.find((p) => p.id === "morelly-bl-280") ?? mor[1] ?? mor[0];
  const panel = { makarena: mak[8] ?? mak[0], morelly: mor.find((p) => p.id === "morelly-bl-442") ?? mor[6] ?? mor[0] };
  const primeras = [...porPagina(mak).slice(0, 2), ...porPagina(mor).slice(0, 2)];
  const editorial = mak[12] ?? mak[5];
  const tresLooks = looks().slice(0, 3);

  const ld = {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: "PLUS MODA",
    url: SITE.url,
    slogan: SITE.tagline,
    description: SITE.description,
    areaServed: { "@type": "Country", name: "Colombia" },
    currenciesAccepted: "COP",
    brand: [
      { "@type": "Brand", name: "MAK@RENA CURVY" },
      { "@type": "Brand", name: "MORELLY" },
    ],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: `+${SITE.whatsapp}`,
      areaServed: "CO",
      availableLanguage: "es",
    },
  };

  return (
    <>
      {/* ── Portada editorial ── */}
      <section className="overflow-hidden">
        <div className="container-x grid grid-cols-1 items-center gap-10 py-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-20">
          <div>
            <p className="eyebrow hero-in">Moda curvy y plus size · Colombia</p>
            <h1 className="display hero-in-2 mt-5 text-[3.2rem] leading-[0.98] text-wine sm:text-7xl lg:text-[5.4rem]">
              Tu estilo<br />no tiene <em>límites</em>
            </h1>
            <p className="hero-in-3 mt-7 max-w-[34ch] text-lg leading-relaxed text-ink/70">
              Dos colecciones con carácter propio, MAK@RENA CURVY y MORELLY, reunidas en una sola boutique.
              Tallas del 10 al 26.
            </p>
            <div className="hero-in-3 mt-9 flex flex-wrap gap-3">
              <Link href={BRANDS.makarena.path} className="btn btn-wine">Ver MAK@RENA</Link>
              <Link href={BRANDS.morelly.path} className="btn btn-line">Ver MORELLY</Link>
            </div>
            <dl className="hero-in-3 mt-11 flex flex-wrap gap-x-12 gap-y-5 border-t border-sand pt-7">
              {[
                [String(total), "referencias"],
                ["10–26", "rango de tallas"],
                ["2", "colecciones"],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="display text-[2rem] leading-none text-wine">{n}</dd>
                  <dd className="mt-1.5 text-[0.6rem] uppercase tracking-[0.2em] text-ink/70">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid grid-cols-2 items-start gap-3 sm:gap-4">
            {[heroA, heroB].map((p, i) => (
              <Link key={p.id} href={p.href} className={`group block ${i === 1 ? "mt-8 sm:mt-14" : ""}`}>
                <Photo image={p.images[0]} alt={photoAlt(p)} priority={i === 0} sizes="(max-width: 1024px) 45vw, 24vw" />
                <span className="mt-2.5 block text-[0.58rem] uppercase tracking-[0.22em] text-ink/70 transition-colors group-hover:text-[color:var(--color-rose-ink)]">
                  {p.collection}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Dos universos ──
           La fotografía va a su proporción real en una columna propia, en lugar
           de ocupar todo el panel: así se ve completa, sin recorte ni bandas, y
           el panel no mide mil píxeles de alto. */}
      <section className="container-x pb-4" aria-label="Colecciones">
        <div className="grid gap-4 md:grid-cols-2 lg:gap-6">
          {(["makarena", "morelly"] as BrandSlug[]).map((slug, i) => {
            const b = BRANDS[slug];
            const p = panel[slug];
            return (
              <Reveal key={slug} delay={i * 120}>
                <Link
                  href={b.path}
                  className="group grid h-full grid-cols-[0.9fr_1.1fr] bg-wine text-ivory transition-colors hover:bg-wine-deep"
                  data-testid={`brand-${slug}`}
                >
                  <span className="block self-stretch bg-air">
                    <Photo image={p.images[0]} alt="" sizes="(max-width: 768px) 42vw, 21vw" />
                  </span>
                  <span className="flex flex-col justify-center p-6 sm:p-8">
                    <span className="block text-[0.6rem] font-medium uppercase tracking-[0.3em] text-powder">
                      Colección
                    </span>
                    <span className="display mt-2 block text-[1.9rem] leading-none sm:text-[2.6rem]">
                      {b.collection}
                    </span>
                    <span className="mt-3 block max-w-[32ch] text-sm leading-relaxed text-ivory/75">{b.blurb}</span>
                    <span className="mt-6 inline-flex items-center gap-2 self-start border-b border-ivory/40 pb-1 text-[0.62rem] uppercase tracking-[0.22em] transition-colors group-hover:border-powder group-hover:text-powder">
                      Ver {productsByBrand(slug).length} prendas
                      <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-1" />
                    </span>
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── Primeras páginas del catálogo ── */}
      <section className="container-x py-14" aria-labelledby="primeras">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
            <div>
              <p className="eyebrow">Primeras páginas del catálogo</p>
              <h2 id="primeras" className="display mt-1.5 text-4xl md:text-5xl">Para <em>empezar</em></h2>
            </div>
            <Link href="/catalogo" className="lnk">Ver las {total} prendas</Link>
          </div>
        </Reveal>
        <JustifiedGrid>
          {primeras.map((p, i) => (
            <ProductCard key={p.id} p={p} priority={i < 2} nivel={3} />
          ))}
        </JustifiedGrid>
      </section>

      {/* ── Vitrina por colección ── */}
      {(
        [
          ["makarena", mak.slice(4, 7)],
          ["morelly", mor.slice(2, 5)],
        ] as [BrandSlug, Product[]][]
      ).map(([slug, lista]) => (
        <section key={slug} className="container-x py-10" aria-labelledby={`v-${slug}`}>
          <Reveal>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
              <div>
                <p className="eyebrow">Selección</p>
                <h2 id={`v-${slug}`} className="display mt-1.5 text-4xl md:text-5xl">{BRANDS[slug].collection}</h2>
              </div>
              <Link href={BRANDS[slug].path} className="lnk">Ver colección</Link>
            </div>
          </Reveal>
          <JustifiedGrid>
            {lista.map((p) => (
              <ProductCard key={p.id} p={p} nivel={3} />
            ))}
          </JustifiedGrid>
        </section>
      ))}

      {/* ── Tipo de prenda ── */}
      <section className="bg-sand py-16" aria-labelledby="tipos">
        <div className="container-x">
          <Reveal>
            <p className="eyebrow">Encuentra tu prenda</p>
            <h2 id="tipos" className="display mt-1.5 text-4xl md:text-5xl">Busca por tipo</h2>
            <div className="mt-8 flex flex-wrap gap-2.5">
              {categorias.map((c) => (
                <Link
                  key={c.slug}
                  href={`/catalogo?categoria=${c.slug}`}
                  className="border border-ink/15 bg-ivory px-5 py-3 text-[0.66rem] uppercase tracking-[0.2em] transition-colors hover:border-wine hover:bg-wine hover:text-ivory"
                >
                  {c.label} <span className="text-ink/70">{c.n}</span>
                </Link>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── Probador virtual ── */}
      <section className="bg-wine text-ivory">
        <div className="container-x grid items-center gap-10 py-16 lg:grid-cols-2 lg:gap-16 lg:py-20">
          <div>
            <p className="text-[0.6rem] font-medium uppercase tracking-[0.3em] text-powder">El probador de PLUS MODA</p>
            <h2 className="display mt-4 text-4xl leading-tight md:text-5xl">
              Pruébate la prenda <em className="not-italic text-powder">antes</em> de pedirla
            </h2>
            <p className="mt-5 max-w-[44ch] leading-relaxed text-ivory/75">
              Sube una fotografía tuya y mira cómo te queda la prenda que estás viendo. La imagen se procesa en el
              momento, no se guarda en la tienda y la puedes borrar cuando quieras.
            </p>
            <p className="mt-4 max-w-[48ch] text-sm text-ivory/75">
              Es una simulación visual con inteligencia artificial: no determina tu talla ni el ajuste real de la prenda.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={mak[0].href} className="btn btn-ghost">Probar con esta prenda</Link>
              <Link href="/tallas" className="btn btn-ghost">Cómo medirte</Link>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[22rem] bg-air lg:ml-auto lg:mr-0">
            <Photo image={editorial.images[0]} alt={photoAlt(editorial)} sizes="(max-width: 1024px) 70vw, 22rem" />
          </div>
        </div>
      </section>

      {/* ── Lookbook ── */}
      {tresLooks.length > 0 && (
        <section className="container-x py-16" aria-labelledby="looks">
          <Reveal>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
              <div>
                <p className="eyebrow">Lookbook</p>
                <h2 id="looks" className="display mt-1.5 text-4xl md:text-5xl">Prendas que se <em>combinan</em></h2>
              </div>
              <Link href="/lookbook" className="lnk">Ver el lookbook</Link>
            </div>
            <p className="mb-8 max-w-[56ch] text-sm text-ink/70">
              Las fotografías del catálogo en las que convive más de una referencia de la misma colección. Nada está
              combinado por nosotros.
            </p>
          </Reveal>
          <div className="grid gap-4 md:grid-cols-3 lg:gap-6">
            {tresLooks.map((look) => (
              <Link key={look.id} href={look.prendas[0].href} className="group block">
                <Photo image={look.image} alt={photoAlt(look.prendas[0])} sizes="(max-width: 768px) 92vw, 30vw" />
                <p className="mt-3 text-[0.58rem] uppercase tracking-[0.22em] text-[color:var(--color-rose-ink)]">
                  {look.prendas.length} prendas en la foto
                </p>
                <p className="display mt-1 text-[1.3rem] transition-colors group-hover:text-[color:var(--color-rose-ink)]">
                  {look.prendas.map((p) => p.name).join(" · ")}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Cómo comprar ── */}
      <section className="container-x pb-20" aria-labelledby="comprar">
        <Reveal>
          <h2 id="comprar" className="display text-center text-4xl md:text-5xl">Cómo comprar</h2>
        </Reveal>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {(
            [
              [MousePointerClick, "Elige tus prendas", "Escoge talla y cantidad en cada ficha. Puedes mezclar las dos colecciones en el mismo carrito."],
              [ShoppingBag, "Revisa el pedido", "Cada línea conserva su colección, referencia, talla y precio. El total es la suma exacta de esos precios."],
              [MessageCircle, "Envía por WhatsApp", "Se abre el chat con tu pedido escrito. Lo envías tú y ahí confirmamos disponibilidad, color y pago."],
            ] as [typeof MessageCircle, string, string][]
          ).map(([Icon, t, d], i) => (
            <Reveal key={t} delay={i * 120}>
              <li className="list-none text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-rose text-wine">
                  <Icon size={22} aria-hidden />
                </span>
                <h3 className="display mt-5 text-[1.7rem]">{i + 1}. {t}</h3>
                <p className="mx-auto mt-2.5 max-w-[32ch] text-sm leading-relaxed text-ink/70">{d}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
