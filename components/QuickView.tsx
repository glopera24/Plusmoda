"use client";
import { useEffect, useState } from "react";
import { Eye, X } from "lucide-react";
import { QuickViewContent } from "./ProductDetail";
import type { Product } from "@/lib/types";

/** Botón de vista rápida sobre la tarjeta. En táctil no aparece: allí se entra a la ficha. */
export function QuickView({ p }: { p: Product }) {
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    document.body.style.overflow = abierto ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [abierto]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        data-testid="quick-open"
        className="quickbtn absolute bottom-3 left-1/2 z-10 -translate-x-1/2 translate-y-2 whitespace-nowrap bg-ivory/95 px-4 py-2.5 text-[0.6rem] font-medium uppercase tracking-[0.2em] text-wine opacity-0 shadow-sm transition hover:bg-wine hover:text-ivory"
      >
        <Eye size={13} aria-hidden className="mr-1.5 inline-block align-[-2px]" />
        Vista rápida
      </button>

      {abierto && (
        <div className="fixed inset-0 z-[75] grid place-items-center p-3" role="dialog" aria-modal="true" aria-label={`${p.name}, vista rápida`}>
          <button className="absolute inset-0 bg-ink/70" aria-label="Cerrar" onClick={() => setAbierto(false)} />
          <div className="relative max-h-[92vh] w-full max-w-3xl overflow-auto bg-ivory shadow-2xl">
            <button
              onClick={() => setAbierto(false)}
              aria-label="Cerrar"
              data-testid="quick-close"
              className="absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center bg-ivory/85"
            >
              <X size={19} aria-hidden />
            </button>
            <QuickViewContent p={p} onClose={() => setAbierto(false)} />
          </div>
        </div>
      )}
    </>
  );
}
