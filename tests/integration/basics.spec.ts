import { test } from "@playwright/test";
import { registerNewClient, RegisteredClient } from "../jobs/register";
import { approbedNewClient } from "../jobs/approbedUser";
import { registerNewCar, registerNewMultiCar } from "../jobs/newcar";
import {
  registerNewAuction,
  registerNewLotAuction,
  // registerNewLitigationAuction
} from "../jobs/newAuctions";
import { payGuarantee, returnGuarantee } from "../jobs/guarantee";
import { registerNewLot } from "../jobs/newLots";
import {
  saveTrustedDeviceState,
  trustedDeviceState,
} from "../helpers/authState";

/**
 * Datos del escenario para el informe PDF:
 * - id: identificador que aparece en la tabla de escenarios (prefijo MLL).
 * - historia: agrupa el Gherkin; su Como/Quiero/Para se define en reporters/reporte.config.ts.
 * - tag: etiquetas (deben empezar por @). También sirven para filtrar: npx playwright test --grep @regresion
 */
const escenario = (
  id: string,
  historia: string,
  tags: string[] = ["@regresion", "@web"],
) => ({
  tag: tags,
  annotation: [
    { type: "id", description: id },
    { type: "historia", description: historia },
  ],
});

test.describe.serial("Flujos basicos, MeLoLlevo", () => {
  // Cliente registrado en este flujo; la aprobación lo busca por su cédula
  let client: RegisteredClient;
  // Lote de vehículos creado en MLL-013; la subasta de lotes (MLL-016) lo programa
  let lotName: string | undefined;

  // La creación de clientes solo corre en local: el correo de cada cliente sale del contador
  // data/client-counter.txt, que en GitHub Actions siempre arranca del valor del repositorio
  // (repetiría correos) y además así se lleva el control de los usuarios creados.
  const enGitHubActions = !!process.env.GITHUB_ACTIONS;
  const soloLocal =
    "Solo en local: la creación de clientes no se ejecuta en GitHub Actions";

  test(
    "Registro de nuevo cliente",
    escenario("MLL-001", "Registro de cliente"),
    async ({ page }) => {
      test.skip(enGitHubActions, soloLocal);
      client = await registerNewClient(page);
    },
  );

  // test.describe.serial('Garantia', () => {
  //   test('Pago de garantia', async ({ page }) => {
  //     await payGuarantee(page);
  //   });

  //   test('Descuento de garantia', async ({ page }) => {
  //     await returnGuarantee(page);
  //   });
  // });

  // Aqui empieza el flujo de administrador, desde aqui se almacena el storage.
  // La aprobación hace el login completo con OTP y "Recordar este dispositivo";
  // al terminar se guarda la cookie del dispositivo recordado.
  // En GitHub Actions se omite junto con el registro (aprueba al cliente creado en MLL-001);
  // entonces el primer flujo de administrador hace el OTP completo y guarda la cookie.
  test(
    "Aprobacion de usuarios (Verificador y comercial)",
    escenario("MLL-002", "Aprobación de cliente"),
    async ({ page }) => {
      test.skip(enGitHubActions, soloLocal);
      await approbedNewClient(page, client);
      await saveTrustedDeviceState(page);
    },
  );

  // Flujos de administrador: inician sesión con el dispositivo recordado, sin OTP.
  // Los flujos nuevos de administrador van dentro de este bloque.
  test.describe("Administrador (dispositivo recordado)", () => {
    // Si el estado no existe (p. ej. se corre un test suelto), el login hace el OTP completo
    test.use({ storageState: async ({}, use) => use(trustedDeviceState()) });

    // La plataforma cambia la cookie del dispositivo recordado en cada login
    // (la anterior deja de servir), así que se vuelve a guardar tras cada flujo.
    test.afterEach(async ({ page }) => {
      await saveTrustedDeviceState(page);
    });

    test(
      "Registro individual: categoría vehiculo sin peritaje",
      escenario("MLL-003", "Registro de vehículos"),
      async ({ page }) => {
        await registerNewCar(page, "1");
      },
    );

    test("Registro individual: categoría vehiculo con peritaje", async ({
      page,
    }) => {
      await registerNewCar(page, "1", "PERITOYA");
    });

    test(
      "Registro individual: categoría litigio",
      escenario("MLL-004", "Registro de vehículos"),
      async ({ page }) => {
        await registerNewCar(page, "2");
      },
    );

    test(
      "Registro individual: categoría insolvencia",
      escenario("MLL-005", "Registro de vehículos"),
      async ({ page }) => {
        await registerNewCar(page, "4");
      },
    );

    test(
      "Registro de nuevo lote de carros",
      escenario("MLL-006", "Registro de vehículos"),
      async ({ page }) => {
        test.setTimeout(120000); // Sube imágenes/documentos de varios vehículos: proceso pesado
        await registerNewMultiCar(page);
      },
    );

    test(
      "Creacion subastas: regulares",
      escenario("MLL-007", "Creación de subastas"),
      async ({ page }) => {
        await registerNewAuction(page, 1, 1);
      },
    );

    test(
      "Creacion subastas: litigios",
      escenario("MLL-008", "Creación de subastas"),
      async ({ page }) => {
        await registerNewAuction(page, 1, 2);
      },
    );

    test(
      "Creacion subastas: insolvencia",
      escenario("MLL-009", "Creación de subastas"),
      async ({ page }) => {
        await registerNewAuction(page, 1, 4);
      },
    );

    test(
      "Creacion subastas: regulares con condiciones especiales y privada",
      escenario("MLL-010", "Creación de subastas"),
      async ({ page }) => {
        await registerNewAuction(page, 4, 1);
      },
    );

    test(
      "Creacion subastas: litigios con condiciones especiales y privada",
      escenario("MLL-011", "Creación de subastas"),
      async ({ page }) => {
        await registerNewAuction(page, 4, 2);
      },
    );

    test(
      "Creacion subastas: insolvencia con condiciones especiales y privada",
      escenario("MLL-012", "Creación de subastas"),
      async ({ page }) => {
        await registerNewAuction(page, 4, 4);
      },
    );

    test(
      "Creacion lotes: vehiculos",
      escenario("MLL-013", "Creación de lotes"),
      async ({ page }) => {
        lotName = await registerNewLot(page, "1");
      },
    );

    test(
      "Creacion lotes: litigios",
      escenario("MLL-014", "Creación de lotes"),
      async ({ page }) => {
        await registerNewLot(page, "2");
      },
    );

    test(
      "Creacion lotes: insolvencia",
      escenario("MLL-015", "Creación de lotes"),
      async ({ page }) => {
        await registerNewLot(page, "4");
      },
    );

    test(
      "Creacion subastas: lotes",
      escenario("MLL-016", "Creación de subastas"),
      async ({ page }) => {
        await registerNewLotAuction(page, lotName);
      },
    );
  });
});
