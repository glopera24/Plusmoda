import { test, expect, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

/** Vista rápida, carrito lateral, menú amplio y rutas nuevas. */

async function esEscritorio(page: Page) {
  return (page.viewportSize()?.width ?? 0) >= 1024;
}

test.describe("navegación", () => {
  test("el menú amplio muestra tipos de prenda y tallas reales de cada colección", async ({ page }) => {
    await page.goto("/");
    if (!(await esEscritorio(page))) {
      // En móvil el segundo nivel vive en el cajón.
      await page.getByTestId("menu-open").click();
      await page.getByTestId("mob-makarena").click();
      await expect(page.getByRole("link", { name: /Vestidos de MAK@RENA/ }).first()).toBeVisible();
      return;
    }
    await page.getByTestId("nav-makarena").hover();
    const mega = page.getByTestId("mega-makarena");
    await expect(mega).toBeVisible();
    await expect(mega.getByText("Tipo de prenda")).toBeVisible();
    await expect(mega.getByRole("link", { name: /Ver las 46 prendas/ })).toBeVisible();
    // Las tallas salen del catálogo, no de una lista fija.
    await expect(mega.getByRole("link", { name: "Talla 26 de MAK@RENA" })).toBeVisible();
  });

  test("cada colección enlaza solo a prendas de su marca desde el menú", async ({ page }) => {
    await page.goto("/");
    if (!(await esEscritorio(page))) return;
    await page.getByTestId("nav-morelly").hover();
    const mega = page.getByTestId("mega-morelly");
    await expect(mega).toBeVisible();
    for (const href of await mega.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) {
      if (href?.startsWith("/coleccion/")) expect(href).toContain("/coleccion/morelly");
    }
  });
});

test.describe("vista rápida", () => {
  test("permite elegir talla y agregar sin salir del catálogo", async ({ page }) => {
    await page.goto("/catalogo");
    const tarjeta = page.locator('[data-testid="product-card"]').first();
    await tarjeta.hover();
    const boton = tarjeta.getByTestId("quick-open");
    if (!(await boton.isVisible())) return; // en táctil no existe: se entra a la ficha
    await boton.click();
    const modal = page.getByRole("dialog", { name: /vista rápida/i });
    await expect(modal).toBeVisible();
    await modal.getByRole("radio").first().click();
    await modal.getByTestId("quick-add").click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible();
    await expect(page.getByTestId("cart-count")).toHaveText("1");
  });
});

test.describe("carrito lateral", () => {
  test("se abre al agregar, suma el total y conserva la marca", async ({ page }) => {
    await page.goto("/producto/espana-makarena-vs-046");
    await page.getByTestId("size-16").click();
    await page.getByTestId("add-to-cart").click();
    const panel = page.getByTestId("cart-drawer");
    await expect(panel).toBeVisible();
    await expect(panel.getByText("MAK@RENA CURVY")).toBeVisible();
    await expect(page.getByTestId("drawer-total")).toHaveText("$120.000");

    // Sumar una unidad actualiza el total sin recargar.
    await panel.getByRole("button", { name: "Más" }).first().click();
    await expect(page.getByTestId("drawer-total")).toHaveText("$240.000");

    await page.getByTestId("cart-drawer-close").click();
    await expect(panel).toHaveCount(0);

    // El icono del encabezado lo vuelve a abrir.
    await page.getByTestId("cart-link").click();
    await expect(page.getByTestId("cart-drawer")).toBeVisible();
  });

  test("quitar la última línea deja el panel vacío y el contador a cero", async ({ page }) => {
    await page.goto("/producto/espana-makarena-vs-046");
    await page.getByTestId("size-16").click();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("cart-drawer").getByRole("button", { name: "Quitar" }).click();
    await expect(page.getByTestId("cart-drawer").getByText("Tu carrito está vacío")).toBeVisible();
    await expect(page.getByTestId("cart-count")).toHaveCount(0);
  });
});

test.describe("rutas nuevas", () => {
  for (const [nombre, ruta, titulo] of [
    ["lookbook", "/lookbook", /Conjuntos reales del catálogo/i],
    ["guía de tallas", "/tallas", /No sabes cómo medirte/i],
    ["consejos", "/consejos", /Lo que más nos preguntan/i],
    ["un consejo", "/consejos/entre-dos-tallas", /Estoy entre dos tallas/i],
  ] as const) {
    test(`${nombre} responde con su propio h1 y canonical`, async ({ page }) => {
      await page.goto(ruta);
      await expect(page.locator("main h1")).toHaveCount(1);
      await expect(page.locator("main h1")).toHaveText(titulo);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${ruta}$`));
    });
  }

  test("el lookbook solo agrupa prendas de la misma colección", async ({ page }) => {
    await page.goto("/lookbook");
    const articulos = page.locator("article");
    const n = await articulos.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < Math.min(n, 8); i++) {
      const hrefs = await articulos.nth(i).locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""));
      const fichas = hrefs.filter((h) => h.startsWith("/producto/"));
      const marcas = new Set(fichas.map((h) => (h.includes("-makarena-") || h.endsWith("-makarena") ? "mak" : "mor")));
      expect(marcas.size, `el look ${i} mezcla colecciones`).toBe(1);
    }
  });

  test("la guía de tallas no publica equivalencias no verificadas", async ({ page }) => {
    await page.goto("/tallas");
    const texto = (await page.locator("main").innerText()).toLowerCase();
    expect(texto).not.toMatch(/\d+\s*cm\s*(=|→|a)\s*talla/);
    expect(texto).not.toContain("32b");
    expect(texto).not.toContain("38c");
    expect(texto).toContain("no traen una tabla de medidas corporales");
  });
});

test.describe("datos estructurados nuevos", () => {
  test("colección y catálogo declaran CollectionPage, ItemList y BreadcrumbList", async ({ page }) => {
    for (const ruta of ["/catalogo", "/coleccion/makarena"]) {
      await page.goto(ruta);
      const bloques = await page.locator('script[type="application/ld+json"]').allTextContents();
      const tipos = bloques.flatMap((b) => {
        const j = JSON.parse(b);
        return Array.isArray(j) ? j.map((x) => x["@type"]) : [j["@type"]];
      });
      expect(tipos, ruta).toContain("CollectionPage");
      expect(tipos, ruta).toContain("BreadcrumbList");
      const col = bloques.map((b) => JSON.parse(b)).flat().find((x) => x["@type"] === "CollectionPage");
      expect(col.mainEntity["@type"]).toBe("ItemList");
      expect(col.mainEntity.numberOfItems).toBeGreaterThan(0);
    }
  });

  test("el inicio declara OnlineStore y el sitio declara WebSite", async ({ page }) => {
    await page.goto("/");
    const tipos = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((b) => JSON.parse(b)["@type"]);
    expect(tipos).toContain("OnlineStore");
    expect(tipos).toContain("WebSite");
  });
});

test.describe("imágenes responsivas", () => {
  test("las tarjetas ofrecen varias resoluciones para que el móvil descargue la liviana", async ({ page }) => {
    await page.goto("/catalogo");
    const img = page.locator('[data-testid="product-card"] img').first();
    const srcset = await img.getAttribute("srcset");
    expect(srcset).toContain("-s.webp 320w");
    expect(srcset).toContain("-t.webp 640w");
    await expect(img).toHaveAttribute("sizes", /.+/);
    // Y siguen reservando su espacio exacto antes de cargar.
    expect(Number(await img.getAttribute("width"))).toBeGreaterThan(0);
    expect(Number(await img.getAttribute("height"))).toBeGreaterThan(0);
  });
});
