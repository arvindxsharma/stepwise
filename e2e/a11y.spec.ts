import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).exclude('.preview-frame').analyze();
  const summary = results.violations.map((v) => `${label} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`);
  expect(summary).toEqual([]);
}

async function setClientTheme(page: Page, theme: string) {
  await page.evaluate(async (t) => {
    const open = indexedDB.open('stepwise');
    await new Promise<void>((resolve) => {
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction(['clients', 'meta'], 'readwrite');
        const meta = tx.objectStore('meta').get('activeClientId');
        meta.onsuccess = () => {
          const store = tx.objectStore('clients');
          const get = store.get(meta.result.value);
          get.onsuccess = () => store.put({ ...get.result, settings: { ...get.result.settings, theme: t } });
        };
        tx.oncomplete = () => resolve();
      };
    });
  }, theme);
}

for (const theme of ['light', 'dark', 'contrast']) {
  test(`User mode has no WCAG 2.2 AA violations (${theme})`, async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await setClientTheme(page, theme);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    await expectNoViolations(page, `today/${theme}`);
    await page.getByRole('link', { name: /^Take out the recycling/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Step 1 of 4');
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await page.getByRole('button', { name: 'Done, next step' }).click();
    await expectNoViolations(page, `player/${theme}`);
    await page.getByRole('button', { name: 'I need help' }).click();
    await expectNoViolations(page, `help/${theme}`);
  });

  test(`Studio has no WCAG 2.2 AA violations (${theme})`, async ({ page }) => {
    await page.goto('/');
    await page.evaluate((t) => localStorage.setItem('stepwise.studioTheme', t), theme);
    await page.getByRole('link', { name: 'Support worker' }).click();
    await expectNoViolations(page, `pin/${theme}`);
    await page.getByLabel('PIN', { exact: true }).fill('1234');
    await expect(page.getByRole('heading', { level: 1, name: 'Maya’s activities' })).toBeVisible();
    await expectNoViolations(page, `overview/${theme}`);
    await page.getByRole('main').getByRole('link', { name: /Make toast/ }).click();
    await expect(page.getByLabel('Activity name')).toHaveValue('Make toast');
    await expectNoViolations(page, `editor/${theme}`);
    for (const tab of ['Schedule', 'Insights', 'Settings']) {
      await page.getByRole('link', { name: tab, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (tab === 'Insights') await page.locator('.recharts-surface').first().waitFor();
      await expectNoViolations(page, `${tab}/${theme}`);
    }
  });
}

test('About page lists all ten user stories', async ({ page }) => {
  await page.goto('/#/about');
  await expect(page.locator('.story')).toHaveCount(10);
  await expectNoViolations(page, 'about');
});
