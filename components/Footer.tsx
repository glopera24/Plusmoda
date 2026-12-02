import Link from "next/link";
import { Logo } from "./Logo";
import { BRANDS, SITE, whatsappUrl } from "@/lib/site";

export function Footer({ categorias }: { categorias: { label: string; slug: string }[] }) {
  const tel = SITE.whatsapp.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, "+$1 $2 $3 $4");
  return (
    <footer className="mt-24 bg-ink text-ivory">
      <div className="container-x grid grid-cols-2 gap-x-8 gap-y-12 py-16 md:grid-cols-4 lg:grid-cols-[1.7fr_1fr_1fr_1fr] lg:py-20">
        <div className="col-span-2 lg:col-span-1">
          <Logo invert />
          <p className="display mt-7 max-w-[20ch] text-[2rem] leading-tight text-sand">Tu estilo no tiene límites.</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ivory/75">
            Boutique de moda femenina curvy y plus size. Reunimos dos colecciones con identidad propia,
            MAK@RENA CURVY y MORELLY, en un solo carrito.
          </p>
        </div>

        <nav aria-label="Colecciones">
          <h2 className="text-[0.6rem] font-medium uppercase tracking-[0.26em] text-powder">Colecciones</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link className="transition hover:text-powder" href={BRANDS.makarena.path}>MAK@RENA CURVY</Link></li>
            <li><Link className="transition hover:text-powder" href={BRANDS.morelly.path}>MORELLY</Link></li>
            <li><Link className="transition hover:text-powder" href="/catalogo">Catálogo completo</Link></li>
            <li><Link className="transition hover:text-powder" href="/lookbook">Lookbook</Link></li>
          </ul>
        </nav>

        <nav aria-label="Tipo de prenda">
          <h2 className="text-[0.6rem] font-medium uppercase tracking-[0.26em] text-powder">Tipo de prenda</h2>
          <ul className="mt-5 space-y-3 text-sm">
            {categorias.slice(0, 6).map((c) => (
              <li key={c.slug}>
                <Link className="transition hover:text-powder" href={`/catalogo?categoria=${c.slug}`}>{c.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-[0.6rem] font-medium uppercase tracking-[0.26em] text-powder">Ayuda</h2>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link className="transition hover:text-powder" href="/tallas">Cómo medirte</Link></li>
            <li><Link className="transition hover:text-powder" href="/consejos">Consejos</Link></li>
            <li><Link className="transition hover:text-powder" href="/contacto">Contacto y preguntas</Link></li>
            <li>
              <a className="transition hover:text-powder" href={whatsappUrl("Hola PLUS MODA, quiero hacer una consulta.")} target="_blank" rel="noopener noreferrer">
                WhatsApp {tel}
              </a>
            </li>
            {SITE.hours ? <li className="text-ivory/75">{SITE.hours}</li> : null}
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/12">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-ivory/75 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} PLUS MODA. Todos los derechos reservados. Colombia · precios en COP.</p>
          <p>MAK@RENA y MORELLY se presentan como colecciones independientes.</p>
        </div>
      </div>
    </footer>
  );
}
