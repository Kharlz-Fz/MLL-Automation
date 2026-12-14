import { test } from "@playwright/test";
import path from "path";
import { login } from "../helpers/login";
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from "../helpers/env";

const docPath = path.resolve(__dirname, "../data/peritoLUEGO.pdf");

const initialPage = 154; // Página inicial donde se encuentra el primer vehículo a arreglar.
const finalPage = 173; // Pagina final donde se encuentra el último vehículo a arreglar. 121

const imageUploadDelayMs = 1000;
const imageLittleDelayMs = 300;
const imageRemovalDelayMs = 300;

const carImages = [
  "Carro1.png",
  "Carro2.png",
  "Carro3.png",
  "Carro4.png",
  "Carro5.png",
  "Carro6.png",
  "Carro7.png",
].map((img) => path.resolve(__dirname, "../data/" + img));

type Page = import("@playwright/test").Page;

const imageDropzoneText =
  /^☁️?Suelte los archivos para adjuntarlos,\s*o\s*examine$/i;
const imageDropzoneCrossesText = /^✕{1,10}$/;

const inspectionDropzoneText =
  /^Arrastre un archivo o haga clic para seleccionarSolo archivos PDF hasta 20MB$/i;
const inspectionDropzoneCrossesText = /^Peritaje .{6}\.pdf$/;

const imageRequirementsText =
  /Las imágenes deben ser de una resolución mayor a\s*500x300px/i;
const successAlertText = /Vehículo actualizado exitosamente/i;

const clickImageDropzone = async (page: Page) => {
  const byText = page
    .locator("div")
    .filter({ hasText: imageDropzoneText })
    .nth(1);
  try {
    await byText.click({ timeout: 1500 });
    return;
  } catch {
    await page
      .locator("div")
      .filter({ hasText: imageDropzoneCrossesText })
      .nth(1)
      .click();
  }
};

const clickInspectionDropzone = async (page: Page) => {
  const byText = page
    .locator("div")
    .filter({ hasText: inspectionDropzoneText })
    .nth(1);
  try {
    await byText.click({ timeout: 1500 });
    return;
  } catch {
    await page
      .locator("div")
      .filter({ hasText: inspectionDropzoneCrossesText })
      .nth(1)
      .click();
  }
};

const uploadImagesFromDropzone = async (page: Page, files: string[]) => {
  const [chooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    clickImageDropzone(page),
  ]);
  await chooser.setFiles(files);
};

const pickRandomImage = (images: string[]) => {
  const randomIndex = Math.floor(Math.random() * images.length);
  return images[randomIndex];
};

const repeatPageSelection = async (page: Page, times: number) => {
  await page.getByRole('combobox').nth(1).selectOption('1');
  for (let i = 0; i < times; i += 1) {
    await page.getByRole("button", { name: "Siguiente" }).click();
  }
};

const removeImagesUntilDropzone = async (page: Page) => {
  const removeButtons = page.locator('button[aria-label^="Eliminar imagen"]');

  while ((await removeButtons.count()) > 0) {
    await removeButtons.first().click();
    await page.waitForTimeout(imageRemovalDelayMs);
  }
};

const processVehicle = async (page: Page, openVehicle: () => Promise<void>) => {
  await openVehicle();

  const documentInput = page
    .locator('input[type="file"]:not([multiple])')
    .first();

  // Ciclo 1: subir documento + 7 imágenes
  await page.getByRole("button", { name: "Editar Datos del Vehículo" }).click();
  await clickInspectionDropzone(page);
  await documentInput.setInputFiles(docPath);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.waitForTimeout(imageLittleDelayMs);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.waitForTimeout(imageLittleDelayMs);
  await uploadImagesFromDropzone(page, carImages);
  await page.waitForTimeout(imageUploadDelayMs);
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByText(successAlertText).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Aceptar" }).click();

  // Ciclo 2: eliminar 7 imágenes y subir solo Carro1
  await page.getByRole("button", { name: "Editar Datos del Vehículo" }).click();
  // await clickInspectionDropzone(page);
  // await documentInput.setInputFiles(docPath);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.waitForTimeout(imageLittleDelayMs);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByText(imageRequirementsText).waitFor({ state: "visible" });
  await removeImagesUntilDropzone(page);
  await page.waitForTimeout(imageLittleDelayMs);
  await uploadImagesFromDropzone(page, [pickRandomImage(carImages)]);
  await page.waitForTimeout(imageLittleDelayMs);
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByText(successAlertText).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Aceptar" }).click();

  // Ciclo 3: eliminar imágenes y enviar
  await page.getByRole("button", { name: "Editar Datos del Vehículo" }).click();
  // await clickInspectionDropzone(page);
  // await documentInput.setInputFiles(docPath);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.waitForTimeout(imageUploadDelayMs);
  await page.getByText(imageRequirementsText).waitFor({ state: "visible" });
  await removeImagesUntilDropzone(page);
  await page.waitForTimeout(imageLittleDelayMs);
  await uploadImagesFromDropzone(page, [pickRandomImage(carImages)]);
  await page.waitForTimeout(imageLittleDelayMs);
  await page.getByRole("button", { name: "Enviar" }).click();
  await page.getByText(successAlertText).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Aceptar" }).click();
  await page.getByRole("button", { name: "Administrar Vehículos" }).click();
};

test("Arreglo fotos y documentos", async ({ page }) => {
  await page.goto(BASE_URL);
  // await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  // await page.getByRole("button", { name: "Ingresar" }).click();
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.getByRole("link", { name: "Navigate to Subastas" }).click();
  await page.getByRole("link", { name: "Navigate to Mis vehículos" }).click();

  for (let i = initialPage-1; i < finalPage; i += 1) {
    // await page.getByRole('combobox').nth(1).selectOption('1');
    // Vehículo 1
    await repeatPageSelection(page, i);
    await processVehicle(page, () =>
      page.getByRole("button").filter({ hasText: /^$/ }).first().click(),
    );

    // Vehículo 2
    await repeatPageSelection(page, i);
    await processVehicle(page, () =>
      page.getByRole("button").filter({ hasText: /^$/ }).nth(2).click(),
    );

    // Vehículo 3
    await repeatPageSelection(page, i);
    await processVehicle(page, () =>
      page.getByRole("button").filter({ hasText: /^$/ }).nth(4).click(),
    );

    // Vehículo 4
    await repeatPageSelection(page, i);
    await processVehicle(page, () =>
      page
        .locator(
          "tr:nth-child(4) > .border.px-4.py-2.flex > .bg-primary-custom-blue",
        )
        .click(),
    );

    // Vehículo 5
    await repeatPageSelection(page, i);
    await processVehicle(page, () =>
      page
        .locator(
          "tr:nth-child(5) > .border.px-4.py-2.flex > .bg-primary-custom-blue",
        )
        .click(),
    );
  }
});
