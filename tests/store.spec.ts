import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { productSlug } from "../lib/slug";

test.use({ reducedMotion: "reduce" });

const mak = JSON.parse(fs.readFileSync("data/products-makarena.json", "utf8"));
const mor = JSON.parse(fs.readFileSync("data/products-morelly.json", "utf8"));
const WA = "573219776089";

// En pantallas menores a 1024 px los filtros viven en un panel; en escritorio, en la barra lateral.
async function openFilters(page: Page) {
  const b = page.getByTestId("filters-open");
  if (await b.isVisible()) await b.click();
}
const F = (page: Page) => page.locator('[data-testid="filters"]:visible');
async function closeFilters(page: Page) {
  const b = page.getByTestId("filters-apply");
  if (await b.isVisible()) await b.click();
}

async function waUrl(page: Page) {
  const href = await page.getByTestId("send-whatsapp").getAttribute("href");
  expect(href).toContain(`https://wa.me/${WA}?text=`);
  return decodeURIComponent(href!.split("?text=")[1]);
}

async function addFromProduct(page: Page, id: string, size: string, qty = 1) {
  await page.goto(`/producto/${id}`);
  await page.getByTestId(`size-${size}`).click();
  for (let i = 1; i < qty; i++) await page.getByRole("button", { name: "Más" }).click();
  await page.getByTestId("add-to-cart").click();
  await expect(page.getByTestId("toast")).toBeVisible();
}

test.describe("datos y separación por marca", () => {
  test("135 productos: 46 MAK@RENA y 89 MORELLY", async ({ page }) => {
    await page.goto("/catalogo");
    await expect(page.getByTestId("result-count")).toHaveText("135 productos");
    await page.goto("/coleccion/makarena");
    await expect(page.getByTestId("result-count")).toHaveText("46 productos");
    await expect(page.locator('[data-testid="product-card"][data-brand="morelly"]')).toHaveCount(0);
    await page.goto("/coleccion/morelly");
    await expect(page.getByTestId("result-count")).toHaveText("89 productos");
    await expect(page.locator('[data-testid="product-card"][data-brand="makarena"]')).toHaveCount(0);
  });

  test("referencia CJ 201 existe en ambas marcas con productos y precios propios", async ({ page }) => {
    const a = mak.find((p: { reference: string }) => p.reference === "CJ 201");
    const b = mor.find((p: { reference: string }) => p.reference === "CJ 201");
    expect(a.id).not.toBe(b.id);
    await page.goto(`/producto/${a.id}`);
    await expect(page.getByTestId("product-name")).toHaveText(a.name);
    await expect(page.getByTestId("product-price")).toContainText(String(a.price).replace(/\B(?=(\d{3})+$)/g, "."));
    await page.goto(`/producto/${b.id}`);
    await expect(page.getByTestId("product-name")).toHaveText(b.name);
    await expect(page.getByTestId("product-price")).toContainText(String(b.price).replace(/\B(?=(\d{3})+$)/g, "."));
  });

  test("BL 426 son dos productos distintos (ZARI y JARDIN)", async ({ page }) => {
    const ids = mor.filter((p: { reference: string }) => p.reference === "BL 426").map((p: { name: string }) => p.name).sort();
    expect(ids).toEqual(["JARDIN", "ZARI"]);
    await page.goto("/catalogo?q=BL 426");
    await expect(page.getByTestId("result-count")).toHaveText("2 productos");
  });

  test("las 135 fichas responden 200 y sus fotos existen", async ({ request }) => {
    test.setTimeout(120_000);
    for (const p of [...mak, ...mor]) {
      const r = await request.get(`/producto/${p.id}`);
      expect(r.status(), p.id).toBe(200);
      const img = await request.get("/" + (p.images[0].clean ?? p.images[0].catalog));
      expect(img.status(), p.id + " foto").toBe(200);
    }
  });
});

test.describe("productos por confirmar", () => {
  for (const id of ["makarena-fl-302", "makarena-pl-115"]) {
    test(`${id}: sin carrito, con consulta por WhatsApp`, async ({ page }) => {
      await page.goto(`/producto/${id}`);
      await expect(page.getByTestId("pending-note")).toBeVisible();
      await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
      const href = await page.getByTestId("inquire").getAttribute("href");
      expect(href).toContain(`wa.me/${WA}`);
    });
  }
  test("GABY y ROY quedaron con el precio que confirmó el negocio y se pueden pedir", async ({ page }) => {
    for (const [id, precio] of [["morelly-bl-224", "$80.000"], ["morelly-bl-423", "$70.000"]] as const) {
      await page.goto(`/producto/${id}`);
      await expect(page.getByTestId("product-price")).toHaveText(precio);
      await expect(page.getByTestId("pending-note")).toHaveCount(0);
      await expect(page.getByTestId("add-to-cart")).toBeVisible();
    }
  });
});

test.describe("buscador y filtros", () => {
  test("busca por nombre, por referencia y sin resultados", async ({ page }) => {
    await page.goto("/catalogo");
    const s = page.getByTestId("search-input");
    await s.fill("zari");
    await expect(page.getByTestId("result-count")).toHaveText("1 producto");
    await s.fill("vs 046");
    await expect(page.getByTestId("result-count")).toHaveText("1 producto");
    await s.fill("españa");
    await expect(page.getByTestId("result-count")).toHaveText("1 producto");
    await s.fill("zzzzqq");
    await expect(page.getByTestId("empty")).toBeVisible();
  });

  test("filtros de categoría, precio y orden se combinan", async ({ page }) => {
    await page.goto("/catalogo");
    await openFilters(page);
    await F(page).getByLabel(/^Vestidos/).check();
    const vestidos = mak.concat(mor).filter((p: { reference: string | null }) => p.reference?.startsWith("VS")).length;
    await expect(page.getByTestId("result-count")).toHaveText(`${vestidos} productos`);
    await F(page).getByLabel("Más de $110.000").check();
    const n = mak.concat(mor).filter((p: { reference: string | null; price: number | null }) => p.reference?.startsWith("VS") && p.price && p.price > 110000).length;
    await expect(page.getByTestId("result-count")).toHaveText(n === 1 ? "1 producto" : `${n} productos`);
    await closeFilters(page);
    await page.getByTestId("sort").selectOption("precio-desc");
    const prices = await page.locator('[data-testid="product-card"] p.text-wine').allTextContents();
    const nums = prices.map((t) => Number(t.replace(/\D/g, "")));
    expect([...nums].sort((a, b) => b - a)).toEqual(nums);
  });

  test("filtro de talla incluye prendas con pares de tallas", async ({ page }) => {
    await page.goto("/coleccion/morelly");
    await openFilters(page);
    await F(page).getByRole("button", { name: "12", exact: true }).click();
    const withPairs = mor.filter((p: { sizes_inferred: number[]; sizes_text: string | null }) => p.sizes_inferred.includes(12) || (p.sizes_text ?? "").includes("10/12")).length;
    await expect(page.getByTestId("result-count")).toHaveText(`${withPairs} productos`);
  });

  test("los filtros viven en la URL y se restauran", async ({ page }) => {
    await page.goto("/catalogo?categoria=blusas&orden=precio-asc");
    await openFilters(page);
    // Dentro del panel de filtros: el menú amplio también tiene enlaces "Blusas de…".
    await expect(F(page).getByRole("checkbox", { name: /^Blusas/ })).toBeChecked();
    await expect(page.getByTestId("sort")).toHaveValue("precio-asc");
  });
});

test.describe("carrito y pedido por WhatsApp", () => {
  test("exige talla antes de agregar", async ({ page }) => {
    await page.goto("/producto/makarena-vs-046");
    await page.getByTestId("add-to-cart").click();
    await expect(page.getByTestId("size-error")).toBeVisible();
    await expect(page.getByTestId("cart-count")).toHaveCount(0);
  });

  test("carrito unificado conserva marca, referencia, talla, precio y foto; el total suma precios individuales", async ({ page }) => {
    const a = mak.find((p: { id: string }) => p.id === "makarena-vs-046"); // 120000
    const b = mor.find((p: { id: string }) => p.id === "morelly-bl-426-zari");
    await addFromProduct(page, a.id, "12", 2);
    await addFromProduct(page, b.id, b.sizes_inferred.length ? String(b.sizes_inferred[1]) : "10", 1);
    await page.goto("/carrito");
    await expect(page.getByTestId("group-makarena")).toBeVisible();
    await expect(page.getByTestId("group-morelly")).toBeVisible();
    await expect(page.getByTestId("cart-line")).toHaveCount(2);
    const expected = 2 * a.price + b.price;
    await expect(page.getByTestId("cart-total")).toHaveText("$" + String(expected).replace(/\B(?=(\d{3})+$)/g, "."));

    const msg = await waUrl(page);
    expect(msg).toContain("*MAK@RENA CURVY*");
    expect(msg).toContain("*MORELLY*");
    expect(msg).toContain("VS 046 ESPAÑA | Talla 12 | 2 x $120.000 = $240.000");
    expect(msg).toContain("BL 426 ZARI");
    expect(msg).toContain(`Subtotal MAK@RENA: $240.000`);
    expect(msg).toContain(`*TOTAL: $${String(expected).replace(/\B(?=(\d{3})+$)/g, ".")}*`);
    expect(msg.indexOf("*MAK@RENA CURVY*")).toBeLessThan(msg.indexOf("VS 046"));
    expect(msg.indexOf("VS 046")).toBeLessThan(msg.indexOf("*MORELLY*"));
    expect(msg.indexOf("*MORELLY*")).toBeLessThan(msg.indexOf("BL 426"));
  });

  test("editar talla y cantidad, quitar y persistir tras recargar", async ({ page }) => {
    await addFromProduct(page, "makarena-vs-046", "10", 1);
    await page.goto("/carrito");
    await page.getByTestId("line-size").selectOption("16");
    await page.getByRole("button", { name: "Más" }).click();
    await expect(page.getByTestId("line-qty")).toHaveText("2");
    await expect(page.getByTestId("line-total")).toHaveText("$240.000");
    await page.reload();
    await expect(page.getByTestId("line-size")).toHaveValue("16");
    await expect(page.getByTestId("line-qty")).toHaveText("2");
    await expect(page.getByTestId("cart-count")).toHaveText("2");
    await page.getByTestId("line-remove").click();
    await expect(page.getByTestId("cart-empty")).toBeVisible();
  });

  test("misma prenda en tallas distintas son dos líneas; cambiar a una talla existente las fusiona", async ({ page }) => {
    await addFromProduct(page, "makarena-vs-046", "10");
    await addFromProduct(page, "makarena-vs-046", "12");
    await page.goto("/carrito");
    await expect(page.getByTestId("cart-line")).toHaveCount(2);
    await page.getByTestId("line-size").first().selectOption("12");
    await expect(page.getByTestId("cart-line")).toHaveCount(1);
    await expect(page.getByTestId("line-qty")).toHaveText("2");
  });

  test("datos del cliente van en el mensaje; vaciar carrito", async ({ page }) => {
    await addFromProduct(page, "morelly-bl-426-zari", "10");
    await page.goto("/carrito");
    await page.getByTestId("c-name").fill("Ana Pérez");
    await page.getByTestId("c-city").fill("Medellín");
    await page.getByTestId("c-notes").fill("Color negro si hay");
    const msg = await waUrl(page);
    expect(msg).toContain("Nombre: Ana Pérez");
    expect(msg).toContain("Ciudad: Medellín");
    expect(msg).toContain("Color negro si hay");
    await page.getByTestId("clear-cart").click();
    await expect(page.getByTestId("cart-empty")).toBeVisible();
  });

  test("un carrito dañado en localStorage no rompe la tienda", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("plusmoda:cart:v1", "{no es json"));
    await page.goto("/carrito");
    await expect(page.getByTestId("cart-empty")).toBeVisible();
  });

  test("productos con tallas por pares (MORELLY) se piden con el par de tallas", async ({ page }) => {
    const p = mor.find((x: { sizes_text: string | null }) => (x.sizes_text ?? "").startsWith("10/12"));
    await page.goto(`/producto/${p.id}`);
    await expect(page.getByTestId("size-10/12")).toBeVisible();
  });
});

test.describe("direcciones de las fichas", () => {
  test("las 135 fichas tienen una URL descriptiva propia y sin repetir", async ({ request }) => {
    const slugs = new Set<string>();
    for (const [marca, lista] of [["MAK@RENA", mak], ["MORELLY", mor]] as const) {
      for (const p of lista as { id: string; name: string; reference: string | null }[]) {
        const slug = productSlug(p.name, marca, p.reference);
        expect(slug, `${p.id} produjo un slug vacío`).not.toBe("");
        expect(slug).toMatch(/^[a-z0-9-]+$/);
        expect(slugs.has(slug), `slug repetido: ${slug}`).toBe(false);
        slugs.add(slug);
        const r = await request.get(`/producto/${slug}`, { maxRedirects: 0 });
        expect(r.status(), slug).toBe(200);
      }
    }
    expect(slugs.size).toBe(135);
  });

  test("cada dirección anterior redirige de forma permanente a la nueva", async ({ request }) => {
    for (const [marca, lista] of [["MAK@RENA", mak], ["MORELLY", mor]] as const) {
      for (const p of (lista as { id: string; name: string; reference: string | null }[]).slice(0, 12)) {
        const r = await request.get(`/producto/${p.id}`, { maxRedirects: 0 });
        expect([301, 308], `${p.id} devolvió ${r.status()}`).toContain(r.status());
        expect(r.headers()["location"]).toBe(`/producto/${productSlug(p.name, marca, p.reference)}`);
      }
    }
  });

  test("el sitemap y el canonical usan la dirección nueva", async ({ request, page }) => {
    const sm = await (await request.get("/sitemap.xml")).text();
    expect(sm).toContain("/producto/espana-makarena-vs-046");
    expect(sm).not.toContain("/producto/makarena-vs-046<");
    await page.goto("/producto/espana-makarena-vs-046");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/producto\/espana-makarena-vs-046$/);
  });
});

test.describe("contacto, SEO y seguridad", () => {
  test("contacto: enlace de WhatsApp, validación y FAQ", async ({ page }) => {
    await page.goto("/contacto");
    expect(await page.getByTestId("contact-wa").getAttribute("href")).toContain(`wa.me/${WA}`);
    await page.getByTestId("f-send").click();
    await expect(page.getByTestId("f-error")).toBeVisible();
    await page.getByText("¿Cómo hago un pedido?").click();
    await expect(page.getByText("Elige la talla en la ficha")).toBeVisible();
  });

  test("sitemap, robots, canonical y JSON-LD", async ({ request, page }) => {
    const sm = await (await request.get("/sitemap.xml")).text();
    // 135 fichas + 8 páginas fijas + 4 consejos
    /* 135 fichas, 8 páginas fijas, 4 notas de consejos, la portada de Shop the
       Look y una página por cada look publicado. */
    const lookPublicados = JSON.parse(fs.readFileSync("data/looks.json", "utf8")).looks.filter((l: { activo: boolean }) => l.activo).length;
    expect((sm.match(/<loc>/g) ?? []).length).toBe(135 + 8 + 4 + 1 + lookPublicados);
    const rb = await (await request.get("/robots.txt")).text();
    expect(rb).toContain("Sitemap:");
    expect(rb).toContain("Disallow: /admin");
    await page.goto("/producto/makarena-vs-046");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/producto\/espana-makarena-vs-046$/);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld["@type"]).toBe("Product");
    expect(ld.offers.priceCurrency).toBe("COP");
    expect(ld.offers.price).toBe(120000);
    // Precio confirmado por el negocio: la oferta sí se declara.
    await page.goto("/producto/morelly-bl-224");
    const ld2 = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld2.offers.price).toBe(80000);
    // Dato pendiente: hay precio impreso, pero no declaramos una oferta que no podemos atender.
    await page.goto("/producto/makarena-fl-302");
    const ld3 = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
    expect(ld3.offers).toBeUndefined();
  });

  test("cada página tiene un solo h1, título propio e imágenes con alt", async ({ page }) => {
    for (const u of ["/", "/coleccion/makarena", "/coleccion/morelly", "/catalogo", "/producto/makarena-vs-046", "/contacto", "/carrito"]) {
      await page.goto(u);
      await expect(page.locator("h1")).toHaveCount(1);
      expect((await page.title()).length).toBeGreaterThan(10);
      const noAlt = await page.locator("img:not([alt])").count();
      expect(noAlt, u).toBe(0);
    }
  });

  test("404 amable", async ({ page }) => {
    const r = await page.goto("/producto/no-existe");
    expect(r?.status()).toBe(404);
    await expect(page.getByText("No encontramos esa página")).toBeVisible();
  });

  test("/admin exige credenciales", async ({ request }) => {
    expect((await request.get("/admin")).status()).toBe(401);
    const bad = await request.get("/admin", { headers: { authorization: "Basic " + Buffer.from("admin:mala").toString("base64") } });
    expect(bad.status()).toBe(401);
    const ok = await request.get("/admin", { headers: { authorization: "Basic " + Buffer.from("admin:clave-de-prueba").toString("base64") } });
    expect(ok.status()).toBe(200);
    expect(ok.headers()["x-robots-tag"]).toContain("noindex");
  });
});

test.describe("adaptación a pantallas", () => {
  test("sin desbordamiento horizontal en las páginas principales", async ({ page }) => {
    for (const u of ["/", "/coleccion/makarena", "/coleccion/morelly", "/catalogo", "/producto/morelly-bl-426-zari", "/contacto", "/carrito"]) {
      await page.goto(u);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, u).toBeLessThanOrEqual(1);
    }
  });

  test("menú móvil y panel de filtros", async ({ page, isMobile }) => {
    test.skip(!isMobile, "solo móvil");
    await page.goto("/");
    await page.getByTestId("menu-open").click();
    await page.getByRole("dialog", { name: "Menú" }).getByRole("link", { name: "MORELLY" }).click();
    await expect(page).toHaveURL(/coleccion\/morelly/);
    await page.getByTestId("filters-open").click();
    await F(page).getByLabel(/^Blusas/).check();
    await page.getByTestId("filters-apply").click();
    const n = mor.filter((p: { reference: string }) => p.reference.startsWith("BL")).length;
    await expect(page.getByTestId("result-count")).toHaveText(`${n} productos`);
  });
});
