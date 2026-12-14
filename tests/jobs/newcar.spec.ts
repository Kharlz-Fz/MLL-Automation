import { test } from '@playwright/test';
import { registerNewCar, registerNewMultiCar } from './newcar';

test('Registro por lote de nuevos vehículos', async ({ page }) => {
  test.setTimeout(120000); // Sube imágenes/documentos de varios vehículos: proceso pesado
  await registerNewMultiCar(page);
});

test('Registro individual: categoría vehiculo sin peritaje', async ({ page }) => {
  await registerNewCar(page, '1');
});

test('Registro individual: categoría vehiculo con peritaje', async ({ page }) => {
  await registerNewCar(page, '1', 'PERITOYA');
});

test('Registro individual: categoría litigio', async ({ page }) => {
  await registerNewCar(page, '2');
});

test('Registro individual: categoría insolvencia', async ({ page }) => {
  await registerNewCar(page, '4');
});
