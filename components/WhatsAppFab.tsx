"use client";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { SITE, whatsappUrl } from "@/lib/site";

export function WhatsAppFab() {
  const path = usePathname();
  // En el carrito ya hay un botón de pedido y el flotante taparía los controles de cada línea.
  if (path === "/carrito") return null;
  return (
    <a
      href={whatsappUrl("Hola PLUS MODA, quiero hacer una consulta.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Escribir por WhatsApp al ${SITE.whatsapp}`}
      data-testid="wa-fab"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-wine text-ivory shadow-lg transition hover:scale-105 hover:bg-wine-dark"
    >
      <MessageCircle size={26} aria-hidden />
    </a>
  );
}
