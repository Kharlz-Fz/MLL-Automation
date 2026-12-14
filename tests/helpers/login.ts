import { Page, expect } from "@playwright/test";
import { esperarOtp } from "./gmail-otp";

/**
 * Inicia sesión y resuelve la verificación en dos pasos.
 * El código de 6 dígitos se lee del correo que llega a la cuenta Gmail de pruebas (GMAIL_USER).
 * Si el dispositivo ya está recordado (ver authState.ts) la plataforma no pide código.
 */
export async function login(page: Page, user: string, password: string) {
  await page.getByRole("button", { name: "Ingresar" }).click();
  await page.getByRole("textbox", { name: "Usuario" }).fill(user);
  await page.getByRole("textbox", { name: "Contraseña" }).fill(password);

  // Antes de pedir el código se marca el punto de partida en la bandeja: solo sirven correos posteriores.
  // Filtrar por destinatario funciona tanto si el usuario es la cuenta Gmail (o un alias +algo)
  // como si su correo reenvía a ella (el reenvío conserva el destinatario original)
  const otp = await esperarOtp({
    from: "comunicaciones@melollevo.com.co",
    to: user.includes("@") ? user : undefined,
    // La plataforma ha tardado hasta ~40 s en enviar el correo del código
    timeoutMs: 90_000,
  });
  await page.locator("form").getByRole("button", { name: "Ingresar" }).click();

  // Si el dispositivo ya está recordado (cookie trusted_device), la plataforma
  // entra directo sin pedir el código. Si no, aparece la pantalla de verificación.
  const digit1 = page.getByRole("textbox", { name: "Dígito 1" });
  const loggedIn = page.getByRole("button", { name: "Cerrar sesión" });
  await expect(digit1.or(loggedIn).first()).toBeVisible({ timeout: 30000 });
  if (!(await digit1.isVisible())) return;

  await fillOtp(page, await otp.codigo());

  await page.getByRole("checkbox", { name: "Recordar este dispositivo" }).check();
  await page.getByRole("button", { name: "Continuar" }).click();
}

/** Escribe el código de 6 dígitos en la pantalla de verificación (una casilla por dígito). */
export async function fillOtp(page: Page, code: string) {
  for (let i = 0; i < code.length; i++) {
    await page.getByRole("textbox", { name: `Dígito ${i + 1}` }).fill(code[i]);
  }
}
