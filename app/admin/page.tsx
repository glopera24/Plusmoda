import type { Metadata } from "next";
import { allProducts } from "@/lib/products";
import { cop } from "@/lib/format";

export const metadata: Metadata = { title: "Revisión interna", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function Admin() {
  const list = allProducts();
  const pending = list.filter((p) => !p.orderable);
  const labeled = list.filter((p) => p.images[0]?.label);
  const noRef = list.filter((p) => !p.reference);
  const by = (b: string) => list.filter((p) => p.brand === b).length;
  return (
    <div className="container-x py-10">
      <h1 className="display text-5xl">Panel de revisión</h1>
      <p className="mt-2 text-sm text-ink/70">Solo lectura. Datos de los catálogos PDF, separados por colección.</p>
      <p className="mt-4"><a href="/admin/looks" className="btn btn-wine btn-sm" data-testid="admin-ir-looks">Administrar looks de Shop the Look</a></p>
      <dl className="mt-6 grid gap-4 sm:grid-cols-4">
        {[["Total", list.length], ["MAK@RENA", by("makarena")], ["MORELLY", by("morelly")], ["Por confirmar", pending.length]].map(([k, v]) => (
          <div key={k as string} className="border border-sand p-4"><dt className="text-xs uppercase tracking-widest text-ink/70">{k}</dt><dd className="display text-4xl">{v}</dd></div>
        ))}
      </dl>
      <h2 className="display mt-10 text-3xl">Bloqueados por inconsistencia</h2>
      <ul className="mt-3 space-y-2 text-sm">{pending.map((p) => (<li key={p.id}><b>{p.collection} {p.reference} {p.name}</b>: {p.pendingReason}</li>))}</ul>
      <h2 className="display mt-10 text-3xl">Foto con etiqueta del catálogo ({labeled.length})</h2>
      <p className="mt-2 text-sm text-ink/70">{labeled.map((p) => `${p.reference} ${p.name}`).join(" · ")}</p>
      <h2 className="display mt-10 text-3xl">Sin referencia</h2>
      <p className="mt-2 text-sm">{noRef.map((p) => p.name).join(", ") || "Ninguno"}</p>
      <h2 className="display mt-10 text-3xl">Todos los productos</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-ink text-xs uppercase tracking-widest"><th className="py-2 pr-4">Id</th><th className="pr-4">Colección</th><th className="pr-4">Ref.</th><th className="pr-4">Nombre</th><th className="pr-4">Precio</th><th className="pr-4">Tallas</th><th>Estado</th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p.id} className="border-b border-sand"><td className="py-2 pr-4 font-mono text-xs">{p.id}</td><td className="pr-4">{p.collection}</td><td className="pr-4">{p.reference}</td><td className="pr-4">{p.name}</td><td className="pr-4">{p.price != null ? cop(p.price) : "—"}</td><td className="pr-4">{p.sizesText ?? "—"}</td><td>{p.orderable ? "Listo" : "Por confirmar"}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
