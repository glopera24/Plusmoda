import type { MetadataRoute } from "next";
import { allProducts } from "@/lib/products";
import { CONSEJOS } from "@/lib/consejos";
import { looksPublicados } from "@/lib/looks";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const fixed = [
    "",
    "/coleccion/makarena",
    "/coleccion/morelly",
    "/catalogo",
    "/shop-the-look",
    "/lookbook",
    "/tallas",
    "/consejos",
    "/contacto",
  ].map((p) => ({
    url: SITE.url + p,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.8,
  }));
  const prods = allProducts().map((p) => ({
    url: SITE.url + p.href,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  const notas = CONSEJOS.map((c) => ({
    url: `${SITE.url}/consejos/${c.slug}`,
    lastModified: now,
    changeFrequency: "yearly" as const,
    priority: 0.5,
  }));
  const looks = looksPublicados().map((l) => ({
    url: SITE.url + l.href,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
  return [...fixed, ...looks, ...notas, ...prods];
}
