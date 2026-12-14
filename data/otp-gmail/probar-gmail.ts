/**
 * Prueba rápida de conexión: muestra los últimos 5 correos de la bandeja.
 * Ejecuta:  npx tsx probar-gmail.ts
 */
import 'dotenv/config';
import { ImapFlow } from 'imapflow';

const client = new ImapFlow({
  host: 'imap.gmail.com',
  port: 993,
  secure: true,
  auth: {
    user: process.env.GMAIL_USER!,
    pass: process.env.GMAIL_APP_PASSWORD!.replace(/\s/g, ''),
  },
  logger: false,
});

await client.connect();
const lock = await client.getMailboxLock('INBOX');
try {
  const total = client.mailbox ? client.mailbox.exists : 0;
  console.log(`Conectado. Correos en INBOX: ${total}`);
  if (total > 0) {
    const desde = Math.max(1, total - 4);
    for await (const msg of client.fetch(`${desde}:*`, { envelope: true })) {
      const para = msg.envelope?.to?.map((t) => t.address).join(', ');
      console.log(`- ${msg.envelope?.date ? new Date(msg.envelope.date).toISOString() : "?"} | para: ${para} | ${msg.envelope?.subject}`);
    }
  }
} finally {
  lock.release();
  await client.logout();
}
