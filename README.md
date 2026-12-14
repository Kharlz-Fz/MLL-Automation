<div align="center">
  <img src="docs/media/simon.png" alt="Simon Logo" width="400"/>

  <h1>MeLoLlevo · Test Automation</h1>

  <p><strong>Suite de pruebas automatizadas E2E para la plataforma MeLoLlevo</strong></p>

  <p>
    <a href="#"><img src="https://img.shields.io/badge/Department-Simon-0052CC?style=for-the-badge" alt="Simon"></a>
    <a href="#"><img src="https://img.shields.io/badge/Project_Type-QA_Automation-FFD700?style=for-the-badge&logoColor=black" alt="QA Automation"></a>
    <a href="#"><img src="https://img.shields.io/badge/Status-Active-green?style=for-the-badge" alt="Status"></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Playwright-1.58-2EAD33?style=flat-square&logo=playwright&logoColor=white" alt="Playwright" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Node.js-LTS-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/CI-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white" alt="CI" />
  </p>

  <h4>
    <a href="#quick-start">Quick Start</a> •
    <a href="#estructura-del-proyecto">Estructura</a> •
    <a href="#ejecución-de-pruebas">Ejecución</a> •
    <a href="#reportes">Reportes</a> •
    <a href="#próximos-pasos">Próximos pasos</a>
  </h4>
</div>

---

> [!IMPORTANT]
> **Contexto Simon:** Este repositorio contiene pruebas sobre entornos internos de MeLoLlevo. Las credenciales y URLs de los ambientes están sujetas a las políticas de seguridad de la organización y **nunca** deben subirse al repositorio. El archivo `.env` y el estado de sesión (`playwright/.auth/`) están excluidos en `.gitignore`.

## Descripción General

Este repositorio contiene la suite de pruebas automatizadas de **MeLoLlevo**, una página de subastas de vehículos en línea. Valida los flujos de registro y aprobación de clientes, el registro de vehículos (individual y por lote) y la creación de subastas en línea (públicas y privadas). Su objetivo es detectar regresiones antes de cada despliegue y reducir el esfuerzo de pruebas manuales.

### Características Clave
* **Pruebas E2E con Playwright:** Se ejecutan en Chromium (Desktop Chrome).
* **Informe PDF para negocio:** Cada regresión genera un informe con resumen de indicadores, escenarios en Gherkin y capturas de evidencia de cada paso.
* **Verificación en dos pasos automatizada:** El código OTP de inicio de sesión y de registro se lee de la cuenta Gmail de pruebas por IMAP ([`tests/helpers/gmail-otp.ts`](tests/helpers/gmail-otp.ts)).
* **Configuración centralizada:** La URL del ambiente y los usuarios se leen del archivo `.env` a través de [`tests/helpers/env.ts`](tests/helpers/env.ts). Para cambiar de ambiente solo se edita ese archivo.
* **Ejecución bajo demanda en GitHub Actions:** Cualquier persona con acceso al repositorio puede lanzar la regresión y descargar el informe PDF sin clonar el proyecto.

### Cobertura actual
| ID | Historia de usuario | Escenario | Estado |
|----|---------------------|-----------|--------|
| MLL-001 | Registro de cliente | Registro de un nuevo cliente con verificación del correo (OTP) | ✅ Solo en local |
| MLL-002 | Aprobación de cliente | Aprobación del cliente registrado en las bandejas de verificador y comercial | ✅ Solo en local |
| MLL-003 | Registro de vehículos | Registro individual, categoría vehículo sin peritaje | ✅ |
| MLL-004 | Registro de vehículos | Registro individual, categoría litigio | ✅ |
| MLL-005 | Registro de vehículos | Registro individual, categoría insolvencia | ✅ |
| MLL-006 | Registro de vehículos | Registro por lote (CSV con 2 vehículos) | ✅ |
| MLL-007 | Creación de subastas | Subasta regular pública | ✅ |
| MLL-008 | Creación de subastas | Subasta de litigios pública | ✅ |
| MLL-009 | Creación de subastas | Subasta de solvencia pública | ✅ |
| MLL-010 | Creación de subastas | Subasta regular privada con condiciones especiales | ✅ |
| MLL-011 | Creación de subastas | Subasta de litigios privada con condiciones especiales | ✅ |
| MLL-012 | Creación de lotes | Lote de vehículos (3 vehículos disponibles) | ✅ |
| MLL-013 | Creación de subastas | Subasta de lotes con el lote creado en MLL-012 | ✅ |
| — | Registro de vehículos | Registro individual con peritaje: opcional, el flujo está cubierto en su mayoría por el registro sin peritaje | ➖ Fuera de la regresión |
| — | Garantía | Pago y devolución de garantía: por correcciones en esa sección no es posible probarla en el ambiente de desarrollo | ⏳ Flujo futuro |

La regresión está en [`tests/integration/basics.spec.ts`](tests/integration/basics.spec.ts).

> [!NOTE]
> MLL-001 y MLL-002 no se ejecutan en GitHub Actions (aparecen como **Omitido** en el informe). El correo de cada cliente nuevo sale del contador `data/client-counter.txt` (alias `+c<N>` de la cuenta Gmail): en local el contador avanza y lleva el control de los usuarios creados, mientras que en Actions siempre arrancaría del valor del repositorio y repetiría correos.

---

## Quick Start

### Prerrequisitos
* Node.js LTS
* npm
* Acceso a las URLs y credenciales de los ambientes de MeLoLlevo
* Contraseña de aplicación de la cuenta Gmail de pruebas (para leer los OTP)

### Instalación
1. **Clonar el repo:**
   ```bash
   git clone [url-del-repo]
   cd pruebas-mll
   ```
2. **Instalar dependencias:**
   ```bash
   npm ci
   ```
3. **Instalar el navegador de Playwright:**
   ```bash
   npx playwright install --with-deps chromium
   ```
4. **Configurar variables de entorno:** crea un archivo `.env` en la raíz del proyecto:
   ```env
   # Obligatoria: URL del ambiente contra el que corren las pruebas
   BASE_URL=https://[ambiente-de-melollevo]

   # Usuario administrador
   USER_EMAIL=
   USER_PASSWORD=

   # Usuario cliente (flujo de garantía, aún fuera de la regresión)
   CLIENT_EMAIL=
   CLIENT_PASSWORD=

   # Cuenta Gmail de pruebas: aquí llegan los OTP
   GMAIL_USER=cuentaqa@gmail.com
   GMAIL_PASSWORD=   # contraseña de APLICACIÓN de 16 letras, no la de la cuenta
   ```
5. **Ejecutar la regresión:**
   ```bash
   npm run regresion
   ```
   Al terminar, la consola muestra la ruta del informe PDF generado en `pdf-report/`.

> [!NOTE]
> `BASE_URL` es obligatoria: si falta, las pruebas fallan con el mensaje `Falta la variable de entorno BASE_URL en el archivo .env`. La contraseña de aplicación de Gmail se genera en https://myaccount.google.com/apppasswords.

---

## Estructura del Proyecto

```
├── .github/workflows/
│   └── playwright.yml        # Regresión bajo demanda en GitHub Actions + informe PDF como artefacto
├── data/                     # Archivos que consumen las pruebas: documentos PDF, imágenes,
│                             # CSV de vehículos y participantes, contador de correos de clientes
├── docs/media/               # Imágenes del README y logo del informe PDF
├── reporters/
│   ├── pdf-reporter.ts       # Genera el informe PDF al final de la regresión
│   └── reporte.config.ts     # Textos del informe: historias de usuario, observaciones, logo
├── tests/
│   ├── helpers/
│   │   ├── env.ts            # Carga y validación de variables del .env
│   │   ├── evidence.ts       # paso(): agrupa acciones en un paso Gherkin y captura la evidencia
│   │   ├── login.ts          # Inicio de sesión con OTP y "Recordar este dispositivo"
│   │   ├── gmail-otp.ts      # Lectura del código OTP en la cuenta Gmail de pruebas (IMAP)
│   │   ├── authState.ts      # Guarda/reutiliza la cookie del dispositivo recordado del administrador
│   │   ├── clientAccount.ts  # Correo de cada cliente nuevo (alias +c<N> de la cuenta Gmail, contador en data/client-counter.txt)
│   │   ├── vehicleData.ts    # Datos aleatorios de vehículos
│   │   ├── vehicleSelection.ts # Selección de vehículos en el panel "Aplicar selección" (subastas y lotes)
│   │   ├── login.spec.ts     # Diagnóstico: login completo con OTP por cada rol del .env
│   │   └── gmail.spec.ts     # Diagnóstico: conexión IMAP y últimos 5 correos de la bandeja
│   ├── integration/
│   │   └── basics.spec.ts    # Regresión: escenarios MLL-001 a MLL-013 (ID, historia, etiquetas)
│   └── jobs/
│       ├── register.ts, approbedUser.ts, newcar.ts, newAuctions.ts, newLots.ts, guarantee.ts
│       │                     # Pasos de cada flujo
│       ├── *.spec.ts         # Casos individuales de cada flujo (uso en desarrollo)
│       └── fix*.spec.ts      # Scripts de mantenimiento: actualizan fotos y documentos de vehículos ya registrados
├── pdf-report/               # Informes PDF generados (no se versiona)
├── playwright.config.ts      # Configuración de Playwright y reporters
├── tsconfig.json
└── package.json
```

> [!TIP]
> Guarda en `data/` solo archivos que consumen las pruebas. Las imágenes y recursos de documentación van en `docs/media/`.

---

## Ejecución de Pruebas

| Comando | Descripción |
|---------|-------------|
| `npm run regresion` | Ejecuta la regresión (`tests/integration`) y genera el informe PDF |
| `npm run typecheck` | Chequeo de tipos de TypeScript |
| `npx playwright test --ui` | Abre el modo UI interactivo |
| `npx playwright test --headed` | Ejecuta con el navegador visible |
| `npx playwright test -g "subastas"` | Ejecuta las pruebas cuyo nombre coincide |
| `npx playwright test --grep @regresion` | Ejecuta las pruebas con una etiqueta |
| `npx playwright test --debug` | Modo depuración con Playwright Inspector |
| `npx playwright test gmail` | Diagnóstico: comprueba la conexión con la cuenta Gmail de pruebas |
| `npx playwright test login.spec` | Diagnóstico: login completo con OTP de cada rol |
| `INFORME_PDF=1 npx playwright test ...` | Fuerza el informe PDF fuera de `npm run regresion` |
| `npx playwright codegen [BASE_URL]` | Graba interacciones y genera código |

> [!WARNING]
> El informe PDF solo se genera con `npm run regresion`; las ejecuciones con `npx playwright test ...` (un test, `--ui`, `--debug`, etc.) generan solo el reporte HTML. **No ejecutes `npx playwright test` sin ruta ni filtro:** además de la regresión corre `tests/jobs/`, que repite los mismos flujos e incluye los scripts de mantenimiento `fix*.spec.ts`, que modifican vehículos ya registrados.

### Configuración relevante (`playwright.config.ts`)
| Opción | Valor | Motivo |
|--------|-------|--------|
| `timeout` | 120 s | Flujos largos: subidas de archivo, navegaciones y espera del OTP por correo |
| `retries` | 0 | La regresión es secuencial; un reintento repetiría todo el grupo (otro cliente y más OTP) |
| `workers` / `fullyParallel` | 1 / `false` | Todos los flujos usan el mismo administrador: dos inicios de sesión simultáneos podrían leer el OTP equivocado. Aplica también a los casos individuales de `tests/jobs/` |
| `screenshot` | `only-on-failure` | La pantalla del fallo aparece en el informe PDF |
| `trace` | `retain-on-failure` | Se conserva la traza de los tests que fallan |
| `reporter` | `html` + `pdf-reporter` | Reporte interactivo para el equipo técnico e informe PDF para negocio (el PDF solo con `npm run regresion` o `INFORME_PDF=1`) |

> [!IMPORTANT]
> Los escenarios de `basics.spec.ts` dependen entre sí y corren con `test.describe.serial`: MLL-002 aprueba al cliente que registra MLL-001, y los flujos de administrador reutilizan la cookie del dispositivo recordado que deja el login anterior. Si un escenario falla, los siguientes no se ejecutan y el informe los marca como **Omitido**.

### Inicio de sesión y OTP
* El login escribe usuario y contraseña, lee el código de 6 dígitos de la cuenta Gmail de pruebas y marca **"Recordar este dispositivo"**.
* La cookie del dispositivo recordado se guarda en `playwright/.auth/admin.json` y los flujos de administrador de la regresión la usan para entrar sin OTP. La plataforma la cambia en cada login, así que se vuelve a guardar tras cada flujo.
* Los casos individuales de `tests/jobs/` siempre hacen el login completo con OTP.
* Pedir varios OTP seguidos puede bloquear el ingreso durante unos minutos.

### Ejecutar contra otro ambiente
Cambia `BASE_URL` en el archivo `.env` y vuelve a ejecutar la suite.

---

## Reportes

### Informe PDF (negocio)
Cada regresión (`npm run regresion`) genera `pdf-report/informe-ejecucion_AAAA-MM-DD_HH-mm.pdf` con:

1. **Encabezado:** ambiente, versión de la APP, dispositivo, fecha, duración, commit y quién ejecutó.
2. **Resumen de indicadores:** ejecutados, exitosos, fallidos y tasa de éxito.
3. **Tabla de escenarios:** ID, historia de usuario, etiquetas, duración y resultado.
4. **Escenarios Gherkin:** generados a partir de los nombres de los pasos.
5. **Evidencias:** captura de cada paso; si un escenario falla, el paso exacto, el motivo y la pantalla en ese momento.
6. **Observaciones y cierre:** alcance, riesgos, anexos, revisión y decisión.

Los textos fijos (historias de usuario con su *Como / Quiero / Para*, observaciones, logo, nombre de "Ejecutado por") se editan en [`reporters/reporte.config.ts`](reporters/reporte.config.ts). La versión de la APP y el release se pasan al ejecutar; "Ejecutado por" también se puede cambiar para una sola ejecución:

```bash
APP_VERSION=1.2.0 RELEASE="Sprint 5" npm run regresion
EJECUTADO_POR="Nombre Apellido" npm run regresion
```

### Reporte HTML (equipo técnico)
```bash
npx playwright show-report
```

Para analizar un fallo con el Trace Viewer:

```bash
npx playwright show-trace test-results/[carpeta-del-test]/trace.zip
```

---

## Ejecutar la regresión desde GitHub Actions

No hace falta clonar el repositorio para generar el informe:

1. Ir a la pestaña **Actions** del repositorio → **Regresión MeLoLlevo (informe PDF)**.
2. Clic en **Run workflow**. Opcionalmente, llenar *Versión de la APP* y *Release*.
3. Al terminar la ejecución, abrirla y descargar el PDF desde la sección **Artifacts** (`informe-regresion-<número>`).

| Detalle | Valor |
|---------|-------|
| Disparador | Manual (`workflow_dispatch`). No corre en push ni en PR porque crea vehículos y subastas reales en el ambiente |
| Alcance | MLL-003 a MLL-013. El registro y la aprobación de clientes (MLL-001 y MLL-002) solo corren en local |
| Ejecuciones simultáneas | No: si se lanza una mientras otra está en curso, la segunda espera |
| Artefactos | `informe-regresion-<n>` (PDF) y `playwright-report-<n>` (HTML), conservados **7 días** |
| Zona horaria | `America/Bogota`: hora del informe y de la programación de las subastas |
| Permisos | Lanzar: acceso de escritura. Descargar el PDF: acceso de lectura |

### Configuración del repositorio
En **Settings → Secrets and variables → Actions**:

| Tipo | Nombre | Uso |
|------|--------|-----|
| Secret | `BASE_URL` | **Obligatorio.** URL del ambiente de pruebas |
| Secret | `USER_EMAIL`, `USER_PASSWORD` | **Obligatorios.** Usuario administrador (vehículos y subastas) |
| Secret | `GMAIL_USER`, `GMAIL_PASSWORD` | **Obligatorios.** Cuenta Gmail de pruebas y su contraseña de aplicación: lectura del OTP del administrador |
| Variable | `AMBIENTE` | Opcional. Nombre del ambiente en el informe (p. ej. `DEV`). Necesario solo si `BASE_URL` no contiene el nombre del ambiente |

> [!NOTE]
> El ambiente DEV es accesible desde internet, así que la regresión corre en los runners de GitHub (`ubuntu-latest`). En el runner no existe `playwright/.auth/admin.json` y la aprobación (MLL-002) se omite: el primer flujo de administrador (MLL-003) hace el login completo con OTP y los siguientes reutilizan la cookie que deja.

---

## Convenciones

### Buenas prácticas
* Priorizar selectores accesibles: `getByRole`, `getByLabel`, `getByTestId`.
* Evitar esperas fijas (`waitForTimeout`); usar las aserciones con auto-espera de Playwright.
* Generar datos únicos (placas, cédulas, correos) para no chocar con registros de ejecuciones anteriores.
* Leer la configuración desde `tests/helpers/env.ts` y no escribir URLs ni credenciales en el código.
* Separar los pasos reutilizables (`[flujo].ts`) de los casos de prueba (`[flujo].spec.ts`).

### Pasos y evidencias (Gherkin)
Las acciones de cada flujo se agrupan con `paso()`. Su nombre se usa como línea del Gherkin y como pie de la captura en el informe:

```ts
await paso(page, "Dado que el administrador inicia sesión", async () => {
  await page.goto(BASE_URL);
  await login(page, ADMIN_EMAIL, ADMIN_PASSWORD);
});

// Cada carga de archivos va en su propio paso, para que su captura quede como evidencia
await paso(page, "Y carga la imagen de la subasta", async () => {
  await page.locator('input[type="file"][accept="image/*"]').setInputFiles(imagePath);
});

// Sin captura en pasos de transición (por ejemplo, al enviar)
await paso(page, "Y programa la subasta", async () => {
  await page.getByRole("button", { name: "Programar Subasta" }).click();
}, { captura: false });

// El "Entonces" comprueba el resultado con una aserción antes de la captura
await paso(page, "Entonces la subasta queda programada", async () => {
  await page.getByText("Procesando subasta...").waitFor({ state: "hidden", timeout: 25000 });
  await expect(page.getByRole("button", { name: "Aceptar" })).toBeVisible();
});
```

* Empezar cada nombre con **Dado** (contexto), **Cuando** (acción), **Entonces** (comprobación) o **Y** (continuación).
* Redactarlos en lenguaje de negocio: "Llena todos los datos requeridos del vehículo para la placa ABC123", no "Click en textbox".

### Nuevos escenarios en la regresión
Cada test de `basics.spec.ts` declara su ID y su historia de usuario, que aparecen en el informe:

```ts
test('Nombre del escenario', escenario('MLL-014', 'Historia de usuario'), async ({ page }) => { /* ... */ });
```

Si la historia es nueva, agrega su *Como / Quiero / Para* en [`reporters/reporte.config.ts`](reporters/reporte.config.ts).

### Flujo de contribución
1. Crear una rama desde `main`: `feature/[ticket]-descripcion`.
2. Agregar o actualizar las pruebas.
3. Verificar localmente con `npm run regresion` y revisar el informe PDF.
4. Abrir un Pull Request con el enlace al ticket y evidencias si aplica.

---

## Próximos pasos

* Validar el borrador del *Como / Quiero / Para* de cada historia de usuario en [`reporters/reporte.config.ts`](reporters/reporte.config.ts).
* Incorporar a la regresión el pago y la devolución de garantía cuando la sección esté disponible en el ambiente de desarrollo.

---

## Contacto

**Equipo QA – Simon** [Pregunta por el respectivo QA o Dev responsable]
