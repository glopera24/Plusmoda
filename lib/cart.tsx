"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import type { CartLine, Product } from "./types";

const KEY = "plusmoda:cart:v1";

type Action =
  | { t: "load"; lines: CartLine[] }
  | { t: "add"; line: CartLine }
  | { t: "qty"; key: string; qty: number }
  | { t: "size"; key: string; size: string }
  | { t: "remove"; key: string }
  | { t: "clear" };

export const lineKey = (productId: string, size: string) => `${productId}|${size}`;

function reducer(state: CartLine[], a: Action): CartLine[] {
  switch (a.t) {
    case "load":
      return a.lines;
    case "add": {
      const ex = state.find((l) => l.key === a.line.key);
      if (ex) return state.map((l) => (l.key === ex.key ? { ...l, qty: Math.min(99, l.qty + a.line.qty) } : l));
      return [...state, a.line];
    }
    case "qty":
      return state.map((l) => (l.key === a.key ? { ...l, qty: Math.max(1, Math.min(99, a.qty)) } : l));
    case "size": {
      const cur = state.find((l) => l.key === a.key);
      if (!cur || !cur.sizes.includes(a.size)) return state;
      const nk = lineKey(cur.productId, a.size);
      const other = state.find((l) => l.key === nk && l.key !== a.key);
      if (other) {
        return state
          .filter((l) => l.key !== a.key)
          .map((l) => (l.key === nk ? { ...l, qty: Math.min(99, l.qty + cur.qty) } : l));
      }
      return state.map((l) => (l.key === a.key ? { ...l, key: nk, size: a.size } : l));
    }
    case "remove":
      return state.filter((l) => l.key !== a.key);
    case "clear":
      return [];
  }
}

function valid(x: unknown): x is CartLine {
  const l = x as CartLine;
  return (
    !!l &&
    typeof l.key === "string" &&
    typeof l.productId === "string" &&
    (l.brand === "makarena" || l.brand === "morelly") &&
    typeof l.price === "number" &&
    l.price > 0 &&
    typeof l.size === "string" &&
    Array.isArray(l.sizes) &&
    typeof l.qty === "number" &&
    l.qty >= 1 &&
    typeof l.href === "string" &&
    (l.look === undefined || typeof l.look === "string")
  );
}

interface Ctx {
  lines: CartLine[];
  count: number;
  ready: boolean;
  /** carrito lateral: abierto o cerrado */
  drawer: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  add: (p: Product, size: string, qty?: number) => void;
  /** Añade varias prendas de un look con un único aviso. */
  addLook: (items: { p: Product; size: string; qty: number }[], look: string) => number;
  setQty: (key: string, qty: number) => void;
  setSize: (key: string, size: string) => void;
  remove: (key: string) => void;
  clear: () => void;
  toast: { text: string; id: number } | null;
}

const CartCtx = createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [ready, setReady] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [toast, setToast] = useState<Ctx["toast"]>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) dispatch({ t: "load", lines: parsed.filter(valid) });
      }
    } catch {
      /* almacenamiento no disponible o dañado: se inicia vacío */
    }
    setReady(true);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue) {
        try {
          const p = JSON.parse(e.newValue);
          if (Array.isArray(p)) dispatch({ t: "load", lines: p.filter(valid) });
        } catch {}
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {}
  }, [lines, ready]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [drawer]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const linea = (p: Product, size: string, qty: number, look?: string): CartLine | null => {
    if (!p.orderable || p.price == null || !p.sizes.includes(size)) return null;
    return {
      key: lineKey(p.id, size),
      productId: p.id,
      brand: p.brand,
      brandName: p.brandName,
      reference: p.reference,
      name: p.name,
      price: p.price,
      size,
      sizes: p.sizes,
      qty: Math.max(1, Math.min(99, qty)),
      image: p.images[0]?.small ?? p.images[0]?.thumb ?? "",
      href: p.href,
      ...(look ? { look } : {}),
    };
  };

  const addLook = useCallback((items: { p: Product; size: string; qty: number }[], look: string) => {
    let n = 0;
    for (const it of items) {
      const l = linea(it.p, it.size, it.qty, look);
      if (!l) continue;
      dispatch({ t: "add", line: l });
      n += l.qty;
    }
    if (n) {
      setToast({ text: `Look ${look}: ${n} ${n === 1 ? "prenda agregada" : "prendas agregadas"} al carrito`, id: Date.now() });
      setDrawer(true);
    }
    return n;
  }, []);

  const add = useCallback((p: Product, size: string, qty = 1) => {
    if (!p.orderable || p.price == null) return;
    dispatch({
      t: "add",
      line: {
        key: lineKey(p.id, size),
        productId: p.id,
        brand: p.brand,
        brandName: p.brandName,
        reference: p.reference,
        name: p.name,
        price: p.price,
        size,
        sizes: p.sizes,
        qty,
        image: p.images[0]?.small ?? p.images[0]?.thumb ?? "",
        href: p.href,
      },
    });
    setToast({ text: `${p.name} (talla ${size}) agregado al carrito`, id: Date.now() });
    setDrawer(true);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      lines,
      ready,
      drawer,
      openDrawer: () => setDrawer(true),
      closeDrawer: () => setDrawer(false),
      count: lines.reduce((s, l) => s + l.qty, 0),
      add,
      addLook,
      setQty: (key, qty) => dispatch({ t: "qty", key, qty }),
      setSize: (key, size) => dispatch({ t: "size", key, size }),
      remove: (key) => dispatch({ t: "remove", key }),
      clear: () => dispatch({ t: "clear" }),
      toast,
    }),
    [lines, ready, drawer, add, addLook, toast],
  );
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart fuera de CartProvider");
  return c;
}
