"use client";
import { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { EditorialGrid, JustifiedGrid } from "./Grids";
import { norm } from "@/lib/format";
import type { BrandSlug, Product } from "@/lib/types";

interface State {
  q: string;
  marca: string[];
  categoria: string[];
  talla: string[];
  precio: string[];
  material: string[];
  orden: string;
}

const PRICE_BUCKETS = [
  { id: "0-50000", label: "Hasta $50.000", min: 0, max: 50000 },
  { id: "50001-80000", label: "$50.001 a $80.000", min: 50001, max: 80000 },
  { id: "80001-110000", label: "$80.001 a $110.000", min: 80001, max: 110000 },
  { id: "110001-999999", label: "Más de $110.000", min: 110001, max: 999999 },
];
const BRAND_LABEL: Record<BrandSlug, string> = { makarena: "MAK@RENA CURVY", morelly: "MORELLY" };
const SORTS = [
  { id: "catalogo", label: "Orden del catálogo" },
  { id: "precio-asc", label: "Precio: menor a mayor" },
  { id: "precio-desc", label: "Precio: mayor a menor" },
  { id: "nombre", label: "Nombre A–Z" },
];
const KEYS = ["marca", "categoria", "talla", "precio", "material"] as const;

function sizeMatches(p: Product, v: string) {
  if (v === "Única") return p.sizes.includes("Única");
  if (p.sizes.includes(v)) return true;
  return p.sizes.some((s) => s.includes("/") && s.split("/").includes(v));
}

function parse(sp: Record<string, string | undefined>, lockedBrand?: BrandSlug): State {
  const list = (k: string) => (sp[k] ? sp[k]!.split(",").filter(Boolean) : []);
  return {
    q: sp.q ?? "",
    marca: lockedBrand ? [lockedBrand] : list("marca"),
    categoria: list("categoria"),
    talla: list("talla"),
    precio: list("precio"),
    material: list("material"),
    orden: sp.orden && SORTS.some((s) => s.id === sp.orden) ? sp.orden : "catalogo",
  };
}

export function CatalogView({
  products,
  lockedBrand,
  initial,
}: {
  products: Product[];
  lockedBrand?: BrandSlug;
  initial: Record<string, string | undefined>;
}) {
  const [s, setS] = useState<State>(() => parse(initial, lockedBrand));
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams();
    if (s.q) p.set("q", s.q);
    for (const k of KEYS) if (!(k === "marca" && lockedBrand) && s[k].length) p.set(k, s[k].join(","));
    if (s.orden !== "catalogo") p.set("orden", s.orden);
    const qs = p.toString();
    window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
  }, [s, lockedBrand]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  const base = useMemo(() => (lockedBrand ? products.filter((p) => p.brand === lockedBrand) : products), [products, lockedBrand]);

  const facets = useMemo(() => {
    const cats = new Map<string, string>();
    const sizes = new Set<string>();
    const mats = new Map<string, string>();
    for (const p of base) {
      cats.set(p.categorySlug, p.category);
      for (const sz of p.sizes) {
        if (sz.includes("/")) sz.split("/").forEach((x) => sizes.add(x));
        else sizes.add(sz);
      }
      for (const m of p.materialTags) mats.set(norm(m), m.charAt(0).toUpperCase() + m.slice(1));
    }
    const num = [...sizes].filter((x) => /^\d+$/.test(x)).sort((a, b) => +a - +b);
    return {
      cats: [...cats].sort((a, b) => a[1].localeCompare(b[1], "es")),
      sizes: [...num, ...(sizes.has("Única") ? ["Única"] : [])],
      mats: [...mats].sort((a, b) => a[1].localeCompare(b[1], "es")),
    };
  }, [base]);

  const result = useMemo(() => {
    const q = norm(s.q);
    const tokens = q.split(/\s+/).filter(Boolean);
    let list = base.filter((p) => {
      if (tokens.length) {
        const hay = norm([p.name, p.reference ?? "", p.material ?? "", p.category, p.brandName, p.collection].join(" "));
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      if (s.marca.length && !s.marca.includes(p.brand)) return false;
      if (s.categoria.length && !s.categoria.includes(p.categorySlug)) return false;
      if (s.talla.length && !s.talla.some((v) => sizeMatches(p, v))) return false;
      if (s.precio.length) {
        if (p.price == null) return false;
        if (!s.precio.some((id) => { const b = PRICE_BUCKETS.find((x) => x.id === id); return b && p.price! >= b.min && p.price! <= b.max; })) return false;
      }
      if (s.material.length && !p.materialTags.some((m) => s.material.includes(norm(m)))) return false;
      return true;
    });
    if (s.orden === "precio-asc") list = [...list].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    if (s.orden === "precio-desc") list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    if (s.orden === "nombre") list = [...list].sort((a, b) => a.name.localeCompare(b.name, "es"));
    return list;
  }, [base, s]);

  const toggle = (k: (typeof KEYS)[number], v: string) =>
    setS((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));
  const activeCount = KEYS.reduce((n, k) => n + (k === "marca" && lockedBrand ? 0 : s[k].length), 0);
  const clear = () => setS((x) => ({ ...x, q: "", marca: lockedBrand ? [lockedBrand] : [], categoria: [], talla: [], precio: [], material: [] }));

  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <fieldset className="border-b border-sand py-5">
      <legend className="eyebrow !text-ink float-left mb-3 w-full">{title}</legend>
      <div className="clear-both flex flex-col gap-2.5">{children}</div>
    </fieldset>
  );
  const Check = ({ k, v, label, n }: { k: (typeof KEYS)[number]; v: string; label: string; n?: number }) => (
    <label className="flex cursor-pointer items-center gap-3 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-[#68434D]" checked={s[k].includes(v)} onChange={() => toggle(k, v)} />
      <span className="flex-1">{label}</span>
      {n != null && <span className="text-xs text-ink/70">{n}</span>}
    </label>
  );

  const filters = (
    <div data-testid="filters">
      {!lockedBrand && (
        <Group title="Colección">
          {(["makarena", "morelly"] as BrandSlug[]).map((b) => (
            <Check key={b} k="marca" v={b} label={BRAND_LABEL[b]} n={products.filter((p) => p.brand === b).length} />
          ))}
        </Group>
      )}
      <Group title="Tipo de prenda">
        {facets.cats.map(([slug, label]) => (
          <Check key={slug} k="categoria" v={slug} label={label} n={base.filter((p) => p.categorySlug === slug).length} />
        ))}
      </Group>
      <Group title="Talla">
        <div className="flex flex-wrap gap-2">
          {facets.sizes.map((sz) => (
            <button
              key={sz}
              type="button"
              aria-pressed={s.talla.includes(sz)}
              onClick={() => toggle("talla", sz)}
              className={`min-w-11 border px-3 py-2 text-sm transition ${s.talla.includes(sz) ? "border-wine bg-wine text-ivory" : "border-ink/25 hover:border-wine"}`}
            >
              {sz}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Precio">
        {PRICE_BUCKETS.map((b) => (
          <Check key={b.id} k="precio" v={b.id} label={b.label} />
        ))}
      </Group>
      <Group title="Material">
        {facets.mats.map(([v, label]) => (
          <Check key={v} k="material" v={v} label={label} />
        ))}
      </Group>
    </div>
  );

  return (
    <div className="container-x pb-8">
      <div className="flex flex-col gap-4 border-b border-sand py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center border-b border-ink/40 focus-within:border-wine sm:w-96">
          <Search size={18} className="text-ink/70" aria-hidden />
          <label htmlFor="catq" className="sr-only">Buscar por nombre, referencia o material</label>
          <input
            id="catq"
            type="search"
            value={s.q}
            onChange={(e) => setS((x) => ({ ...x, q: e.target.value }))}
            placeholder="Buscar por nombre, referencia o material"
            className="w-full bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-ink/70"
            data-testid="search-input"
          />
        </div>
        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <button type="button" onClick={() => setOpen(true)} className="btn btn-line !min-h-11 lg:!hidden" data-testid="filters-open">
            <SlidersHorizontal size={16} aria-hidden /> Filtros{activeCount ? ` (${activeCount})` : ""}
          </button>
          <label className="flex items-center gap-2 text-sm">
            <span className="sr-only sm:not-sr-only text-ink/70">Ordenar</span>
            <select
              value={s.orden}
              onChange={(e) => setS((x) => ({ ...x, orden: e.target.value }))}
              className="border border-ink/25 bg-ivory px-3 py-2.5 text-sm"
              data-testid="sort"
            >
              {SORTS.map((o) => (<option key={o.id} value={o.id}>{o.label}</option>))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-10 pt-6 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filtros">
          {filters}
          {(activeCount > 0 || s.q) && (
            <button type="button" onClick={clear} className="mt-4 text-sm underline underline-offset-4 hover:text-wine">Limpiar filtros</button>
          )}
        </aside>

        <section aria-label="Productos">
          <p className="mb-5 text-sm text-ink/70" aria-live="polite" data-testid="result-count">
            {result.length} {result.length === 1 ? "producto" : "productos"}
          </p>
          {result.length === 0 ? (
            <div className="border border-sand bg-white/50 p-10 text-center" data-testid="empty">
              <p className="display text-3xl">No encontramos prendas con esos filtros</p>
              <p className="mt-2 text-sm text-ink/70">Prueba quitando algún filtro o buscando por otra palabra.</p>
              <button type="button" onClick={clear} className="btn btn-wine mt-6">Limpiar filtros</button>
            </div>
          ) : (
            lockedBrand ? (
              /* Colección: presentación editorial, altura libre por fotografía. */
              <EditorialGrid testId="grid">
                {result.map((p, i) => (
                  <ProductCard key={p.id} p={p} priority={i < 3} editorial />
                ))}
              </EditorialGrid>
            ) : (
              /* Catálogo general: filas de altura uniforme, fotografías completas. */
              <JustifiedGrid testId="grid">
                {result.map((p, i) => (
                  <ProductCard key={p.id} p={p} priority={i < 3} />
                ))}
              </JustifiedGrid>
            )
          )}
        </section>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden" role="dialog" aria-modal="true" aria-label="Filtros">
          <button className="absolute inset-0 bg-ink/50" aria-label="Cerrar filtros" onClick={() => setOpen(false)} />
          <div className="relative flex max-h-[88vh] flex-col bg-ivory">
            <div className="flex items-center justify-between border-b border-sand px-5 py-4">
              <h2 className="display text-2xl">Filtros</h2>
              <button onClick={() => setOpen(false)} aria-label="Cerrar" className="p-1"><X size={22} /></button>
            </div>
            <div className="overflow-y-auto px-5">{filters}</div>
            <div className="flex gap-3 border-t border-sand p-4">
              <button type="button" className="btn btn-line flex-1" onClick={clear}>Limpiar</button>
              <button type="button" className="btn btn-wine flex-1" onClick={() => setOpen(false)} data-testid="filters-apply">Ver {result.length}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
