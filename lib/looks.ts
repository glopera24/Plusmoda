import datos from "@/data/looks.json";
import { allProducts, productById } from "./products";
import { BRANDS } from "./site";
import type { BrandSlug, Product, ProductImage } from "./types";

/**
 * Shop the Look.
 *
 * Un look relaciona productos que ya existen: guarda sus identificadores, no
 * los duplica. Precio, tallas, referencia y fotografías se leen siempre del
 * catálogo, así que un cambio de precio en el catálogo llega solo al look.
 *
 * `data/looks.json` es la fuente: la genera `scripts/generar-looks.mjs` a
 * partir de las páginas del catálogo y se edita desde /admin/looks.
 */

export type EstadoFoto = "limpia" | "ajustada" | "catalogo";

export interface LookData {
  id: string;
  /** dirección estable: no cambia aunque se edite el nombre */
  slug: string;
  nombre: string;
  marca: BrandSlug;
  /** página del catálogo de la que sale el look; 0 en los creados a mano */
  pagina: number;
  /** ruta de una fotografía del catálogo de alguna de sus prendas */
  foto: string;
  estadoFoto: EstadoFoto;
  /** identificadores de producto, en el orden en que se muestran y se prueban */
  productos: string[];
  activo: boolean;
  destacado: boolean;
  orden: number;
}

export interface LooksArchivo {
  version: 1;
  looks: LookData[];
}

export interface Look extends LookData {
  href: string;
  brandName: string;
  collection: string;
  prendas: Product[];
  imagen: ProductImage;
  /** suma de los precios del catálogo de las prendas con precio */
  total: number;
  /** prendas que se pueden añadir al carrito: precio y tallas confirmados */
  vendibles: Product[];
}

export const LIMITES = { minPrendas: 2, maxPrendas: 6, maxNombre: 80 } as const;

/** Todas las fotografías del catálogo de las prendas de un look. */
export function fotosDisponibles(productos: Product[]): ProductImage[] {
  const vistas = new Set<string>();
  const out: ProductImage[] = [];
  for (const p of productos) {
    for (const im of p.images) {
      if (vistas.has(im.src)) continue;
      vistas.add(im.src);
      out.push(im);
    }
  }
  return out;
}

export function resolver(d: LookData): Look | null {
  const prendas = d.productos.map((id) => productById(id)).filter((p): p is Product => Boolean(p));
  if (prendas.length !== d.productos.length) return null;
  const imagen = fotosDisponibles(prendas).find((im) => im.src === d.foto);
  if (!imagen) return null;
  const b = BRANDS[d.marca];
  return {
    ...d,
    href: `/shop-the-look/${d.slug}`,
    brandName: b.name,
    collection: b.collection,
    prendas,
    imagen,
    total: prendas.reduce((s, p) => s + (p.price ?? 0), 0),
    vendibles: prendas.filter((p) => p.orderable),
  };
}

const ARCHIVO = datos as LooksArchivo;
let cache: Look[] | null = null;

/** Todos los looks del archivo con sus productos resueltos, publicados o no. */
export function todosLosLooks(): Look[] {
  if (cache) return cache;
  cache = [...ARCHIVO.looks]
    .sort((a, b) => a.orden - b.orden)
    .map(resolver)
    .filter((l): l is Look => Boolean(l));
  return cache;
}

export function looksPublicados(): Look[] {
  return todosLosLooks().filter((l) => l.activo);
}

export function lookPorSlug(slug: string): Look | undefined {
  return looksPublicados().find((l) => l.slug === slug);
}

export function lookPorId(id: string): Look | undefined {
  return looksPublicados().find((l) => l.id === id);
}

/** El look que abre la portada: el primer destacado, o el primero publicado. */
export function lookPortada(): Look | undefined {
  const pub = looksPublicados();
  return pub.find((l) => l.destacado) ?? pub[0];
}

/** Looks publicados en los que aparece un producto. */
export function looksDeProducto(productId: string): Look[] {
  return looksPublicados().filter((l) => l.productos.includes(productId));
}

/**
 * Validación de un archivo de looks. La usa el panel antes de guardar, así
 * que un look no puede quedar apuntando a un producto o a una foto que no
 * existen, ni mezclar colecciones.
 */
export function validarLooks(archivo: unknown): { ok: true; datos: LooksArchivo } | { ok: false; errores: string[] } {
  const errores: string[] = [];
  const a = archivo as Partial<LooksArchivo>;
  if (!a || a.version !== 1 || !Array.isArray(a.looks)) {
    return { ok: false, errores: ["El archivo no tiene el formato esperado (version 1 y una lista de looks)."] };
  }

  const ids = new Set<string>();
  const slugs = new Set<string>();
  const catalogo = new Map(allProducts().map((p) => [p.id, p]));

  for (const [i, l] of a.looks.entries()) {
    const donde = `Look ${i + 1}${l?.nombre ? ` «${l.nombre}»` : ""}`;
    if (!l || typeof l !== "object") {
      errores.push(`${donde}: no es un objeto.`);
      continue;
    }
    if (typeof l.id !== "string" || !/^[a-z0-9-]{3,60}$/.test(l.id)) errores.push(`${donde}: identificador no válido.`);
    else if (ids.has(l.id)) errores.push(`${donde}: identificador repetido (${l.id}).`);
    else ids.add(l.id);

    if (typeof l.slug !== "string" || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(l.slug) || l.slug.length > 90) {
      errores.push(`${donde}: dirección no válida.`);
    } else if (slugs.has(l.slug)) errores.push(`${donde}: dirección repetida (${l.slug}).`);
    else slugs.add(l.slug);

    const nombre = typeof l.nombre === "string" ? l.nombre.trim() : "";
    if (!nombre) errores.push(`${donde}: falta el nombre.`);
    if (nombre.length > LIMITES.maxNombre) errores.push(`${donde}: el nombre supera ${LIMITES.maxNombre} caracteres.`);

    if (l.marca !== "makarena" && l.marca !== "morelly") errores.push(`${donde}: colección no válida.`);
    if (!Array.isArray(l.productos)) {
      errores.push(`${donde}: falta la lista de prendas.`);
      continue;
    }
    if (l.productos.length < LIMITES.minPrendas) errores.push(`${donde}: necesita al menos ${LIMITES.minPrendas} prendas.`);
    if (l.productos.length > LIMITES.maxPrendas) errores.push(`${donde}: admite como máximo ${LIMITES.maxPrendas} prendas.`);
    if (new Set(l.productos).size !== l.productos.length) errores.push(`${donde}: tiene una prenda repetida.`);

    const prendas: Product[] = [];
    for (const id of l.productos) {
      const p = catalogo.get(id);
      if (!p) errores.push(`${donde}: la prenda ${id} no existe en el catálogo.`);
      else if (p.brand !== l.marca) errores.push(`${donde}: ${p.reference} ${p.name} es de otra colección. Las colecciones no se mezclan.`);
      else prendas.push(p);
    }

    if (typeof l.foto !== "string" || !fotosDisponibles(prendas).some((im) => im.src === l.foto)) {
      errores.push(`${donde}: la fotografía debe ser una de las fotos del catálogo de sus prendas.`);
    }
    if (!["limpia", "ajustada", "catalogo"].includes(String(l.estadoFoto))) errores.push(`${donde}: estado de foto no válido.`);
    if (typeof l.activo !== "boolean" || typeof l.destacado !== "boolean") errores.push(`${donde}: activo y destacado deben ser sí o no.`);
    if (typeof l.orden !== "number" || !Number.isFinite(l.orden)) errores.push(`${donde}: orden no válido.`);
    if (typeof l.pagina !== "number") errores.push(`${donde}: página no válida.`);
  }

  return errores.length ? { ok: false, errores } : { ok: true, datos: a as LooksArchivo };
}
