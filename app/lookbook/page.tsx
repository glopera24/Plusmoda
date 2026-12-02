import type { Metadata } from "next";
import Link from "next/link";
import { Photo, photoAlt } from "@/components/Photo";
import { looks } from "@/lib/lookbook";
import { BRANDS, SITE } from "@/lib/site";
import { cop } from "@/lib/format";
import type { BrandSlug } from "@/lib/types";

export const metadata: Metadata = {
  title: "Lookbook",
  description:
    "Conjuntos reales de los catálogos de MAK@RENA CURVY y MORELLY: las fotografías en las que convive más de una referencia, con enlace a cada prenda.",
  alternates: { canonical: "/lookbook" },
};

export default function Lookbook() {
  const todos = looks();
  const porMarca = (["makarena", "morelly"] as BrandSlug[]).map((b) => ({
    brand: b,
    info: BRANDS[b],
    lista: todos.filter((l) => l.brand === b),
  }));

  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Lookbook PLUS MODA",
    url: `${SITE.url}/lookbook`,
    description: "Conjuntos fotografiados en los catálogos de MAK@RENA CURVY y MORELLY.",
    isPartOf: { "@type": "WebSite", name: "PLUS MODA", url: SITE.url },
  };

  return (
    <>
      <section className="container-x pb-6 pt-12 text-center lg:pt-20">
        <p className="eyebrow">Lookbook PLUS MODA</p>
        <h1 className="display mx-auto mt-3 max-w-[16ch] text-[2.6rem] leading-[1.02] md:text-6xl">
          Conjuntos <em>reales</em> del catálogo
        </h1>
        <p className="mx-auto mt-5 max-w-[52ch] text-ink/70">
          Estas son las fotografías en las que la modelo lleva más de una referencia de la misma colección.
          Nada está combinado por nosotros: son los conjuntos tal como se fotografiaron, y cada prenda enlaza a su ficha.
        </p>
      </section>

      {porMarca.map(({ brand, info, lista }) =>
        lista.length === 0 ? null : (
          <section key={brand} className="container-x pb-6 pt-10" aria-labelledby={`lb-${brand}`}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-sand pb-4">
              <div>
                <p className="eyebrow">Colección</p>
                <h2 id={`lb-${brand}`} className="display mt-1 text-4xl md:text-5xl">{info.collection}</h2>
              </div>
              <Link href={info.path} className="lnk">Ver las prendas</Link>
            </div>

            <div className="ecol">
              {lista.map((look, i) => (
                <article key={look.id} className="group">
                  <Link href={look.prendas[0].href} className="block">
                    <Photo
                      image={look.image}
                      alt={photoAlt(look.prendas[0])}
                      priority={i < 2}
                      sizes="(max-width: 560px) 50vw, (max-width: 1100px) 45vw, 30vw"
                    />
                  </Link>
                  <div className="mt-3.5">
                    <p className="text-[0.58rem] uppercase tracking-[0.22em] text-[color:var(--color-rose-ink)]">
                      {look.prendas.length} prendas en la foto
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {look.prendas.map((p) => (
                        <li key={p.id} className="text-sm leading-snug">
                          <Link href={p.href} className="transition hover:text-[color:var(--color-rose-ink)]">
                            <span className="text-ink/70">{p.reference ?? "Sin ref."}</span>{" "}
                            <span className="display text-[1.05rem]">{p.name}</span>{" "}
                            <span className="text-wine">{p.price != null ? cop(p.price) : "por confirmar"}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {look.sinEnlazar.length > 0 && (
                      <p className="mt-2 text-xs text-ink/70">
                        En la foto también: {look.sinEnlazar.join(", ")}.
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ),
      )}

      <section className="container-x py-16 text-center">
        <p className="display text-3xl md:text-4xl">¿Quieres el conjunto completo?</p>
        <p className="mx-auto mt-3 max-w-[46ch] text-ink/70">
          Agrega cada prenda a tu carrito y envíanos el pedido por WhatsApp. Te confirmamos disponibilidad y colores.
        </p>
        <Link href="/catalogo" className="btn btn-wine mt-7">Ver todo el catálogo</Link>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
