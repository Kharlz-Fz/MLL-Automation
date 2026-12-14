import fs from "fs";
import path from "path";
import "./env"; // carga el .env de la raíz

/**
 * Correos de clientes nuevos con alias de Gmail: <GMAIL_USER>+c<N>@gmail.com
 * (p. ej. pruebasfzqa+c3@gmail.com). Todos llegan a la misma bandeja, así que
 * el OTP se puede leer con gmail-otp.ts.
 *
 * El último número usado se guarda en data/client-counter.txt. Se incrementa
 * ANTES de usarlo, de modo que un registro fallido nunca reutiliza el correo.
 * Si se registra un cliente a mano, actualizar el número en ese archivo.
 */
const counterPath = path.resolve(__dirname, "../../data/client-counter.txt");

export function nextClientEmail(): string {
  const gmailUser = process.env.GMAIL_USER?.trim();
  if (!gmailUser) throw new Error("Falta GMAIL_USER en el archivo .env");
  const [localPart, domain] = gmailUser.split("@");

  const last = fs.existsSync(counterPath)
    ? Number(fs.readFileSync(counterPath, "utf-8").trim()) || 0
    : 0;
  const next = last + 1;
  fs.writeFileSync(counterPath, `${next}\n`);

  return `${localPart}+c${next}@${domain}`;
}
