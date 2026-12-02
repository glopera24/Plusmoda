import type { Metadata } from "next";
import { CartView } from "@/components/CartView";

export const metadata: Metadata = {
  title: "Carrito",
  description: "Revisa tu pedido de MAK@RENA y MORELLY y envíalo por WhatsApp.",
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <>
      <section className="container-x pt-12">
        <p className="eyebrow">Tu pedido</p>
        <h1 className="display mt-2 text-5xl md:text-6xl">Carrito</h1>
      </section>
      <CartView />
    </>
  );
}
