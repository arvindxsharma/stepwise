// Renders public/icon.svg to the PNG sizes the PWA manifest and iOS need, using Playwright's browser.
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const svg = await readFile(new URL('../public/icon.svg', import.meta.url), 'utf8');
const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });
const page = await browser.newPage();
for (const [size, name, pad] of [[192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [180, 'apple-touch-icon.png', 0]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:#17625B">${svg.replace('<svg', `<svg width="${size}" height="${size}" style="display:block;padding:${pad}px"`)}</body></html>`);
  await page.screenshot({ path: fileURLToPath(new URL(`../public/${name}`, import.meta.url)) });
}
await browser.close();
console.log('icons written');
