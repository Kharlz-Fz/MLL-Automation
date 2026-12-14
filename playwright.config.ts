import {
  defineConfig,
  devices,
  type ReporterDescription,
} from "@playwright/test";

/* El informe PDF solo se genera en la regresión (`npm run regresion`, npm define npm_lifecycle_event)
   o si se fuerza con INFORME_PDF=1. Un test individual (npx playwright test ...) no lo genera. */
const generarInformePdf =
  process.env.npm_lifecycle_event === "regresion" ||
  process.env.INFORME_PDF === "1";

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  /* Run tests from the "tests" directory, relative to this configuration file. */
  testDir: "./tests",
  /* Flujos largos (subidas de archivo, navegaciones, espera del OTP por correo) necesitan más que el default de 30s */
  timeout: 120000,
  /* Sin paralelismo: todos los flujos inician sesión con el mismo administrador y el OTP llega
     al mismo correo; con dos tests a la vez, uno puede leer el código del otro. */
  fullyParallel: false,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Sin reintentos: la regresión es un describe.serial y un reintento repetiría todo el grupo
     (registro de otro cliente y más inicios de sesión con OTP, que pueden bloquear el ingreso unos minutos). */
  retries: 0,
  workers: 1,
  /* html: reporte interactivo para el equipo técnico. pdf-reporter: informe con evidencias para negocio (carpeta pdf-report/) */
  reporter: [
    ["html"],
    ...(generarInformePdf
      ? [["./reporters/pdf-reporter.ts"] as ReporterDescription]
      : []),
  ],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    // baseURL: 'http://localhost:3000',
    launchOptions: {
      // headless: false,
      // slowMo: 100,
      // args: ['--start-maximized'],
    },

    /* Traza solo de los tests que fallan (no hay reintentos). See https://playwright.dev/docs/trace-viewer */
    trace: "retain-on-failure",
    /* Captura automática de la pantalla cuando un flujo falla (aparece en el PDF) */
    screenshot: "only-on-failure",
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },

    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
