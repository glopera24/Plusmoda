import { test, expect, type Page } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/* Probador de looks contra el simulador de FASHN. Nunca toca la API real.

   Serial, y con su propia IP simulada: el turno de generación es por
   visitante y estas pruebas no deben competir con las del probador de prenda,
   que corren en paralelo contra el mismo servidor. */
test.describe.configure({ mode: "serial" });
test.use({ extraHTTPHeaders: { "x-forwarded-for": "203.0.113.77" }, reducedMotion: "reduce" });

const MOCK = "http://localhost:3105";
const FOTO = path.join(__dirname, "fixtures", "modelo.jpg");
const huella = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const HUELLA_FOTO = huella("data:image/jpeg;base64," + fs.readFileSync(FOTO).toString("base64"));

interface LookJson { id: string; slug: string; foto: string; productos: string[]; activo: boolean }
const LOOKS: LookJson[] = JSON.parse(fs.readFileSync("data/looks.json", "utf8")).looks;
const PUB = LOOKS.filter((l) => l.activo);
const L1 = PUB.find((l) => l.slug === "sahara-valentina-makarena")!; // BL 008 blusa + SH 035 short
const L2 = PUB.find((l) => l.slug === "red-baru-morelly")!;
const PREPARADO = LOOKS.find((l) => !l.activo)!;
const DIMS: Record<string, [number, number]> = JSON.parse(fs.readFileSync("data/image-dims.json", "utf8"));

interface Entrada {
  persona: { tipo: string; huella: string; esResultado: boolean };
  prenda: { tipo: string; ancho?: number; alto?: number };
  prompt: string | null;
  modo: string | null;
}
const entrada = async (id: string): Promise<Entrada> => (await fetch(`${MOCK}/_mock/run/${id}`)).json();

/** Identificadores de las predicciones que crea la página, en orden. */
function registrarCreadas(page: Page) {
  const ids: string[] = [];
  page.on("response", async (r) => {
    if (r.request().method() === "POST" && new URL(r.url()).pathname === "/api/tryon" && r.status() === 202) {
      const j = await r.json().catch(() => null);
      if (j?.id) ids.push(j.id);
    }
  });
  return ids;
}

async function subirYConsentir(page: Page) {
  await page.getByTestId("look-tryon-file").setInputFiles(FOTO);
  const generar = page.getByTestId("look-tryon-generate");
  await expect(generar).toBeDisabled(); // sin consentimiento no hay generación
  await page.getByTestId("look-tryon-consent").check();
  await expect(generar).toBeEnabled();
}

test("el look completo se prueba en una generación con la foto editorial", async ({ page }) => {
  const ids = registrarCreadas(page);
  await page.goto(`/shop-the-look/${L1.slug}`);
  await page.getByTestId("look-tryon-open").click();
  await expect(page.getByRole("heading", { name: /Queremos que te veas increíble/ })).toBeVisible();
  await subirYConsentir(page);
  await expect(page.getByTestId("look-tryon-preview")).toBeVisible();
  await page.getByTestId("look-tryon-generate").click();
  await expect(page.getByTestId("look-tryon-result")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("look-tryon-download")).toHaveAttribute("download", /plusmoda-look-/);

  expect(ids).toHaveLength(1);
  expect(ids[0].startsWith("local-"), "la prenda viajó como dirección local").toBe(false);
  const e = await entrada(ids[0]);
  const [ancho, alto] = DIMS[L1.foto];
  expect(e.prenda).toEqual({ tipo: "data", ancho, alto }); // la foto editorial del look, en base64
  expect(e.persona.huella).toBe(HUELLA_FOTO); // la foto de la clienta, tal cual
  expect(e.prompt).toMatch(/complete outfit/);
  expect(e.modo).toBe("fast");
});

test("prenda por prenda: cada paso parte del resultado anterior", async ({ page }) => {
  const ids = registrarCreadas(page);
  await page.goto(`/shop-the-look/${L1.slug}`);
  await page.getByTestId("look-tryon-open").click();
  await subirYConsentir(page);
  await page.getByTestId("look-tryon-generate").click();
  await expect(page.getByTestId("look-tryon-result")).toBeVisible({ timeout: 30_000 });

  await page.getByTestId("look-tryon-prendas").click();
  await expect(page.getByTestId("look-tryon-pasos").locator("li")).toHaveCount(2, { timeout: 45_000 });
  await expect(page.getByText("en 2 pasos")).toBeVisible();

  expect(ids).toHaveLength(3); // el conjunto y luego dos pasos
  const paso1 = await entrada(ids[1]);
  const paso2 = await entrada(ids[2]);
  expect(paso1.persona.huella).toBe(HUELLA_FOTO);
  expect(paso1.prompt).toMatch(/top \(blouse\)/);
  expect(paso2.persona.esResultado).toBe(true); // el resultado del paso 1, no la foto
  expect(paso2.prompt).toMatch(/shorts/);
});

test("la foto se reutiliza al cambiar de look y se puede olvidar", async ({ page }) => {
  const ids = registrarCreadas(page);
  await page.goto(`/shop-the-look/${L1.slug}`);
  await page.getByTestId("look-tryon-open").click();
  await subirYConsentir(page);
  await page.getByTestId("look-tryon-generate").click();
  await expect(page.getByTestId("look-tryon-result")).toBeVisible({ timeout: 30_000 });

  await page.getByTestId("look-tryon-otro").click();
  await page.locator(`[data-testid="look-rail-item"][href="/shop-the-look/${L2.slug}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/shop-the-look/${L2.slug}$`));

  await page.getByTestId("look-tryon-open").click();
  await expect(page.getByTestId("look-tryon-reusar")).toBeVisible();
  await expect(page.getByTestId("look-tryon-consent")).toBeChecked();
  await page.getByTestId("look-tryon-generate").click();
  await expect(page.getByTestId("look-tryon-result")).toBeVisible({ timeout: 30_000 });

  const e = await entrada(ids[ids.length - 1]);
  expect(e.persona.huella).toBe(HUELLA_FOTO);
  const [ancho, alto] = DIMS[L2.foto];
  expect(e.prenda).toMatchObject({ ancho, alto });

  await page.getByTestId("look-tryon-olvidar").click();
  await page.getByTestId("look-tryon-open").click();
  await expect(page.getByTestId("look-tryon-guia-ok")).toBeVisible();
});

test.describe("el servidor valida antes de generar", () => {
  const FOTO_BYTES = fs.readFileSync(FOTO);
  const enviar = (page: Page, campos: Record<string, string>, conFoto = true) =>
    page.request.post("/api/tryon", {
      multipart: {
        consentimiento: "si",
        ...campos,
        ...(conFoto ? { foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: FOTO_BYTES } } : {}),
      },
    });

  test("sin consentimiento", async ({ page }) => {
    const r = await page.request.post("/api/tryon", {
      multipart: { lookId: L1.id, modo: "look", foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: FOTO_BYTES } },
    });
    expect(r.status()).toBe(400);
    expect((await r.json()).error).toMatch(/autorización/);
  });

  test("look inexistente o sin publicar", async ({ page }) => {
    expect((await enviar(page, { lookId: "no-existe", modo: "look" })).status()).toBe(400);
    const r = await enviar(page, { lookId: PREPARADO.id, modo: "look" });
    expect(r.status()).toBe(400);
    expect((await r.json()).error).toMatch(/No reconocemos ese look/);
  });

  test("sin fotografía o con un archivo que no es imagen", async ({ page }) => {
    expect((await enviar(page, { lookId: L1.id, modo: "look" }, false)).status()).toBe(400);
    const r = await page.request.post("/api/tryon", {
      multipart: { consentimiento: "si", lookId: L1.id, modo: "look", foto: { name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("hola") } },
    });
    expect(r.status()).toBe(400);
  });

  test("pasos fuera de rango, sin resultado previo o con el anterior sin terminar", async ({ page }) => {
    expect((await enviar(page, { lookId: L1.id, modo: "prenda", paso: "7" })).status()).toBe(400);
    expect((await enviar(page, { lookId: L1.id, modo: "prenda", paso: "1" }, false)).status()).toBe(400);
    const r = await enviar(page, { lookId: L1.id, modo: "prenda", paso: "1", base: "estado-processing" }, false);
    expect(r.status()).toBe(409);
  });
});

/* Va al final: el fallo se simula interceptando la consulta de estado, así que
   el servidor no se entera de que terminó y el turno de este visitante queda
   ocupado hasta que vence. */
test("un fallo del proveedor se explica y ofrece alternativas, sin reintentar solo", async ({ page }) => {
  const ids = registrarCreadas(page);
  await page.route("**/api/tryon/*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ estado: "failed", error: "No pudimos procesar las imágenes. Inténtalo de nuevo.", codigo: "ImageLoadError", reintentable: true }),
    }),
  );
  await page.goto(`/shop-the-look/${L1.slug}`);
  await page.getByTestId("look-tryon-open").click();
  await subirYConsentir(page);
  await page.getByTestId("look-tryon-generate").click();

  const error = page.getByTestId("look-tryon-error");
  await expect(error).toBeVisible({ timeout: 15_000 });
  await expect(error).toContainText("No pudimos procesar las imágenes");
  await expect(page.getByTestId("look-tryon-retry")).toBeVisible();
  await expect(page.getByTestId("look-tryon-prendas")).toBeVisible();
  await page.waitForTimeout(2_000);
  expect(ids).toHaveLength(1); // no se lanzó ninguna generación por su cuenta
});
