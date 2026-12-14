import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import "./env"; // carga el .env de la raíz

/**
 * Lee el código OTP (6 dígitos) que la plataforma envía a la cuenta Gmail de pruebas, vía IMAP.
 *
 * Variables del .env:
 *   GMAIL_USER=cuentaqa@gmail.com
 *   GMAIL_PASSWORD=abcdefghijklmnop   (contraseña de APLICACIÓN de 16 letras, no la de la cuenta)
 *
 * Uso (dos pasos, para no confundir el código con correos anteriores):
 *   const otp = await esperarOtp({ to: "cuentaqa+admin@gmail.com" }); // ANTES de pedir el código
 *   await page.click(...);                                            // pide el código
 *   const codigo = await otp.codigo();                                // espera el correo
 *
 * esperarOtp() anota el UID que tendrá el próximo correo de la bandeja; solo se aceptan
 * correos que lleguen después. No depende del reloj ni de marcar correos como leídos.
 */

export interface OtpOptions {
  /** Filtra por destinatario (útil con alias tipo cuentaqa+admin@gmail.com). */
  to?: string;
  /** Filtra por remitente, p. ej. "comunicaciones@melollevo.com.co". */
  from?: string;
  /** Filtro por asunto. Gmail busca palabras COMPLETAS: "inicio" sirve, "sesi" no. */
  subject?: string;
  /** Patrón del código. Si tiene un grupo, se usa el grupo 1. Por defecto 6 dígitos. */
  pattern?: RegExp;
  /** Tiempo máximo de espera (ms). Por defecto 60 s. */
  timeoutMs?: number;
  /** Cada cuánto revisar la bandeja (ms). Por defecto 3 s. */
  intervalMs?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function credenciales() {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_PASSWORD?.replace(/\s/g, "");
  if (!user || !pass)
    throw new Error("Faltan GMAIL_USER o GMAIL_PASSWORD en el archivo .env");
  if (!/@(gmail|googlemail)\.com$/i.test(user)) {
    throw new Error(
      `GMAIL_USER debe terminar en @gmail.com (dominio actual: @${user.split("@")[1]})`,
    );
  }
  if (!/^[a-z]{16}$/.test(pass)) {
    throw new Error(
      "GMAIL_PASSWORD no parece una contraseña de aplicación (deben ser 16 letras minúsculas). " +
        "Genérala en https://myaccount.google.com/apppasswords",
    );
  }
  return { user, pass };
}

export function crearClienteGmail() {
  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: credenciales(),
    logger: false,
    // Sin estos límites, una conexión que Gmail deja sin responder cuelga el test hasta su timeout
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 30_000,
  });
  // Los errores de red llegan también como evento; sin este manejador tumbarían el proceso
  client.on("error", () => {});
  return client;
}

/** Tiempo máximo de cada operación con Gmail; si se excede, se cierra la conexión y se reintenta. */
const LIMITE_OPERACION_MS = 20_000;

/** Espera una operación IMAP; si Gmail no responde a tiempo, cierra la conexión y falla. */
async function conLimite<T>(client: ImapFlow, operacion: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const limite = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      client.close();
      reject(new Error(`Gmail no respondió en ${LIMITE_OPERACION_MS / 1000} s`));
    }, LIMITE_OPERACION_MS);
  });
  try {
    return await Promise.race([operacion, limite]);
  } finally {
    clearTimeout(timer);
  }
}

/** Abre una conexión con el INBOX seleccionado. */
async function abrirBandeja(): Promise<ImapFlow> {
  const client = crearClienteGmail();
  await conLimite(client, client.connect());
  await conLimite(client, client.mailboxOpen("INBOX"));
  return client;
}

/** UID que tendrá el próximo correo que llegue al INBOX (reintenta si Gmail no responde). */
async function siguienteUid(): Promise<number> {
  let ultimoError: unknown;
  for (let intento = 1; intento <= 3; intento++) {
    let client: ImapFlow | undefined;
    try {
      client = await abrirBandeja();
      const uidNext = client.mailbox ? client.mailbox.uidNext : 0;
      if (!uidNext) throw new Error("Gmail no devolvió el UIDNEXT del INBOX");
      return uidNext;
    } catch (e) {
      ultimoError = e;
    } finally {
      await client?.logout().catch(() => {});
    }
  }
  throw new Error(`No se pudo consultar la bandeja de Gmail: ${(ultimoError as Error)?.message}`);
}

/** Llamar ANTES de solicitar el código. Devuelve un objeto para esperarlo después. */
export async function esperarOtp(opts: OtpOptions = {}) {
  const desdeUid = await siguienteUid();
  return {
    codigo: () => leerOtp(desdeUid, opts),
  };
}

/**
 * Revisa la bandeja cada intervalMs con UNA sola conexión abierta. Gmail frena las conexiones
 * nuevas si se abren muchas seguidas (una llegó a tardar 48 s), así que solo se reconecta si
 * la conexión se cae o una operación no responde a tiempo.
 */
async function leerOtp(desdeUid: number, opts: OtpOptions): Promise<string> {
  const { timeoutMs = 60_000, intervalMs = 3_000 } = opts;
  const limite = Date.now() + timeoutMs;
  let client: ImapFlow | undefined;
  let ultimoError: unknown;

  try {
    while (Date.now() < limite) {
      try {
        if (!client || !client.usable) client = await abrirBandeja();
        // NOOP hace que Gmail informe los correos que llegaron desde la última consulta
        await conLimite(client, client.noop());
        const otp = await conLimite(client, buscarOtp(client, desdeUid, opts));
        if (otp) return otp;
      } catch (e) {
        ultimoError = e;
        client?.close();
        client = undefined;
      }
      await sleep(intervalMs);
    }
  } finally {
    await client?.logout().catch(() => {});
  }

  const detalle = ultimoError ? ` (último error con Gmail: ${(ultimoError as Error).message})` : "";
  throw new Error(`No llegó un OTP a ${opts.to ?? "la cuenta Gmail"} en ${timeoutMs / 1000} s${detalle}`);
}

/** Busca, en el INBOX ya abierto, el código en los correos que llegaron desde desdeUid. */
async function buscarOtp(client: ImapFlow, desdeUid: number, opts: OtpOptions): Promise<string | null> {
  const { to, from, subject, pattern = /\b(\d{6})\b/ } = opts;
  const query: Record<string, unknown> = { uid: `${desdeUid}:*` };
  if (to) query.to = to;
  if (from) query.from = from;
  if (subject) query.subject = subject;

  const uids = await client.search(query, { uid: true });
  // Ojo: en IMAP "N:*" devuelve el último correo aunque sea menor que N; por eso se filtra aquí
  const nuevos = (uids || []).filter((u) => u >= desdeUid).sort((a, b) => b - a);

  // Del más reciente al más antiguo
  for (const uid of nuevos) {
    const msg = await client.fetchOne(String(uid), { source: true }, { uid: true });
    if (!msg || !msg.source) continue;

    const parsed = await simpleParser(msg.source);
    const cuerpo = parsed.text || (typeof parsed.html === "string" ? htmlATexto(parsed.html) : "");
    const match = (parsed.subject ?? "").match(pattern) || cuerpo.match(pattern);
    if (match) return match[1] ?? match[0];
  }
  return null;
}

function htmlATexto(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");
}
