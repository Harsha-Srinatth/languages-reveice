// Sends email through Brevo's web API. Without a key, development prints the email and production turns email off.
export function createMailer(env = process.env, request = fetch) {
  const { BREVO_API_KEY: key, MAIL_FROM: from, NODE_ENV } = env;
  if (!key || !from) {
    if (NODE_ENV === 'production') return null;
    return async ({ to, subject, text }) => console.log(`\nEmail to ${to}\n${subject}\n\n${text}\n`);
  }
  return async ({ to, subject, text }) => {
    const res = await request('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender: { name: 'Roz', email: from }, to: [{ email: to }], subject, textContent: text }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Email was refused (${res.status}): ${(await res.text()).slice(0, 200)}`);
  };
}
