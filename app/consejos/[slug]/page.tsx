import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CONSEJOS, consejoBySlug } from "@/lib/consejos";
import { SITE } from "@/lib/site";

export function generateStaticParams() {
  return CONSEJOS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = consejoBySlug(slug);
  if (!c) return {};
  return {
    title: c.titulo,
    description: c.resumen,
    alternates: { canonical: `/consejos/${c.slug}` },
    openGraph: { title: c.titulo, description: c.resumen, type: "article" },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = consejoBySlug(slug);
  if (!c) notFound();
  const otros = CONSEJOS.filter((x) => x.slug !== c.slug);

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: c.titulo,
      description: c.resumen,
      inLanguage: "es-CO",
      mainEntityOfPage: `${SITE.url}/consejos/${c.slug}`,
      publisher: { "@type": "Organization", name: "PLUS MODA", url: SITE.url },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE.url },
        { "@type": "ListItem", position: 2, name: "Consejos", item: `${SITE.url}/consejos` },
        { "@type": "ListItem", position: 3, name: c.titulo, item: `${SITE.url}/consejos/${c.slug}` },
      ],
    },
  ];

  return (
    <>
      <nav aria-label="Ruta" className="container-x pt-6 text-[0.6rem] uppercase tracking-[0.18em] text-ink/70">
        <Link href="/" className="transition hover:text-[color:var(--color-rose-ink)]">Inicio</Link>
        {" / "}
        <Link href="/consejos" className="transition hover:text-[color:var(--color-rose-ink)]">Consejos</Link>
        {" / "}
        <span className="text-ink">{c.titulo}</span>
      </nav>

      <article className="container-x max-w-[46rem] pb-10 pt-6">
        <p className="eyebrow">{c.pregunta}</p>
        <h1 className="display mt-3 text-[2.4rem] leading-[1.04] md:text-[3.4rem]">{c.titulo}</h1>
        <p className="mt-5 text-lg leading-relaxed text-ink/70">{c.resumen}</p>
        <div className="mt-10 space-y-5">
          {c.cuerpo.map((b, i) =>
            b.tipo === "h2" ? (
              <h2 key={i} className="display pt-4 text-[1.75rem]">{b.texto}</h2>
            ) : b.tipo === "ul" ? (
              <ul key={i} className="space-y-2.5">
                {b.items!.map((x) => (
                  <li key={x} className="flex gap-3 text-[0.95rem] leading-relaxed text-ink/80">
                    <span aria-hidden className="mt-2.5 h-1.5 w-1.5 flex-none rounded-full bg-rose" />
                    <span>{x}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p key={i} className="text-[0.95rem] leading-relaxed text-ink/80">{b.texto}</p>
            ),
          )}
        </div>

        <div className="mt-12 flex flex-wrap gap-3 border-t border-sand pt-8">
          <Link href="/catalogo" className="btn btn-wine btn-sm">Ver el catálogo</Link>
          <Link href="/tallas" className="btn btn-line btn-sm">Cómo medirte</Link>
        </div>
      </article>

      <section className="container-x pb-6" aria-labelledby="otros">
        <h2 id="otros" className="display border-b border-sand pb-4 text-2xl">Otras preguntas</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-3">
          {otros.map((o) => (
            <li key={o.slug}>
              <Link href={`/consejos/${o.slug}`} className="group block border border-sand bg-white/60 p-5 transition-colors hover:border-rose">
                <span className="display block text-[1.25rem] leading-tight transition-colors group-hover:text-[color:var(--color-rose-ink)]">{o.titulo}</span>
                <span className="mt-2 block text-sm text-ink/70">{o.resumen}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
