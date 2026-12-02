import { expect, test } from "@playwright/test";
import { esAptaParaFashn, urlPublicaDe, validarBasePublica } from "../lib/url-publica";

/* FASHN descarga la fotografía de la prenda desde sus propios servidores, así
   que sólo le sirve una dirección pública. Estas pruebas fijan qué se acepta y
   qué no, sin levantar el servidor ni llamar a nadie. */

const VALIDAS = [
  "https://1641w3p7-3000.use2.devtunnels.ms",
  "https://1641w3p7-3000.use2.devtunnels.ms/",
  "https://plusmoda.com.co",
  "https://cdn.plusmoda.com.co/tienda",
];

const INVALIDAS: [string | undefined, string][] = [
  [undefined, "sin configurar"],
  ["", "vacía"],
  ["http://1641w3p7-3000.use2.devtunnels.ms", "http sin cifrar"],
  ["https://localhost:3000", "localhost"],
  ["https://127.0.0.1:3000", "bucle local"],
  ["https://0.0.0.0:3000", "dirección comodín"],
  ["https://[::1]:3000", "bucle local IPv6"],
  ["https://10.0.0.5", "red privada 10/8"],
  ["https://192.168.1.40", "red doméstica"],
  ["https://172.20.3.7", "red privada 172.16/12"],
  ["https://169.254.10.2", "enlace local"],
  ["https://mi-pc", "nombre de máquina interna"],
  ["https://servidor.local", "dominio .local"],
  ["ftp://plusmoda.com.co", "protocolo que no es https"],
  ["no-es-una-url", "texto cualquiera"],
];

for (const base of VALIDAS) {
  test(`se acepta un origen público: ${base}`, () => {
    expect(validarBasePublica(base).ok, base).toBe(true);
  });
}

for (const [base, motivo] of INVALIDAS) {
  test(`se rechaza ${motivo}`, () => {
    const v = validarBasePublica(base);
    expect(v.ok, `${base} debería rechazarse`).toBe(false);
    if (!v.ok) expect(v.motivo.length).toBeGreaterThan(10);
  });
}

test("el origen se normaliza sin barra final y conserva la ruta relativa", () => {
  const v = validarBasePublica("https://1641w3p7-3000.use2.devtunnels.ms/");
  expect(v.ok).toBe(true);
  if (!v.ok) return;
  expect(v.base).toBe("https://1641w3p7-3000.use2.devtunnels.ms");
  expect(urlPublicaDe(v.base, "/images/morelly/morelly-p07-catalogo.webp")).toBe(
    "https://1641w3p7-3000.use2.devtunnels.ms/images/morelly/morelly-p07-catalogo.webp",
  );
});

test("la barrera final sólo deja pasar base64 o https pública", () => {
  expect(esAptaParaFashn("data:image/jpeg;base64,/9j/xx")).toBe(true);
  expect(esAptaParaFashn("https://1641w3p7-3000.use2.devtunnels.ms/images/a.webp")).toBe(true);
  expect(esAptaParaFashn("http://localhost:3000/images/a.webp")).toBe(false);
  expect(esAptaParaFashn("http://127.0.0.1:3000/images/a.webp")).toBe(false);
  expect(esAptaParaFashn("https://localhost:3000/images/a.webp")).toBe(false);
  expect(esAptaParaFashn("/images/a.webp")).toBe(false);
});
