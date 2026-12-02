import Link from "next/link";
import { Photo, photoAlt } from "./Photo";
import { QuickView } from "./QuickView";
import { cop } from "@/lib/format";
import type { Product } from "@/lib/types";

/**
 * Tarjeta de producto.
 *
 * `--ar` lleva la proporción real de la fotografía hasta la retícula, que la
 * usa para calcular el ancho de la tarjeta. Sin esa variable, la retícula
 * justificada no podría alinear las filas sin recortar.
 */
export function ProductCard({
  p,
  priority = false,
  editorial = false,
  nivel = 2,
}: {
  p: Product;
  priority?: boolean;
  editorial?: boolean;
  /** Nivel del título: 2 en el catálogo y las colecciones, 3 dentro de una sección con h2. */
  nivel?: 2 | 3;
}) {
  const Titulo = (nivel === 3 ? "h3" : "h2") as "h2" | "h3";
  const img = p.images[0];
  if (!img) return null;
  return (
    <div className="group relative block" style={{ "--ar": img.ar } as React.CSSProperties} data-testid="product-card" data-brand={p.brand} data-id={p.id}>
      <div className="relative">
        <Link href={p.href} className="block" aria-label={`${p.name}, ${p.collection}`}>
          <Photo
            image={img}
            alt={photoAlt(p)}
            thumb={!editorial}
            priority={priority}
            sizes={editorial ? "(max-width: 560px) 50vw, (max-width: 1100px) 45vw, 30vw" : "(max-width: 760px) 86vw, 34vw"}
          />
        </Link>
        <span className="pointer-events-none absolute left-0 top-0 bg-ivory/95 px-2.5 py-1.5 text-[0.56rem] font-medium uppercase tracking-[0.22em] text-wine">
          {p.brandName}
        </span>
        {img.label && (
          <span className="pointer-events-none absolute right-0 top-0 bg-wine/85 px-2 py-1 text-[0.52rem] uppercase tracking-[0.16em] text-ivory">
            Foto de catálogo
          </span>
        )}
        {!p.orderable && (
          <span className="pointer-events-none absolute bottom-0 right-0 bg-wine px-2.5 py-1.5 text-[0.56rem] uppercase tracking-[0.18em] text-ivory">
            Por confirmar
          </span>
        )}
        <QuickView p={p} />
      </div>
      <Link href={p.href} className="mt-3.5 block" tabIndex={-1}>
        <span className="block text-[0.56rem] uppercase tracking-[0.22em] text-ink/70">
          {p.reference ?? "Sin referencia"}
        </span>
        <Titulo className="display mt-1 text-[1.3rem] leading-tight text-ink transition-colors group-hover:text-[color:var(--color-rose-ink)]">
          {p.name}
        </Titulo>
        <span className="mt-1.5 block text-[0.86rem] font-medium tracking-wide text-wine">
          {p.price != null ? cop(p.price) : "Precio por confirmar"}
        </span>
      </Link>
    </div>
  );
}
