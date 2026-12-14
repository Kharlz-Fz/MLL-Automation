import { expect, type Page } from "@playwright/test";

/**
 * Selecciona, uno por uno, los primeros vehículos disponibles del panel de selección
 * ("Vehículos para Subastar" en subastas, "Vehículos Disponibles" en lotes).
 *
 * Cada tarjeta es un botón que contiene otro botón sin texto: el interruptor de selección.
 * La tarjeta se reconoce justamente por tener un botón dentro (el contenido de la tarjeta
 * cambia entre subastas y lotes, así que no se usa). Ningún otro botón de la página contiene
 * botones: ni los de los archivos cargados (imagen, condiciones particulares, CSV), que
 * también son botones sin texto, ni "Seleccionar página" o la paginación.
 * La lista de seleccionados queda después en la página, así que first() es siempre
 * la primera tarjeta disponible; al aplicar la selección, esa tarjeta sale de la lista.
 *
 * Tras cada "Aplicar selección" (y al cambiar la categoría) la lista de disponibles se recarga
 * y muestra un botón "Cargando...". Un clic durante la recarga se pierde, así que se espera a
 * que termine y se comprueba con el contador de "Vehículos seleccionados" que la selección
 * se aplicó; si no, se vuelve a intentar.
 */
export async function selectVehicles(page: Page, times: number) {
  // Encabezado del panel derecho con su contador, p. ej. "Vehículos seleccionados 2"
  const contador = page.getByText(/^\s*veh[ií]culos seleccionados\s*\d+\s*$/i).first();
  const hayContador = (await contador.count()) > 0;
  const seleccionados = async () =>
    Number((await contador.textContent())?.match(/(\d+)\s*$/)?.[1] ?? 0);

  // Pantalla sin contador: se selecciona sin verificar, esperando cada recarga
  if (!hayContador) {
    for (let i = 0; i < times; i += 1) {
      await esperarCarga(page);
      await seleccionarPrimero(page);
    }
    await esperarCarga(page);
    return;
  }

  const objetivo = (await seleccionados()) + times;
  // Margen de reintentos por si algún clic cae durante una recarga
  for (let intento = 0; intento < times + 3 && (await seleccionados()) < objetivo; intento += 1) {
    await esperarCarga(page);
    const antes = await seleccionados();
    await seleccionarPrimero(page);
    await expect
      .poll(seleccionados, { timeout: 10_000 })
      .toBeGreaterThan(antes)
      .catch(() => {}); // no se aplicó: el siguiente intento lo repite
  }

  const final = await seleccionados();
  if (final < objetivo) {
    throw new Error(
      `Solo quedaron ${final} vehículos seleccionados de ${objetivo}. ` +
        "¿Hay suficientes vehículos disponibles en esta categoría?",
    );
  }
  await esperarCarga(page);
}

async function seleccionarPrimero(page: Page) {
  const firstCard = page
    .getByRole("button")
    .filter({ has: page.getByRole("button") })
    .first();
  await firstCard.getByRole("button").first().click();
  await page.getByRole("button", { name: "Aplicar selección" }).click();
}

/**
 * Espera a que la lista termine de recargarse (desaparece el botón "Cargando...").
 * Si no desaparece, se sigue: el contador es el que confirma que la selección se aplicó.
 */
async function esperarCarga(page: Page) {
  await expect(page.getByRole("button", { name: /Cargando/i }))
    .toHaveCount(0, { timeout: 10_000 })
    .catch(() => {});
}

/** "1 vehículo" / "3 vehículos", para los títulos de los pasos del informe. */
export function cantidadVehiculos(n: number): string {
  return `${n} ${n === 1 ? "vehículo" : "vehículos"}`;
}
