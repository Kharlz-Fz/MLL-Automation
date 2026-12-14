import { test } from '@playwright/test';
import { payGuarantee, returnGuarantee } from '../jobs/guarantee';

test('Pago de garantia', async ({ page }) => {
  await payGuarantee(page);
});

test('Descuento de garantia', async ({ page }) => {
  await returnGuarantee(page);
});