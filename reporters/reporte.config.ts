/**
 * Textos y datos del informe PDF que no salen de la ejecución.
 * Edita este archivo para ajustar el informe sin tocar el reporter.
 */

export const reporteConfig = {
  titulo: "Reporte de Ejecución de Pruebas Automatizadas",
  proyecto: "MeLoLlevo",
  logo: "docs/media/simon.png",

  // Se pueden pasar al ejecutar: APP_VERSION=1.4.0 RELEASE="Sprint 12" npm run regresion
  versionApp: process.env.APP_VERSION ?? "N/D",
  release: process.env.RELEASE ?? "N/D",

  // "Ejecutado por" del informe. Se puede cambiar al ejecutar: EJECUTADO_POR="Nombre" npm run regresion
  // Si queda vacío, se usa quien lanzó el workflow (GitHub Actions) o el usuario del equipo (local).
  ejecutadoPor: process.env.EJECUTADO_POR || "Equipo QA – Simon",

  /**
   * Encabezado "Feature" del Gherkin para cada historia de usuario.
   * La clave debe coincidir con la anotación "historia" de cada test en basics.spec.ts.
   */
  historias: {
    // BORRADOR: Como / Quiero / Para redactados a partir de los flujos automatizados; pendientes de validar.
    "Registro de cliente": {
      como: "persona interesada en participar en las subastas de vehículos en línea de MeLoLlevo",
      quiero: "registrarme con mis datos y mi documento y verificar mi correo",
      para: "crear mi cuenta como oferente",
    },
    "Aprobación de cliente": {
      como: "administrador de MeLoLlevo (verificador y comercial)",
      quiero: "revisar y aprobar los nuevos registros con su soporte",
      para: "habilitar a los clientes para participar en las subastas",
    },
    "Registro de vehículos": {
      como: "administrador de MeLoLlevo",
      quiero: "registrar vehículos de forma individual o por lote, en las categorías vehículo, litigio e insolvencia, con sus datos, documentos e imágenes",
      para: "tenerlos disponibles para subastar",
    },
    "Creación de subastas": {
      como: "administrador de MeLoLlevo",
      quiero: "crear y programar subastas públicas o privadas con sus vehículos, fechas y condiciones",
      para: "ofrecer los vehículos a los oferentes en línea",
    },
    "Creación de lotes": {
      como: "administrador de MeLoLlevo",
      quiero: "crear lotes con un nombre, una categoría y los vehículos disponibles",
      para: "agrupar vehículos y subastarlos como lote",
    },
  } as Record<string, { como: string; quiero: string; para: string }>,

  // Sección 6. Observaciones y cierre
  observaciones: {
    fueraDeAlcance:
      "Garantía (pago y devolución): flujo futuro; por correcciones en esa sección no es posible probarla en el ambiente de desarrollo. " +
      "Registro individual de vehículo con peritaje: opcional, ya que el flujo está cubierto en su mayoría por el registro sin peritaje. " +
      "Registro y aprobación de clientes (MLL-001 y MLL-002): solo se ejecutan en local; en GitHub Actions aparecen como omitidos.",
    riesgos:
      "El inicio de sesión depende de la restricción del OTP: el código debe llegar a la cuenta Gmail de pruebas " +
      "y varios OTP seguidos pueden bloquear el ingreso unos minutos.",
    anexos: "Reporte HTML de Playwright (playwright-report/), trazas de los fallos (test-results/) y este PDF.",
    revisadoPor: "Pendiente",
    decision: "Pendiente de revisión",
  },
};
