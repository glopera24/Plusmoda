import { test, expect, type APIRequestContext } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Probador virtual contra el servidor simulado de FASHN.
 *
 * Ninguna de estas pruebas toca api.fashn.ai ni consume un crédito real:
 * `playwright.config.ts` levanta la tienda apuntando a `tests/fashn-mock.mjs`.
 */

const FICHA = "/producto/espana-makarena-vs-046";

/* Imagen de prueba: una silueta dibujada de 600 x 900, no una persona real.
   Cumple los límites que valida el servidor antes de llamar a FASHN. */
const FOTO = path.join(__dirname, "fixtures", "modelo.jpg");
const JPEG = fs.readFileSync(FOTO);
const DIMINUTA = fs.readFileSync(path.join(__dirname, "fixtures", "diminuta.jpg"));

/* Estas tres generan de verdad contra el servidor simulado y comparten el
   turno por dirección IP, así que se ejecutan una tras otra. */
test.describe.configure({ mode: "serial" });

test("flujo completo: foto, autorización, generación y resultado", async ({ page }) => {
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();

  await expect(page.getByTestId("tryon-file")).toBeAttached();
  await page.getByTestId("tryon-file").setInputFiles(FOTO);
  await expect(page.getByTestId("tryon-preview")).toBeVisible();

  // Sin autorización marcada, el botón de generar está inhabilitado.
  await expect(page.getByTestId("tryon-generate")).toBeDisabled();
  await page.getByTestId("tryon-consent").check();
  await expect(page.getByTestId("tryon-generate")).toBeEnabled();

  await page.getByTestId("tryon-generate").click();
  await expect(page.getByTestId("tryon-result")).toBeVisible({ timeout: 25_000 });

  // El aviso obligatorio acompaña al resultado.
  await expect(page.getByText(/simulación visual mediante inteligencia artificial/i)).toBeVisible();
});

test("la fotografía se elimina de la sesión cuando la clienta lo pide", async ({ page }) => {
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();
  await page.getByTestId("tryon-file").setInputFiles(FOTO);
  await page.getByTestId("tryon-consent").check();
  await page.getByTestId("tryon-generate").click();
  await expect(page.getByTestId("tryon-result")).toBeVisible({ timeout: 25_000 });

  await page.getByTestId("tryon-delete").click();
  await expect(page.getByTestId("tryon-result")).toHaveCount(0);
  await expect(page.getByTestId("tryon-preview")).toHaveCount(0);
  await expect(page.getByTestId("tryon-file")).toBeAttached();
});

test("la fotografía personal no queda guardada en el navegador", async ({ page }) => {
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();
  await page.getByTestId("tryon-file").setInputFiles(FOTO);
  await page.getByTestId("tryon-consent").check();
  await page.getByTestId("tryon-generate").click();
  await expect(page.getByTestId("tryon-result")).toBeVisible({ timeout: 25_000 });

  const guardado = await page.evaluate(() => {
    const todo: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      todo.push(k + "=" + (localStorage.getItem(k) ?? ""));
    }
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i)!;
      todo.push(k + "=" + (sessionStorage.getItem(k) ?? ""));
    }
    return todo.join("|");
  });
  expect(guardado).not.toContain("data:image");
  expect(guardado).not.toContain("blob:");
});

test("el resultado se puede descargar", async ({ page }) => {
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();
  await page.getByTestId("tryon-file").setInputFiles(FOTO);
  await page.getByTestId("tryon-consent").check();
  await page.getByTestId("tryon-generate").click();
  await expect(page.getByTestId("tryon-result")).toBeVisible({ timeout: 25_000 });
  const descarga = page.getByTestId("tryon-download");
  await expect(descarga).toBeVisible();
  await expect(descarga).toHaveAttribute("download", /plusmoda-.+\.jpg/);
});

test("el doble clic no dispara dos generaciones", async ({ page }) => {
  const enviadas: string[] = [];
  page.on("request", (r) => {
    if (r.url().endsWith("/api/tryon") && r.method() === "POST") enviadas.push(r.url());
  });
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();
  await page.getByTestId("tryon-file").setInputFiles(FOTO);
  await page.getByTestId("tryon-consent").check();
  const boton = page.getByTestId("tryon-generate");
  await boton.click({ clickCount: 3, delay: 20 }).catch(() => {});
  await expect(page.getByTestId("tryon-result")).toBeVisible({ timeout: 25_000 });
  expect(enviadas.length, `se enviaron ${enviadas.length} generaciones`).toBe(1);
});

test("la clave de la API nunca llega al navegador", async ({ page }) => {
  const cuerpos: string[] = [];
  page.on("response", async (r) => {
    const t = r.headers()["content-type"] ?? "";
    if (/javascript|html|json/.test(t)) cuerpos.push(await r.text().catch(() => ""));
  });
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();
  await page.waitForTimeout(600);
  const todo = cuerpos.join("\n");
  expect(todo).not.toContain("clave-de-prueba-no-real");
  expect(todo).not.toContain("FASHN_API_KEY");
  expect(todo).not.toContain("NEXT_PUBLIC_FASHN");
});

test("el servidor rechaza una fotografía por debajo del tamaño mínimo", async ({ request }) => {
  const r = await request.post("/api/tryon", {
    multipart: {
      productId: "makarena-vs-046",
      consentimiento: "si",
      foto: { name: "diminuta.jpg", mimeType: "image/jpeg", buffer: DIMINUTA },
    },
  });
  expect(r.status()).toBe(400);
  expect((await r.json()).error).toMatch(/peque/i);
});

test("el servidor rechaza un archivo que no es una fotografía", async ({ request }) => {
  const r = await request.post("/api/tryon", {
    multipart: {
      productId: "makarena-vs-046",
      consentimiento: "si",
      foto: { name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("esto no es una imagen") },
    },
  });
  expect(r.status()).toBe(400);
  expect((await r.json()).error).toMatch(/no es una fotografía/i);
});

test("el servidor exige la autorización antes de procesar nada", async ({ request }) => {
  const r = await request.post("/api/tryon", {
    multipart: {
      productId: "makarena-vs-046",
      foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: JPEG },
    },
  });
  expect(r.status()).toBe(400);
  expect((await r.json()).error).toMatch(/autorización/i);
});

test("el servidor rechaza una prenda que no existe en el catálogo", async ({ request }) => {
  const r = await request.post("/api/tryon", {
    multipart: {
      productId: "no-existe-999",
      consentimiento: "si",
      foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: JPEG },
    },
  });
  expect(r.status()).toBe(400);
  expect((await r.json()).error).toMatch(/prenda/i);
});

test("la prenda que se envía la decide el servidor, no el navegador", async ({ request }) => {
  // El mock rechaza cualquier product_image que no sea del propio catálogo,
  // así que una URL inyectada desde el cliente no llega a usarse.
  const r = await request.post("/api/tryon", {
    multipart: {
      productId: "makarena-vs-046",
      consentimiento: "si",
      prendaUrl: "https://ejemplo.invalido/otra.jpg",
      foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: JPEG },
    },
  });
  expect(r.status()).toBe(202);
  expect((await r.json()).id).toMatch(/^mock-/);
});

test("un identificador de predicción inventado no revienta la consulta", async ({ request }) => {
  const r = await request.get("/api/tryon/no-existe-123");
  expect(r.status()).toBe(200);
  const j = await r.json();
  expect(j.estado).toBe("failed");
  expect(j.error).toBeTruthy();
});

/* ─────────────────────────────────────────────────────────────
   La prenda viaja en base64, no como URL.

   Enviarla como URL obligaba a que la tienda fuese accesible desde los
   servidores de FASHN. En local la tienda corre en localhost y no lo es, y
   FASHN respondía ImageLoadError en todas las pruebas. El simulador marca
   cualquier URL con _urlRechazada para que esta prueba lo detecte.
   ───────────────────────────────────────────────────────────── */
/** Crea una generación y la sigue hasta el final. Terminarla es lo que libera
    el turno del visitante para la prueba siguiente. */
async function generarYEsperar(request: APIRequestContext, productId: string) {
  const r = await request.post("/api/tryon", {
    multipart: { productId, consentimiento: "si", foto: { name: "yo.jpg", mimeType: "image/jpeg", buffer: JPEG } },
  });
  const texto = await r.text();
  expect(r.status(), texto).toBe(202);
  const id = JSON.parse(texto).id as string;
  const estados: string[] = [];
  for (let i = 0; i < 8; i++) {
    const s = await (await request.get(`/api/tryon/${id}`)).json();
    estados.push(s.estado);
    if (s.estado === "completed" || s.estado === "failed") return { id, estados, ultimo: s };
  }
  return { id, estados, ultimo: null as null | { estado: string; imagen?: string } };
}

test("sin origen público la prenda viaja en base64, nunca como dirección local", async ({ request }) => {
  const { id } = await generarYEsperar(request, "makarena-vs-002");
  /* El simulador marca con prefijo local- toda prenda que llegue como http o
     apuntando a una dirección privada: ése era exactamente el fallo. */
  expect(id.startsWith("local-"), "la prenda viajó como dirección local").toBe(false);
  expect(id).toMatch(/^mock-/);
});

test("MAK@RENA VS 002 SOFIA se prepara correctamente desde el catálogo", async ({ request }) => {
  expect((await generarYEsperar(request, "makarena-vs-002")).id).toMatch(/^mock-/);
});

test("una prenda de MORELLY también se prepara correctamente", async ({ request }) => {
  expect((await generarYEsperar(request, "morelly-bl-224")).id).toMatch(/^mock-/);
});

/* ─────────────────────────────────────────────────────────────
   Ciclo de vida completo: una predicción creada no es una completada.
   ───────────────────────────────────────────────────────────── */
test("el sondeo recorre en cola, procesando y completada antes de dar un resultado", async ({ request }) => {
  const { estados, ultimo } = await generarYEsperar(request, "makarena-vs-046");
  expect(estados).toContain("in_queue");
  expect(estados).toContain("processing");
  expect(estados[estados.length - 1]).toBe("completed");
  expect(ultimo?.imagen, "completed sin imagen").toBeTruthy();
});

/* ─────────────────────────────────────────────────────────────
   Cada error dice lo suyo. El antiguo "No pudimos leer la fotografía" salía
   para todo y mandaba a la clienta a cambiar una foto que estaba bien.
   ───────────────────────────────────────────────────────────── */
const ERRORES = [
  ["ImageLoadError", /procesar las imágenes/i, true],
  ["ContentModerationError", /se vea bien tu figura/i, false],
  ["InputValidationError", /no cumple los requisitos/i, false],
  ["OutOfCredits", /sin saldo/i, true],
  ["UnauthorizedAccess", /pendiente de configuración/i, true],
  ["ThirdPartyError", /inténtalo de nuevo/i, false],
  ["PipelineError", /inténtalo de nuevo/i, false],
] as const;

for (const [codigo, texto, esConfiguracion] of ERRORES) {
  test(`${codigo} se traduce a un mensaje propio`, async ({ request }) => {
    const j = await (await request.get(`/api/tryon/estado-${codigo}`)).json();
    expect(j.estado).toBe("failed");
    expect(j.codigo).toBe(codigo);
    expect(j.error).toMatch(texto);
    expect(j.configuracion, `${codigo} mal clasificado`).toBe(esConfiguracion);
    // Ningún mensaje para la clienta expone detalles del proveedor.
    expect(j.error).not.toMatch(/fashn|api|token|bearer/i);
  });
}

test("los mensajes de los distintos errores no son todos el mismo", async ({ request }) => {
  const textos = new Set<string>();
  for (const [codigo] of ERRORES) {
    textos.add((await (await request.get(`/api/tryon/estado-${codigo}`)).json()).error);
  }
  expect(textos.size).toBeGreaterThanOrEqual(5);
});

test("un fallo al leer la prenda no se confunde con la foto de la clienta", async ({ request }) => {
  const prenda = await (await request.get("/api/tryon/estado-ImageLoadError")).json();
  const foto = await request.post("/api/tryon", {
    multipart: {
      productId: "makarena-vs-046",
      consentimiento: "si",
      foto: { name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("no soy una imagen") },
    },
  });
  expect(prenda.error).not.toBe((await foto.json()).error);
});

test("una predicción completada sin imagen se trata como fallo, no como éxito", async ({ request }) => {
  const j = await (await request.get("/api/tryon/estado-vacio")).json();
  expect(j.estado).toBe("failed");
  expect(j.codigo).toBe("EmptyResult");
  expect(j.reintentable).toBe(true);
});

test("en cola y procesando no se dan por terminadas", async ({ request }) => {
  for (const [id, esperado] of [["estado-queue", "in_queue"], ["estado-processing", "processing"]] as const) {
    const j = await (await request.get(`/api/tryon/${id}`)).json();
    expect(j.estado).toBe(esperado);
    expect(j.imagen).toBeUndefined();
  }
});

/* ─────────────────────────────────────────────────────────────
   Guía visual previa a la subida de la fotografía.
   ───────────────────────────────────────────────────────────── */
test("el probador abre con la guía y de ahí pasa a elegir la fotografía", async ({ page }) => {
  await page.goto(FICHA);
  await page.getByTestId("tryon-open").click();

  await expect(page.getByRole("heading", { name: /queremos que te veas increíble/i })).toBeVisible();
  const ejemplo = page.getByTestId("tryon-guia-foto");
  await expect(ejemplo).toBeVisible();

  // La fotografía de ejemplo se muestra completa, sin recorte ni deformación.
  const prop = await ejemplo.evaluate((el: HTMLImageElement) => ({
    natural: el.naturalWidth / el.naturalHeight,
    pintada: el.clientWidth / el.clientHeight,
    ajuste: getComputedStyle(el).objectFit,
  }));
  expect(prop.ajuste).not.toBe("cover");
  expect(Math.abs(prop.natural - prop.pintada)).toBeLessThan(0.02);

  await page.getByTestId("tryon-guia-ok").click();
  await expect(page.getByRole("heading", { name: /sube una foto tuya/i })).toBeVisible();

  // El flujo sigue igual que antes desde este punto.
  await page.getByTestId("tryon-file").setInputFiles(FOTO);
  await page.getByTestId("tryon-preview").waitFor();
  await page.getByTestId("tryon-consent").check();
  await page.getByTestId("tryon-generate").click();
  await expect(page.getByTestId("tryon-result")).toBeVisible({ timeout: 25_000 });
});
