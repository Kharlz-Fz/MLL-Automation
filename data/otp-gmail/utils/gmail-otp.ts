import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

/**
 * Lee el OTP enviado a una dirección (p. ej. qa+comprador1@gmail.com)
 * desde la bandeja de la cuenta Gmail de pruebas, usando IMAP.
 *
 * Requiere en el .env:
 *   GMAIL_USER=tucuentaqa@gmail.com
 *   GMAIL_APP_PASSWORD=xxxxxxxxxxxxxxxx   (contraseña de aplicación, sin espacios)
 */

export interface OtpOptions {
  /** Momento en que pediste el OTP. Solo se aceptan correos posteriores. */
  since: Date;
  /** Tiempo máximo de espera (ms). Por defecto 60 s. */
  timeoutMs?: number;
  /** Cada cuánto reintentar (ms). Por defecto 3 s. */
  intervalMs?: number;
  /** Patrón del código. Por defecto 6 dígitos. Si tiene un grupo, se usa el grupo 1. */
  pattern?: RegExp;
  /** Filtro opcional por asunto (coincidencia parcial), p. ej. "código". */
  subject?: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getOtpFromGmail(to: string, opts: OtpOptions): Promise<string> {
  const { since, timeoutMs = 60_000, intervalMs = 3_000, pattern = /\b(\d{6})\b/, subject } = opts;

  // Margen de 30 s por diferencias de reloj entre tu máquina y Gmail.
  const desde = new Date(since.getTime() - 30_000);
  const limite = Date.now() + timeoutMs;

  while (Date.now() < limite) {
    const otp = await buscarOtp(to, desde, pattern, subject);
    if (otp) return otp;
    await sleep(intervalMs);
  }
  throw new Error(`No llegó un OTP a ${to} en ${timeoutMs / 1000} s`);
}

async function buscarOtp(
  to: string,
  desde: Date,
  pattern: RegExp,
  subject?: string,
): Promise<string | null> {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '');
  if (!user || !pass) throw new Error('Faltan GMAIL_USER o GMAIL_APP_PASSWORD en el .env');

  const client = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: { user, pass },
    logger: false,
  });

  await client.connect();
  const lock = await client.getMailboxLock('INBOX');
  try {
    // IMAP filtra "since" por día; el filtro exacto por hora se hace abajo.
    const query: Record<string, unknown> = { to, since: desde };
    if (subject) query.subject = subject;

    const uids = await client.search(query, { uid: true });
    if (!uids || uids.length === 0) return null;

    // Del más reciente al más antiguo.
    for (const uid of [...uids].sort((a, b) => b - a)) {
      const msg = await client.fetchOne(String(uid), { source: true, internalDate: true }, { uid: true });
      if (!msg || !msg.source) continue;

      const fecha = msg.internalDate ? new Date(msg.internalDate) : new Date(0);
      if (fecha < desde) break; // ya son correos viejos

      const parsed = await simpleParser(msg.source);
      const cuerpo = parsed.text || (typeof parsed.html === 'string' ? htmlATexto(parsed.html) : '');
      const match = cuerpo.match(pattern) || (parsed.subject ?? '').match(pattern);
      if (match) return match[1] ?? match[0];
    }
    return null;
  } finally {
    lock.release();
    await client.logout();
  }
}

function htmlATexto(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ');
}
