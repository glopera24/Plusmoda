import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Toast } from "@/components/Toast";
import { CartDrawer } from "@/components/CartDrawer";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { Analytics } from "@/components/Analytics";
import { navData } from "@/lib/nav";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "PLUS MODA | Moda femenina curvy y plus size en Colombia",
    template: "%s | PLUS MODA",
  },
  description: SITE.description,
  applicationName: "PLUS MODA",
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: "PLUS MODA",
    title: "PLUS MODA | Tu estilo no tiene límites",
    description: SITE.description,
    images: [{ url: "/images/makarena/makarena-p02-limpia.webp", alt: "Colección MAK@RENA CURVY en PLUS MODA" }],
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#68434D", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const nav = navData();
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PLUS MODA",
    url: SITE.url,
    inLanguage: "es-CO",
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/catalogo?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <html lang="es-CO">
      <body>
        <CartProvider>
          <a
            href="#contenido"
            className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:bg-wine focus:px-4 focus:py-2 focus:text-ivory"
          >
            Saltar al contenido
          </a>
          <Header nav={nav} />
          <main id="contenido">{children}</main>
          <Footer categorias={nav.categorias} />
          <Toast />
          <CartDrawer />
          <WhatsAppFab />
        </CartProvider>
        <Analytics />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      </body>
    </html>
  );
}
