import path from "path";
import { faker } from "@faker-js/faker";
import { expect } from "@playwright/test";
import { BASE_URL } from "../helpers/env";
import { esperarOtp } from "../helpers/gmail-otp";
import { fillOtp } from "../helpers/login";
import { nextClientEmail } from "../helpers/clientAccount";
import { paso } from "../helpers/evidence";

export interface RegisteredClient {
  email: string;
  cedula: string;
  firstName: string;
  lastName: string;
}

export async function registerNewClient(page: any): Promise<RegisteredClient> {
  const randomName = faker.person.fullName(); // Nombres random
  const firstName = randomName.split(" ")[0]; // Primer nombre random
  const lastName = randomName.split(" ").slice(1).join(" "); // Apellidos random

  const docPath = path.resolve(__dirname, "../../data/Prueba2.pdf");
  // const email = `usuario.${Math.floor(Math.random() * 1000000)}@mllmail.com`;
  const email = nextClientEmail(); // pruebasfzqa+c<N>@gmail.com
  const cedula = `100${Math.floor(Math.random() * 10000000)}`;
  const phone = `399${Math.floor(Math.random() * 10000000)}`;

  // Comienzo del flujo de registro. Cada `paso` es una línea del Gherkin en el informe PDF.
  await paso(page, 'Dado que el usuario abre el formulario "Regístrate aquí"', async () => {
    await page.goto(BASE_URL);
    await page.getByRole("button", { name: "Ingresar" }).click();
    await page.getByRole("link", { name: "Regístrate aquí" }).click();
  });

  await paso(page, "Cuando diligencia sus datos de identificación, correo y contraseña", async () => {
    await page.getByRole("textbox", { name: "Cédula" }).click();
    await page.getByRole("textbox", { name: "Cédula" }).fill(cedula);
    await page
      .getByRole("textbox", { name: "Fecha de expedición" })
      .fill("2017-01-01");
    await page.getByRole("textbox", { name: "Nombres" }).click();
    await page.getByRole("textbox", { name: "Nombres" }).fill(firstName);
    await page.getByRole("textbox", { name: "Apellidos" }).click();
    await page.getByRole("textbox", { name: "Apellidos" }).fill(lastName);
    await page
      .getByRole("textbox", { name: "Correo electrónico", exact: true })
      .click();
    await page
      .getByRole("textbox", { name: "Correo electrónico", exact: true })
      .fill(email);
    await page
      .getByRole("textbox", { name: "Confirmar correo electrónico" })
      .click();
    await page
      .getByRole("textbox", { name: "Confirmar correo electrónico" })
      .fill(email);
    await page.getByRole("textbox", { name: "Contraseña", exact: true }).click();
    await page
      .getByRole("textbox", { name: "Contraseña", exact: true })
      .fill("Llevo-123");
    await page.getByRole("textbox", { name: "Confirmar Contraseña" }).click();
    await page
      .getByRole("textbox", { name: "Confirmar Contraseña" })
      .fill("Llevo-123");
  });

  await paso(page, "Y diligencia ubicación, celular y preguntas del perfil", async () => {
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.locator('select[name="department"]').selectOption("11");
    await page.locator('select[name="city"]').selectOption("11001");
    await page.getByRole("textbox", { name: "Dirección" }).click();
    await page.getByRole("textbox", { name: "Dirección" }).fill("Cll 1 2 3");
    await page.getByRole("textbox", { name: "Celular" }).click();
    await page.getByRole("textbox", { name: "Celular" }).fill(phone);
    await page.locator('select[name="question_1"]').selectOption("2");
    await page.locator('select[name="question_3"]').selectOption("1");
    await page.locator('select[name="question_4"]').selectOption("3");
    await page.locator('select[name="question_5"]').selectOption("7");
    await page.getByRole("textbox", { name: "Actividad" }).click();
    await page.getByRole("textbox", { name: "Actividad" }).fill("Lo que sea.");
  });

  await paso(page, "Y confirma la declaración", async () => {
    await page.getByRole("button", { name: "Continuar" }).click();
    await page.locator(".w-full.p-3.pl-3").selectOption("No");
    await page.getByRole("button", { name: "Confirmar" }).click();
  });

  await paso(page, "Y carga su documento", async () => {
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(docPath);
  });

  await paso(page, "Y acepta los Términos y Condiciones y la Política de Tratamiento de Datos", async () => {
    await page
      .locator("form")
      .getByText("Términos y Condiciones", { exact: true })
      .click();
    await page.getByRole("checkbox").first().check();
    const page1Promise = page.waitForEvent("popup");
    await page
      .getByText("Política de Tratamiento de Datos", { exact: true })
      .click();
    await page1Promise;
    await page.getByRole("checkbox").nth(1).check();
  });

  // Al finalizar se envía un OTP al correo del cliente (asunto "Codigo de verificación").
  // Se marca el punto de partida en la bandeja antes de pedirlo.
  let otp!: Awaited<ReturnType<typeof esperarOtp>>;
  await paso(page, "Y finaliza el registro y recibe el código de verificación", async () => {
    otp = await esperarOtp({ to: email, subject: "Codigo" });
    await page.getByRole("button", { name: "Finalizar" }).click();
    await expect(page.getByRole("textbox", { name: "Dígito 1" })).toBeVisible({
      timeout: 30000,
    });
  });

  await paso(page, "Entonces ingresa el código y la plataforma confirma la creación de la cuenta", async () => {
    await fillOtp(page, await otp.codigo());
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("button", { name: "Aceptar" })).toBeVisible({ timeout: 30000 });
  });

  await paso(page, "Y cierra el mensaje de confirmación", async () => {
    await page.getByRole("button", { name: "Aceptar" }).click();
  }, { captura: false });

  return { email, cedula, firstName, lastName };
}
