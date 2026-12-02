import { test, expect, type Page } from "@playwright/test";

/**
 * Regla innegociable del proyecto: las fotografías de producto se muestran
 * completas. Estas pruebas fallan ante cualquier recorte, deformación o
 * reencuadre, en cualquier vista y en cualquier tamaño de pantalla.
 */

const RUTAS = [
  ["inicio", "/"],
  ["catálogo", "/catalogo"],
  ["colección MAK@RENA", "/coleccion/makarena"],
  ["colección MORELLY", "/coleccion/morelly"],
  ["ficha", "/producto/makarena-vs-046"],
  ["ficha con foto de catálogo", "/producto/morelly-bl-426-jardin"],
  ["buscador con resultados", "/catalogo?q=rayon"],
] as const;

async function fotos(page: Page) {
  // Carga perezosa resuelta: una foto sin cargar no se puede medir.
  await page.evaluate(async () => {
    document.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((i) => (i.loading = "eager"));
    await new Promise<void>((done) => {
      let y = 0;
      const t = setInterval(() => {
        window.scrollTo(0, y);
        y += 700;
        if (y > document.body.scrollHeight + 900) {
          clearInterval(t);
          window.scrollTo(0, 0);
          done();
        }
      }, 30);
    });
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15_000 });
  return page.evaluate(() => {
    const out: {
      src: string;
      fit: string;
      natural: number;
      pintada: number;
      ancestroRecorta: boolean;
      cero: boolean;
    }[] = [];
    for (const img of document.querySelectorAll<HTMLImageElement>("img[data-photo=producto]")) {
      // Una fotografía que el diseño oculta en este tamaño de pantalla no se
      // está recortando: no entra en la comprobación.
      if (img.offsetParent === null && getComputedStyle(img).position !== "fixed") continue;
      const cs = getComputedStyle(img);
      const r = img.getBoundingClientRect();
      // ¿algún antepasado recorta la foto con overflow oculto más escala?
      let recorta = false;
      let el: HTMLElement | null = img;
      while (el && el !== document.body) {
        const s = getComputedStyle(el);
        const escalado = s.transform !== "none" && !/matrix\(1, 0, 0, 1,/.test(s.transform);
        if (escalado) {
          let padre: HTMLElement | null = el.parentElement;
          while (padre && padre !== document.body) {
            const sp = getComputedStyle(padre);
            if (sp.overflow !== "visible" || sp.overflowX !== "visible" || sp.overflowY !== "visible") {
              recorta = true;
              break;
            }
            padre = padre.parentElement;
          }
        }
        el = el.parentElement;
      }
      out.push({
        src: img.currentSrc.split("/").pop() ?? "",
        fit: cs.objectFit,
        natural: img.naturalWidth / img.naturalHeight,
        pintada: r.width / r.height,
        ancestroRecorta: recorta,
        cero: r.width < 2 || r.height < 2,
      });
    }
    return out;
  });
}

for (const [nombre, ruta] of RUTAS) {
  test(`${nombre}: ninguna fotografía se recorta ni se deforma`, async ({ page }) => {
    await page.goto(ruta);
    const lista = await fotos(page);
    expect(lista.length, `${ruta} no pintó ninguna fotografía de producto`).toBeGreaterThan(0);
    for (const f of lista) {
      expect(f.fit, `${f.src} usa object-fit ${f.fit}`).toBe("contain");
      expect(f.cero, `${f.src} se pintó con tamaño nulo`).toBe(false);
      expect(f.ancestroRecorta, `${f.src} queda recortada por un antepasado con escala y overflow oculto`).toBe(false);
    }
  });
}

test("el hueco de cada tarjeta respeta la proporción real de su fotografía", async ({ page }) => {
  await page.goto("/catalogo");
  const lista = await fotos(page);
  const malas = lista.filter((f) => Math.abs(f.pintada - f.natural) / f.natural > 0.02);
  expect(malas.map((f) => `${f.src}: real ${f.natural.toFixed(3)} vs pintada ${f.pintada.toFixed(3)}`)).toEqual([]);
});

test("en el catálogo, todas las fotografías de una misma fila miden lo mismo de alto", async ({ page }) => {
  await page.goto("/catalogo");
  await page.waitForSelector("[data-testid=grid] img");
  const filas = await page.evaluate(() => {
    const cajas = [...document.querySelectorAll<HTMLElement>("[data-testid=grid] .photo")].map((e) => {
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top + window.scrollY), alto: Math.round(r.height) };
    });
    const porFila = new Map<number, number[]>();
    for (const c of cajas) {
      const clave = [...porFila.keys()].find((k) => Math.abs(k - c.top) < 6) ?? c.top;
      porFila.set(clave, [...(porFila.get(clave) ?? []), c.alto]);
    }
    return [...porFila.values()];
  });
  expect(filas.length).toBeGreaterThan(3);
  for (const alturas of filas) {
    expect(Math.max(...alturas) - Math.min(...alturas), `alturas dispares: ${alturas.join(", ")}`).toBeLessThanOrEqual(2);
  }
});

test("la foto principal de la ficha cabe en pantalla sin recorte", async ({ page }) => {
  await page.goto("/producto/morelly-bd-433");
  const img = page.getByTestId("main-image");
  await expect(img).toBeVisible();
  const d = await img.evaluate((e: HTMLImageElement) => ({
    fit: getComputedStyle(e).objectFit,
    ancho: e.getBoundingClientRect().width,
    alto: e.getBoundingClientRect().height,
    nat: e.naturalWidth / e.naturalHeight,
    vh: window.innerHeight,
  }));
  expect(d.fit).toBe("contain");
  expect(Math.abs(d.ancho / d.alto - d.nat) / d.nat).toBeLessThan(0.02);
  expect(d.alto).toBeLessThanOrEqual(d.vh * 0.82);
});
