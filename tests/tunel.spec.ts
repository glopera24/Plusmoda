import { expect, test } from "@playwright/test";

/* Este servidor arranca con FASHN_PUBLIC_BASE_URL apuntando a un origen que no
   existe. Comprueba el requisito: si la fotografía de la prenda no es
   accesible por HTTPS, se avisa y NO se crea ninguna predicción, de modo que
   no se gasta un crédito en una generación condenada a fallar. */

import fs from "node:fs";
import path from "node:path";

const JPEG = fs.readFileSync(path.join(__dirname, "fixtures", "modelo.jpg"));

test("si el origen público no responde, se avisa y no se crea predicción", async ({ request }) => {
  const r = await request.post("/api/tryon", {
    multipart: {
      productId: "morelly-bl-224",
      consentimiento: "si",
      foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: JPEG },
    },
  });

  expect(r.status()).toBe(500);
  const j = await r.json();
  expect(j.codigo).toBe("GarmentOriginError");
  expect(j.configuracion).toBe(true);
  // No se devuelve identificador: no hay predicción creada.
  expect(j.id).toBeUndefined();
  // El mensaje no culpa a la clienta de su fotografía ni menciona al proveedor.
  expect(j.error).not.toMatch(/tu fotografía|tu foto|JPG|PNG/i);
  expect(j.error).not.toMatch(/fashn|túnel|tunnel|localhost|http/i);
});

test("el aviso al visitante no revela el origen configurado", async ({ request }) => {
  const j = await (
    await request.post("/api/tryon", {
      multipart: {
        productId: "makarena-vs-002",
        consentimiento: "si",
        foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: JPEG },
      },
    })
  ).json();
  expect(JSON.stringify(j)).not.toContain("invalid");
  expect(JSON.stringify(j)).not.toContain("plusmoda-pruebas");
});
