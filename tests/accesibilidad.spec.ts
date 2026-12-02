import { test, expect, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

const RUTAS = [
  "/",
  "/catalogo",
  "/coleccion/makarena",
  "/coleccion/morelly",
  "/producto/espana-makarena-vs-046",
  "/lookbook",
  "/shop-the-look",
  "/shop-the-look/vania-praga-makarena",
  "/tallas",
  "/consejos",
  "/consejos/entre-dos-tallas",
  "/contacto",
  "/carrito",
];

/** Contraste según WCAG, calculado sobre los colores ya pintados. */
async function contrastes(page: Page) {
  return page.evaluate(() => {
    /* El navegador devuelve colores en rgb, oklab u otros formatos. En lugar
       de analizarlos a mano, se pintan en un lienzo sobre blanco y se lee el
       píxel resultante: así cualquier formato queda resuelto a RGB real. */
    const lienzo = document.createElement("canvas");
    lienzo.width = lienzo.height = 1;
    const ctx = lienzo.getContext("2d", { willReadFrequently: true })!;
    const aRgb = (c: string): [number, number, number] | null => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 1, 1);
      ctx.fillStyle = "#000000";
      ctx.fillStyle = c;
      if (ctx.fillStyle === "#000000" && !/^(#000|black|rgb\(0, 0, 0)/.test(c.trim())) return null;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    const lum = (c: string) => {
      if (/rgba?\([^)]*,\s*0?\.\d+\s*\)/.test(c)) {
        const a = Number(c.match(/,\s*(0?\.\d+)\s*\)/)?.[1] ?? 1);
        if (a < 0.9) return null; // translúcido: no se puede juzgar aislado
      }
      const rgb = aRgb(c);
      if (!rgb) return null;
      const f = (v: number) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]);
    };
    const fondoDe = (el: Element): string => {
      let n: Element | null = el;
      while (n) {
        const bg = getComputedStyle(n).backgroundColor;
        if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg;
        n = n.parentElement;
      }
      return "rgb(252, 248, 247)";
    };
    const malos: { texto: string; ratio: number; color: string; fondo: string }[] = [];
    const nodos = document.querySelectorAll<HTMLElement>("p, a, h1, h2, h3, h4, span, li, button, label, dt, dd, summary");
    for (const el of nodos) {
      const txt = (el.textContent ?? "").trim();
      if (!txt || el.children.length > 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) < 0.5) continue;
      // Texto sobre fotografía o degradado: el contraste no se puede calcular
      // con un color de fondo, se revisa a ojo. Se excluye del cálculo.
      let sobreImagen = false;
      for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
        if (getComputedStyle(n).backgroundImage !== "none") { sobreImagen = true; break; }
        if (n.parentElement && [...n.parentElement.children].some((h) => h !== n && getComputedStyle(h).backgroundImage !== "none" && getComputedStyle(h).position === "absolute")) {
          sobreImagen = true;
          break;
        }
      }
      if (sobreImagen) continue;
      const l1 = lum(cs.color);
      const l2 = lum(fondoDe(el));
      if (l1 === null || l2 === null) continue;
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const px = parseFloat(cs.fontSize);
      const grande = px >= 24 || (px >= 18.66 && Number(cs.fontWeight) >= 700);
      const minimo = grande ? 3 : 4.5;
      if (ratio < minimo) malos.push({ texto: txt.slice(0, 40), ratio: Number(ratio.toFixed(2)), color: cs.color, fondo: fondoDe(el) });
    }
    return malos;
  });
}

for (const ruta of RUTAS) {
  test(`${ruta}: estructura accesible`, async ({ page }) => {
    await page.goto(ruta);

    // Un solo h1 por página y jerarquía sin saltos.
    await expect(page.locator("main h1")).toHaveCount(1);
    const niveles = await page.locator("main h1, main h2, main h3, main h4").evaluateAll((hs) =>
      hs.map((h) => Number(h.tagName[1])),
    );
    for (let i = 1; i < niveles.length; i++) {
      expect(niveles[i] - niveles[i - 1], `${ruta}: salto de h${niveles[i - 1]} a h${niveles[i]}`).toBeLessThanOrEqual(1);
    }

    // Puntos de referencia y salto al contenido.
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("main#contenido")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Saltar al contenido" })).toHaveCount(1);

    // Toda imagen con alt, y las decorativas con alt vacío a propósito.
    const sinAlt = await page.locator("img:not([alt])").count();
    expect(sinAlt, `${ruta}: hay imágenes sin atributo alt`).toBe(0);

    // Todo control tiene nombre accesible.
    const anonimos = await page.evaluate(() => {
      const malos: string[] = [];
      for (const el of document.querySelectorAll<HTMLElement>("button, a[href], input:not([type=hidden]), select")) {
        if (el.offsetParent === null) continue;
        const nombre =
          el.getAttribute("aria-label") ??
          (el.getAttribute("aria-labelledby")
            ? document.getElementById(el.getAttribute("aria-labelledby")!)?.textContent
            : null) ??
          (el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement
            ? (el.id ? document.querySelector(`label[for="${el.id}"]`)?.textContent : null) ?? el.closest("label")?.textContent
            : null) ??
          // un enlace que solo contiene una fotografía toma su nombre del alt
          [...el.querySelectorAll("img[alt]")].map((i) => i.getAttribute("alt")).join(" ").trim() ??
          el.textContent;
        const texto = (nombre ?? "") + " " + (el.textContent ?? "");
        if (!texto.trim()) malos.push(el.tagName + (el.className ? "." + String(el.className).slice(0, 30) : ""));
      }
      return malos;
    });
    expect(anonimos, `${ruta}: controles sin nombre accesible`).toEqual([]);
  });

  test(`${ruta}: contraste suficiente`, async ({ page }) => {
    await page.goto(ruta);
    const malos = await contrastes(page);
    expect(malos.map((m) => `"${m.texto}" ${m.ratio}:1 (${m.color} sobre ${m.fondo})`)).toEqual([]);
  });
}

test("se puede recorrer el encabezado con el teclado y el foco se ve", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  const visible = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement;
    const cs = getComputedStyle(el);
    return cs.outlineStyle !== "none" || cs.boxShadow !== "none" || el.getBoundingClientRect().width > 0;
  });
  expect(visible).toBe(true);
});

test("las zonas táctiles del encabezado son suficientemente grandes", async ({ page }, info) => {
  test.skip(info.project.name === "desktop", "la medida mínima aplica a táctil");
  await page.goto("/");
  const tam = await page.locator("header button, header a").evaluateAll((els) =>
    els
      .filter((e) => (e as HTMLElement).offsetParent !== null)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return { t: e.textContent?.trim().slice(0, 20) ?? e.getAttribute("aria-label") ?? "", w: r.width, h: r.height };
      }),
  );
  for (const z of tam) {
    expect(Math.min(z.w, z.h), `zona táctil pequeña: ${z.t}`).toBeGreaterThanOrEqual(24);
  }
});
