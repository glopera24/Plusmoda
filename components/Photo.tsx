import type { ProductImage } from "@/lib/types";

/**
 * Fotografía de producto.
 *
 * Regla innegociable del proyecto: la fotografía se muestra completa.
 * - `object-fit: contain`, nunca `cover`.
 * - El hueco se dimensiona con la proporción real del archivo (`ar`), así que
 *   la foto lo llena sin dejar banda y sin que sobre espacio.
 * - `width` y `height` reservan el espacio exacto antes de cargar, lo que
 *   evita el salto de maquetación que penaliza Core Web Vitals.
 *
 * `mode`:
 * - "exact"   la caja toma la proporción de la foto. Retícula justificada y editorial.
 * - "contain" la caja tiene una proporción propia y la foto se centra dentro.
 *             Solo para huecos donde la proporción la manda el diseño
 *             (miniaturas cuadradas, por ejemplo); la foto sigue completa.
 */
export function Photo({
  image,
  alt,
  mode = "exact",
  boxRatio,
  thumb = false,
  priority = false,
  className = "",
  sizes,
}: {
  image: ProductImage;
  alt: string;
  mode?: "exact" | "contain";
  boxRatio?: number;
  thumb?: boolean;
  priority?: boolean;
  className?: string;
  sizes?: string;
}) {
  const src = thumb ? image.thumb : image.src;
  /* El navegador elige el archivo más liviano que le sirve. En un móvil, una
     tarjeta mide unos 170 px: con srcset descarga 320 px en lugar de 1400. */
  const srcSet = [
    `${image.small} 320w`,
    `${image.thumb} 640w`,
    `${image.src} ${image.w}w`,
  ].join(", ");
  const ratio = mode === "exact" ? image.ar : (boxRatio ?? image.ar);
  return (
    <span className={`photo ${className}`} style={{ aspectRatio: String(ratio) }} data-ar={image.ar}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        srcSet={srcSet}
        alt={alt}
        width={image.w}
        height={image.h}
        sizes={sizes ?? "(max-width: 640px) 50vw, 33vw"}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : undefined}
        decoding="async"
        data-photo="producto"
      />
    </span>
  );
}

/** Texto alternativo uniforme en toda la tienda. */
export function photoAlt(p: { name: string; reference: string | null; collection: string }) {
  return `${p.name}${p.reference ? ` ${p.reference}` : ""}, ${p.collection}`;
}
