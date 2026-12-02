import type { Metadata } from "next";
import { LookRail, Perchero } from "@/components/look/LookRail";
import { LookStage } from "@/components/look/LookStage";
import { lookPortada, looksPublicados } from "@/lib/looks";
import { rangoTallas } from "@/lib/looks-pagina";
import { SITE } from "@/lib/site";

export function generateMetadata(): Metadata {
  const n = looksPublicados().length;
  const portada = lookPortada();
  const title = "Shop the Look · Compra el look completo";
  const description = `${n} conjuntos de MAK@RENA CURVY y MORELLY armados con prendas del catálogo. Elige tallas, pruébatelos con inteligencia artificial y pide por WhatsApp.`;
  return {
    title,
    description,
    alternates: { canonical: "/shop-the-look" },
    openGraph: { title, description, type: "website", images: portada ? [{ url: portada.imagen.src }] : undefined },
  };
}

export default function ShopTheLook() {
  const looks = looksPublicados();
  const portada = lookPortada();
  const tallas = rangoTallas(looks);
  const ld = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Shop the Look",
    url: SITE.url + "/shop-the-look",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: looks.length,
      itemListElement: looks.map((l, i) => ({ "@type": "ListItem", position: i + 1, url: SITE.url + l.href, name: l.nombre })),
    },
  };

  return (
    <>
      <section className="container-x grid gap-8 pb-10 pt-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:pt-16">
        <div className="max-w-2xl">
          <p className="eyebrow">Shop the look</p>
          <h1 className="display mt-3 text-[2.8rem] leading-[0.98] md:text-[4.2rem]">
            Compra el look.
            <br />
            No solo la <em>prenda</em>.
          </h1>
          <p className="mt-5 max-w-[52ch] text-[0.95rem] leading-relaxed text-ink/75">
            Conjuntos armados con prendas del catálogo. Cada pieza conserva su colección, su referencia, su precio y
            sus tallas: puedes llevarte el conjunto entero o solo la prenda que te gustó, y probártelo antes con tu foto.
          </p>
        </div>
        <dl className="flex gap-8 md:pb-2">
          {[
            [String(looks.length), "Conjuntos"],
            ["2", "Colecciones"],
            ...(tallas ? [[tallas, "Tallas"]] : []),
          ].map(([v, k]) => (
            <div key={k}>
              <dd className="display text-[2.2rem] leading-none">{v}</dd>
              <dt className="mt-1 text-[0.58rem] uppercase tracking-[0.2em] text-[color:var(--color-rose-ink)]">{k}</dt>
            </div>
          ))}
        </dl>
      </section>

      {portada ? (
        <div className="container-x pb-16">
          <LookStage
            look={{
              id: portada.id,
              nombre: portada.nombre,
              collection: portada.collection,
              pagina: portada.pagina,
              imagen: portada.imagen,
              prendas: portada.prendas,
              total: portada.total,
            }}
          />
        </div>
      ) : (
        <p className="container-x pb-16 text-sm text-ink/70">Muy pronto publicaremos los primeros looks.</p>
      )}

      {looks.length > 0 && <LookRail looks={looks} actual={portada?.slug} />}
      {looks.length > 0 && <Perchero looks={looks} />}

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
