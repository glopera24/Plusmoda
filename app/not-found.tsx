import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x py-28 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="display mt-3 text-6xl">No encontramos esa página</h1>
      <p className="mt-3 text-ink/70">Puede que la prenda ya no esté en el catálogo.</p>
      <Link href="/catalogo" className="btn btn-wine mt-8">Ir al catálogo</Link>
    </div>
  );
}
