import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LookRail, Perchero } from "@/components/look/LookRail";
import { LookStage } from "@/components/look/LookStage";
import { lookPorSlug, looksPublicados } from "@/lib/looks";
import { descripcionLook, ldLook } from "@/lib/looks-pagina";

/* Sólo existen las páginas de los looks publicados: un look desactivado o un
   slug inventado responden 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return looksPublicados().map((l) => ({ slug: l.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const l = lookPorSlug(slug);
  if (!l) return {};
  const title = `${l.nombre} · Shop the Look ${l.collection}`;
  const description = descripcionLook(l);
  return {
    title,
    description,
    alternates: { canonical: l.href },
    openGraph: { title, description, type: "website", images: [{ url: l.imagen.src, width: l.imagen.w, height: l.imagen.h }] },
  };
}

export default async function LookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const l = lookPorSlug(slug);
  if (!l) notFound();
  const looks = looksPublicados();

  return (
    <>
      <nav aria-label="Ruta" className="container-x pt-6 text-xs uppercase tracking-[0.14em] text-ink/70">
        <Link href="/" className="hover:text-wine">Inicio</Link> / <Link href="/shop-the-look" className="hover:text-wine">Shop the Look</Link> /{" "}
        <span className="text-ink">{l.nombre}</span>
      </nav>

      <div className="container-x pb-16 pt-8">
        <LookStage
          titulo="h1"
          look={{ id: l.id, nombre: l.nombre, collection: l.collection, pagina: l.pagina, imagen: l.imagen, prendas: l.prendas, total: l.total }}
        />
      </div>

      <LookRail looks={looks} actual={l.slug} />
      <Perchero looks={looks} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ldLook(l)).replace(/</g, "\\u003c") }} />
    </>
  );
}
