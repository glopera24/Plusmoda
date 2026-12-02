import type { Metadata } from "next";
import Link from "next/link";
import { LooksEditor, type ProductoPanel } from "@/components/admin/LooksEditor";
import { allProducts } from "@/lib/products";
import { estadosDeFotos, leerLooks } from "@/lib/looks-archivo";

export const metadata: Metadata = { title: "Administrar looks", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLooks() {
  const archivo = await leerLooks();
  const estados = estadosDeFotos();
  const productos: ProductoPanel[] = allProducts()
    .filter((p) => p.reference)
    .map((p) => ({
      id: p.id,
      brand: p.brand,
      collection: p.collection,
      reference: p.reference,
      name: p.name,
      price: p.price,
      orderable: p.orderable,
      fotos: p.images.map((im) => ({ src: im.src, thumb: im.thumb, ar: im.ar, estado: estados[im.src] ?? "catalogo" })),
    }));

  return (
    <div className="container-x py-10">
      <p className="text-xs uppercase tracking-widest text-ink/70">
        <Link href="/admin" className="hover:text-wine">Panel</Link> / Looks
      </p>
      <h1 className="display mt-2 text-5xl">Shop the Look</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink/70">
        Cada look relaciona prendas que ya existen en el catálogo: el precio, las tallas y la referencia se leen
        siempre de la ficha, así que aquí sólo se decide el nombre, las prendas, la fotografía, el orden y si se publica.
      </p>
      <LooksEditor inicial={archivo} productos={productos} />
    </div>
  );
}
