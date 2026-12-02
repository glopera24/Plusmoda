import type { NextConfig } from "next";
import fs from "node:fs";
import { productSlug } from "./lib/slug";

const config: NextConfig = {
  poweredByHeader: false,
  /* En Vercel cada ruta de API se empaqueta por separado y sólo incluye los
     archivos que Next detecta. El probador lee las fotografías del catálogo
     del disco cuando no hay origen público configurado, así que se incluyen
     explícitamente; si no, ese respaldo fallaría sólo en producción. */
  outputFileTracingIncludes: {
    "/api/tryon": ["./public/images/**/*.webp", "./data/*.json"],
  },
  /* Las fichas pasaron de /producto/<id-interno> a /producto/<nombre-marca-referencia>.
     Cada dirección anterior redirige de forma permanente a la nueva, así que
     ningún enlace ya compartido se rompe y no se genera contenido duplicado. */
  async redirects() {
    const marcas = [
      ["MAK@RENA", "data/products-makarena.json"],
      ["MORELLY", "data/products-morelly.json"],
    ] as const;
    return marcas.flatMap(([marca, archivo]) => {
      const lista = JSON.parse(fs.readFileSync(archivo, "utf8")) as {
        id: string; name: string; reference: string | null;
      }[];
      return lista.map((p) => ({
        source: `/producto/${p.id}`,
        destination: `/producto/${productSlug(p.name, marca, p.reference)}`,
        permanent: true,
      }));
    });
  },
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};
export default config;
