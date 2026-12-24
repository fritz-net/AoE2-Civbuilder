import { test, expect as baseExpect } from '@playwright/test';
import * as fs from 'fs';
import { BuildPage } from './helpers/BuildPage';

// The preview waits in the same queue as the mods that other tests create at the same time
const expect = baseExpect.configure({ timeout: 30000 });

/**
 * E2E tests for the Buttons step of the civ builder.
 * The layout comes from the C++ backend, which is not built locally by default but in CI.
 */
const STABLE = 101;
const CASTLE = 82;
const KNIGHT = 38;
const HEI_GUANG = 1944;

const civ = {
  alias: 'Buttons',
  tree: [
    [74, KNIGHT, HEI_GUANG],
    [12, 45, 49, 68, 70, 82, 84, 87, 101, 103, 104, 109],
    [22, 101, 102, 103],
  ],
  bonuses: [[], [1], [], [], []],
};

test.describe('Buttons step', () => {
  test.skip(!process.env.CI, 'Needs the C++ backend');
  // Every change loads the preview again
  test.describe.configure({ timeout: 120000 });

  test('should show units that share a button and let one keep it', async ({ page }) => {
    const buildPage = new BuildPage(page);
    await buildPage.openButtonsStep(civ);

    const stable = buildPage.building('Stable');
    await expect(stable.getByRole('button', { name: 'Knight (W)', exact: true })).toBeVisible();
    await expect(stable.getByRole('button', { name: 'Hei Guang Cavalry (Q)', exact: true })).toBeVisible();
    await expect(buildPage.building('Castle')).toBeHidden();

    await stable.getByRole('combobox').selectOption({ label: 'Hei Guang Cavalry' });
    await expect(stable.getByRole('button', { name: 'Hei Guang Cavalry (W)', exact: true })).toBeVisible();
    await expect(stable.getByRole('button', { name: 'Knight (Q)', exact: true })).toBeVisible();

    await stable.getByRole('combobox').selectOption({ label: 'Automatic' });
    await expect(stable.getByRole('button', { name: 'Knight (W)', exact: true })).toBeVisible();
  });

  test('should show upgraded units and page 2, and move units without the server', async ({ page }) => {
    const buildPage = new BuildPage(page);
    let requests = 0;
    page.on('request', (request) => {
      if (request.url().endsWith('/button-layout')) requests++;
    });
    const CAVALIER = 209;
    await buildPage.openButtonsStep({ ...civ, tree: [[...civ.tree[0], 283], civ.tree[1], [...civ.tree[2], CAVALIER]] });

    const stable = buildPage.building('Stable');
    const knight = stable.getByRole('button', { name: 'Knight (W)', exact: true });
    await expect(knight).toHaveAttribute('title', /Later on the same button: Cavalier/);
    await expect(stable.getByRole('button', { name: /^Upgrade to Cavalier \(/ })).toBeVisible();

    await expect(stable.getByText('Page 1')).toBeHidden();
    await stable.getByRole('button', { name: 'Show page 2 (empty)' }).click();
    await expect(stable.getByRole('button', { name: 'Free (Q, page 2)', exact: true })).toBeVisible();

    await buildPage.moveToButton('Stable', 'Knight (W)', 'Free (Q, page 2)');
    await expect(stable.getByRole('button', { name: 'Knight (Q, page 2)', exact: true })).toBeVisible({ timeout: 1000 });
    expect(requests).toBe(1);
  });

  test('should save chosen buttons in the civ', async ({ page }) => {
    const buildPage = new BuildPage(page);
    await buildPage.openButtonsStep(civ);
    await page.getByLabel('Show all buildings').check();

    await buildPage.moveToButton('Castle', 'Throwing Axemen (Q)', 'Free (R)');
    await expect(buildPage.building('Castle').getByRole('button', { name: 'Throwing Axemen (R)', exact: true })).toBeVisible();

    await buildPage.moveToButton('Stable', 'Knight (W)', 'Free (S, page 2)');
    await expect(buildPage.building('Stable').getByRole('button', { name: 'Knight (S, page 2)', exact: true })).toBeVisible();

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download Config' }).click();
    const saved = JSON.parse(fs.readFileSync(await (await download).path(), 'utf8'));
    expect(saved.button_layout).toEqual([
      { building: 82, unit: 'unique', button: 4 },
      { building: STABLE, unit: KNIGHT, button: 27 },
    ]);
  });

  test('should swap two chosen units', async ({ page }) => {
    const buildPage = new BuildPage(page);
    await buildPage.openButtonsStep({
      ...civ,
      button_layout: [
        { building: STABLE, unit: KNIGHT, button: 3 },
        { building: STABLE, unit: HEI_GUANG, button: 4 },
      ],
    });
    await buildPage.moveToButton('Stable', 'Knight (E)', 'Hei Guang Cavalry (R)');

    const stable = buildPage.building('Stable');
    await expect(stable.getByRole('button', { name: 'Knight (R)', exact: true })).toBeVisible();
    await expect(stable.getByRole('button', { name: 'Hei Guang Cavalry (E)', exact: true })).toBeVisible();
  });
});

test.describe('Button layout API', () => {
  test.skip(!process.env.CI, 'Needs the C++ backend');

  test('should ignore entries that are not valid', async ({ request }) => {
    const button_layout = ['x', null, { building: STABLE, unit: KNIGHT, button: 15 }, { building: '101', unit: KNIGHT, button: 3 }];
    const response = await request.post('/button-layout', { data: { civ: { ...civ, button_layout } } });
    expect(response.status()).toBe(200);
    const stable = (await response.json()).find(({ id }: { id: number }) => id === STABLE);
    expect(stable.items.find(({ id }: { id: number }) => id === KNIGHT).button).toBe(2);
  });

  test('should place a custom unique unit', async ({ request }) => {
    const customUnit = { type: 'custom', name: 'Iron Guard', unitType: 'infantry', baseUnit: 25 };
    const bonuses = [[], [customUnit], [], [], []];
    const button_layout = [{ building: CASTLE, unit: 'unique', button: 4 }];
    const response = await request.post('/button-layout', { data: { civ: { ...civ, bonuses, button_layout } } });
    expect(response.status()).toBe(200);
    const castle = (await response.json()).find(({ id }: { id: number }) => id === CASTLE);
    expect(castle.items.filter(({ unique }: { unique: boolean }) => unique)).toMatchObject([{ key: 'unique', button: 4, pinned: true }]);
  });

  test('should reject a request without a civ', async ({ request }) => {
    expect((await request.post('/button-layout', { data: {} })).status()).toBe(400);
  });

  test('should not create a mod with two units on one button', async ({ request }) => {
    const button_layout = [KNIGHT, HEI_GUANG].map((unit) => ({ building: STABLE, unit, button: 3 }));
    const response = await request.post('/create', {
      form: { seed: `buttons${Date.now()}`, modifiers: '{}', presets: JSON.stringify({ presets: [{ ...civ, button_layout }] }) },
    });
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toContain('same button');
  });
});
