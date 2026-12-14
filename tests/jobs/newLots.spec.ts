import { test } from "@playwright/test";
import { registerNewLot } from "./newLots";

test("Creacion lotes: vehiculos", async ({ page }) => {
  await registerNewLot(page, "1");
});
