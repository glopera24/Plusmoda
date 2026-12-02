import { test, expect } from "@playwright/test";

/**
 * Con el probador sin configurar, que es como se entrega la tienda, la clienta
 * recibe un aviso claro y el servidor no intenta ninguna llamada externa.
 */
test("el probador avisa que está pendiente de configuración", async ({ page }) => {
  await page.goto("/producto/espana-makarena-vs-046");
  await page.getByTestId("tryon-open").click();
  await expect(page.getByTestId("tryon-nodisponible")).toBeVisible();
});

test("la API responde que no está disponible, sin exponer nada", async ({ request }) => {
  const r = await request.get("/api/tryon");
  expect(r.status()).toBe(200);
  const j = await r.json();
  expect(j.disponible).toBe(false);
  expect(j.motivo).toBeTruthy();
  expect(JSON.stringify(j)).not.toContain("fashn.ai");
});

test("no se puede forzar una generación con el probador apagado", async ({ request }) => {
  const r = await request.post("/api/tryon", {
    multipart: { productId: "makarena-vs-046", consentimiento: "si", foto: { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from([0xff, 0xd8, 0xff]) } },
  });
  expect(r.status()).toBe(503);
});
