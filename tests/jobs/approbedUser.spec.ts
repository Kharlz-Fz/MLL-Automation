import { test } from '@playwright/test';
import { approbedNewClient } from './approbedUser';

test('Aprobacion de usuarios (Verificador y comercial)', async ({ page }) => {
    await approbedNewClient(page);
});