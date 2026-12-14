import path from "path";
import { login } from "../helpers/login";
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, CLIENT_EMAIL, CLIENT_PASSWORD } from "../helpers/env";


const docPath = path.resolve(__dirname, "../../data/Prueba2.pdf");

export async function payGuarantee(page: any) {
  await page.goto(BASE_URL);
  await login(page, CLIENT_EMAIL, CLIENT_PASSWORD);
  await page.getByRole("button", { name: "Realizar depósito" }).click();
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("button", { name: "logo PSE Transferencia desde" })
    .click();
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("button", { name: "shield icon Continuar con tu" })
    .click();
  await page
    .locator("iframe")
    .contentFrame()
    .getByLabel("Banco o billetera")
    .selectOption("1");
  await page
    .locator("iframe")
    .contentFrame()
    .getByLabel("Documento del comprador")
    .selectOption("CC");
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("textbox", { name: "Ingresa tu número de documento" })
    .click();
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("textbox", { name: "Ingresa tu número de documento" })
    .fill("1010239562");
  await page.waitForTimeout(1500);
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("checkbox", { name: "Acepto haber leído" })
    .click();
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("checkbox", { name: "Acepto la personal auth y" })
    .click();
  await page
    .locator("iframe")
    .contentFrame()
    .getByRole("button", { name: "Continuar con tu pago" })
    .click();
  await page.getByRole("button", { name: "Volver al comercio" }).click();
}

export async function returnGuarantee(page: any) {
  await page.goto(BASE_URL);
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  await page.getByRole("link", { name: "Navigate to Gestión de Pago" }).click();
  await page.getByRole("link", { name: "Navigate to Garantía de" }).click();
  // nth(0) es la fila de encabezado; nth(1) es la primera fila de datos, sin importar su contenido
  // La fila tiene dos íconos (editar/lápiz y ver/ojo); apuntamos al de editar por clase
  await page.getByRole('row').nth(1).locator('.lucide-pencil').click();
  await page.getByRole("button", { name: "Cliente Desiste Cobro por" }).click();
  await page.getByRole("combobox").selectOption("error_en_puja");
  await page.getByText("Seleccionar Archivos").click();
  await page.locator('input[type="file"]').setInputFiles(docPath);
  await page
    .getByRole("textbox", { name: "Describa los detalles de la" })
    .click();
  await page
    .getByRole("textbox", { name: "Describa los detalles de la" })
    .fill("Devolucion de prueba automatica.");
  await page.getByRole("button", { name: "Ejecutar Acción" }).click();
  await page.getByRole("button", { name: "Sí, Confirmar" }).click();
  await page.getByRole("button", { name: "Aceptar" }).click();
}
