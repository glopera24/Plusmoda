export type BrandSlug = "makarena" | "morelly";

export interface ProductImage {
  src: string;
  /** 640 px de ancho */
  thumb: string;
  /** 320 px de ancho, para móviles */
  small: string;
  /** medidas reales del archivo, necesarias para reservar el espacio exacto */
  w: number;
  h: number;
  /** ancho entre alto. La retícula dimensiona cada tarjeta con este valor. */
  ar: number;
  /** true cuando solo existe la foto del catálogo con su etiqueta impresa */
  label: boolean;
}

export interface Product {
  id: string;
  /** slug descriptivo: nombre-marca-referencia */
  slug: string;
  /** ruta canónica de la ficha */
  href: string;
  brand: BrandSlug;
  brandName: string;
  collection: string;
  reference: string | null;
  name: string;
  price: number | null;
  material: string | null;
  materialTags: string[];
  sizes: string[];
  sizesText: string | null;
  colorsText: string;
  category: string;
  categorySlug: string;
  images: ProductImage[];
  orderable: boolean;
  pendingReason: string | null;
  lookWith: { text: string; id: string | null; href: string | null }[];
  catalogPages: number[];
}

export interface CartLine {
  key: string; // brand|id|size
  productId: string;
  brand: BrandSlug;
  brandName: string;
  reference: string | null;
  name: string;
  price: number;
  size: string;
  sizes: string[];
  qty: number;
  image: string;
  /** ruta de la ficha, guardada para que el carrito no dependa del id */
  href: string;
  /** nombre del look desde el que se añadió, si vino de Shop the Look */
  look?: string;
}
