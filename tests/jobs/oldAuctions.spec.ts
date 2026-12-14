// import { test, expect } from '@playwright/test';

// test('has title', async ({ page }) => {
//   await page.goto('https://playwright.dev/');

//   // Expect a title "to contain" a substring.
//   await expect(page).toHaveTitle(/Playwright/);
// });

// test('get started link', async ({ page }) => {
//   await page.goto('https://playwright.dev/');

//   // Click the get started link.
//   await page.getByRole('link', { name: 'Get started' }).click();

//   // Expects page to have a heading with the name of Installation.
//   await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();
// });

import { test } from '@playwright/test';
import { login } from '../helpers/login';
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from '../helpers/env';

const repeatSelection = async (page: import('@playwright/test').Page, times: number) => {
  for (let i = 0; i < times; i += 1) {
    await page.getByRole('button', { name: 'Seleccionar página' }).first().click();
    await page.getByRole('button', { name: 'Aplicar selección' }).click();
  }
};

test('test', async ({ page }) => {
  const today = new Date().toISOString().split('T')[0];
  const toTime = (offsetMinutes: number) => {
    const date = new Date(Date.now() + offsetMinutes * 60 * 1000);
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  };
  const [preAuctionPlus, auctionPlus, finishPlus] = [1, 2, 25].map(toTime);

  // Go to MLL
  await page.goto(`${BASE_URL}/subastas/inicio`);
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);

  // Navigate to auctions
  await page.getByRole('link', { name: 'Navigate to Subastas' }).click();
  await page.getByRole('link', { name: 'Navigate to Subastas en línea' }).click();
  await page.getByRole('button', { name: 'Programación Pre-Subasta' }).click();
  await page.getByRole('textbox', { name: 'Día de previsualización' }).fill(today);
  await page.locator('input[name="pre_start_time"]').click();

  // Fill auction times
  await page.locator('input[name="pre_start_time"]').fill(preAuctionPlus);
  await page.getByRole('textbox', { name: 'Día Visualización Final' }).fill(today);
  await page.locator('input[name="pre_end_time"]').click();
  await page.locator('input[name="pre_end_time"]').fill(auctionPlus);
  await page.getByRole('button', { name: 'Programación Subasta' }).click();
  await page.getByRole('textbox', { name: 'Día de Cierre' }).fill(today);
  await page.locator('input[name="end_time"]').click();
  await page.locator('input[name="end_time"]').fill(finishPlus);

  // Select vehicles
  await repeatSelection(page, 2);
  await page.getByRole('button', { name: 'Programar Subasta' }).click();
  await page.getByRole('button', { name: 'Aceptar' }).click();
});