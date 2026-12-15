import { test, type Page } from '@playwright/test';

// Regenerates the README screenshots: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
test.skip(!process.env.SCREENSHOTS, 'Only runs when SCREENSHOTS=1');

const out = (name: string) => `docs/screenshots/${name}.png`;

async function setClient(page: Page, patch: Record<string, unknown>) {
  await page.evaluate(async (p) => {
    const open = indexedDB.open('stepwise');
    await new Promise<void>((resolve) => {
      open.onsuccess = () => {
        const tx = open.result.transaction(['clients', 'meta'], 'readwrite');
        const meta = tx.objectStore('meta').get('activeClientId');
        meta.onsuccess = () => {
          const store = tx.objectStore('clients');
          const get = store.get(meta.result.value);
          get.onsuccess = () => store.put({ ...get.result, settings: { ...get.result.settings, ...p } });
        };
        tx.oncomplete = () => resolve();
      };
    });
  }, patch);
}

test('user mode', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.goto('/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await setClient(page, { autoPlayAudio: false });
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.screenshot({ path: out('today') });
  await page.getByRole('link', { name: /^Make toast/ }).click();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Done, next step' }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: out('player-timer') });
  await page.getByRole('button', { name: 'Done, next step' }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: out('player-safety') });
  await page.getByRole('button', { name: 'Done, all finished' }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: out('celebration') });

  await setClient(page, { theme: 'dark' });
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/#/');
  await page.getByRole('link', { name: /^Take out the recycling/ }).click();
  await page.getByRole('button', { name: 'Done, next step' }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: out('player-dark-portrait') });

  await setClient(page, { theme: 'contrast', textSize: 'XXL' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/');
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.screenshot({ path: out('today-contrast-phone') });
});

test('studio', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('stepwise.studioTheme', 'light'));
  await page.getByRole('link', { name: 'Support worker' }).click();
  await page.screenshot({ path: out('pin') });
  await page.getByLabel('PIN', { exact: true }).fill('1234');
  await page.getByRole('main').getByRole('link', { name: /Get ready for the bus/ }).click();
  await page.getByLabel('Instruction').fill('Sit down on the chair by the door and then put on both of your shoes and do up the laces.');
  await page.screenshot({ path: out('studio-editor') });
  await page.getByRole('link', { name: 'Schedule', exact: true }).click();
  await page.getByRole('heading', { level: 1, name: 'Schedule' }).waitFor();
  await page.screenshot({ path: out('studio-schedule') });
  await page.getByRole('link', { name: 'Insights', exact: true }).click();
  await page.getByRole('heading', { name: 'Step by step' }).waitFor();
  await page.getByLabel('Activity', { exact: true }).selectOption({ label: 'Get ready for the bus' });
  await page.setViewportSize({ width: 1440, height: 1700 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: out('studio-insights') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => localStorage.setItem('stepwise.studioTheme', 'dark'));
  await page.getByRole('link', { name: 'Settings', exact: true }).click();
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.screenshot({ path: out('studio-settings-dark') });
});
