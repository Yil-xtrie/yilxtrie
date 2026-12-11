export function enhanceContactForm() {
  const form = document.querySelector<HTMLFormElement>('.contact-form');
  const status = form?.querySelector<HTMLElement>('.form-status');
  const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (!form || !status || !submit) return;
  if (new URLSearchParams(location.search).get('sent') === '1') status.textContent = 'Your message was sent.';
  let submissionId = crypto.randomUUID();
  form.addEventListener('input', () => { if (!submit.disabled) submissionId = crypto.randomUUID(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    submit.disabled = true;
    status.textContent = 'Sending…';
    const data = new URLSearchParams();
    for (const [key, value] of new FormData(form)) if (typeof value === 'string') data.append(key, value);
    data.set('submission-id', submissionId);
    try {
      const response = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: data });
      const result = await response.json() as { message: string };
      status.textContent = result.message;
      if (response.ok) {
        form.reset();
        submissionId = crypto.randomUUID();
      }
    } catch {
      status.textContent = 'Delivery could not be confirmed. Try again or email yilxtrie@gmail.com.';
    } finally {
      (window as Window & { turnstile?: { reset: () => void } }).turnstile?.reset();
      submit.disabled = false;
    }
  });
}
