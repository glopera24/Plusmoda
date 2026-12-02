import type { Metadata } from "next";
import Link from "next/link";
import { Busto, Cadera, Cintura } from "@/components/MedirSvg";
import { productsByBrand } from "@/lib/products";
import { BRANDS, SITE, whatsappUrl } from "@/lib/site";
import type { BrandSlug } from "@/lib/types";

export const metadata: Metadata = {
  title: "Cómo medirte y tallas disponibles",
  description:
    "Aprende a tomar busto, cintura y cadera en dos minutos, y consulta los rangos de talla que imprime cada catálogo de MAK@RENA CURVY y MORELLY.",
  alternates: { canonical: "/tallas" },
};

const PASOS = [
  {
    svg: <Busto />,
    orden: "Paso 1 · la más importante",
    titulo: "Busto",
    pasos: [
      "Ponte tu brasier de todos los días, sin relleno grueso.",
      "Párate derecha, con los brazos abajo, y respira normal.",
      "Pasa la cinta por delante sobre la parte más llena del busto, por debajo de la axila, y por detrás recta a la misma altura.",
      "Lee los centímetros donde la cinta se encuentra. Es la vuelta completa, no solo el frente.",
    ],
    error: "Medir solo el frente y multiplicar por dos, o apretar la cinta.",
  },
  {
    svg: <Cintura />,
    orden: "Paso 2",
    titulo: "Cintura",
    pasos: [
      "Busca la parte más angosta del torso, donde te doblas hacia el lado.",
      "Pasa la cinta ahí, sin meter la barriga y sin apretar.",
      "Si no la encuentras, amárrate un cordón: donde se quede es tu cintura.",
    ],
    error: "Medir sobre el ombligo, que queda más abajo, o medir con el pantalón puesto.",
  },
  {
    svg: <Cadera />,
    orden: "Paso 3",
    titulo: "Cadera",
    pasos: [
      "Párate con los pies juntos.",
      "Pasa la cinta por la parte más ancha de la cadera y la cola, por delante y por detrás a la misma altura.",
      "Es la vuelta completa, igual que el busto.",
    ],
    error: "Medir sobre el bolsillo del jean. Hazlo con ropa ligera.",
  },
];

const CONSEJOS = [
  "Mídete frente al espejo para que la cinta no se tuerza por detrás.",
  "La cinta siempre horizontal, nunca en diagonal.",
  "No midas sobre suéter o chaqueta gruesa.",
  "Mídete de día y sin haber comido mucho.",
  "Si no te alcanzan los brazos por detrás, pide ayuda.",
  "Si ya conoces tu talla habitual, úsala: no necesitas medirte.",
];

export default function Tallas() {
  const rangos = (b: BrandSlug) =>
    [...new Set(productsByBrand(b).map((p) => p.sizesText).filter((x): x is string => !!x))].sort();

  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Cómo medirte para elegir tu talla en PLUS MODA",
    description:
      "Guía para tomar busto, cintura y cadera, y rangos de talla que imprime cada catálogo de MAK@RENA CURVY y MORELLY.",
    inLanguage: "es-CO",
    mainEntityOfPage: `${SITE.url}/tallas`,
    publisher: { "@type": "Organization", name: "PLUS MODA", url: SITE.url },
  };

  return (
    <>
      <section className="container-x pb-8 pt-12 text-center lg:pt-20">
        <span className="inline-flex items-center gap-2 bg-powder px-3.5 py-1.5 text-[0.6rem] font-medium uppercase tracking-[0.2em] text-wine">
          Dos minutos
        </span>
        <h1 className="display mx-auto mt-5 max-w-[18ch] text-[2.6rem] leading-[1.02] md:text-6xl">
          ¿No sabes cómo <em>medirte</em>?
        </h1>
        <p className="mx-auto mt-5 max-w-[50ch] text-ink/70">
          Solo necesitas una cinta métrica, un espejo y tu brasier de todos los días. Sin apretar y sin adivinar.
        </p>
      </section>

      <section className="container-x" aria-label="Cómo tomar tus medidas">
        <div className="grid gap-5 md:grid-cols-3">
          {PASOS.map((p) => (
            <article key={p.titulo} className="border border-sand bg-white/60 p-6 lg:p-8">
              <div className="flex justify-center bg-ivory py-4">{p.svg}</div>
              <p className="eyebrow mt-6">{p.orden}</p>
              <h2 className="display mt-1.5 text-3xl">{p.titulo}</h2>
              <ol className="mt-4 list-decimal space-y-2 pl-4 text-sm leading-relaxed text-ink/75">
                {p.pasos.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ol>
              <p className="mt-5 border-l-2 border-powder bg-ivory px-4 py-3 text-sm text-wine">
                <strong className="font-medium">Error común:</strong> {p.error}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="container-x mt-12" aria-labelledby="honesto">
        <div className="border-l-[3px] border-wine bg-sand p-7 lg:p-10">
          <h2 id="honesto" className="display text-2xl md:text-3xl text-wine">
            Lo que podemos decirte con certeza, y lo que no
          </h2>
          <p className="mt-4 max-w-[68ch] text-sm leading-relaxed text-ink/80">
            Los catálogos de MAK@RENA y MORELLY traen el rango de tallas de cada referencia, pero{" "}
            <strong className="font-medium">no traen una tabla de medidas corporales en centímetros</strong>. Por eso no
            publicamos equivalencias de busto a talla ni de brasier a talla: serían medidas genéricas, no las de estas
            colecciones, y podrías pedir una talla equivocada por confiar en ellas.
          </p>
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-ink/80">
            Tus medidas te sirven para compararlas con una prenda tuya que te quede bien, y para que te asesoremos por
            WhatsApp. En cuanto las marcas entreguen su tabla oficial, la publicamos aquí con su nombre.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              className="btn btn-wine btn-sm"
              href={whatsappUrl("Hola PLUS MODA, quiero asesoría para elegir mi talla.")}
              target="_blank"
              rel="noopener noreferrer"
            >
              Pedir asesoría por WhatsApp
            </a>
            <Link className="btn btn-line btn-sm" href="/catalogo">Ver tallas por prenda</Link>
          </div>
        </div>
      </section>

      <section className="container-x mt-14" aria-labelledby="rangos">
        <p className="eyebrow">Disponibilidad real</p>
        <h2 id="rangos" className="display mt-1.5 text-3xl md:text-4xl">
          Rangos de talla impresos en cada catálogo
        </h2>
        <p className="mt-3 max-w-[62ch] text-sm text-ink/70">
          La talla disponible se indica en cada ficha. Estos son los rangos que aparecen en los catálogos, tal cual.
        </p>
        {(["makarena", "morelly"] as BrandSlug[]).map((b) => (
          <div key={b} className="mt-7">
            <p className="text-[0.6rem] font-medium uppercase tracking-[0.22em] text-[color:var(--color-rose-ink)]">{BRANDS[b].collection}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {rangos(b).map((r) => (
                <span key={r} className="border border-sand bg-white/60 px-3.5 py-1.5 text-sm text-wine">
                  {r}
                </span>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="container-x mt-14 pb-4" aria-labelledby="consejos">
        <h2 id="consejos" className="display text-2xl md:text-3xl">Consejos rápidos</h2>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {CONSEJOS.map((c, i) => (
            <li key={c} className="flex gap-3 border border-sand bg-white/60 px-4 py-3.5 text-sm">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-powder text-xs font-medium text-wine">
                {i + 1}
              </span>
              <span className="text-ink/80">{c}</span>
            </li>
          ))}
        </ul>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
