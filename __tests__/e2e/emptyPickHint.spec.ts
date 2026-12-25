import { test, expect } from '@playwright/test';

/** A civ always gets a unique unit, two unique techs and a team bonus, so the builder names the card that is used if none is picked */
/** Unique unit, castle tech, imperial tech, team bonus */
const DEFAULT_CARDS = [
  'Longbowmen',
  'Atlatl',
  'Garland Wars',
  'Relics generate +33% gold',
];

test('names the card a civ gets if nothing is picked', async ({ page }) => {
  await page.goto('/v2/build');
  await page.getByLabel('Civilization Name').fill('Empty');
  const next = page.getByRole('button', { name: 'Next →' });
  const hint = page.locator('.empty-hint:visible');

  await next.click();
  await expect(page.getByRole('heading', { name: 'Civilization Bonuses' })).toBeVisible();
  await expect(hint).toHaveCount(0);

  for (const card of DEFAULT_CARDS) {
    await next.click();
    await expect(hint).toContainText(`Your civilization will get: ${card}`);
  }

  // The hint goes away with a pick
  await page.locator('.unselected-section:visible .bonus-card').nth(1).click();
  await expect(hint).toHaveCount(0);

  // Tech Tree, Buttons, Review
  for (let i = 0; i < 3; i++) await next.click();
  for (const card of DEFAULT_CARDS.slice(0, 3)) {
    await expect(page.locator('.review-value', { hasText: `Not picked, will be: ${card}` })).toBeVisible();
  }
  await expect(page.locator('.review-value', { hasText: 'Relics generate' })).toHaveCount(0);
});
