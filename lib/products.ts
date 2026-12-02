import makarena from "@/data/products-makarena.json";
import morelly from "@/data/products-morelly.json";
import dims from "@/data/image-dims.json";
import { BRANDS } from "./site";
import { productSlug } from "./slug";
import type { BrandSlug, Product } from "./types";

/* Categoría derivada del prefijo de la referencia. Verificada a ojo contra las fotos
   del catálogo (BL blusas, VS vestidos, PL pantalones, CJ conjuntos, SH shorts,
   FL faldas, CH chaquetas, BD bodys). BS y CMS no son claros en las fotos: "Otras prendas". */
const CATEGORY: Record<string, [string, string]> = {
  BL: ["Blusas", "blusas"],
  VS: ["Vestidos", "vestidos"],
  PL: ["Pantalones", "pantalones"],
  CJ: ["Conjuntos", "conjuntos"],
  SH: ["Shorts", "shorts"],
  FL: ["Faldas", "faldas"],
  CH: ["Chaquetas", "chaquetas"],
  BD: ["Bodys", "bodys"],
};

const PENDING: Record<string, string> = {
  price_conflict: "Precio por confirmar: el catálogo muestra valores distintos para esta referencia.",
  sizes_conflict: "Tallas por confirmar: el catálogo muestra rangos distintos para esta referencia.",
};

interface Raw {
  id: string;
  collection: string;
  reference: string | null;
  name: string;
  price: number | null;
  material: string | null;
  sizes_text: string | null;
  sizes_inferred: number[];
  colors_text: string;
  image: string;
  images: { catalog: string; clean: string | null; clean_status: string }[];
  catalogPages: number[];
  blocking_flags: string[];
  appearances: { page: number }[];
  images_look?: unknown;
}

function thumb(src: string) {
  return "/" + src.replace(/\.webp$/, "-t.webp");
}

function small(src: string) {
  return "/" + src.replace(/\.webp$/, "-s.webp");
}

const DIMS = dims as unknown as Record<string, [number, number] | undefined>;

/* Medidas reales del archivo. check:data garantiza que todas existen, así que
   el respaldo 3:4 solo actuaría si alguien añadiera una foto sin regenerar
   data/image-dims.json. */
function size(path: string): { w: number; h: number; ar: number } {
  const d = DIMS[path];
  if (!d) return { w: 1200, h: 1600, ar: 0.75 };
  return { w: d[0], h: d[1], ar: Number((d[0] / d[1]).toFixed(4)) };
}

function parseSizes(r: { sizes_text: string | null; sizes_inferred: number[] }): string[] {
  if (r.sizes_inferred?.length) return r.sizes_inferred.map(String);
  const t = r.sizes_text;
  if (!t) return [];
  if (/^[uú]nica$/i.test(t.trim())) return ["Única"];
  const pairs = t.match(/\d+\/\d+/g);
  return pairs ?? [];
}

function build(raw: Raw[], brand: BrandSlug): Product[] {
  const b = BRANDS[brand];
  return raw.map((r) => {
    const prefix = (r.reference ?? "").split(" ")[0];
    const cat: [string, string] = r.reference
      ? CATEGORY[prefix] ?? ["Otras prendas", "otras-prendas"]
      : ["Accesorios", "accesorios"];
    const sizes = parseSizes(r);
    const imgs = r.images.map((i) => {
      const src = i.clean ?? i.catalog;
      return { src: "/" + src, thumb: thumb(src), small: small(src), label: !i.clean, ...size("/" + src) };
    });
    const blocking = r.blocking_flags ?? [];
    const lookWith = ((r.images as unknown as { look_with?: string[] }[]).flatMap((i) => i.look_with ?? []));
    const slug = productSlug(r.name, b.name, r.reference);
    return {
      id: r.id,
      slug,
      href: `/producto/${slug}`,
      brand,
      brandName: b.name,
      collection: b.collection,
      reference: r.reference,
      name: r.name,
      price: blocking.includes("price_conflict") ? null : r.price,
      material: r.material,
      materialTags: (r.material ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      sizes: blocking.includes("sizes_conflict") ? [] : sizes,
      sizesText: blocking.includes("sizes_conflict") ? null : r.sizes_text,
      colorsText: r.colors_text,
      category: cat[0],
      categorySlug: cat[1],
      images: imgs,
      orderable: blocking.length === 0 && r.price != null && sizes.length > 0,
      pendingReason: blocking.length ? blocking.map((f) => PENDING[f] ?? "Dato por confirmar.").join(" ") : null,
      lookWith: [...new Set(lookWith)].map((text) => ({ text, id: null, href: null })),
      catalogPages: r.catalogPages,
    };
  });
}

let cache: Product[] | null = null;

export function allProducts(): Product[] {
  if (cache) return cache;
  const list = [...build(makarena as unknown as Raw[], "makarena"), ...build(morelly as unknown as Raw[], "morelly")];
  // Resolver "en la foto también": solo dentro de la misma marca.
  for (const p of list) {
    p.lookWith = p.lookWith.map((lw) => {
      const ref = lw.text.match(/^([A-Z]{1,3}\s?\d+)/)?.[1]?.replace(/^([A-Z]+)(\d)/, "$1 $2");
      const match = list.find((q) => q.brand === p.brand && q.reference === ref && lw.text.toUpperCase().includes(q.name.toUpperCase()));
      return { text: lw.text, id: match ? match.id : null, href: match ? match.href : null };
    });
  }
  cache = list;
  return list;
}

export function productsByBrand(brand: BrandSlug) {
  return allProducts().filter((p) => p.brand === brand);
}

export function productById(id: string) {
  return allProducts().find((p) => p.id === id);
}

export function productBySlug(slug: string) {
  return allProducts().find((p) => p.slug === slug);
}

/** Mapa id antiguo → ruta nueva, para las redirecciones 301. */
export function legacyRedirects() {
  return allProducts().map((p) => ({ source: `/producto/${p.id}`, destination: p.href }));
}

export function related(p: Product, n = 4) {
  const same = allProducts().filter((q) => q.brand === p.brand && q.id !== p.id);
  const sameCat = same.filter((q) => q.categorySlug === p.categorySlug);
  return [...sameCat, ...same.filter((q) => q.categorySlug !== p.categorySlug)].slice(0, n);
}
