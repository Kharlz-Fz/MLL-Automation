import path from "path";
import { expect } from "@playwright/test";
import { paso } from "../helpers/evidence";
import { login } from "../helpers/login";
import { selectVehicles, cantidadVehiculos } from "../helpers/vehicleSelection";
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from "../helpers/env";


const imagePath = path.resolve(__dirname, "../../data/banner.jpg");
const docPath = path.resolve(__dirname, "../../data/peritoLUEGO.pdf");
const csvPath = path.resolve(__dirname, "../../data/participantes.csv");

const vehicles = 1; // Número de vehículos a seleccionar en la subasta, se asume que hay suficientes vehículos para seleccionar

// Minutos desde ahora para el inicio de la pre-subasta, el fin de la pre-subasta (inicio de la
// subasta) y el cierre.
const gapTimes = [2, 4, 300];

// Funcion para crear una subasta con condiciones por entrada ------------------------
export async function registerNewAuction(
  page: any,
  condition: number = 1,
  type: number = 1,
) {
  // Fill auction title and description
  let auctionTitle;
  let auctionDescription;

  if (type === 2) {
    auctionDescription = "Descripcion de prueba de litigios";
    if (condition === 2 || condition === 4) {
      auctionTitle = "Subasta privada de prueba litigios";
    } else {
      auctionTitle = "Subasta de prueba litigios";
    }
  } else if (type === 4) {
    auctionDescription = "Descripcion de prueba de solvencia";
    if (condition === 2 || condition === 4) {
      auctionTitle = "Subasta privada de prueba solvencia";
    } else {
      auctionTitle = "Subasta de prueba solvencia";
    }
  } else {
    auctionDescription = "Descripcion de prueba de subasta de vehículos";
    if (condition === 2 || condition === 4) {
      auctionTitle = "Subasta privada de prueba de vehículos";
    } else {
      auctionTitle = "Subasta de prueba de vehículos";
    }
  }

  const privada = condition === 2 || condition === 4;
  if (![1, 2, 3, 4].includes(condition)) {
    throw new Error("Tipo de subasta inválido. Revisa el valor de 'condition'.");
  }

  await iniciarSesion(page);

  await paso(page, `Cuando abre Subastas en línea y diligencia el título "${auctionTitle}" y la descripción`, async () => {
    await page.getByRole("link", { name: "Navigate to Subastas" }).click();
    await page
      .getByRole("link", { name: "Navigate to Subastas en línea" })
      .click();
    await page.getByRole("textbox", { name: "Ej: Subasta de Vehículos" }).click();
    await page.getByRole("textbox", { name: "Ej: Subasta de Vehículos" }).fill(auctionTitle);
    await page.getByRole("textbox", { name: "Describe los detalles" }).click();
    await page
      .getByRole("textbox", { name: "Describe los detalles" })
      .fill(auctionDescription);
    await page.getByRole("combobox").selectOption(String(type));
  });

  await paso(page, "Y carga la imagen de la subasta", async () => {
    await page
      .locator("label")
      .filter({ hasText: "Click para subirPNG, JPG (MAX" })
      .click();
    await page
      .locator('input[type="file"][accept="image/*"]')
      .setInputFiles(imagePath);
  });

  // Upload auction document for special conditions
  if (condition === 3 || condition === 4) {
    await paso(page, "Y carga el documento de condiciones especiales", async () => {
      const documentLabel = page
        .locator("label")
        .filter({ hasText: "Subir 1 Archivo" });
      await documentLabel.click();
      await documentLabel.locator('input[type="file"]').setInputFiles(docPath);
    });
  }

  // Select type of auction
  await paso(page, `Y marca la subasta como ${privada ? "privada" : "pública"}`, async () => {
    await page.getByRole("checkbox", { name: privada ? "Privada" : "Pública" }).check();
  });

  // Options for private auction: participants CSV, visibility and guarantee
  if (privada) {
    await paso(page, "Y carga el CSV de participantes", async () => {
      const csvLabel = page
        .locator("label")
        .filter({ hasText: "Subir 1 Archivo CSV" });
      await csvLabel.click();
      await csvLabel.locator('input[type="file"]').setInputFiles(csvPath);
    });

    await paso(page, "Y la configura visible en el inicio y con garantía", async () => {
      await page.locator('select[name="home_visibility"]').selectOption("true");
      // await page.locator('select[name="home_visibility"]').selectOption("false");
      await page.locator('select[name="has_guarantee"]').selectOption("true");
      // await page.locator('select[name="has_guarantee"]').selectOption("false");
    });
  }

  await programarFechas(page);

  await paso(page, `Y selecciona ${cantidadVehiculos(vehicles)}`, async () => {
    await selectVehicles(page, vehicles);
  });

  await confirmarProgramacion(page);
}

/**
 * Programa una subasta de lotes (pestaña "Lotes" de Subastas en línea).
 * lotName: lote a subastar; si no se indica, se toma el primer lote disponible.
 */
export async function registerNewLotAuction(page: any, lotName?: string) {
  const auctionTitle = "Subasta de lotes de prueba";
  const auctionDescription = "Descripcion de subasta de lotes de prueba.";

  await iniciarSesion(page);

  await paso(page, `Cuando abre Subastas en línea, elige la pestaña Lotes y diligencia el título "${auctionTitle}" y la descripción`, async () => {
    await page.getByRole("link", { name: "Navigate to Subastas" }).click();
    await page.getByRole("link", { name: "Navigate to Subastas en línea" }).click();
    await page.getByRole("tab", { name: "Lotes" }).click();
    await page.getByRole("textbox", { name: "Ej: Subasta de Vehículos" }).fill(auctionTitle);
    await page.getByRole("textbox", { name: "Describe los detalles" }).fill(auctionDescription);
  });

  await paso(page, "Y carga la imagen de la subasta", async () => {
    await page
      .locator("label")
      .filter({ hasText: "Click para subirPNG, JPG (MAX" })
      .click();
    await page
      .locator('input[type="file"][accept="image/*"]')
      .setInputFiles(imagePath);
  });

  await programarFechas(page);

  // Igual que con los vehículos, cada lote es una tarjeta (botón) con su interruptor de
  // selección dentro: se marca el interruptor de la tarjeta del lote y se aplica la selección.
  await paso(page, lotName ? `Y selecciona el lote "${lotName}"` : "Y selecciona el primer lote disponible", async () => {
    let card = page.getByRole("button").filter({ has: page.getByRole("button") });
    if (lotName) card = card.filter({ hasText: lotName });
    await card.first().getByRole("button").first().click();
    await page.getByRole("button", { name: "Aplicar selección" }).click();
  });

  await confirmarProgramacion(page);
}

// ---------------------------------------------------------------------------------------
// Pasos comunes a las subastas de vehículos y de lotes

async function iniciarSesion(page: any) {
  await paso(page, "Dado que el administrador inicia sesión", async () => {
    await page.goto(BASE_URL);
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  });
}

/**
 * Programa la pre-subasta y el cierre según gapTimes (minutos desde ahora).
 * Cada momento lleva su propia fecha (AAAA-MM-DD) y hora (HH:MM) locales: pueden caer en días
 * distintos. Se usa la hora local y no toISOString(), que da la fecha en UTC (en Colombia,
 * desde las 19:00 sería la del día siguiente).
 */
async function programarFechas(page: any) {
  if (!(gapTimes[0] < gapTimes[1] && gapTimes[1] < gapTimes[2])) {
    throw new Error("gapTimes debe ir en orden: inicio pre-subasta < fin pre-subasta < cierre");
  }
  const at = (offsetMinutes: number) => {
    const d = new Date(Date.now() + offsetMinutes * 60 * 1000);
    const two = (n: number) => String(n).padStart(2, "0");
    return {
      date: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`,
      time: `${two(d.getHours())}:${two(d.getMinutes())}`,
    };
  };
  const [preStart, preEnd, finish] = gapTimes.map(at);
  const fechaHora = (m: { date: string; time: string }) => `${m.date} ${m.time}`;

  await paso(
    page,
    `Y programa la pre-subasta del ${fechaHora(preStart)} al ${fechaHora(preEnd)} y el cierre el ${fechaHora(finish)}`,
    async () => {
      await page.getByRole("button", { name: "Programación Pre-Subasta" }).click();
      await page
        .getByRole("textbox", { name: "Día de previsualización" })
        .fill(preStart.date);
      await page
        .getByRole("textbox", { name: "Día Visualización Final" })
        .fill(preEnd.date);
      await page.locator('input[name="pre_start_time"]').click();
      await page.locator('input[name="pre_start_time"]').fill(preStart.time);
      await page.locator('input[name="pre_end_time"]').click();
      await page.locator('input[name="pre_end_time"]').fill(preEnd.time);
      await page.getByRole("button", { name: "Programación Subasta" }).click();
      await page.getByRole("textbox", { name: "Día de Cierre" }).fill(finish.date);
      await page.locator('input[name="end_time"]').click();
      await page.locator('input[name="end_time"]').fill(finish.time);
    },
  );
}

async function confirmarProgramacion(page: any) {
  await paso(page, "Y programa la subasta", async () => {
    await page.getByRole("button", { name: "Programar Subasta" }).click();
  }, { captura: false });

  await paso(page, "Entonces la subasta queda programada", async () => {
    // Espera a que desaparezca el overlay de procesamiento, en vez de un tiempo fijo
    await page
      .getByText("Procesando subasta...")
      .waitFor({ state: "hidden", timeout: 25000 });
    await expect(page.getByRole("button", { name: "Aceptar" })).toBeVisible();
  });

  await paso(page, "Y cierra el mensaje de confirmación", async () => {
    await page.getByRole("button", { name: "Aceptar" }).click();
  }, { captura: false });
}
