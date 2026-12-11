import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleContact } from '../src/utils/contact-service.ts';

const url = new URL('https://yilxtrie.com/api/contact');
const config = { TURNSTILE_SECRET_KEY: 'test', RESEND_API_KEY: 'test', CONTACT_FROM: 'portfolio@example.test' };
const budget = '$2,000 - $5,000';
const makeRequest = (fields = {}) => new Request(url, {
  method: 'POST',
  headers: { Accept: 'application/json', Origin: url.origin },
  body: new URLSearchParams({ name: 'Test Sender', email: 'sender@example.test', budget, message: 'Test inquiry',
    'cf-turnstile-response': 'test-token', 'submission-id': '9a8b7c6d-1111-4444-8888-123456789abc', ...fields }),
});
const verified = () => Response.json({ success: true, hostname: url.hostname, action: 'contact' });

test('mail is delivered with the original sender as reply-to', async () => {
  const requests = [];
  const send = async (target, options) => {
    requests.push([target, options]);
    return requests.length === 1 ? verified() : Response.json({ id: 'accepted' });
  };
  const response = await handleContact(makeRequest(), url, config, [budget], send);
  assert.equal(response.status, 200);
  assert.equal(requests.length, 2);
  assert.equal(requests[1][1].headers.get('Idempotency-Key'), 'portfolio-contact/9a8b7c6d-1111-4444-8888-123456789abc');
  const mail = JSON.parse(requests[1][1].body);
  assert.equal(mail.reply_to, 'sender@example.test');
  assert.deepEqual(mail.to, ['yilxtrie@gmail.com']);
});

test('a different Turnstile hostname stops delivery', async () => {
  let calls = 0;
  const response = await handleContact(makeRequest(), url, config, [budget], async () => {
    calls++;
    return Response.json({ success: true, hostname: 'unrelated.example', action: 'contact' });
  });
  assert.equal(response.status, 400);
  assert.equal(calls, 1);
});

test('Resend errors are surfaced as unsuccessful delivery', async () => {
  const response = await handleContact(makeRequest(), url, config, [budget], async target =>
    target.includes('siteverify') ? verified() : new Response(null, { status: 503 }));
  assert.equal(response.status, 502);
  assert.match((await response.json()).message, /Delivery failed/);
});

test('invalid input and missing configuration fail before provider calls', async () => {
  const fail = () => assert.fail('Provider should not be called.');
  const invalid = await handleContact(makeRequest({ email: 'invalid' }), url, config, [budget], fail);
  const unavailable = await handleContact(makeRequest(), url, {}, [budget], fail);
  assert.equal(invalid.status, 400);
  assert.equal(unavailable.status, 503);
});
