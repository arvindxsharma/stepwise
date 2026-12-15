import { expect, test, type Page } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const photo = fileURLToPath(new URL('../public/icon-512.png', import.meta.url));
const pad = (n: number) => String(n).padStart(2, '0');

async function unlockStudio(page: Page) {
  await page.getByRole('link', { name: 'Support worker' }).click();
  await page.getByLabel('PIN', { exact: true }).fill('1234');
  await expect(page.getByRole('heading', { level: 1, name: 'Maya’s activities' })).toBeVisible();
}

test('Sam builds and schedules an activity, Maya completes it, Sam sees it in history', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Maya\./ })).toBeVisible();

  // US-6: create an activity with a photo and two steps.
  await unlockStudio(page);
  await page.getByRole('main').getByRole('button', { name: 'New activity' }).click();
  const title = page.getByLabel('Activity name');
  await expect(title).toBeFocused();
  await title.fill('Water the plants');
  await page.getByLabel('Step name').fill('Fill the watering can');
  await page.getByLabel('Instruction').fill('Fill the can with water from the tap.');
  await expect(page.getByText('8 words. Short and clear.')).toBeVisible();
  await page.locator('input[aria-label="Upload photo for step 1"]').setInputFiles(photo);
  await expect(page.getByRole('img', { name: 'Fill the watering can' }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Add a step' }).click();
  await expect(page.getByLabel('Step name')).toBeFocused();
  await page.getByLabel('Step name').fill('Water each plant');
  await page.getByLabel('Instruction').fill('Pour a little water on each plant.');

  // US-7: reorder with the buttons; the change is announced.
  await page.getByRole('button', { name: 'Move step 2 up' }).click();
  await expect(page.getByText('Moved Water each plant to position 1 of 2.')).toBeAttached();
  await page.getByRole('button', { name: 'Move step 1 down' }).click();
  await expect(page.locator('.step-row').first()).toContainText('Fill the watering can');

  // US-8: schedule it a few minutes from now, every day.
  await page.getByRole('link', { name: 'Schedule' }).click();
  const soon = new Date(Date.now() + 5 * 60_000);
  await page.getByLabel('Activity', { exact: true }).selectOption({ label: 'Water the plants' });
  await page.getByLabel('Time').fill(`${pad(soon.getHours())}:${pad(soon.getMinutes())}`);
  await page.getByLabel('Every day').check();
  await page.getByRole('button', { name: 'Add to schedule' }).click();
  await expect(page.locator('.week-day.today')).toContainText('Water the plants');

  // US-4, US-1, US-5: Today shows a reminder; complete the activity in User mode.
  await page.getByRole('link', { name: 'Open Today' }).click();
  await expect(page.getByRole('heading', { name: 'It is almost time for Water the plants.' })).toBeVisible();
  await page.getByRole('link', { name: /^Water the plants, at .*Not started/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Step 1 of 2: Fill the watering can');
  await expect(page.getByText('0 completed, 2 remaining')).toBeVisible();
  await page.getByRole('button', { name: 'Done, next step' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Step 2 of 2: Water each plant');
  // US-3: back keeps progress.
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Step 1 of 2: Fill the watering can');
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Done, all finished' }).click();
  await expect(page.getByRole('heading', { name: 'You did it!' })).toBeFocused();
  await page.getByRole('button', { name: 'Back to my day' }).click();
  await expect(page.getByRole('link', { name: /^Water the plants, at .*\. Done\./ })).toBeVisible();

  // US-9: the session is in Sam's history.
  await page.getByRole('link', { name: 'Support worker' }).click();
  await page.getByRole('link', { name: 'Insights' }).click();
  const row = page.getByRole('row', { name: /Water the plants/ }).first();
  await expect(row).toContainText('Finished');
});

test('US-10: the app opens and plays offline after the first visit', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Maya\./ })).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: /Maya\./ })).toBeVisible();
  await page.getByRole('link', { name: /^Take out the recycling/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Step 1 of 4');
  await context.setOffline(false);
});
