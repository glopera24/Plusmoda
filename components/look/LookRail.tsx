import Link from "next/link";
import { cop } from "@/lib/format";
import type { Look } from "@/lib/looks";
import { Photo, photoAlt } from "@/components/Photo";

/**
 * Carril horizontal de looks. La caja de cada foto tiene proporción fija para
 * que los títulos queden alineados, pero la foto se muestra completa dentro
 * (`contain`), nunca recortada.
 */
export function LookRail({ looks, actual }: { looks: Look[]; actual?: string }) {
  return (
    <section id="looks" className="scroll-mt-24 border-y border-sand bg-air py-14" aria-labelledby="looks-titulo">
      <div className="container-x">
        <p className="eyebrow">Elige tu conjunto</p>
        <h2 id="looks-titulo" className="display mt-2 text-[2rem] md:text-[2.6rem]">Looks de la temporada</h2>
        <p className="mt-2 text-sm text-ink/70">{looks.length} conjuntos armados con prendas del catálogo de MAK@RENA CURVY y MORELLY.</p>
      </div>
      <ul className="container-x mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scroll-padding-inline:var(--pad)]" data-testid="look-rail">
        {looks.map((l, i) => {
          const es = l.slug === actual;
          return (
            <li key={l.id} className="w-[11.5rem] flex-none snap-start sm:w-[13.5rem]">
              <Link href={l.href} aria-current={es ? "page" : undefined} className="group block" data-testid="look-rail-item">
                <span className={`block border bg-ivory p-1.5 transition ${es ? "border-wine ring-1 ring-wine" : "border-sand group-hover:border-rose"}`}>
                  <Photo image={l.imagen} alt={`Look ${l.nombre}`} mode="contain" boxRatio={0.72} thumb sizes="220px" priority={i < 2} />
                </span>
                <span className="display mt-3 block text-[1.12rem] leading-tight group-hover:text-wine">{l.nombre}</span>
                <span className="mt-1 block text-[0.58rem] uppercase tracking-[0.2em] text-[color:var(--color-rose-ink)]">{l.collection}</span>
                <span className="mt-1 block text-sm text-ink/70">
                  {l.prendas.length} prendas · {cop(l.total)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The Rail — El perchero. Todas las prendas que forman parte de algún look
 * publicado; cada una lleva al look en el que aparece.
 */
export function Perchero({ looks }: { looks: Look[] }) {
  const vistas = new Set<string>();
  const prendas = looks.flatMap((l) =>
    l.prendas.filter((p) => !vistas.has(p.id) && vistas.add(p.id)).map((p) => ({ p, look: l })),
  );
  return (
    <section id="perchero" className="scroll-mt-24 py-14" aria-labelledby="perchero-titulo">
      <div className="container-x">
        <p className="eyebrow">The rail</p>
        <h2 id="perchero-titulo" className="display mt-2 text-[2rem] md:text-[2.6rem]">El perchero</h2>
        <p className="mt-2 text-sm text-ink/70">Las {prendas.length} prendas de los looks. Elige una y te mostramos con qué se combina.</p>
      </div>
      <ul className="container-x mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 [scroll-padding-inline:var(--pad)]" data-testid="perchero">
        {prendas.map(({ p, look }) => (
          <li key={p.id} className="w-[9.5rem] flex-none snap-start sm:w-[11rem]">
            <Link href={look.href} className="group block" aria-label={`${p.name} ${p.reference ?? ""}, ver el look ${look.nombre}`} data-testid="perchero-item">
              <span className="block border border-sand bg-white p-1.5 transition group-hover:border-rose">
                {p.images[0] && <Photo image={p.images[0]} alt={photoAlt(p)} mode="contain" boxRatio={0.72} thumb sizes="180px" />}
              </span>
              <span className="mt-2 block text-[0.56rem] uppercase tracking-[0.2em] text-[color:var(--color-rose-ink)]">{p.reference}</span>
              <span className="display block text-[1.05rem] leading-tight group-hover:text-wine">{p.name}</span>
              <span className="block text-sm text-ink/70">{p.price != null ? cop(p.price) : "Por confirmar"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
