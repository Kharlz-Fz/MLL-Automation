import fs from "fs";
import path from "path";
import type { Page } from "@playwright/test";

/**
 * Estado del navegador con el dispositivo "recordado" del administrador.
 *
 * Al marcar "Recordar este dispositivo" la plataforma deja la cookie
 * trusted_device_* (vigente 7 días). Con ella el login pide solo usuario y
 * contraseña, sin OTP. Se guardan las cookies SIN los tokens de sesión
 * (access_token / refresh_token): así cada flujo sigue iniciando sesión desde
 * su propio código, pero sin generar un OTP nuevo.
 *
 * playwright/.auth/ está en el .gitignore.
 */
export const ADMIN_STATE = path.resolve(__dirname, "../../playwright/.auth/admin.json");

const SESSION_COOKIES = /^(access_token|refresh_token)$/;

export async function saveTrustedDeviceState(page: Page, file: string = ADMIN_STATE) {
  const state = await page.context().storageState();
  state.cookies = state.cookies.filter((c) => !SESSION_COOKIES.test(c.name));
  if (!state.cookies.some((c) => c.name.startsWith("trusted_device"))) {
    throw new Error(
      'No se encontró la cookie trusted_device: ¿se marcó "Recordar este dispositivo" en el login?',
    );
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(state, null, 2));
}

/** El estado guardado, o undefined si aún no existe (el login hará el OTP completo). */
export function trustedDeviceState(file: string = ADMIN_STATE): string | undefined {
  return fs.existsSync(file) ? file : undefined;
}
