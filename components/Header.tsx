"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Search, ShoppingBag, X } from "lucide-react";
import { Logo } from "./Logo";
import { useCart } from "@/lib/cart";
import type { NavData } from "@/lib/nav";

export function Header({ nav }: { nav: NavData }) {
  /* usePathname() puede devolver null antes de la hidratación: sin el valor
     por defecto, `tsc` falla en una instalación limpia y el build de Vercel
     se detiene. */
  const path = usePathname() ?? "/";
  const { count, ready, openDrawer } = useCart();
  const [menu, setMenu] = useState(false);
  const [abierto, setAbierto] = useState<string | null>(null);
  const [expandida, setExpandida] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const cerrar = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMenu(false);
    setAbierto(null);
  }, [path]);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(false);
      setAbierto(null);
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [menu]);

  const activa = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const abrir = (k: string) => {
    if (cerrar.current) clearTimeout(cerrar.current);
    setAbierto(k);
  };
  const cerrarPronto = () => {
    if (cerrar.current) clearTimeout(cerrar.current);
    cerrar.current = setTimeout(() => setAbierto(null), 160);
  };

  return (
    <>
      <div className="bg-wine px-4 py-2.5 text-center text-[0.6rem] uppercase tracking-[0.24em] text-ivory sm:text-[0.64rem]">
        Envíos a toda Colombia · Pedidos por WhatsApp · <span className="text-powder">Dos colecciones, un solo carrito</span>
      </div>

      <header
        className={`sticky top-0 z-40 bg-ivory/95 backdrop-blur transition-shadow ${scrolled ? "shadow-[0_1px_24px_rgba(51,39,42,0.06)]" : ""}`}
        onMouseLeave={cerrarPronto}
      >
        <div className="container-x grid min-h-[4.4rem] grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2 lg:min-h-[5.1rem] lg:grid-cols-[1fr_auto_1fr] lg:gap-4">
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-sand lg:hidden"
            aria-label="Abrir menú"
            aria-expanded={menu}
            onClick={() => setMenu(true)}
            data-testid="menu-open"
          >
            <Menu size={22} aria-hidden />
          </button>

          <nav aria-label="Principal" className="hidden items-center gap-5 xl:gap-7 lg:flex">
            <Link href="/" aria-current={path === "/" ? "page" : undefined} className={`py-7 text-[0.7rem] uppercase tracking-[0.18em] transition-colors hover:text-[color:var(--color-rose-ink)] ${path === "/" ? "font-medium text-[color:var(--color-rose-ink)]" : "text-ink"}`}>
              Inicio
            </Link>
            {nav.brands.map((b) => (
              <div key={b.slug} className="relative" onMouseEnter={() => abrir(b.slug)}>
                <Link
                  href={b.path}
                  aria-current={activa(b.path) ? "page" : undefined}
                  aria-expanded={abierto === b.slug}
                  onFocus={() => abrir(b.slug)}
                  className={`flex items-center gap-1.5 py-7 text-[0.7rem] uppercase tracking-[0.18em] transition-colors hover:text-[color:var(--color-rose-ink)] ${
                    activa(b.path) ? "font-medium text-[color:var(--color-rose-ink)]" : "text-ink"
                  }`}
                  data-testid={`nav-${b.slug}`}
                >
                  {b.name}
                  <ChevronDown size={13} aria-hidden className={`transition-transform ${abierto === b.slug ? "rotate-180" : ""}`} />
                </Link>
              </div>
            ))}
            {[
              ["/catalogo", "Catálogo"],
              ["/lookbook", "Lookbook"],
              ["/tallas", "Cómo medirte"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={activa(href) ? "page" : undefined}
                onFocus={cerrarPronto}
                className={`py-7 text-[0.7rem] uppercase tracking-[0.18em] transition-colors hover:text-[color:var(--color-rose-ink)] ${
                  activa(href) ? "font-medium text-[color:var(--color-rose-ink)]" : "text-ink"
                }`}
              >
                {label}
              </Link>
            ))}
            <Link href="/catalogo" className="inline-flex items-center gap-2 rounded-full border border-rose/70 px-3.5 py-2 text-[0.64rem] font-medium uppercase tracking-[0.1em] text-wine transition hover:bg-wine hover:text-ivory">
              Probador virtual <span className="rounded bg-rose px-1.5 py-0.5 text-[0.58rem] text-white">IA</span>
            </Link>
          </nav>

          <Link href="/" aria-label="PLUS MODA, ir al inicio" className="justify-self-center text-center">
            <Logo compact />
          </Link>

          <div className="flex items-center justify-end gap-0.5">
            {/* Shop the Look va en esta columna y no en la navegación de la
                izquierda: allí seis enlaces no caben con el logo centrado. */}
            <Link
              href="/shop-the-look"
              aria-current={activa("/shop-the-look") ? "page" : undefined}
              className={`mr-1.5 hidden whitespace-nowrap border-b py-1 text-[0.6rem] uppercase tracking-[0.12em] transition-colors lg:inline-block xl:mr-3 xl:text-[0.7rem] xl:tracking-[0.18em] ${
                activa("/shop-the-look")
                  ? "border-wine font-medium text-wine"
                  : "border-rose/60 text-[color:var(--color-rose-ink)] hover:border-wine hover:text-wine"
              }`}
              data-testid="nav-shop-the-look"
            >
              Shop the Look
            </Link>
            <form action="/catalogo" role="search" className="mr-1 hidden items-center border-b border-ink/20 transition-colors focus-within:border-rose xl:flex">
              <label htmlFor="hsearch" className="sr-only">Buscar prendas</label>
              <input
                id="hsearch"
                name="q"
                type="search"
                placeholder="Buscar…"
                className="w-32 bg-transparent py-1.5 text-sm outline-none placeholder:text-ink/70"
              />
              <button type="submit" aria-label="Buscar" className="p-1.5"><Search size={17} aria-hidden /></button>
            </form>
            <Link href="/catalogo" aria-label="Buscar en el catálogo" className="hidden h-11 w-11 items-center justify-center rounded-full transition hover:bg-sand lg:flex xl:hidden">
              <Search size={20} aria-hidden />
            </Link>
            <button
              onClick={openDrawer}
              aria-label={`Carrito, ${ready ? count : 0} artículos`}
              className="relative flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-sand"
              data-testid="cart-link"
            >
              <ShoppingBag size={20} aria-hidden />
              {ready && count > 0 && (
                <span
                  data-testid="cart-count"
                  className="absolute right-1 top-1 flex h-[1.1rem] min-w-[1.1rem] items-center justify-center rounded-full bg-rose px-1 text-[0.6rem] font-medium text-white"
                >
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Menú amplio: tipo de prenda, tallas y dos prendas de la colección. Todo sale del catálogo. */}
        {nav.brands.map((b) => (
          <div
            key={b.slug}
            hidden={abierto !== b.slug}
            onMouseEnter={() => abrir(b.slug)}
            className="absolute inset-x-0 top-full hidden border-t border-sand bg-ivory shadow-[0_30px_60px_-30px_rgba(51,39,42,0.3)] lg:block"
            data-testid={`mega-${b.slug}`}
          >
            <div className="container-x grid grid-cols-[1.1fr_0.9fr_1.4fr] gap-10 py-9">
              <div>
                <h2 className="eyebrow">Tipo de prenda</h2>
                <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5">
                  {b.categorias.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`${b.path}?categoria=${c.slug}`}
                        aria-label={`${c.label} de ${b.name}, ${c.n} prendas`}
                        className="text-sm transition hover:text-[color:var(--color-rose-ink)]"
                      >
                        {c.label} <span className="text-ink/70">{c.n}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-6 max-w-[34ch] text-sm leading-relaxed text-ink/70">{b.blurb}</p>
              </div>
              <div>
                <h2 className="eyebrow">Talla</h2>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {b.tallas.map((t) => (
                    <Link
                      key={t}
                      href={`${b.path}?talla=${encodeURIComponent(t)}`}
                      aria-label={`Talla ${t} de ${b.name}`}
                      className="min-w-[2.6rem] border border-ink/15 px-2.5 py-1.5 text-center text-sm transition hover:border-rose hover:text-[color:var(--color-rose-ink)]"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
                <Link href="/tallas" className="lnk mt-6 inline-block">Cómo medirte</Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {b.destacadas.map((d) => (
                  <Link key={d.href} href={d.href} aria-label={`${d.name}, de ${b.collection}`} className="group block">
                    <span className="photo block" style={{ aspectRatio: String(d.ar) }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d.src} alt="" width={d.w} height={d.h} loading="lazy" data-photo="producto" />
                    </span>
                    <span className="mt-2 block text-[0.6rem] uppercase tracking-[0.2em] text-wine transition group-hover:text-[color:var(--color-rose-ink)]">
                      {d.name}
                    </span>
                  </Link>
                ))}
                <Link href={b.path} className="btn btn-line btn-sm col-span-2">Ver las {b.total} prendas</Link>
              </div>
            </div>
          </div>
        ))}
      </header>

      {/* Menú móvil de dos niveles */}
      {menu && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <div className="flex w-[88%] max-w-sm flex-col bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand px-5 py-4">
              <Logo compact />
              <button aria-label="Cerrar menú" onClick={() => setMenu(false)} className="flex h-11 w-11 items-center justify-center" data-testid="menu-close">
                <X size={22} aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 pb-8">
              <form action="/catalogo" role="search" className="mt-5 flex items-center border-b border-ink/25 focus-within:border-rose">
                <Search size={18} aria-hidden className="text-ink/70" />
                <label htmlFor="msearch" className="sr-only">Buscar prendas</label>
                <input id="msearch" name="q" type="search" placeholder="Buscar por nombre o referencia" className="w-full bg-transparent px-2.5 py-2.5 text-base outline-none" />
              </form>

              {nav.brands.map((b) => (
                <div key={b.slug} className="border-b border-sand">
                  <div className="flex items-center justify-between">
                    <Link href={b.path} className="display py-4 text-[1.9rem] text-ink">{b.name}</Link>
                    <button
                      aria-label={`Ver tipos de prenda de ${b.name}`}
                      aria-expanded={expandida === b.slug}
                      onClick={() => setExpandida(expandida === b.slug ? null : b.slug)}
                      className="flex h-11 w-11 items-center justify-center"
                      data-testid={`mob-${b.slug}`}
                    >
                      <ChevronDown size={18} aria-hidden className={`transition-transform ${expandida === b.slug ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                  {expandida === b.slug && (
                    <ul className="pb-4 pl-1">
                      {b.categorias.map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`${b.path}?categoria=${c.slug}`}
                            aria-label={`${c.label} de ${b.name}, ${c.n} prendas`}
                            className="block py-2 text-sm text-ink/70"
                          >
                            {c.label} <span className="text-ink/70">{c.n}</span>
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link href={b.path} className="mt-1 block py-2 text-sm text-[color:var(--color-rose-ink)]">Ver las {b.total} prendas</Link>
                      </li>
                    </ul>
                  )}
                </div>
              ))}

              {[
                ["/catalogo", `Catálogo (${nav.total})`],
                ["/catalogo", "Probador virtual IA"],
                ["/shop-the-look", "Shop the Look"],
                ["/lookbook", "Lookbook"],
                ["/tallas", "Cómo medirte"],
                ["/consejos", "Consejos"],
                ["/contacto", "Contacto"],
              ].map(([href, label]) => (
                <Link key={href} href={href} className="display block border-b border-sand py-4 text-[1.9rem] text-ink">
                  {label}
                </Link>
              ))}
              <Link href="/carrito" className="display block py-4 text-[1.9rem] text-ink">
                Carrito {ready && count > 0 ? `(${count})` : ""}
              </Link>
            </div>
          </div>
          <button aria-label="Cerrar menú" className="flex-1 bg-ink/50" onClick={() => setMenu(false)} />
        </div>
      )}
    </>
  );
}
