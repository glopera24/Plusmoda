import type { Metadata } from "next";
import { MessageCircle, Clock } from "lucide-react";
import { ContactForm } from "@/components/ContactForm";
import { SITE, whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto y preguntas frecuentes",
  description: "Escríbenos por WhatsApp para resolver dudas de tallas, colores y pedidos de MAK@RENA CURVY y MORELLY.",
  alternates: { canonical: "/contacto" },
};

const FAQ = [
  ["¿Cómo hago un pedido?", "Elige la talla en la ficha de cada prenda, agrégala al carrito y presiona «Enviar pedido por WhatsApp». Se abre el chat con tu pedido ya escrito y tú decides cuándo enviarlo."],
  ["¿Mi pedido queda confirmado al presionar el botón?", "No. El pedido solo se envía cuando tú lo mandas en WhatsApp. La disponibilidad, los colores y el pago se confirman por ese chat."],
  ["¿Puedo pedir de MAK@RENA y de MORELLY en un mismo pedido?", "Sí. El carrito es uno solo, pero cada prenda conserva su colección, su referencia, su precio y su talla. El mensaje separa los productos por colección."],
  ["¿Por qué algunas prendas dicen «Por confirmar»?", "El catálogo trae datos distintos para esa referencia (un precio o un rango de tallas). Hasta confirmarlo no se puede agregar al carrito, pero puedes consultarla por WhatsApp."],
  ["¿Qué tallas manejan?", "Las que indica el catálogo de cada colección, entre 10 y 26 según la prenda. Cada ficha muestra las tallas de esa referencia. Algunas prendas de MORELLY vienen por pares de tallas (por ejemplo 10/12)."],
  ["¿Qué colores hay disponibles?", "El catálogo indica «varios» o «único» y no trae una lista por color. Los colores disponibles se consultan por WhatsApp antes de pagar."],
  ["¿Cómo se pagan y se envían los pedidos?", "El valor del envío, el tiempo de entrega y la forma de pago se acuerdan por WhatsApp al confirmar tu pedido."],
];

export default function Page() {
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <>
      <section className="container-x pb-6 pt-12">
        <p className="eyebrow">Contacto</p>
        <h1 className="display mt-2 text-5xl md:text-6xl">Hablemos por WhatsApp</h1>
        <p className="mt-3 max-w-xl text-ink/70">Resolvemos dudas de tallas, colores y pedidos de las dos colecciones.</p>
      </section>
      <div className="container-x grid grid-cols-1 gap-12 py-8 lg:grid-cols-2">
        <div>
          <a href={whatsappUrl("Hola PLUS MODA, quiero hacer una consulta.")} target="_blank" rel="noopener noreferrer" className="btn btn-wine" data-testid="contact-wa">
            <MessageCircle size={18} aria-hidden /> Escribir al +{SITE.whatsapp}
          </a>
          {SITE.hours && (
            <p className="mt-6 flex items-center gap-2 text-sm"><Clock size={16} aria-hidden /> {SITE.hours}</p>
          )}
          <h2 className="display mt-10 text-4xl">Envíanos un mensaje</h2>
          <div className="mt-5"><ContactForm /></div>
        </div>
        <div>
          <h2 className="display text-4xl">Preguntas frecuentes</h2>
          <div className="mt-5 divide-y divide-sand border-y border-sand">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium marker:hidden">
                  {q}
                  <span aria-hidden className="text-2xl text-[color:var(--color-rose-ink)] transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink/80">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
    </>
  );
}
