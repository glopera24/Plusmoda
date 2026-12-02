import { defineConfig, devices } from "@playwright/test";
import os from "node:os";
import path from "node:path";

const PORT = 3100;          // tienda tal como se publica: probador desactivado
const PORT_TRYON = 3101;    // misma tienda con el probador activo contra el servidor simulado
const PORT_TUNEL = 3102;    // misma tienda con un origen público que no responde
const MOCK_PORT = 3105;

/* El panel de looks guarda aquí durante las pruebas, nunca en data/looks.json.
   tests/admin-looks.spec.ts calcula la misma ruta. */
export const LOOKS_PRUEBAS = path.join(os.tmpdir(), "plusmoda-looks-pruebas.json");

const exe = process.env.CHROME_PATH || undefined; // ruta a Chrome/Chromium si Playwright no tiene el suyo
const launchOptions = exe ? { executablePath: exe, args: ["--no-sandbox"] } : { args: ["--no-sandbox"] };

const pantallas = {
  desktop: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 850 } },
  tablet: { ...devices["Desktop Chrome"], viewport: { width: 820, height: 1180 }, hasTouch: true },
  mobile: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
};

/* Ninguna prueba puede tocar la cuenta real: si alguna configuración apuntara
   a api.fashn.ai, la suite se detiene antes de arrancar nada. */
for (const valor of [process.env.FASHN_API_BASE]) {
  if (valor && /fashn\.ai/i.test(valor)) {
    throw new Error(
      "Las pruebas no pueden apuntar a api.fashn.ai. Quita FASHN_API_BASE del entorno: el simulador se levanta solo.",
    );
  }
}

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure", launchOptions },
  webServer: [
    {
      command: `npx next start -p ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: true,
      timeout: 90_000,
      /* El probador se apaga explícitamente, y no por omisión: si el
         desarrollador tiene FASHN_ENABLED=1 en su .env.local, Next lo leería
         y estas pruebas comprobarían lo contrario de lo que dicen. Las
         variables que Playwright pasa al proceso ganan sobre .env.local. */
      env: {
        ADMIN_PASSWORD: "clave-de-prueba",
        ADMIN_USER: "admin",
        FASHN_ENABLED: "0",
        FASHN_API_KEY: "",
        FASHN_API_BASE: `http://localhost:${MOCK_PORT}`,
        FASHN_PUBLIC_BASE_URL: "",
        LOOKS_DATA_PATH: LOOKS_PRUEBAS,
      },
    },
    {
      command: `node tests/fashn-mock.mjs`,
      url: `http://localhost:${MOCK_PORT}/v1/credits`,
      reuseExistingServer: true,
      timeout: 30_000,
      env: { MOCK_PORT: String(MOCK_PORT) },
      ignoreHTTPSErrors: true,
    },
    {
      // Nunca apunta a api.fashn.ai: las pruebas no consumen créditos reales.
      command: `npx next start -p ${PORT_TRYON}`,
      url: `http://localhost:${PORT_TRYON}`,
      reuseExistingServer: true,
      timeout: 90_000,
      env: {
        FASHN_ENABLED: "1",
        FASHN_API_KEY: "clave-de-prueba-no-real",
        FASHN_API_BASE: `http://localhost:${MOCK_PORT}`,
        FASHN_MODEL: "tryon-max",
        NEXT_PUBLIC_SITE_URL: `http://localhost:${PORT_TRYON}`,
        /* Vacía a propósito: en este servidor la prenda viaja en base64. Así
           las pruebas no dependen de que haya un túnel levantado. */
        FASHN_PUBLIC_BASE_URL: "",
      },
    },
    {
      /* Tercer servidor: origen público configurado pero inalcanzable. Sirve
         para comprobar que el probador avisa y no crea ninguna predicción. */
      command: `npx next start -p ${PORT_TUNEL}`,
      url: `http://localhost:${PORT_TUNEL}`,
      reuseExistingServer: true,
      timeout: 90_000,
      env: {
        FASHN_ENABLED: "1",
        FASHN_API_KEY: "clave-de-prueba-no-real",
        FASHN_API_BASE: `http://localhost:${MOCK_PORT}`,
        FASHN_MODEL: "tryon-max",
        FASHN_PUBLIC_BASE_URL: "https://origen-inalcanzable.plusmoda-pruebas.invalid",
      },
    },
  ],
  projects: [
    { name: "desktop", use: pantallas.desktop, testIgnore: [/tryon(-looks)?\.spec\.ts/, /url-publica\.spec\.ts/, /tunel\.spec\.ts/] },
    { name: "tablet", use: pantallas.tablet, testIgnore: [/tryon(-looks)?\.spec\.ts/, /url-publica\.spec\.ts/, /tunel\.spec\.ts/] },
    { name: "mobile", use: pantallas.mobile, testIgnore: [/tryon(-looks)?\.spec\.ts/, /url-publica\.spec\.ts/, /tunel\.spec\.ts/] },
    /* Comprobaciones puras: no levantan navegador ni servidor. */
    { name: "unidad", testMatch: /url-publica\.spec\.ts/ },
    {
      name: "tunel",
      testMatch: /tunel\.spec\.ts/,
      use: { ...pantallas.desktop, baseURL: `http://localhost:${PORT_TUNEL}` },
    },
    {
      name: "probador",
      testMatch: /tryon(-looks)?\.spec\.ts/,
      use: { ...pantallas.desktop, baseURL: `http://localhost:${PORT_TRYON}` },
    },
  ],
});
