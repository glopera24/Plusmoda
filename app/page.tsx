import Link from "next/link";
import { ArrowRight, MessageCircle, MousePointerClick, ShoppingBag, Sparkles, Shirt, Ruler, Truck, ShieldCheck, CreditCard, Headset } from "lucide-react";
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
      {/* ── Portada editorial PLUS MODA ── */}
      <section className="relative isolate w-full overflow-hidden" aria-label="Nuevas colecciones PLUS MODA">
        <div className="relative overflow-hidden bg-[linear-gradient(105deg,#710d39_0%,#92164d_29%,#c77b91_57%,#f8e5e9_82%,#fff3f4_100%)] lg:min-h-[650px] xl:min-h-[700px]">
          {/* Halo editorial que integra la modelo con el fondo */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 top-10 h-[34rem] w-[34rem] rounded-full border-[24px] border-white/20 lg:right-[13%] lg:top-[-8rem] lg:h-[48rem] lg:w-[48rem]" />
            <div className="absolute bottom-0 left-0 h-36 w-full bg-gradient-to-t from-[#5e0a30]/20 to-transparent" />
            <div className="absolute left-[38%] top-0 hidden h-full w-[35%] bg-gradient-to-r from-[#a13b63]/15 via-[#f4c8d2]/10 to-transparent lg:block" />
          </div>

          {/* Modelos editoriales centrales: recurso visual, no ficha de producto */}
<div className="pointer-events-none absolute bottom-0 left-1/2 z-[1] hidden h-[95%] w-[47%] -translate-x-1/2 lg:left-[53%] lg:block xl:left-[53%]">
  {/* eslint-disable-next-line @next/next/no-img-element */}
  <img
    src="/images/hero/plusmoda-modelo.png"
    alt="Dos modelos de PLUS MODA luciendo prendas de moda curvy"
    className="absolute bottom-0 left-1/2 h-full max-w-none -translate-x-1/2 object-contain object-bottom drop-shadow-[0_18px_28px_rgba(70,10,35,0.12)]"
    fetchPriority="high"
  />
</div>

          <div className="relative z-[2] mx-auto grid min-h-0 max-w-[1800px] grid-cols-1 items-start px-5 pb-8 pt-9 sm:px-10 lg:min-h-[650px] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.1fr)_minmax(230px,0.62fr)] lg:items-center lg:px-[clamp(2.5rem,7vw,8rem)] lg:py-10 xl:min-h-[700px]">
            {/* Titular y llamadas a la acción */}
            <div className="relative z-[3] self-start pt-1 text-center text-[#fff9f8] sm:pt-3 lg:self-center lg:pt-0 lg:text-left">
              <span className="inline-flex items-center rounded-full border border-white/75 px-5 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.22em] sm:text-xs">
                Nuevas colecciones
              </span>
              <h1 className="display mx-auto mt-5 max-w-[12ch] text-[clamp(2.65rem,10vw,5rem)] leading-[0.9] tracking-[-0.035em] text-white lg:mx-0 lg:text-[clamp(3rem,4.5vw,5rem)]">
                <span className="block">Moda que realza</span>
                <span className="mt-2 block font-light italic text-[#f6cbd5]">tu figura</span>
              </h1>
              <p className="mx-auto mt-5 max-w-[39ch] text-sm leading-relaxed text-white/95 sm:text-base lg:mx-0 lg:mt-6 lg:text-[1.05rem]">
                Descubre MAK@RENA CURVY y MORELLY. Encuentra prendas que celebran tu estilo, tus curvas y tu personalidad.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap lg:justify-start">
                <Link href={BRANDS.makarena.path} className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#fff9f8] px-6 py-3 text-sm font-semibold text-[#79113d] shadow-lg shadow-[#4e0928]/10 transition hover:-translate-y-0.5 hover:bg-white">
                  <ShoppingBag size={18} aria-hidden /> Explorar colecciones <ArrowRight size={17} aria-hidden />
                </Link>
                <Link href={heroA.href} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/90 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15">
                  <Sparkles size={17} aria-hidden /> Pruébate con IA
                </Link>
              </div>
              <div className="mx-auto mt-7 hidden max-w-[27rem] grid-cols-3 gap-5 border-t border-white/35 pt-5 sm:grid lg:mx-0 lg:mt-9">
                {[[String(total), "referencias"], ["10–26", "tallas plus"], ["2", "colecciones"]].map(([n, label]) => (
                  <div key={label}>
                    <div className="display text-3xl leading-none text-white">{n}</div>
                    <div className="mt-1.5 text-[0.56rem] uppercase tracking-[0.18em] text-white/80">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Fotografía en flujo normal en móvil: evita huecos y superposiciones. */}
            <div className="relative z-[1] mx-auto -mt-1 h-[330px] w-full max-w-[430px] sm:h-[390px] lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero/plusmoda-modelo.png"
                alt="Dos modelos de PLUS MODA luciendo prendas de moda curvy"
                className="h-full w-full object-contain object-bottom drop-shadow-[0_14px_22px_rgba(70,10,35,0.14)]"
                fetchPriority="high"
              />
            </div>

            {/* Beneficios: dos columnas compactas en móvil y columna lateral en escritorio. */}
            <div className="relative z-[3] grid grid-cols-2 gap-2.5 lg:col-start-3 lg:mt-0 lg:flex lg:flex-col lg:gap-4">
              {([
                [Shirt, "Colecciones", "exclusivas"],
                [Ruler, "Tallas Plus", "hasta la 26"],
                [Sparkles, "Probador virtual", "con IA"],
                [ShoppingBag, "Compra fácil", "y rápida"],
              ] as const).map(([Icon, title, detail]) => (
                <div key={title as string} className="flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-2 py-3 text-center shadow-[0_10px_32px_rgba(112,25,61,0.08)] backdrop-blur-md sm:min-h-[96px] sm:flex-row sm:gap-3 sm:px-4 sm:text-left lg:justify-start">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3cbd5] text-[#801440] sm:h-12 sm:w-12 lg:h-14 lg:w-14">
                    <Icon size={22} strokeWidth={1.7} aria-hidden />
                  </span>
                  <span className="text-xs leading-tight text-[#24191d] sm:text-sm">
                    <strong className="block font-semibold">{title as string}</strong>
                    <span className="mt-1 block text-[#67535a]">{detail as string}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Franja inferior de confianza */}
        <div className="relative z-[4] grid grid-cols-2 gap-y-5 border-t border-[#e8c5ce] bg-[#fff7f8] px-4 py-6 text-[#801440] sm:grid-cols-4 sm:px-8 lg:py-6">
          {([
            [Truck, "Envíos en", "toda Colombia"],
            [ShieldCheck, "Compra segura", "y confiable"],
            [CreditCard, "Múltiples", "medios de pago"],
            [Headset, "Atención", "personalizada"],
          ] as const).map(([Icon, title, detail], i) => (
            <div key={title as string} className={`flex items-center justify-center gap-3 px-2 sm:px-4 ${i > 0 ? "sm:border-l sm:border-[#d9a2b1]" : ""}`}>
              <Icon size={34} strokeWidth={1.5} aria-hidden />
              <span className="text-sm font-medium leading-tight text-[#24191d]">
                <strong className="block">{title as string}</strong>
                <span>{detail as string}</span>
              </span>
            </div>
          ))}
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
