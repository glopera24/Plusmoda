import { allProducts } from "./products";
import type { BrandSlug, Product, ProductImage } from "./types";

export interface Look {
  id: string;
  brand: BrandSlug;
  collection: string;
  page: number;
  image: ProductImage;
  /** referencias que aparecen en esa misma fotografía, de la misma colección */
  prendas: Product[];
  /** lo que el catálogo imprime junto a la foto y no pudimos enlazar */
  sinEnlazar: string[];
}

/**
 * Los looks no se inventan: son las fotografías del catálogo en las que la
 * modelo lleva más de una referencia de la misma colección. El dato viene de
 * `look_with`, que la extracción leyó de la propia etiqueta impresa.
 */
export function looks(): Look[] {
  const todos = allProducts();
  const vistos = new Set<string>();
  const out: Look[] = [];

  for (const p of todos) {
    if (!p.lookWith.length) continue;
    const img = p.images[0];
    if (!img) continue;
    if (vistos.has(img.src)) continue;
    vistos.add(img.src);

    const enlazadas = p.lookWith.filter((l) => l.id).map((l) => todos.find((q) => q.id === l.id)!);
    const prendas = [p, ...enlazadas].filter(Boolean);
    if (prendas.length < 2) continue;

    out.push({
      id: p.id,
      brand: p.brand,
      collection: p.collection,
      page: p.catalogPages[0] ?? 0,
      image: img,
      prendas,
      sinEnlazar: p.lookWith.filter((l) => !l.id).map((l) => l.text),
    });
  }
  return out.sort((a, b) => (a.brand === b.brand ? a.page - b.page : a.brand < b.brand ? -1 : 1));
}

export function looksByBrand(brand: BrandSlug) {
  return looks().filter((l) => l.brand === brand);
}
