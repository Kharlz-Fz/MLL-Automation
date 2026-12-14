import { test } from "@playwright/test";
import { registerNewClient } from "./register";

test("Registro de nuevo cliente", async ({ page }) => {
  await registerNewClient(page);
});
