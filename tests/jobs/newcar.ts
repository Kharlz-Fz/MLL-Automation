import { faker } from "@faker-js/faker";
import { Page, expect } from "@playwright/test";
import fs from "fs";
import os from "os";
import path from "path";
import { login } from "../helpers/login";
import { BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } from "../helpers/env";
import { randomVehicle } from "../helpers/vehicleData";
import { paso } from "../helpers/evidence";

// Valor del select "Categoría Vehículo" → nombre que aparece en el informe
const CATEGORIAS: Record<string, string> = { "1": "vehículo", "2": "litigio", "4": "insolvencia" };


const docPath = path.resolve(__dirname, "../../data/Prueba2.pdf");

// Fotos de vehículos (Carro1 a Carro7); cada registro usa una al azar
const carImages = [
  "Carro1.png",
  "Carro2.png",
  "Carro3.png",
  "Carro4.png",
  "Carro5.png",
  "Carro6.png",
  "Carro7.png",
].map((img) => path.resolve(__dirname, "../../data/" + img));

const pickRandomImage = (images: string[]) => {
  const randomIndex = Math.floor(Math.random() * images.length);
  return images[randomIndex];
};

const peritajePath = path.resolve(__dirname, "../../data/peritoLUEGO.pdf");

// Abre el selector de archivos con el botón/texto indicado y carga el archivo
async function uploadWithFileChooser(page: Page, trigger: string, file: string) {
  const fileChooserPromise = page.waitForEvent("filechooser");
  await page.getByText(trigger).click();
  const fileChooser = await fileChooserPromise;
  await fileChooser.setFiles(file);
}

// Genera un CSV temporal a partir de la plantilla, con placas aleatorias en
// cada fila para evitar el error de "placa duplicada" en ejecuciones repetidas.
function buildCsvWithRandomPlates(): string {
  const templatePath = path.resolve(
    __dirname,
    "../../data/template_vehiculos.csv",
  );
  const [header, ...rows] = fs
    .readFileSync(templatePath, "utf-8")
    .split(/\r?\n/)
    .filter((line) => line.length > 0);

  const columns = header.replace(/^\uFEFF/, "").split(";");
  const placaIndex = columns.indexOf("placa");
  const randomizedRows = rows.map((row) => {
    const cells = row.split(";");
    cells[placaIndex] =
      faker.string.alpha({ casing: "upper", length: 3 }) +
      faker.string.numeric(3);
    return cells.join(";");
  });

  const outputPath = path.join(os.tmpdir(), `vehiculos_${Date.now()}.csv`);
  fs.writeFileSync(outputPath, [header, ...randomizedRows].join("\n"));
  return outputPath;
}

export async function registerNewMultiCar(page: any) {
  const csvPath = buildCsvWithRandomPlates();
  const totalVehicles = 2;

  await paso(page, "Dado que el administrador inicia sesión", async () => {
    await page.goto(BASE_URL);
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  });

  await paso(page, "Cuando abre el registro de vehículos por lote con ingreso manual", async () => {
    await page.getByRole("link", { name: "Navigate to Subastas" }).click();
    await page.getByRole("link", { name: "Navigate to Registrar vehí" }).click();
    await page
      .getByRole("link", { name: "Navigate to Registro de vehículos por lote" })
      .click();
    await page
      .getByRole("button", { name: "Manual Ingreso manual de vehí" })
      .click();
  });

  await paso(page, `Y carga el CSV con ${totalVehicles} vehículos`, async () => {
    // Se carga directo en el campo de archivo, sin depender del texto del recuadro
    // (la plataforma lo cambió de "archivo CSV" a "archivo Excel o CSV").
    await page.locator('input[type="file"]').setInputFiles(csvPath);
    await expect(page.getByRole("button", { name: "Procesar Datos Manuales" })).toBeEnabled();
  });

  await paso(page, "Y procesa los datos del CSV", async () => {
    await page.getByRole("button", { name: "Procesar Datos Manuales" }).click();
    await page.getByRole("button", { name: `Continuar (${totalVehicles}) →` }).click();
  });

  // Paso 3: revisión de cada vehículo del CSV. La gestión documental depende
  // de la categoría que trae el CSV:
  // - Vehículos: la plataforma valida que la placa del PDF de peritaje coincida
  //   con la del vehículo; con placas aleatorias ningún PDF coincide, así que va
  //   sin peritaje.
  // - Litigio / insolvencia: se cargan los documentos obligatorios.
  for (let i = 1; i <= totalVehicles; i++) {
    await expect(
      page.getByRole("heading", {
        name: `Paso 3 - Editar Vehículo ${i} de ${totalVehicles}`,
      }),
    ).toBeVisible();

    const peritaje = page.getByLabel("Compañía Peritaje");
    if (await peritaje.isVisible()) {
      await paso(page, `Y revisa el vehículo ${i} de ${totalVehicles} sin peritaje`, async () => {
        await peritaje.selectOption("SIN PERITAJE");
      });
    } else {
      await paso(page, `Y carga los documentos del vehículo ${i} de ${totalVehicles}`, async () => {
        await uploadWithFileChooser(
          page,
          "Arrastre archivos PDF o haga clic para seleccionar",
          docPath,
        );
      });
    }

    // En el último vehículo el botón para avanzar es "Revisar Todo"
    if (i < totalVehicles) {
      await paso(page, `Y avanza al vehículo ${i + 1} de ${totalVehicles}`, async () => {
        await page.getByRole("button", { name: "Siguiente" }).click();
      }, { captura: false });
    } else {
      await paso(page, `Y revisa el resumen de los ${totalVehicles} vehículos`, async () => {
        await page.getByRole("button", { name: "Revisar Todo" }).click();
      });
    }
  }

  await paso(page, `Y envía los ${totalVehicles} vehículos`, async () => {
    await page.getByRole("button", { name: `Enviar ${totalVehicles} Vehículos` }).click();
    await page.getByRole('button', { name: 'Sí, enviar' }).click();
  }, { captura: false });

  await paso(page, "Entonces la plataforma procesa el lote y confirma el registro", async () => {
    // Subir imágenes/documentos de varios vehículos es pesado del lado del
    // servidor; se espera a que el overlay de procesamiento termine en vez de
    // confiar solo en el timeout general del test.
    await page
      .getByText("Preparando procesamiento")
      .waitFor({ state: "hidden", timeout: 90000 });
    await expect(page.getByRole('button', { name: 'Aceptar' })).toBeVisible();
  });

  await paso(page, "Y cierra el mensaje de confirmación", async () => {
    await page.getByRole('button', { name: 'Aceptar' }).click();
  }, { captura: false });
}

// category: valor del select "Categoría Vehículo" ("1 para vehiculo", "2 para litigio" o "4 para insolvencia").
// peritaje: compañía de peritaje, solo aplica a la categoría vehiculo. Si es distinta
// de "SIN PERITAJE" se carga el PDF de peritaje.
export async function registerNewCar(
  page: Page,
  category: string = "1",
  peritaje: string = "SIN PERITAJE",
) {
  // Placa aleatoria AAA123 para evitar el error de "placa duplicada"
  const plateDigits = faker.string.numeric(3);
  const randomPlate =
    faker.string.alpha({ casing: "upper", length: 3 }) + plateDigits;

  // SOAT y RTM vigentes: un año a partir de hoy
  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);
  const validUntil = nextYear.toISOString().split("T")[0];

  const price = "10000000";
  const vehicle = randomVehicle();

  await paso(page, "Dado que el administrador inicia sesión", async () => {
    await page.goto(BASE_URL);
    await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
  });

  await paso(page, `Cuando abre el registro individual de vehículos en la categoría ${CATEGORIAS[category] ?? category}`, async () => {
    await page.getByRole("link", { name: "Navigate to Subastas" }).click();
    await page.getByRole("link", { name: "Navigate to Registrar vehí" }).click();
    await page
      .getByRole("link", { name: "Navigate to Registro de vehículo individual" })
      .click();
    await page.getByLabel("Categoría Vehículo*").selectOption(category);
  });

  await paso(page, `Y llena todos los datos requeridos del vehículo para la placa ${randomPlate}`, async () => {
    // Datos generales
    await page.getByLabel("Empresa*").selectOption("FINANZAUTO");
    await page
      .getByRole("textbox", { name: "Placa", exact: true })
      .fill(randomPlate);
    await page
      .getByRole("textbox", { name: "Dígito Placa" })
      .fill(plateDigits.slice(-1));
    await page.getByRole("textbox", { name: "Marca" }).fill(vehicle.brand);
    await page.getByRole("combobox", { name: "Clase" }).fill(vehicle.vehicleClass);
    await page.getByRole("textbox", { name: "Línea" }).fill(vehicle.line);
    await page.getByRole("textbox", { name: "Modelo" }).fill(vehicle.model);
    await page.getByRole("combobox", { name: "Servicio" }).fill(vehicle.service);
    await page.getByRole("textbox", { name: "Número de Chasis" }).fill("CH123");
    await page.getByRole("textbox", { name: "Número de Motor" }).fill("MOT123");
    await page.getByRole("textbox", { name: "Color Principal" }).fill(vehicle.color);
    await page
      .getByRole("combobox", { name: "Tipo de Carrocería" })
      .fill(vehicle.bodyType);
    await page
      .getByRole("combobox", { name: "Tipo de Combustible" })
      .fill(vehicle.fuelType);
    await page.getByRole("textbox", { name: "Cilindraje (cc)" }).fill(vehicle.displacement);
    await page.getByRole("textbox", { name: "Número de Puertas" }).fill("4");
    await page
      .getByRole("textbox", { name: "Capacidad de Pasajeros" })
      .fill("5");
    await page.getByRole("textbox", { name: "Serie" }).fill("S123");
    await page
      .getByRole("textbox", { name: "Departamento de Matrícula" })
      .fill("BOGOTA");
    await page
      .getByRole("textbox", { name: "Ciudad de Matrícula" })
      .fill("BOGOTA");
    await page.getByRole("textbox", { name: "VIN" }).fill("1");
    await page.getByRole("textbox", { name: "Vigencia SOAT" }).fill(validUntil);
    await page.getByRole("textbox", { name: "Vigencia RTM" }).fill(validUntil);

    // Estado y características
    if (category === "1") {
      await page.getByLabel("Compañía Peritaje*").selectOption(peritaje);
    }
    await page.getByLabel("Condición*").selectOption("USADO");
    await page.getByRole("radio", { name: "Sí" }).click();
    await page.getByRole("textbox", { name: "Kilometraje" }).fill("10000");
    await page.getByLabel("Tipo de Transmisión*").selectOption(vehicle.transmission);
    await page.getByLabel("Tipo de Tracción*").selectOption(vehicle.traction);
    await page.getByLabel("Dirección*").selectOption(vehicle.steering);

    // Calificaciones del peritaje
    for (const name of [
      "Latonería",
      "Tapicería",
      "Fugas de Fluidos",
      "Llantas",
    ]) {
      await page.getByRole("textbox", { name }).fill("80");
    }
    await page.getByRole("textbox", { name: "Chasis", exact: true }).fill("80");

    // Observaciones (textarea sin etiqueta accesible; selector tomado del codegen)
    await page.locator(".md\\:max-h-80").fill("Carro en pruebas");

    // Valores
    for (const name of [
      "Precio DataCarro",
      "Valor Recibido",
      "Valor mínimo de venta",
      "Valor Base Inicial",
      "Valor Comercial",
    ]) {
      await page.getByRole("textbox", { name }).fill(price);
    }
  });

  // Gestión documental: la categoría 1 usa peritaje (PDF solo si no es "SIN PERITAJE");
  // la 2 y la 4 piden documentos. Se carga después de llenar los datos.
  if (category !== "1") {
    await paso(page, "Y carga los documentos del vehículo", async () => {
      await uploadWithFileChooser(page, "Agregar documentos (PDF)", docPath);
    });
  } else if (peritaje !== "SIN PERITAJE") {
    await paso(page, `Y carga el PDF de peritaje de ${peritaje}`, async () => {
      await uploadWithFileChooser(page, "Seleccionar PDF", peritajePath);
    });
  }

  const imagePath = pickRandomImage(carImages);
  await paso(page, `Y carga la imagen del vehículo (${path.basename(imagePath)})`, async () => {
    // El botón abre el selector de archivos del sistema
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Selecciona archivos" }).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(imagePath);
  });

  // El registro termina con el modal de éxito
  const goToList = page.getByRole("button", { name: "Ir al listado" });
  await paso(page, "Entonces el vehículo queda registrado", async () => {
    await page
      .getByRole("button", { name: "Registrar vehículo", exact: true })
      .click();
    await expect(goToList).toBeVisible({ timeout: 60000 });
  });

  await paso(page, "Y vuelve al listado de vehículos", async () => {
    await goToList.click();
  });
}