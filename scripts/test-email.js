// Sends one real email, to check the Brevo key and sender: npm run test:email -- you@example.com
import { createMailer } from '../server/mail.js';

const to = process.argv[2];
const fail = (message) => { console.error(message); process.exit(1); };
if (!to?.includes('@')) fail('Add the address to send to, like: npm run test:email -- you@example.com');
if (!process.env.BREVO_API_KEY || !process.env.MAIL_FROM) fail('Fill in BREVO_API_KEY and MAIL_FROM in .env first.');

try {
  await createMailer()({ to, subject: 'Roz email works', text: 'This is a test from Roz. "Forgot password" emails will arrive the same way.' });
  console.log('Brevo accepted the email. Check the inbox and the spam folder.');
} catch (err) {
  fail(`${err.message}\n\n401 means the key is wrong or Brevo blocked this IP address. 400 often means the sender is not verified.`);
}
