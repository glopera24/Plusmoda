import { allProducts } from "./products";

export interface Consejo {
  slug: string;
  titulo: string;
  resumen: string;
  pregunta: string;
  /** párrafos y listas; nada de relleno para buscadores */
  cuerpo: { tipo: "p" | "ul" | "h2"; texto?: string; items?: string[] }[];
}

/** Telas que aparecen de verdad en los dos catálogos, ordenadas por frecuencia. */
export function telasDelCatalogo(): { nombre: string; n: number }[] {
  const m = new Map<string, number>();
  for (const p of allProducts()) {
    for (const t of p.materialTags) {
      const k = t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
      m.set(k, (m.get(k) ?? 0) + 1);
    }
  }
  return [...m].map(([nombre, n]) => ({ nombre, n })).sort((a, b) => b.n - a.n);
}

export const CONSEJOS: Consejo[] = [
  {
    slug: "entre-dos-tallas",
    titulo: "Estoy entre dos tallas, ¿cuál pido?",
    pregunta: "¿Qué hago cuando mi medida cae justo entre dos tallas?",
    resumen:
      "Qué mirar antes de decidir cuando tu medida cae en el límite, y por qué la prenda y la tela cambian la respuesta.",
    cuerpo: [
      {
        tipo: "p",
        texto:
          "No hay una respuesta única, y quien te diga lo contrario sin conocer la prenda se está arriesgando por ti. Lo que sí podemos darte son los criterios que usamos cuando nos escriben por WhatsApp.",
      },
      { tipo: "h2", texto: "Mira primero qué parte manda" },
      {
        tipo: "ul",
        items: [
          "En blusas, vestidos y bodys manda el busto: es la parte que menos cede.",
          "En pantalones, shorts y faldas manda la cadera.",
          "En conjuntos, mira las dos y pregúntanos: a veces conviene pedir piezas de tallas distintas.",
        ],
      },
      { tipo: "h2", texto: "Luego mira la tela" },
      {
        tipo: "p",
        texto:
          "Una tela con elastano o spandex cede y acompaña el cuerpo; una tela plana como el rayón o la seda fría no cede. Si estás en el límite y la prenda no tiene elastano, la talla mayor suele ser la decisión cómoda.",
      },
      { tipo: "h2", texto: "Y compara con algo tuyo" },
      {
        tipo: "p",
        texto:
          "El truco más fiable: toma una prenda tuya parecida que te quede bien, estírala sobre la cama y mídela a lo ancho a la altura del busto o de la cadera. Multiplica por dos y compáralo con tus medidas. Esa comparación dice más que cualquier tabla genérica.",
      },
      {
        tipo: "p",
        texto:
          "Si sigues dudando, escríbenos con tus medidas y la referencia que te gustó. Te decimos qué han pedido otras clientas con medidas parecidas.",
      },
    ],
  },
  {
    slug: "telas-del-catalogo",
    titulo: "Qué significa cada tela del catálogo",
    pregunta: "¿Cómo se comporta la tela que aparece en la ficha?",
    resumen:
      "Las telas que aparecen en las fichas de MAK@RENA y MORELLY, qué caída tienen y cómo se cuidan.",
    cuerpo: [
      {
        tipo: "p",
        texto:
          "En cada ficha ves la tela tal como la imprime el catálogo. Esto es lo que significa en la práctica, en términos generales de textiles. No describe una prenda concreta: para eso está la fotografía y nuestro WhatsApp.",
      },
      { tipo: "h2", texto: "Telas con caída" },
      {
        tipo: "ul",
        items: [
          "Rayón: fresco y con mucha caída, muy usado en vestidos. Se arruga con facilidad y agradece el lavado a mano o en bolsa.",
          "Seda fría: ligera, suave y fluida. Cae sin marcar y seca rápido.",
          "Satín spandex: brillo suave por fuera y algo de elasticidad.",
        ],
      },
      { tipo: "h2", texto: "Telas con cuerpo" },
      {
        tipo: "ul",
        items: [
          "Pontiroma: punto firme que sostiene la figura y casi no se arruga.",
          "Chambray licrado y dril licrado: aspecto de jean con elastano, así que ceden al moverte.",
          "Bengalina: firme y con algo de elasticidad, habitual en pantalones.",
        ],
      },
      { tipo: "h2", texto: "Telas elásticas" },
      {
        tipo: "ul",
        items: [
          "Mallatex y rib: punto elástico que se ajusta al cuerpo.",
          "Algodón spandex: algodón con elastano, cómodo para el día a día.",
        ],
      },
      { tipo: "h2", texto: "Cuidado general" },
      {
        tipo: "ul",
        items: [
          "Lava con agua fría y del revés para proteger el color y los estampados.",
          "Evita la secadora en telas con elastano: el calor es lo que las deja sin recuperación.",
          "Seca a la sombra; el sol directo descolora.",
          "Plancha a temperatura baja y del revés en satín y seda fría.",
        ],
      },
    ],
  },
  {
    slug: "como-pedir-por-whatsapp",
    titulo: "Cómo hacer tu pedido por WhatsApp",
    pregunta: "¿Cómo compro si la tienda no tiene pago en línea?",
    resumen: "El recorrido completo, desde que eliges la prenda hasta que confirmamos tu pedido.",
    cuerpo: [
      {
        tipo: "p",
        texto:
          "PLUS MODA no cobra en línea. Armas el pedido en la web y lo envías por WhatsApp, y ahí confirmamos contigo la disponibilidad, el color y la forma de pago. Así funciona paso a paso.",
      },
      {
        tipo: "ul",
        items: [
          "Entra a la ficha de la prenda, elige tu talla y la cantidad, y agrégala al carrito.",
          "Puedes mezclar prendas de MAK@RENA y de MORELLY en el mismo pedido: el carrito es uno solo.",
          "Cuando termines, abre el carrito y revisa que la referencia, la talla y la cantidad sean las correctas.",
          "Escribe tu nombre y tu ciudad. Son opcionales, pero nos ahorran preguntas.",
          "Pulsa el botón de WhatsApp. Se abre el chat con tu pedido ya escrito: referencias, tallas, cantidades, precios y total.",
          "Tú envías ese mensaje. Hasta ese momento no hemos recibido nada.",
        ],
      },
      { tipo: "h2", texto: "Qué pasa después" },
      {
        tipo: "p",
        texto:
          "Te respondemos confirmando qué hay disponible y en qué colores, y acordamos contigo el envío y el pago. Los precios que ves son los del catálogo y no incluyen envío.",
      },
      {
        tipo: "p",
        texto:
          "Si una prenda aparece como «por confirmar», es porque su catálogo trae un dato contradictorio que no vamos a resolver por nuestra cuenta. Esa referencia no se puede pedir en línea, pero sí consultarla por el mismo chat.",
      },
    ],
  },
  {
    slug: "colores-y-disponibilidad",
    titulo: "¿Por qué no puedo elegir el color?",
    pregunta: "¿Por qué la web no muestra los colores disponibles?",
    resumen: "Qué información traen los catálogos, qué no traen y cómo lo resolvemos sin inventar nada.",
    cuerpo: [
      {
        tipo: "p",
        texto:
          "Es la pregunta que más nos hacen, y la respuesta es sencilla: los catálogos de MAK@RENA y MORELLY no traen la lista de colores. Las etiquetas impresas dicen «colores varios» o «color único», sin detallar cuáles.",
      },
      {
        tipo: "p",
        texto:
          "Podríamos haber puesto un selector de colores inventado. No lo hicimos: pedirías un color que quizá no existe y la compra terminaría en una devolución. Preferimos decirte la verdad y resolverlo contigo por chat.",
      },
      { tipo: "h2", texto: "Lo mismo pasa con el inventario" },
      {
        tipo: "p",
        texto:
          "Tampoco publicamos existencias, porque el catálogo no las trae. Por eso el pedido se confirma por WhatsApp: ahí verificamos qué hay en ese momento antes de que pagues nada.",
      },
      { tipo: "h2", texto: "Y con las fotografías" },
      {
        tipo: "p",
        texto:
          "Todas las fotos de esta tienda salen de los catálogos originales y se muestran completas, sin recortar ni retocar. Algunas conservan la etiqueta impresa del catálogo y lo verás indicado en la ficha. No usamos imágenes de otras prendas ni fotografías generadas.",
      },
    ],
  },
];

export function consejoBySlug(slug: string) {
  return CONSEJOS.find((c) => c.slug === slug);
}
