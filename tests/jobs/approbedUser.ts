import path from "path";
import { expect } from "@playwright/test";
import { paso } from "../helpers/evidence";
import { login } from "../helpers/login";
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from "../helpers/env";
import type { RegisteredClient } from "./register";


const docPath = path.resolve(__dirname, "../../data/Prueba2.pdf");

// Fila del cliente a aprobar: si se pasa el cliente (flujo de integración) se busca
// por su cédula; si no, se toma la primera fila de datos (nth(0) es el encabezado).
function clientRow(page: any, client?: RegisteredClient) {
  return client
    ? page.getByRole("row").filter({ hasText: client.cedula })
    : page.getByRole("row").nth(1);
}

export async function approbedNewClient(page: any, client?: RegisteredClient) {
  const cliente = client ? `el cliente con cédula ${client.cedula}` : "el primer cliente pendiente";
  const dropzone = () =>
    page.locator('div').filter({ hasText: /^Arrastre su archivo aquí$/ });

  // Comienzo del flujo de aprobación de usuario
  await paso(page, "Dado que el administrador inicia sesión", async () => {
    await page.goto(BASE_URL);
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  });

  // Flujo de aprobación de usuario en bandeja de verificador
  await paso(page, `Cuando abre la bandeja del verificador y ubica ${cliente}`, async () => {
    await page.getByRole('link', { name: 'Navigate to Administración de' }).click();
    await page.getByRole('link', { name: 'Navigate to Oferentes' }).click();
    await page.getByRole('link', { name: 'Navigate to Autorización de' }).click();
    await clientRow(page, client).locator('svg').click();
  });

  await paso(page, "Y el verificador lo aprueba con una observación", async () => {
    await page.getByRole('radio', { name: 'Sí' }).check();
    await page.getByText('N/A').click();
    await page.getByText('N/A').fill('Observacion de prueba');
  });

  await paso(page, "Y adjunta el soporte de la verificación", async () => {
    await dropzone().locator('input[type="file"]').setInputFiles(docPath);
  });

  await paso(page, "Entonces la plataforma confirma la aprobación del verificador", async () => {
    await page.getByRole('button', { name: 'Guardar' }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('button', { name: 'Aceptar' })).toBeVisible({ timeout: 30000 });
  });

  // Flujo de aprobación de usuario en bandeja comercial
  await paso(page, `Cuando abre la bandeja comercial y ubica ${cliente}`, async () => {
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await page.getByRole('button', { name: 'Vehículos programados Bandeja comercial' }).click();
    await clientRow(page, client).locator('svg').click();
  });

  await paso(page, "Y el comercial lo aprueba con una observación", async () => {
    await page.getByRole('radio', { name: 'Sí' }).check();
    await page.getByText('N/A').click();
    await page.getByText('N/A').fill('Observacion de prueba');
  });

  await paso(page, "Y adjunta el soporte comercial", async () => {
    await dropzone().click();
    await dropzone().locator('input[type="file"]').setInputFiles(docPath);
  });

  await paso(page, "Entonces el cliente queda aprobado", async () => {
    await page.getByRole('button', { name: 'Guardar' }).click();
    await page.getByRole('button', { name: 'Continuar' }).click();
    await expect(page.getByRole('button', { name: 'Aceptar' })).toBeVisible({ timeout: 30000 });
  });

  await paso(page, "Y vuelve al inicio", async () => {
    await page.getByRole('button', { name: 'Aceptar' }).click();
    await page.getByRole('link', { name: 'Logo Me lo llevo' }).click();
  }, { captura: false });
}
