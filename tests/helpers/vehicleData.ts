import { faker } from "@faker-js/faker";

// Datos aleatorios para el registro de vehículos

// Marcas con líneas que sí les corresponden
const BRANDS_AND_LINES: Record<string, string[]> = {
  RENAULT: ["LOGAN", "SANDERO", "DUSTER", "KWID", "STEPWAY"],
  CHEVROLET: ["SPARK", "ONIX", "TRACKER", "SAIL", "CAPTIVA"],
  MAZDA: ["MAZDA 2", "MAZDA 3", "CX-3", "CX-5", "CX-30"],
  KIA: ["PICANTO", "RIO", "SPORTAGE", "SOLUTO", "SORENTO"],
  TOYOTA: ["COROLLA", "YARIS", "HILUX", "FORTUNER", "RAV4"],
  NISSAN: ["MARCH", "VERSA", "SENTRA", "KICKS", "FRONTIER"],
  HYUNDAI: ["I10", "ACCENT", "TUCSON", "CRETA", "SANTA FE"],
  VOLKSWAGEN: ["GOL", "POLO", "VIRTUS", "T-CROSS", "AMAROK"],
  SUZUKI: ["SWIFT", "VITARA", "JIMNY", "S-PRESSO"],
  FORD: ["FIESTA", "ESCAPE", "EXPLORER", "RANGER"],
};
const COLORS = ["BLANCO", "NEGRO", "GRIS", "ROJO", "AZUL", "PLATA"];
const DISPLACEMENTS = ["1000", "1200", "1400", "1600", "2000", "2500"];

// Opciones de las listas del formulario (tomadas de la plataforma)
const CLASSES = ["AUTOMOVIL", "CAMIONETA", "CAMPERO", "MOTOCICLETA", "CAMION", "MICROBUS", "BUS"];
const SERVICES = ["PARTICULAR", "PÚBLICO", "OFICIAL", "DIPLOMÁTICO"];
const BODY_TYPES = ["SEDAN", "HATCHBACK", "CAMIONETA", "SUV", "PICK UP", "VAN", "COUPE", "STATION WAGON"];
const FUEL_TYPES = ["GASOLINA", "DIESEL", "GAS NATURAL", "GAS", "ELECTRICO", "HIBRIDO"];
const TRANSMISSIONS = ["MANUAL", "AUTOMATICA", "CVT", "DOBLE EMBRIAGUE", "SEMI AUTOMATICA", "HIBRIDA"];
const TRACTIONS = ["4x2", "FWD", "RWD", "4WD", "4x4"];
const STEERINGS = ["ASISTIDA", "ELÉCTRICA", "HIDRÁULICA", "MECÁNICA"];

export function randomVehicle() {
  const pick = faker.helpers.arrayElement;
  const brand = pick(Object.keys(BRANDS_AND_LINES));
  return {
    brand,
    line: pick(BRANDS_AND_LINES[brand]),
    model: String(faker.number.int({ min: 2005, max: new Date().getFullYear() })),
    color: pick(COLORS),
    displacement: pick(DISPLACEMENTS),
    vehicleClass: pick(CLASSES),
    service: pick(SERVICES),
    bodyType: pick(BODY_TYPES),
    fuelType: pick(FUEL_TYPES),
    transmission: pick(TRANSMISSIONS),
    traction: pick(TRACTIONS),
    steering: pick(STEERINGS),
  };
}
