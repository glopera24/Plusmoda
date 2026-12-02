export const SITE = {
  name: "PLUS MODA",
  tagline: "Tu estilo no tiene límites.",
  url: (process.env.NEXT_PUBLIC_SITE_URL || "https://plusmoda.com.co").replace(/\/$/, ""),
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "573219776089",
  hours: process.env.NEXT_PUBLIC_STORE_HOURS || "",
  description:
    "PLUS MODA es una tienda de moda femenina para mujeres con curvas. Colecciones MAK@RENA CURVY y MORELLY. Pedidos por WhatsApp en Colombia.",
};

export const BRANDS = {
  makarena: {
    slug: "makarena" as const,
    name: "MAK@RENA",
    collection: "MAK@RENA CURVY",
    blurb: "Prendas pensadas para tallas 10 a 26, con telas como chambray licrado, rayón y rib.",
    path: "/coleccion/makarena",
  },
  morelly: {
    slug: "morelly" as const,
    name: "MORELLY",
    collection: "MORELLY",
    blurb: "Blusas, pantalones y bodys en rayón, seda fría, pontiroma y más, con tallas 10 a 24.",
    path: "/coleccion/morelly",
  },
};

export function whatsappUrl(text: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
}
