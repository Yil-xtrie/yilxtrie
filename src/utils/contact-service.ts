export type ContactConfig = {
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_EXPECTED_HOST?: string;
  RESEND_API_KEY?: string;
  CONTACT_FROM?: string;
};
const verificationEndpoint = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const emailEndpoint = 'https://api.resend.com/emails';
const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const MAX_FORM_BYTES = 72_000;

export async function handleContact(request: Request, url: URL, config: ContactConfig, budgets: string[], fetcher = fetch) {
  const wantsJson = request.headers.get('Accept')?.includes('application/json');
  const reply = (status: number, message: string) => {
    if (wantsJson) return new Response(JSON.stringify({ message }), { status, headers: JSON_HEADERS });
    if (status === 200) return new Response(null, { status: 303, headers: { Location: '/contact?sent=1#contact-form' } });
    return new Response(message, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  };

  if (request.headers.get('Origin') !== url.origin) return reply(403, 'Please submit the form from the contact page.');
  if (!request.headers.get('Content-Type')?.startsWith('application/x-www-form-urlencoded')) {
    return reply(415, 'Please submit the form from the contact page.');
  }
  if (Number(request.headers.get('Content-Length')) > MAX_FORM_BYTES) return reply(413, 'The message is too long.');
  if (!config.TURNSTILE_SECRET_KEY || !config.RESEND_API_KEY || !config.CONTACT_FROM) {
    return reply(503, 'Email delivery is unavailable. Write to yilxtrie@gmail.com.');
  }

  const reader = request.body?.getReader();
  if (!reader) return reply(400, 'The form is empty.');
  let bytes = 0;
  let body = '';
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_FORM_BYTES) {
      await reader.cancel();
      return reply(413, 'The message is too long.');
    }
    body += decoder.decode(value, { stream: true });
  }
  const form = new URLSearchParams(body + decoder.decode());
  const get = (key: string) => form.get(key)?.trim() ?? '';
  const name = get('name');
  const email = get('email');
  const website = get('website');
  const budget = get('budget');
  const message = get('message');
  const token = get('cf-turnstile-response');
  const submissionId = get('submission-id');
  if (!name || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    website.length > 500 || (website && !URL.canParse(website)) || (website && !/^https?:\/\//i.test(website)) ||
    !budgets.includes(budget) || !message || message.length > 5000) {
    return reply(400, 'Check your name, email, website, budget, and message.');
  }
  if (!token || token.length > 2048) return reply(400, 'Complete the verification and try again.');

  try {
    const verification = await fetcher(verificationEndpoint, {
      method: 'POST', signal: AbortSignal.timeout(8000),
      body: new URLSearchParams({ secret: config.TURNSTILE_SECRET_KEY, response: token }),
    });
    if (!verification.ok) return reply(503, 'Verification is temporarily unavailable.');
    const result = await verification.json() as { success: boolean; action?: string; hostname?: string };
    if (!result.success || result.action !== 'contact' || result.hostname !== (config.TURNSTILE_EXPECTED_HOST || url.hostname)) {
      return reply(400, 'Verification expired or failed. Please try again.');
    }
    const headers = new Headers({ Authorization: 'Bearer ' + config.RESEND_API_KEY, 'Content-Type': 'application/json' });
    if (/^[0-9a-f-]{36}$/i.test(submissionId)) headers.set('Idempotency-Key', 'portfolio-contact/' + submissionId);
    const sent = await fetcher(emailEndpoint, {
      method: 'POST', headers, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ from: config.CONTACT_FROM, to: ['yilxtrie@gmail.com'], reply_to: email,
        subject: 'New Yil Xtrie portfolio inquiry',
        text: [name, email, website, budget, '', message].join('\n') }),
    });
    if (!sent.ok) return reply(502, 'Delivery failed. Try again or write to yilxtrie@gmail.com.');
    return reply(200, 'Your message was sent.');
  } catch {
    return reply(503, 'Delivery is temporarily unavailable. Write to yilxtrie@gmail.com.');
  }
}
