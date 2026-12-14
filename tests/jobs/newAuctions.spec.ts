import { test } from "@playwright/test";
import {
  registerNewAuction,
  registerNewLotAuction,
} from "./newAuctions";

test("Creacion subastas: vehiculos regulares", async ({ page }) => {
  await registerNewAuction(page, 1, 1);
});

test("Creacion subastas: litigios", async ({ page }) => {
  await registerNewAuction(page, 1, 2);
});

test("Creacion subastas: solvencia", async ({ page }) => {
  await registerNewAuction(page, 1, 4);
});

test("Creacion subastas: regulares con condiciones especiales y privada", async ({
  page,
}) => {
  await registerNewAuction(page, 4, 1);
});

test("Creacion subastas: litigios con condiciones especiales y privada", async ({
  page,
}) => {
  await registerNewAuction(page, 4, 2);
});

// Suelto, sin lote indicado: programa el primer lote disponible
test("Creacion subastas: lotes", async ({ page }) => {
  await registerNewLotAuction(page);
});
