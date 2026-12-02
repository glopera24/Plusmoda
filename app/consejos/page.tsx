import type { Metadata } from "next";
import Link from "next/link";
import { CONSEJOS } from "@/lib/consejos";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Consejos",
  description:
    "Respuestas a las preguntas que más nos hacen por WhatsApp: elegir entre dos tallas, cómo se comporta cada tela del catálogo, cómo pedir y por qué no publicamos colores.",
  alternates: { canonical: "/consejos" },
};

export default function Consejos() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Consejos de PLUS MODA",
    url: `${SITE.url}/consejos`,
    isPartOf: { "@type": "WebSite", name: "PLUS MODA", url: SITE.url },
    hasPart: CONSEJOS.map((c) => ({
      "@type": "Article",
      headline: c.titulo,
      description: c.resumen,
      url: `${SITE.url}/consejos/${c.slug}`,
    })),
  };
  return (
    <>
      <section className="container-x pb-8 pt-12 lg:pt-20">
        <p className="eyebrow">Consejos</p>
        <h1 className="display mt-3 max-w-[18ch] text-[2.6rem] leading-[1.02] md:text-6xl">
          Lo que más nos <em>preguntan</em>
        </h1>
        <p className="mt-5 max-w-[54ch] text-ink/70">
          Cuatro respuestas largas a las dudas que llegan todos los días por WhatsApp. Sin relleno y sin promesas que
          el catálogo no respalde.
        </p>
      </section>

      <section className="container-x pb-10">
        <div className="grid gap-5 md:grid-cols-2">
          {CONSEJOS.map((c) => (
            <article key={c.slug} className="group border border-sand bg-white/60 p-7 transition-colors hover:border-rose lg:p-9">
              <p className="text-[0.58rem] uppercase tracking-[0.22em] text-[color:var(--color-rose-ink)]">{c.pregunta}</p>
              <h2 className="display mt-3 text-[1.9rem] leading-tight">
                <Link href={`/consejos/${c.slug}`} className="transition-colors group-hover:text-[color:var(--color-rose-ink)]">
                  {c.titulo}
                </Link>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-ink/70">{c.resumen}</p>
              <Link href={`/consejos/${c.slug}`} className="lnk mt-6 inline-block">Leer</Link>
            </article>
          ))}
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
