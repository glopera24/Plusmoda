import { test } from "@playwright/test";
import fs from "node:fs";

// Capturas para revisión visual. Se ejecutan con: SHOTS=1 npx playwright test shots
test.skip(!process.env.SHOTS, "solo con SHOTS=1");
test.use({ reducedMotion: "reduce" });
test.setTimeout(90_000);

const pages = [
  ["inicio", "/"],
  ["makarena", "/coleccion/makarena"],
  ["morelly", "/coleccion/morelly"],
  ["catalogo", "/catalogo"],
  ["producto", "/producto/makarena-vs-046"],
  ["producto-pendiente", "/producto/morelly-bl-224"],
  ["producto-etiqueta", "/producto/morelly-bl-444"],
  ["contacto", "/contacto"],
  ["carrito-vacio", "/carrito"],
];

for (const [name, url] of pages) {
  test(`captura ${name}`, async ({ page }, info) => {
    await page.goto(url);
    await page.waitForLoadState("networkidle");
    // recorrer la página para que carguen las imágenes diferidas
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(400);
    fs.mkdirSync("shots", { recursive: true });
    await page.screenshot({ path: `shots/${info.project.name}-${name}.png`, fullPage: true });
  });
}

test("captura carrito-lleno y filtros", async ({ page }, info) => {
  await page.goto("/producto/makarena-vs-046");
  await page.getByTestId("size-12").click();
  await page.getByTestId("add-to-cart").click();
  await page.goto("/producto/morelly-bl-426-zari");
  await page.getByRole("radio").nth(1).click();
  await page.getByTestId("add-to-cart").click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `shots/${info.project.name}-toast.png` });
  await page.goto("/carrito");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `shots/${info.project.name}-carrito-lleno.png`, fullPage: true });
  await page.goto("/catalogo");
  const b = page.getByTestId("filters-open");
  if (await b.isVisible()) { await b.click(); await page.waitForTimeout(300); await page.screenshot({ path: `shots/${info.project.name}-filtros.png` }); }
});
