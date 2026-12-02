"use client";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Plus, Save, Trash2, X } from "lucide-react";
import { cop } from "@/lib/format";
import { slugify } from "@/lib/slug";
import type { EstadoFoto, LookData, LooksArchivo } from "@/lib/looks";
import type { BrandSlug } from "@/lib/types";

export interface ProductoPanel {
  id: string;
  brand: BrandSlug;
  collection: string;
  reference: string | null;
  name: string;
  price: number | null;
  orderable: boolean;
  fotos: { src: string; thumb: string; ar: number; estado: EstadoFoto }[];
}

type Filtro = "todos" | "publicados" | "preparados";

const ETIQUETA_FOTO: Record<EstadoFoto, string> = {
  limpia: "Foto retocada",
  ajustada: "Foto retocada con ajuste: revisar",
  catalogo: "Foto del catálogo con precio impreso",
};

const MAX_PRENDAS = 6;

/**
 * Editor de looks.
 *
 * Trabaja sobre una copia en memoria y guarda todo de una vez. El servidor
 * vuelve a validar antes de escribir: productos existentes, una sola
 * colección por look, fotografía de alguna de sus prendas.
 */
export function LooksEditor({ inicial, productos }: { inicial: LooksArchivo; productos: ProductoPanel[] }) {
  const ordenar = (ls: LookData[]) => [...ls].sort((a, b) => a.orden - b.orden);
  const [looks, setLooks] = useState<LookData[]>(() => ordenar(inicial.looks));
  const [guardado, setGuardado] = useState(() => JSON.stringify(ordenar(inicial.looks)));
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [marca, setMarca] = useState<"todas" | BrandSlug>("todas");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [nuevo, setNuevo] = useState<{ nombre: string; marca: BrandSlug } | null>(null);
  const [estado, setEstado] = useState<{ tipo: "ok" | "error" | "aviso"; texto: string; errores?: string[] } | null>(null);
  const [guardando, setGuardando] = useState(false);

  const porId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const cambios = JSON.stringify(looks) !== guardado;
  const publicados = looks.filter((l) => l.activo).length;

  const visibles = looks.filter(
    (l) =>
      (filtro === "todos" || (filtro === "publicados" ? l.activo : !l.activo)) &&
      (marca === "todas" || l.marca === marca),
  );

  function cambiar(id: string, f: (l: LookData) => LookData) {
    setLooks((ls) => ls.map((l) => (l.id === id ? f(l) : l)));
    setEstado(null);
  }

  /* El orden de la lista es el orden de la tienda. */
  function mover(id: string, d: -1 | 1) {
    setLooks((ls) => {
      const i = ls.findIndex((l) => l.id === id);
      const j = i + d;
      if (i < 0 || j < 0 || j >= ls.length) return ls;
      const copia = [...ls];
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia.map((l, k) => ({ ...l, orden: k + 1 }));
    });
    setEstado(null);
  }

  function fotosDe(l: LookData) {
    const vistas = new Set<string>();
    return l.productos
      .flatMap((id) => porId.get(id)?.fotos ?? [])
      .filter((f) => !vistas.has(f.src) && vistas.add(f.src));
  }

  function estadoDeFoto(src: string): EstadoFoto {
    for (const p of productos) for (const f of p.fotos) if (f.src === src) return f.estado;
    return "catalogo";
  }

  function crear() {
    if (!nuevo) return;
    const nombre = nuevo.nombre.trim();
    if (!nombre) {
      setEstado({ tipo: "error", texto: "Escribe el nombre del look nuevo." });
      return;
    }
    const usados = new Set(looks.map((l) => l.slug));
    let slug = `${slugify(nombre)}-${nuevo.marca}`;
    for (let n = 2; usados.has(slug); n++) slug = `${slugify(nombre)}-${nuevo.marca}-${n}`;
    const id = `${nuevo.marca}-n${Date.now().toString(36)}`;
    const look: LookData = {
      id,
      slug,
      nombre,
      marca: nuevo.marca,
      pagina: 0,
      foto: "",
      estadoFoto: "catalogo",
      productos: [],
      activo: false,
      destacado: false,
      orden: looks.length + 1,
    };
    setLooks((ls) => [...ls, look]);
    setNuevo(null);
    setFiltro("todos");
    setMarca("todas");
    setAbierto(id);
    setEstado({ tipo: "aviso", texto: "Look creado sin publicar. Añádele al menos dos prendas y elige su fotografía." });
  }

  function descargar(datos: LooksArchivo) {
    const blob = new Blob([JSON.stringify(datos, null, 2) + "\n"], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "looks.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function guardar() {
    setGuardando(true);
    setEstado(null);
    const datos: LooksArchivo = { version: 1, looks: looks.map((l, i) => ({ ...l, orden: i + 1 })) };
    try {
      const r = await fetch("/admin/looks/guardar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(datos),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        const ls = ordenar(j.datos.looks as LookData[]);
        setLooks(ls);
        setGuardado(JSON.stringify(ls));
        setEstado({
          tipo: "ok",
          texto: `Guardado en ${j.ruta}. En la tienda se ve al volver a compilar o desplegar; con npm run dev, al recargar la página.`,
        });
      } else if (j.soloLectura) {
        descargar(j.datos as LooksArchivo);
        setEstado({
          tipo: "aviso",
          texto:
            "Este servidor no puede escribir archivos (en Vercel el disco es de solo lectura). Se descargó looks.json con los cambios: reemplaza data/looks.json en el proyecto, súbelo a GitHub y Vercel desplegará la tienda con los looks nuevos.",
        });
      } else {
        setEstado({ tipo: "error", texto: "No se guardó: revisa estos puntos.", errores: j.errores ?? ["Error desconocido."] });
      }
    } catch {
      setEstado({ tipo: "error", texto: "No se pudo conectar con el servidor." });
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mt-8">
      <div className="sticky top-0 z-20 -mx-[var(--pad)] flex flex-wrap items-center gap-3 border-b border-sand bg-ivory/95 px-[var(--pad)] py-3 backdrop-blur">
        <p className="text-sm" data-testid="admin-looks-resumen">
          <b>{publicados}</b> publicados · <b>{looks.length - publicados}</b> preparados
        </p>
        <div className="flex gap-1" role="group" aria-label="Filtrar por estado">
          {(["todos", "publicados", "preparados"] as Filtro[]).map((f) => (
            <button key={f} type="button" aria-pressed={filtro === f} onClick={() => setFiltro(f)} className={`border px-3 py-1.5 text-xs uppercase tracking-wider ${filtro === f ? "border-wine bg-wine text-ivory" : "border-ink/25"}`}>
              {f}
            </button>
          ))}
        </div>
        <div className="flex gap-1" role="group" aria-label="Filtrar por colección">
          {(["todas", "makarena", "morelly"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={marca === m} onClick={() => setMarca(m)} className={`border px-3 py-1.5 text-xs uppercase tracking-wider ${marca === m ? "border-wine bg-wine text-ivory" : "border-ink/25"}`}>
              {m === "todas" ? "Todas" : m === "makarena" ? "MAK@RENA" : "MORELLY"}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" className="btn btn-line btn-sm" onClick={() => setNuevo({ nombre: "", marca: "makarena" })} data-testid="admin-looks-nuevo">
            <Plus size={14} aria-hidden /> Nuevo look
          </button>
          <button type="button" className="btn btn-line btn-sm" onClick={() => descargar({ version: 1, looks })}>
            <Download size={14} aria-hidden /> Descargar
          </button>
          <button type="button" className="btn btn-wine btn-sm" disabled={!cambios || guardando} onClick={guardar} data-testid="admin-looks-guardar">
            <Save size={14} aria-hidden /> {guardando ? "Guardando…" : cambios ? "Guardar cambios" : "Sin cambios"}
          </button>
        </div>
      </div>

      {estado && (
        <div
          role={estado.tipo === "error" ? "alert" : "status"}
          className={`mt-4 border-l-2 p-3 text-sm ${estado.tipo === "error" ? "border-wine bg-powder/40" : estado.tipo === "aviso" ? "border-rose bg-air" : "border-[#5d7a5d] bg-air"}`}
          data-testid="admin-looks-estado"
        >
          <p>{estado.texto}</p>
          {estado.errores && (
            <ul className="mt-2 list-disc pl-5">
              {estado.errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {nuevo && (
        <div className="mt-4 flex flex-wrap items-end gap-3 border border-sand bg-air p-4" data-testid="admin-looks-form-nuevo">
          <label className="grid gap-1 text-xs uppercase tracking-wider">
            Nombre
            <input className="w-72 border border-ink/25 bg-white px-3 py-2 text-sm normal-case tracking-normal" maxLength={80} value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} data-testid="admin-looks-nuevo-nombre" />
          </label>
          <label className="grid gap-1 text-xs uppercase tracking-wider">
            Colección
            <select className="border border-ink/25 bg-white px-3 py-2 text-sm" value={nuevo.marca} onChange={(e) => setNuevo({ ...nuevo, marca: e.target.value as BrandSlug })}>
              <option value="makarena">MAK@RENA CURVY</option>
              <option value="morelly">MORELLY</option>
            </select>
          </label>
          <button type="button" className="btn btn-wine btn-sm" onClick={crear} data-testid="admin-looks-crear">Crear</button>
          <button type="button" className="btn btn-line btn-sm" onClick={() => setNuevo(null)}>Cancelar</button>
        </div>
      )}

      <ol className="mt-6 divide-y divide-sand border-y border-sand" data-testid="admin-looks-lista">
        {visibles.map((l) => {
          const prendas = l.productos.map((id) => porId.get(id)).filter((p): p is ProductoPanel => Boolean(p));
          const total = prendas.reduce((s, p) => s + (p.price ?? 0), 0);
          const miniatura = prendas.flatMap((p) => p.fotos).find((f) => f.src === l.foto);
          const pos = looks.findIndex((x) => x.id === l.id);
          const esAbierto = abierto === l.id;
          const candidatas = productos.filter((p) => p.brand === l.marca && !l.productos.includes(p.id));
          return (
            <li key={l.id} className="py-4" data-testid="admin-look" data-look={l.id}>
              <div className="grid grid-cols-[3rem_4rem_1fr] items-center gap-4 md:grid-cols-[3rem_4rem_1fr_auto]">
                <div className="flex flex-col items-center gap-0.5 text-xs text-ink/70">
                  <button type="button" aria-label={`Subir ${l.nombre}`} disabled={pos === 0} onClick={() => mover(l.id, -1)} className="p-1 disabled:opacity-30"><ArrowUp size={14} /></button>
                  <span>{pos + 1}</span>
                  <button type="button" aria-label={`Bajar ${l.nombre}`} disabled={pos === looks.length - 1} onClick={() => mover(l.id, 1)} className="p-1 disabled:opacity-30"><ArrowDown size={14} /></button>
                </div>
                <div className="border border-sand bg-white p-0.5">
                  {miniatura ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={miniatura.thumb} alt="" className="h-auto w-full object-contain" loading="lazy" />
                  ) : (
                    <span className="grid aspect-[3/4] place-items-center text-[0.55rem] text-ink/70">Sin foto</span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="display truncate text-xl">{l.nombre}</p>
                  <p className="text-xs text-ink/70">
                    {l.marca === "makarena" ? "MAK@RENA CURVY" : "MORELLY"} · {prendas.length} prendas · {cop(total)}
                    {l.pagina > 0 && ` · página ${l.pagina}`}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-1.5 text-[0.62rem] uppercase tracking-wider">
                    <span className={`px-1.5 py-0.5 ${l.activo ? "bg-wine text-ivory" : "bg-sand text-ink"}`}>{l.activo ? "Publicado" : "Preparado"}</span>
                    {l.destacado && <span className="bg-powder px-1.5 py-0.5 text-wine">Destacado</span>}
                    <span className={`px-1.5 py-0.5 ${l.estadoFoto === "limpia" ? "bg-air text-ink/70" : "bg-powder/60 text-wine"}`}>{ETIQUETA_FOTO[l.estadoFoto]}</span>
                  </p>
                </div>
                <div className="col-span-3 flex flex-wrap items-center gap-4 md:col-span-1 md:justify-end">
                  <label className="flex items-center gap-2 text-xs uppercase tracking-wider">
                    <input type="checkbox" checked={l.activo} onChange={(e) => cambiar(l.id, (x) => ({ ...x, activo: e.target.checked }))} className="h-4 w-4 accent-[color:var(--color-wine)]" data-testid="admin-look-activo" />
                    Publicado
                  </label>
                  <label className="flex items-center gap-2 text-xs uppercase tracking-wider">
                    <input type="checkbox" checked={l.destacado} onChange={(e) => cambiar(l.id, (x) => ({ ...x, destacado: e.target.checked }))} className="h-4 w-4 accent-[color:var(--color-wine)]" data-testid="admin-look-destacado" />
                    Destacado
                  </label>
                  <button type="button" className="btn btn-line btn-sm" onClick={() => setAbierto(esAbierto ? null : l.id)} aria-expanded={esAbierto} data-testid="admin-look-editar">
                    {esAbierto ? "Cerrar" : "Editar"}
                  </button>
                </div>
              </div>

              {l.activo && l.estadoFoto !== "limpia" && (
                <p className="mt-2 pl-[8rem] text-xs text-wine">Atención: se publicará con una foto que no está verificada como retocada.</p>
              )}

              {esAbierto && (
                <div className="mt-4 grid gap-6 border border-sand bg-air p-4 md:ml-[8rem] lg:grid-cols-2" data-testid="admin-look-panel">
                  <div className="grid content-start gap-4">
                    <label className="grid gap-1 text-xs uppercase tracking-wider">
                      Nombre comercial
                      <input
                        className="border border-ink/25 bg-white px-3 py-2 text-base normal-case tracking-normal"
                        maxLength={80}
                        value={l.nombre}
                        onChange={(e) => cambiar(l.id, (x) => ({ ...x, nombre: e.target.value }))}
                        data-testid="admin-look-nombre"
                      />
                    </label>
                    <p className="text-xs text-ink/70">
                      Dirección: <code>/shop-the-look/{l.slug}</code>. No cambia al renombrar, para no romper enlaces compartidos.
                    </p>

                    <div>
                      <p className="text-xs uppercase tracking-wider">Prendas, en orden</p>
                      <p className="mt-0.5 text-xs text-ink/70">Es el orden de la ficha y el de la prueba prenda por prenda: de dentro hacia fuera.</p>
                      <ol className="mt-2 grid gap-1.5">
                        {prendas.map((p, i) => (
                          <li key={p.id} className="flex items-center gap-2 border border-sand bg-white px-2 py-1.5 text-sm" data-testid="admin-look-prenda">
                            <span className="w-5 text-xs text-ink/70">{i + 1}</span>
                            <span className="min-w-0 flex-1 truncate">
                              {p.reference} {p.name} · {p.price != null ? cop(p.price) : "precio por confirmar"}
                              {!p.orderable && <span className="text-wine"> · por confirmar</span>}
                            </span>
                            <button type="button" aria-label={`Subir ${p.name}`} disabled={i === 0} className="p-1 disabled:opacity-30" onClick={() => cambiar(l.id, (x) => { const a = [...x.productos]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return { ...x, productos: a }; })}><ArrowUp size={13} /></button>
                            <button type="button" aria-label={`Bajar ${p.name}`} disabled={i === prendas.length - 1} className="p-1 disabled:opacity-30" onClick={() => cambiar(l.id, (x) => { const a = [...x.productos]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return { ...x, productos: a }; })}><ArrowDown size={13} /></button>
                            <button
                              type="button"
                              aria-label={`Quitar ${p.name}`}
                              className="p-1 text-wine"
                              onClick={() =>
                                cambiar(l.id, (x) => {
                                  const productosNuevos = x.productos.filter((id) => id !== p.id);
                                  /* Si la foto era de esa prenda y ya no la tiene ninguna otra, se libera. */
                                  const sigue = productosNuevos.some((id) => porId.get(id)?.fotos.some((f) => f.src === x.foto));
                                  return { ...x, productos: productosNuevos, ...(sigue ? {} : { foto: "" }) };
                                })
                              }
                            >
                              <X size={14} />
                            </button>
                          </li>
                        ))}
                      </ol>
                      {l.productos.length < MAX_PRENDAS && (
                        <select
                          className="mt-2 w-full border border-ink/25 bg-white px-2 py-2 text-sm"
                          value=""
                          onChange={(e) => {
                            const id = e.target.value;
                            if (!id) return;
                            cambiar(l.id, (x) => {
                              const productosNuevos = [...x.productos, id];
                              const primera = porId.get(id)?.fotos[0]?.src;
                              const foto = x.foto || primera || "";
                              return { ...x, productos: productosNuevos, foto, estadoFoto: foto ? estadoDeFoto(foto) : x.estadoFoto };
                            });
                          }}
                          aria-label="Añadir una prenda de la misma colección"
                          data-testid="admin-look-anadir"
                        >
                          <option value="">Añadir una prenda de {l.marca === "makarena" ? "MAK@RENA CURVY" : "MORELLY"}…</option>
                          {candidatas.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.reference} {p.name} · {p.price != null ? cop(p.price) : "por confirmar"}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>

                    {l.pagina === 0 && (
                      <button
                        type="button"
                        className="justify-self-start text-xs text-wine underline underline-offset-4"
                        onClick={() => {
                          setLooks((ls) => ls.filter((x) => x.id !== l.id).map((x, k) => ({ ...x, orden: k + 1 })));
                          setAbierto(null);
                        }}
                      >
                        <Trash2 size={12} className="mr-1 inline" aria-hidden />
                        Eliminar este look creado a mano
                      </button>
                    )}
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider">Fotografía editorial</p>
                    <p className="mt-0.5 text-xs text-ink/70">Sólo las fotos del catálogo en las que aparecen sus prendas.</p>
                    <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Fotografía del look">
                      {fotosDe(l).map((f) => (
                        <button
                          key={f.src}
                          type="button"
                          role="radio"
                          aria-checked={l.foto === f.src}
                          onClick={() => cambiar(l.id, (x) => ({ ...x, foto: f.src, estadoFoto: f.estado }))}
                          className={`border bg-white p-1 text-left ${l.foto === f.src ? "border-wine ring-1 ring-wine" : "border-sand hover:border-rose"}`}
                          data-testid="admin-look-foto"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={f.thumb} alt="" className="h-auto w-full object-contain" loading="lazy" />
                          <span className={`mt-1 block text-[0.55rem] leading-tight ${f.estado === "limpia" ? "text-ink/70" : "text-wine"}`}>{ETIQUETA_FOTO[f.estado]}</span>
                        </button>
                      ))}
                      {fotosDe(l).length === 0 && <p className="col-span-full text-xs text-ink/70">Añade prendas para elegir la fotografía.</p>}
                    </div>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {visibles.length === 0 && <p className="mt-6 text-sm text-ink/70">No hay looks con estos filtros.</p>}
    </div>
  );
}
