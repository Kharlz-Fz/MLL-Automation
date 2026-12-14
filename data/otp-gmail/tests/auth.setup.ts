import { test as setup, expect } from '@playwright/test';
import { getOtpFromGmail } from '../utils/gmail-otp';

/**
 * Inicia sesión una vez por rol y guarda la sesión en .auth/<rol>.json.
 * Los demás tests reutilizan esa sesión y no vuelven a pedir OTP.
 *
 * Ajusta los selectores (#email, #otp, botones) y la URL final a tu plataforma.
 */

const base = process.env.GMAIL_USER!.split('@'); // ["tucuentaqa", "gmail.com"]
const correo = (alias: string) => `${base[0]}+${alias}@${base[1]}`;

const roles = [
  { rol: 'admin', email: correo('admin') },
  { rol: 'subastador', email: correo('subastador') },
  { rol: 'comprador', email: correo('comprador1') },
];

for (const { rol, email } of roles) {
  setup(`login ${rol}`, async ({ page }) => {
    await page.goto('/login');
    await page.fill('#email', email);
    // Si la plataforma pide contraseña además del OTP:
    // await page.fill('#password', process.env.QA_PASSWORD!);

    const pedidoEn = new Date(); // justo antes de solicitar el OTP
    await page.click('button[type="submit"]');

    const otp = await getOtpFromGmail(email, { since: pedidoEn });
    await page.fill('#otp', otp);
    await page.click('button[type="submit"]');

    await page.waitForURL('**/dashboard');
    await expect(page).not.toHaveURL(/login/);

    await page.context().storageState({ path: `.auth/${rol}.json` });
  });
}
