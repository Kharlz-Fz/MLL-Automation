import { test, expect } from "@playwright/test";
import { login } from "./login";
import { BASE_URL, USERS } from "./env";

for (const [role, { email, password }] of Object.entries(USERS)) {
  test(`Login con verificación en dos pasos (${role})`, async ({ page }) => {
    test.skip(!email || !password, `Faltan las credenciales del rol ${role} en el .env`);

    await page.goto(BASE_URL);
    await login(page, email, password);
    // Si la verificación pasó, la pantalla del código desaparece
    await expect(page.getByRole("textbox", { name: "Dígito 1" })).toBeHidden();
    // ...y ya no se está en el formulario de login
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeHidden();
  });
}
