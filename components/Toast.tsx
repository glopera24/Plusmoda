"use client";
import Link from "next/link";
import { useCart } from "@/lib/cart";

export function Toast() {
  const { toast } = useCart();
  if (!toast) return null;
  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      data-testid="toast"
      className="fixed bottom-24 left-1/2 z-50 flex w-[min(92vw,26rem)] items-center justify-between gap-4 bg-ink px-5 py-3 text-sm text-ivory shadow-xl"
      style={{ animation: "toastIn .35s ease both" }}
    >
      <span>{toast.text}</span>
      <Link href="/carrito" className="shrink-0 font-medium uppercase tracking-[0.12em] text-sand underline underline-offset-4">
        Ver carrito
      </Link>
    </div>
  );
}
