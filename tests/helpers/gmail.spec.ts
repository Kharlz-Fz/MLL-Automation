import { test, expect } from "@playwright/test";
import { crearClienteGmail } from "./gmail-otp";

/**
 * Verifica la conexión IMAP con la cuenta Gmail de pruebas y lista los últimos 5 correos.
 * Ejecuta:  npx playwright test gmail
 */
test("Conexión con la cuenta Gmail de pruebas", async () => {
  test.skip(!process.env.GMAIL_USER, "GMAIL_USER no está definido");

  const client = crearClienteGmail();
  await client.connect();
  const lock = await client.getMailboxLock("INBOX");
  try {
    const total = client.mailbox ? client.mailbox.exists : 0;
    console.log(`Conectado. Correos en INBOX: ${total}`);
    if (total > 0) {
      for await (const msg of client.fetch(`${Math.max(1, total - 4)}:*`, { envelope: true })) {
        const para = msg.envelope?.to?.map((t) => t.address).join(", ");
        console.log(`- ${msg.envelope?.date ? new Date(msg.envelope.date).toISOString() : ""} | para: ${para} | ${msg.envelope?.subject}`);
      }
    }
    expect(total).toBeGreaterThanOrEqual(0);
  } finally {
    lock.release();
    await client.logout();
  }
});
