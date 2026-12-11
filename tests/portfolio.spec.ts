import { expect, test } from '@playwright/test';
import capture from '../src/data/framer.json' with { type: 'json' };

test('homepage navigation, process, and FAQ are usable', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mahilan Manuel D');
  await expect(page.locator('.hero-tile')).toHaveCount(4);
  if (isMobile) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await page.getByRole('button', { name: 'Close menu' }).press('Escape');
    await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden();
  }
  const previous = page.getByRole('button', { name: 'Previous' });
  await expect(previous).toBeDisabled();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(previous).toBeEnabled();
  await page.locator('summary').nth(1).click();
  await expect(page.locator('details[open]')).toHaveCount(2);
  await expect(page.locator('a[href="mailto:yilxtrie@gmail.com"]').first()).toBeVisible();
});

test('sitemap and every project detail keep the original route', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  for (const path of capture.routes) expect(xml).toContain('<loc>https://yilxtrie.com' + path + '</loc>');
  for (let i = 0; i < capture.projects.length; i += 6) {
    await Promise.all(capture.projects.slice(i, i + 6).map(async project => {
      const response = await request.get('/projects/' + project.slug);
      expect(response.status(), project.slug).toBe(200);
      const body = await response.text();
      expect(body).toContain('id="project-detailed"');
      expect(body).toContain('class="detail-cover"');
      expect(body).toMatch(/class="detail-cover"[^>]*>[\s\S]*?<img\b/);
      expect(body).toContain('id="projects"');
    }));
  }
});

test('project media, not-found status, and contact options', async ({ page, request }) => {
  await page.goto('/projects');
  await expect(page.locator('.project-tile')).toHaveCount(24);
  await expect(page.locator('.project-tile:visible')).toHaveCount(4);
  await page.getByRole('button', { name: 'Load More' }).click();
  await expect(page.locator('.project-tile:visible')).toHaveCount(8);
  await page.locator('.project-tile').first().click();
  await expect(page).toHaveURL(/#project-detailed$/);
  const image = page.locator('.detail-cover img');
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const response = await page.goto('/projects/portfolio-missing-test');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('link', { name: /Go to homepage/ })).toBeVisible();
  expect((await request.get('/portfolio-missing-test')).status()).toBe(404);
  await page.goto('/contact');
  await expect(page.getByLabel('Budget').locator('option')).toHaveCount(6);
  await expect(page.getByRole('link', { name: 'yilxtrie@gmail.com' }).first()).toHaveAttribute('href', 'mailto:yilxtrie@gmail.com');
  const denied = await request.post('/api/contact', { form: { name: 'Test' }, headers: { Accept: 'application/json', Origin: 'https://unrelated.example' } });
  expect(denied.status()).toBe(403);
});

test('reduced motion uses static stacks and tool icons', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.comparison').first()).toHaveCSS('position', 'static');
  await expect(page.locator('.toolstrip-track')).toHaveCSS('animation-name', 'none');
});
