import { allProducts, productsByBrand } from "./products";
import { BRANDS } from "./site";
import type { BrandSlug } from "./types";

export interface NavBrand {
  slug: BrandSlug;
  name: string;
  collection: string;
  path: string;
  blurb: string;
  total: number;
  categorias: { label: string; slug: string; n: number }[];
  tallas: string[];
  destacadas: { href: string; name: string; src: string; w: number; h: number; ar: number }[];
}

export interface NavData {
  brands: NavBrand[];
  categorias: { label: string; slug: string; n: number }[];
  total: number;
}

/**
 * Datos del menú. Todo sale del catálogo: los conteos por tipo de prenda, los
 * rangos de talla y las fotografías. No hay ninguna categoría inventada.
 */
export function navData(): NavData {
  const brands = (["makarena", "morelly"] as BrandSlug[]).map((slug) => {
    const b = BRANDS[slug];
    const list = productsByBrand(slug);

    const cats = new Map<string, { label: string; n: number }>();
    const tallas = new Set<string>();
    for (const p of list) {
      const prev = cats.get(p.categorySlug);
      cats.set(p.categorySlug, { label: p.category, n: (prev?.n ?? 0) + 1 });
      for (const t of p.sizes) {
        if (t.includes("/")) t.split("/").forEach((x) => tallas.add(x));
        else tallas.add(t);
      }
    }
    const num = [...tallas].filter((t) => /^\d+$/.test(t)).sort((a, b) => Number(a) - Number(b));

    const destacadas = list
      .filter((p) => p.orderable && !p.images[0]?.label)
      .slice(0, 2)
      .map((p) => ({
        href: p.href,
        name: p.name,
        src: p.images[0].small,
        w: p.images[0].w,
        h: p.images[0].h,
        ar: p.images[0].ar,
      }));

    return {
      slug,
      name: b.name,
      collection: b.collection,
      path: b.path,
      blurb: b.blurb,
      total: list.length,
      categorias: [...cats]
        .map(([s, v]) => ({ slug: s, label: v.label, n: v.n }))
        .sort((a, b) => b.n - a.n),
      tallas: [...num, ...(tallas.has("Única") ? ["Única"] : [])],
      destacadas,
    };
  });

  const todas = new Map<string, { label: string; n: number }>();
  for (const p of allProducts()) {
    const prev = todas.get(p.categorySlug);
    todas.set(p.categorySlug, { label: p.category, n: (prev?.n ?? 0) + 1 });
  }

  return {
    brands,
    categorias: [...todas].map(([s, v]) => ({ slug: s, label: v.label, n: v.n })).sort((a, b) => b.n - a.n),
    total: allProducts().length,
  };
}
