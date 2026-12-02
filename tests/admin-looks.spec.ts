import { test, expect } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/* Panel de looks. El servidor de pruebas guarda en un archivo temporal
   (LOOKS_DATA_PATH en playwright.config.ts), nunca en data/looks.json.
   Se prueba una sola vez, en escritorio, y en serie porque las pruebas
   comparten ese archivo. */

const RUTA = path.join(os.tmpdir(), "plusmoda-looks-pruebas.json");
const AUTH = { authorization: "Basic " + Buffer.from("admin:clave-de-prueba").toString("base64") };
const REPO = "data/looks.json";
const sha = (f: string) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const ORIGINAL = JSON.parse(fs.readFileSync(REPO, "utf8"));
const HUELLA_REPO = sha(REPO);

test.describe.configure({ mode: "serial" });
test.use({ httpCredentials: { username: "admin", password: "clave-de-prueba" } });

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name !== "desktop", "el panel se prueba una vez");
});
test.beforeAll(async ({}, info) => {
  if (info.project.name === "desktop") fs.rmSync(RUTA, { force: true });
});
test.afterAll(async ({}, info) => {
  if (info.project.name === "desktop") fs.rmSync(RUTA, { force: true });
  expect(sha(REPO), "las pruebas no deben tocar data/looks.json").toBe(HUELLA_REPO);
});

test("/admin/looks exige credenciales", async ({ baseURL }) => {
  expect((await fetch(`${baseURL}/admin/looks`)).status).toBe(401);
  expect((await fetch(`${baseURL}/admin/looks/guardar`, { method: "POST" })).status).toBe(401);
});

test("el panel lista los 58 looks con su estado", async ({ page }) => {
  await page.goto("/admin/looks");
  await expect(page.getByTestId("admin-looks-resumen")).toHaveText(/31\s*publicados\s*·\s*27\s*preparados/);
  await expect(page.getByTestId("admin-look")).toHaveCount(58);
  await expect(page.getByTestId("admin-looks-guardar")).toBeDisabled();
});

test("renombrar, publicar un preparado y guardar", async ({ page }) => {
  const primero = ORIGINAL.looks[0];
  const preparado = ORIGINAL.looks.find((l: { activo: boolean }) => !l.activo);
  await page.goto("/admin/looks");

  const fila = page.locator(`[data-look="${primero.id}"]`);
  await fila.getByTestId("admin-look-editar").click();
  await fila.getByTestId("admin-look-nombre").fill("Denim de verano");
  await page.locator(`[data-look="${preparado.id}"]`).getByTestId("admin-look-activo").check();
  await expect(page.getByTestId("admin-looks-resumen")).toHaveText(/32\s*publicados/);

  await page.getByTestId("admin-looks-guardar").click();
  await expect(page.getByTestId("admin-looks-estado")).toContainText("Guardado en");

  const escrito = JSON.parse(fs.readFileSync(RUTA, "utf8"));
  const a = escrito.looks.find((l: { id: string }) => l.id === primero.id);
  const b = escrito.looks.find((l: { id: string }) => l.id === preparado.id);
  expect(a.nombre).toBe("Denim de verano");
  expect(a.slug).toBe(primero.slug); // la dirección no cambia al renombrar
  expect(a.productos).toEqual(primero.productos);
  expect(b.activo).toBe(true);
  expect(b.estadoFoto).toBe(preparado.estadoFoto); // el estado de la foto lo fija el servidor

  /* Tras recargar, el panel lee lo guardado. */
  await page.reload();
  await expect(page.getByTestId("admin-looks-resumen")).toHaveText(/32\s*publicados/);
});

test("crear un look desde el catálogo", async ({ page }) => {
  await page.goto("/admin/looks");
  await page.getByTestId("admin-looks-nuevo").click();
  await page.getByTestId("admin-looks-nuevo-nombre").fill("Prueba del panel");
  await page.getByTestId("admin-looks-crear").click();

  const panel = page.getByTestId("admin-look-panel");
  await expect(panel).toBeVisible();
  await panel.getByTestId("admin-look-anadir").selectOption({ index: 1 });
  await panel.getByTestId("admin-look-anadir").selectOption({ index: 1 });
  await expect(panel.getByTestId("admin-look-prenda")).toHaveCount(2);
  await panel.getByTestId("admin-look-foto").first().click();

  await page.getByTestId("admin-looks-guardar").click();
  await expect(page.getByTestId("admin-looks-estado")).toContainText("Guardado en");

  const nuevo = JSON.parse(fs.readFileSync(RUTA, "utf8")).looks.find((l: { nombre: string }) => l.nombre === "Prueba del panel");
  expect(nuevo).toBeTruthy();
  expect(nuevo.productos).toHaveLength(2);
  expect(nuevo.activo).toBe(false); // un look nuevo no se publica solo
  expect(nuevo.slug).toBe("prueba-del-panel-makarena");
  expect(nuevo.foto).toMatch(/^\/images\/makarena\//);
});

test("no se guarda un look que mezcla colecciones o apunta a prendas inexistentes", async ({ request }) => {
  const mezcla = structuredClone(ORIGINAL);
  const morelly = ORIGINAL.looks.find((l: { marca: string }) => l.marca === "morelly").productos[0];
  mezcla.looks[0].productos = [...mezcla.looks[0].productos, morelly];
  let r = await request.post("/admin/looks/guardar", { headers: AUTH, data: mezcla });
  expect(r.status()).toBe(400);
  expect((await r.json()).errores.join(" ")).toMatch(/no se mezclan/);

  const fantasma = structuredClone(ORIGINAL);
  fantasma.looks[0].productos = [fantasma.looks[0].productos[0], "makarena-zz-999"];
  r = await request.post("/admin/looks/guardar", { headers: AUTH, data: fantasma });
  expect(r.status()).toBe(400);
  expect((await r.json()).errores.join(" ")).toMatch(/no existe en el catálogo/);
});

test("el guardado sólo acepta JSON desde la propia tienda", async ({ request }) => {
  const ajeno = await request.post("/admin/looks/guardar", {
    headers: { ...AUTH, origin: "https://otro-sitio.example" },
    data: ORIGINAL,
  });
  expect(ajeno.status()).toBe(403);
  const texto = await request.post("/admin/looks/guardar", {
    headers: { ...AUTH, "content-type": "text/plain" },
    data: JSON.stringify(ORIGINAL),
  });
  expect(texto.status()).toBe(415);
});
