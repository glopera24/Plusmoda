import { test, expect, type Page, type TestInfo } from "@playwright/test";
import fs from "node:fs";
import { productSlug } from "../lib/slug";

/* Shop the Look en la tienda tal como se publica (probador apagado). Corre en
   escritorio, tablet y móvil. Las comprobaciones de datos, que no dependen de
   la pantalla, sólo en escritorio. */

test.use({ reducedMotion: "reduce" });

interface LookJson {
  id: string;
  slug: string;
  nombre: string;
  marca: "makarena" | "morelly";
  foto: string;
  estadoFoto: string;
  productos: string[];
  activo: boolean;
}
interface Raw {
  id: string;
  reference: string | null;
  name: string;
  price: number | null;
  blocking_flags?: string[];
  images: { clean: string | null; catalog: string }[];
}

const WA = "573219776089";
const LOOKS: LookJson[] = JSON.parse(fs.readFileSync("data/looks.json", "utf8")).looks;
const PUB = LOOKS.filter((l) => l.activo);
const mak: Raw[] = JSON.parse(fs.readFileSync("data/products-makarena.json", "utf8"));
const mor: Raw[] = JSON.parse(fs.readFileSync("data/products-morelly.json", "utf8"));
const RAW = new Map<string, Raw & { marca: string }>([
  ...mak.map((p) => [p.id, { ...p, marca: "makarena" }] as const),
  ...mor.map((p) => [p.id, { ...p, marca: "morelly" }] as const),
]);
const cop = (n: number) => "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/* Look de referencia: dos prendas vendibles. */
const PRINCIPAL = PUB.find((l) => l.slug === "sahara-valentina-makarena")!;
/* Look con una prenda de tallas por confirmar en el catálogo. */
const CON_PENDIENTE = PUB.find((l) => l.slug === "vania-praga-makarena")!;
const PREPARADO = LOOKS.find((l) => !l.activo)!;

const soloEscritorio = (info: TestInfo) => test.skip(info.project.name !== "desktop", "dato independiente de la pantalla");
const href = (l: LookJson) => `/shop-the-look/${l.slug}`;

async function elegirTallas(page: Page, talla: string) {
  for (const fila of await page.getByTestId("look-prenda").all()) {
    const b = fila.locator(`[data-talla="${talla}"]`);
    if (await b.count()) await b.click();
  }
}

test.describe("datos de los looks", () => {
  test("se publican los 31 aprobados y los 27 restantes quedan preparados", async ({}, info) => {
    soloEscritorio(info);
    expect(LOOKS).toHaveLength(58);
    expect(PUB).toHaveLength(31);
    expect(PUB.every((l) => l.estadoFoto === "limpia")).toBe(true);
    expect(PUB.filter((l) => l.marca === "makarena")).toHaveLength(19);
    expect(PUB.filter((l) => l.marca === "morelly")).toHaveLength(12);
  });

  test("cada prenda existe, es de la misma colección y la foto es de una de ellas", async ({}, info) => {
    soloEscritorio(info);
    for (const l of LOOKS) {
      const fotos = new Set<string>();
      for (const id of l.productos) {
        const p = RAW.get(id);
        expect(p, `${l.id}: ${id} no existe`).toBeTruthy();
        expect(p!.marca, `${l.id}: mezcla colecciones`).toBe(l.marca);
        for (const im of p!.images) fotos.add("/" + (im.clean ?? im.catalog));
      }
      expect(fotos.has(l.foto), `${l.id}: la foto no es de sus prendas`).toBe(true);
      expect(fs.existsSync("public" + l.foto), `${l.id}: falta ${l.foto}`).toBe(true);
    }
  });

  test("cada look publicado muestra su foto, sus prendas en orden, sus precios y el total del catálogo", async ({ page }, info) => {
    soloEscritorio(info);
    test.setTimeout(180_000);
    for (const l of PUB) {
      const r = await page.goto(href(l));
      expect(r?.status(), l.slug).toBe(200);
      await expect(page.getByTestId("look-foto").locator("img")).toHaveAttribute("src", l.foto);
      const filas = page.getByTestId("look-prenda");
      await expect(filas).toHaveCount(l.productos.length);
      expect(await filas.evaluateAll((els) => els.map((e) => e.getAttribute("data-producto")))).toEqual(l.productos);
      let total = 0;
      for (const [i, id] of l.productos.entries()) {
        const p = RAW.get(id)!;
        const precio = (p.blocking_flags ?? []).includes("price_conflict") ? null : p.price;
        await expect(filas.nth(i).getByTestId("look-prenda-precio")).toHaveText(precio != null ? cop(precio) : "Por confirmar");
        total += precio ?? 0;
      }
      await expect(page.getByTestId("look-total")).toHaveText(cop(total));
    }
  });

  test("un look preparado o inexistente no tiene página", async ({ request }, info) => {
    soloEscritorio(info);
    expect((await request.get(href(PREPARADO))).status()).toBe(404);
    expect((await request.get("/shop-the-look/no-existe")).status()).toBe(404);
  });

  test("el sitemap incluye la portada y los looks publicados, no los preparados", async ({ request }, info) => {
    soloEscritorio(info);
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain("/shop-the-look</loc>");
    for (const l of PUB) expect(xml).toContain(`/shop-the-look/${l.slug}</loc>`);
    expect(xml).not.toContain(`/shop-the-look/${PREPARADO.slug}</loc>`);
  });
});

test.describe("experiencia", () => {
  test("la portada abre con el look destacado, el carrusel y el perchero", async ({ page }) => {
    await page.goto("/shop-the-look");
    await expect(page.getByRole("heading", { level: 1, name: /Compra el look/ })).toBeVisible();
    await expect(page.getByTestId("look-nombre")).toBeVisible();
    await expect(page.getByTestId("look-rail-item")).toHaveCount(PUB.length);
    const unicas = new Set(PUB.flatMap((l) => l.productos));
    await expect(page.getByTestId("perchero-item")).toHaveCount(unicas.size);
  });

  test("se llega desde la navegación", async ({ page }, info) => {
    await page.goto("/");
    if (info.project.name === "desktop") {
      await page.getByTestId("nav-shop-the-look").click();
    } else {
      await page.getByRole("button", { name: "Abrir menú" }).click();
      await page.getByRole("dialog", { name: "Menú" }).getByRole("link", { name: "Shop the Look" }).click();
    }
    await expect(page).toHaveURL(/\/shop-the-look$/);
  });

  test("la foto del look se ve completa y sin deformar, y la página no desborda", async ({ page }) => {
    await page.goto(href(PRINCIPAL));
    const img = page.getByTestId("look-foto").locator("img");
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    const m = await img.evaluate((i: HTMLImageElement) => ({
      ajuste: getComputedStyle(i).objectFit,
      natural: i.naturalWidth / i.naturalHeight,
      pintada: i.clientWidth / i.clientHeight,
    }));
    expect(m.ajuste).not.toBe("cover");
    expect(Math.abs(m.natural - m.pintada)).toBeLessThan(0.02);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  });

  test("el selector de tallas marca una sola talla por prenda", async ({ page }) => {
    await page.goto(href(PRINCIPAL));
    const fila = page.getByTestId("look-prenda").first();
    await fila.locator('[data-talla="16"]').click();
    await expect(fila.locator('[data-talla="16"]')).toHaveAttribute("aria-pressed", "true");
    await fila.locator('[data-talla="20"]').click();
    await expect(fila.locator('[data-talla="20"]')).toHaveAttribute("aria-pressed", "true");
    await expect(fila.locator('[data-talla="16"]')).toHaveAttribute("aria-pressed", "false");
  });

  test("una prenda sola: pide talla y luego entra al carrito", async ({ page }) => {
    await page.goto(href(PRINCIPAL));
    const fila = page.getByTestId("look-prenda").first();
    await fila.getByTestId("look-anadir-prenda").click();
    await expect(page.getByTestId("look-aviso")).toContainText("Elige la talla");
    await expect(page.getByTestId("cart-count")).toHaveCount(0);
    await fila.locator('[data-talla="18"]').click();
    await fila.getByTestId("look-anadir-prenda").click();
    await expect(page.getByTestId("cart-count")).toHaveText("1");
  });

  test("el conjunto completo entra prenda por prenda y llega así a WhatsApp", async ({ page }) => {
    await page.goto(href(PRINCIPAL));
    await page.getByTestId("look-anadir-conjunto").click();
    await expect(page.getByTestId("look-aviso")).toContainText("Elige la talla");

    await elegirTallas(page, "16");
    /* Dos unidades de la segunda prenda, para comprobar cantidad y subtotal. */
    await page.getByTestId("look-prenda").nth(1).getByRole("button", { name: /Añadir una unidad/ }).click();
    await page.getByTestId("look-anadir-conjunto").click();
    await expect(page.getByTestId("cart-count")).toHaveText("3");

    await page.goto("/carrito");
    const hrefWa = await page.getByTestId("send-whatsapp").getAttribute("href");
    expect(hrefWa).toContain(`https://wa.me/${WA}?text=`);
    const msg = decodeURIComponent(hrefWa!.split("?text=")[1]);

    const [a, b] = PRINCIPAL.productos.map((id) => RAW.get(id)!);
    expect(msg).toContain("*MAK@RENA CURVY*");
    expect(msg).toContain(`${a.reference} ${a.name} | Talla 16 | 1 x ${cop(a.price!)} = ${cop(a.price!)} | Look: ${PRINCIPAL.nombre}`);
    expect(msg).toContain(`${b.reference} ${b.name} | Talla 16 | 2 x ${cop(b.price!)} = ${cop(b.price! * 2)} | Look: ${PRINCIPAL.nombre}`);
    expect(msg).toContain(`Subtotal MAK@RENA: ${cop(a.price! + b.price! * 2)}`);
    expect(msg).toContain(`*TOTAL: ${cop(a.price! + b.price! * 2)}*`);
    await expect(page.getByText(`Del look ${PRINCIPAL.nombre}`).first()).toBeVisible();
  });

  test("una prenda con tallas por confirmar se consulta y no se añade", async ({ page }) => {
    await page.goto(href(CON_PENDIENTE));
    const pendiente = CON_PENDIENTE.productos.find((id) => (RAW.get(id)!.blocking_flags ?? []).length)!;
    const fila = page.locator(`[data-producto="${pendiente}"]`);
    await expect(fila.getByRole("link", { name: "Consultar por WhatsApp" })).toHaveAttribute("href", /wa\.me/);
    await expect(fila.locator("[data-talla]")).toHaveCount(0);

    const boton = page.getByTestId("look-anadir-conjunto");
    await expect(boton).toHaveText(/Añadir las prendas disponibles/);
    await elegirTallas(page, "16");
    await boton.click();
    await expect(page.getByTestId("cart-count")).toHaveText("1");
    await expect(page.getByTestId("look-aviso")).toContainText("por confirmar");
  });

  test("con el probador apagado no se genera nada", async ({ page }) => {
    const envios: string[] = [];
    page.on("request", (r) => r.method() === "POST" && r.url().includes("/api/tryon") && envios.push(r.url()));
    await page.goto(href(PRINCIPAL));
    await page.getByTestId("look-tryon-open").click();
    await expect(page.getByTestId("look-tryon-nodisponible")).toBeVisible();
    expect(envios).toHaveLength(0);
  });

  test("la ficha de una prenda enlaza los looks en los que aparece", async ({ page }) => {
    const p = RAW.get(PRINCIPAL.productos[0])!;
    await page.goto(`/producto/${productSlug(p.name, "MAK@RENA", p.reference)}`);
    const bloque = page.getByTestId("ficha-looks");
    await expect(bloque).toBeVisible();
    await expect(bloque.locator(`a[href="${href(PRINCIPAL)}"]`)).toBeVisible();
  });
});
