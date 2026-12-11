import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const destination = '.migration/screenshots';
const sites = [
  { name: 'framer', url: 'https://yilxtrie.com' },
  { name: 'astro', url: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:4321' },
];
const sizes = [
  { name: 'desktop', width: 1440, height: 960 },
  { name: 'tablet', width: 880, height: 900 },
  { name: 'phone', width: 390, height: 844 },
];
const paths = [
  ['home', '/'], ['projects', '/projects'],
  ['project-detail', '/projects/texsonics-web-design-and-brand-identity'],
  ['contact', '/contact'], ['404', '/migration-404-check'],
];
const sections = ['about-me', 'process', 'services', 'projects', 'benefits-1', 'faq-section', 'contact'];
await mkdir(destination, { recursive: true });
const browser = await chromium.launch();
try {
  for (const site of sites) {
    for (const { name, width, height } of sizes) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      try {
        for (const [label, path] of paths) {
          const response = await page.goto(site.url + path, { waitUntil: 'load', timeout: 35000 });
          const expected = label === '404' ? 404 : 200;
          if (response?.status() !== expected) throw new Error(site.name + ' ' + path + ': HTTP ' + response?.status());
          // Framer starts several reveals after load, including the homepage entrance.
          if (site.name === 'framer') await page.waitForTimeout(2000);
          await page.screenshot({ path: `${destination}/${site.name}-${name}-${label}.png`, timeout: 15000 });
          if (label !== 'home') continue;
          for (const id of sections) {
            const element = page.locator(`[id="${id}"]:visible`).first();
            if (!await element.count()) continue;
            await element.evaluate(node => node.scrollIntoView({ block: 'start' }));
            await page.waitForTimeout(600);
            await page.screenshot({ path: `${destination}/${site.name}-${name}-home-${id}.png`, timeout: 15000 });
          }
        }
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
