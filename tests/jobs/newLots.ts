import { expect } from "@playwright/test";
import { paso } from "../helpers/evidence";
import { login } from "../helpers/login";
import { selectVehicles, cantidadVehiculos } from "../helpers/vehicleSelection";
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from "../helpers/env";

// Valor del select de categoría → nombre que aparece en el informe
const CATEGORIAS: Record<string, string> = { "1": "vehículos", "2": "litigios", "4": "insolvencia" };

/**
 * Crea un lote con los primeros vehículos disponibles de la categoría indicada.
 * category: valor del select de categoría ("1" vehículos, "2" litigios, "4" insolvencia).
 * vehicles: cuántos vehículos se agregan al lote (se asume que hay suficientes disponibles).
 * lotName: la plataforma no permite dos lotes con el mismo nombre; por defecto se genera uno
 *          único con la fecha y hora, p. ej. "Lote 2026-12-10 10:41:05".
 * Devuelve el nombre del lote creado (p. ej. para programarlo en una subasta).
 */
export async function registerNewLot(
  page: any,
  category: string = "1",
  vehicles: number = 2,
  lotName: string = `Lote ${timestamp()}`,
) {
  await paso(page, "Dado que el administrador inicia sesión", async () => {
    await page.goto(BASE_URL);
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  });

  await paso(page, "Cuando abre la gestión de lotes y elige crear un lote", async () => {
    await page.getByRole("link", { name: "Navigate to Subastas" }).click();
    await page.getByRole("link", { name: "Navigate to Gestión de lotes" }).click();
    await page.getByRole("button", { name: "+ Crear lote" }).click();
  });

  await paso(page, `Y diligencia el nombre "${lotName}" y la categoría ${CATEGORIAS[category] ?? category}`, async () => {
    await page.getByRole("textbox", { name: "Nombre del lote" }).click();
    await page.getByRole("textbox", { name: "Nombre del lote" }).fill(lotName);
    await page.getByRole("combobox").selectOption(category);
  });

  await paso(page, `Y selecciona ${cantidadVehiculos(vehicles)}`, async () => {
    await selectVehicles(page, vehicles);
  });

  // Al crear el lote, la plataforma vuelve al panel de gestión de lotes y muestra una alerta
  // en la esquina superior derecha (región "Notifications"). Se comprueba antes de la captura
  // porque la alerta desaparece sola a los pocos segundos.
  await paso(page, "Entonces el lote queda creado y se muestra la confirmación", async () => {
    // Si el servidor rechaza el lote (p. ej. nombre repetido), la pantalla no muestra el error:
    // se lee la respuesta para que el informe diga el motivo exacto.
    const response = page.waitForResponse(
      (r: any) => r.request().method() === "POST" && /\/api\/lots\/?$/.test(new URL(r.url()).pathname),
    );
    await page.getByRole("button", { name: "Crear Lote" }).click();
    const res = await response;
    if (!res.ok()) {
      throw new Error(`La plataforma rechazó el lote (HTTP ${res.status()}): ${await res.text()}`);
    }
    await expect(
      page
        .getByRole("region", { name: /Notifications/i })
        .getByText(/cread|éxito|exitos/i)
        .first(),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("button", { name: "+ Crear lote" })).toBeVisible();
  });

  return lotName;
}

/** Fecha y hora local "AAAA-MM-DD HH:MM:SS" para que el nombre del lote no se repita. */
function timestamp(): string {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;
}
