import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createMailer } from '../server/mail.js';

const env = { BREVO_API_KEY: 'test-key', MAIL_FROM: 'hello@example.com', NODE_ENV: 'production' };
const mail = { to: 'asha@example.com', subject: 'Hi', text: 'Hello' };

test('email is off in production without a key', () => assert.equal(createMailer({ NODE_ENV: 'production' }), null));

test('email is sent in the shape Brevo expects, and a refusal is an error', async () => {
  let sent;
  await createMailer(env, async (url, options) => { sent = { url, ...options }; return new Response('{}', { status: 201 }); })(mail);
  assert.equal(sent.url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(sent.headers['api-key'], 'test-key');
  assert.deepEqual(JSON.parse(sent.body), { sender: { name: 'Roz', email: 'hello@example.com' }, to: [{ email: mail.to }], subject: 'Hi', textContent: 'Hello' });
  await assert.rejects(createMailer(env, async () => new Response('bad key', { status: 401 }))(mail), /refused \(401\)/);
});
