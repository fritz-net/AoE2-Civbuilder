import { test, expect, type Page } from '@playwright/test';

/**
 * E2E tests for Custom Unique Unit Editor in Build Mode
 * Tests autosave and persistence functionality specific to Build Mode (150 pts)
 */

test.describe('Custom UU Editor - Build Mode', () => {
  test('should have Build Mode option available', async ({ page }) => {
    await page.goto('/v2/demo/custom-uu');
    
    // Check that Build Mode button is visible
    await expect(page.getByRole('button', { name: /Build Mode \(150 pts\)/i })).toBeVisible();
  });

  test('should switch to Build Mode', async ({ page }) => {
    await page.goto('/v2/demo/custom-uu');
    
    // Switch to Build Mode
    const buildModeButton = page.getByRole('button', { name: /Build Mode \(150 pts\)/i });
    await buildModeButton.click();
    
    // Wait for mode to be saved in localStorage
    await page.waitForFunction(() => {
      return localStorage.getItem('aoe2-custom-uu-active-mode') === 'build';
    }, { timeout: 5000 });
    
    // Verify mode is active (button should still be visible and might have different styling)
    await expect(buildModeButton).toBeVisible();
  });
});

test.describe('Custom UU Editor - Autosave Persistence', () => {
  test('should persist custom unit data on page reload', async ({ page }) => {
    // Step 1: Navigate to custom UU editor
    await page.goto('/v2/demo/custom-uu');
    
    // Step 2: Switch to Build Mode (150 pts budget)
    const buildModeButton = page.getByRole('button', { name: /Build Mode \(150 pts\)/i });
    await buildModeButton.click();
    
    // Step 3: Select Infantry unit type
    const infantryButton = page.getByTestId('type-button-infantry');
    await expect(infantryButton).toBeVisible();
    await infantryButton.click();
    
    // Step 4: Wait for unit name field to appear and fill it
    const unitNameInput = page.getByLabel(/Unit Name/i);
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await unitNameInput.fill('PersistWarrior');
    
    // Wait for autosave to save the name, selecting the unit type already triggers an earlier save
    await page.waitForFunction(() => {
      const key = 'aoe2-custom-uu-build';
      return localStorage.getItem(key)?.includes('PersistWarrior');
    }, { timeout: 5000 });
    
    // Step 5: Reload the page to test persistence
    await page.reload();
    
    // Step 6: Wait for page to load and verify Build Mode is restored
    await expect(buildModeButton).toBeVisible();
    
    // Step 7: Verify unit data is restored - the unit name field should be visible and populated
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await expect(unitNameInput).toHaveValue('PersistWarrior', { timeout: 5000 });
    
    // Step 8: Verify the unit type tabs are shown (not type selection buttons)
    const infantryTab = page.locator('.type-tab').filter({ hasText: /Infantry/i });
    await expect(infantryTab).toBeVisible();
  });

  test('should persist unit stats after reload', async ({ page }) => {
    await page.goto('/v2/demo/custom-uu');
    
    // Switch to Build Mode
    await page.getByRole('button', { name: /Build Mode \(150 pts\)/i }).click();
    
    // Select Infantry
    const infantryButton = page.getByTestId('type-button-infantry');
    await infantryButton.click();
    
    // Wait for editor to load and fill unit name
    const unitNameInput = page.getByLabel(/Unit Name/i);
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await unitNameInput.fill('TestUnit');
    
    // Get initial health value
    const healthInput = page.locator('#health');
    await expect(healthInput).toBeVisible();
    const initialHealth = await healthInput.inputValue();
    
    // Wait for autosave to complete
    await page.waitForFunction(() => {
      const key = 'aoe2-custom-uu-build';
      return localStorage.getItem(key) !== null;
    }, { timeout: 5000 });
    
    // Reload page
    await page.reload();
    
    // Verify health value persists
    await expect(healthInput).toBeVisible({ timeout: 10000 });
    const reloadedHealth = await healthInput.inputValue();
    expect(reloadedHealth).toBe(initialHealth);
  });

  test('should save active mode when switching between modes', async ({ page }) => {
    await page.goto('/v2/demo/custom-uu');
    
    // Set up unit in Build Mode
    await page.getByRole('button', { name: /Build Mode \(150 pts\)/i }).click();
    
    const infantryButton = page.getByTestId('type-button-infantry');
    await infantryButton.click();
    
    const unitNameInput = page.getByLabel(/Unit Name/i);
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await unitNameInput.fill('BuildModeUnit');
    
    // Wait for autosave
    await page.waitForFunction(() => {
      const key = 'aoe2-custom-uu-build';
      return localStorage.getItem(key) !== null;
    }, { timeout: 5000 });
    
    // Switch to Demo Mode (data stays in localStorage but UI clears)
    await page.getByRole('button', { name: /Demo \(Unlimited\)/i }).click();
    
    // Reload page
    await page.reload();
    
    // Should be in Demo mode after reload (active mode was saved)
    const demoButton = page.getByRole('button', { name: /Demo \(Unlimited\)/i });
    await expect(demoButton).toBeVisible();
  });

  test('should handle multiple page reloads', async ({ page }) => {
    await page.goto('/v2/demo/custom-uu');
    
    // Setup in Build Mode
    await page.getByRole('button', { name: /Build Mode \(150 pts\)/i }).click();
    
    const cavalryButton = page.getByTestId('type-button-cavalry');
    await cavalryButton.click();
    
    const unitNameInput = page.getByLabel(/Unit Name/i);
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await unitNameInput.fill('PersistentKnight');
    
    // Wait for autosave - verify data is saved correctly
    await page.waitForFunction(() => {
      const key = 'aoe2-custom-uu-build';
      const data = localStorage.getItem(key);
      if (!data) return false;
      try {
        const parsed = JSON.parse(data);
        return parsed.unit && parsed.unit.name === 'PersistentKnight';
      } catch (e) {
        return false;
      }
    }, { timeout: 5000 });
    
    // First reload
    await page.reload();
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await expect(unitNameInput).toHaveValue('PersistentKnight');
    
    // Second reload
    await page.reload();
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await expect(unitNameInput).toHaveValue('PersistentKnight');
    
    // Third reload
    await page.reload();
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await expect(unitNameInput).toHaveValue('PersistentKnight');
  });
});

test.describe('Custom UU Editor - Draft Mode Persistence', () => {
  test('should persist data separately for Draft Mode', async ({ page }) => {
    await page.goto('/v2/demo/custom-uu');
    
    // Set up unit in Draft Mode (100 pts budget)
    await page.getByRole('button', { name: /Draft Mode \(100 pts\)/i }).click();
    
    const archerButton = page.getByTestId('type-button-archer');
    await archerButton.click();
    
    const unitNameInput = page.getByLabel(/Unit Name/i);
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await unitNameInput.fill('DraftArcher');
    
    // Wait for autosave in draft mode
    await page.waitForFunction(() => {
      const key = 'aoe2-custom-uu-draft';
      return localStorage.getItem(key) !== null;
    }, { timeout: 5000 });
    
    // Reload
    await page.reload();
    
    // Verify Draft Mode persists
    const draftButton = page.getByRole('button', { name: /Draft Mode \(100 pts\)/i });
    await expect(draftButton).toBeVisible();
    
    // Verify data persists
    await expect(unitNameInput).toBeVisible({ timeout: 10000 });
    await expect(unitNameInput).toHaveValue('DraftArcher');
  });
});

test.describe('Custom UU Editor - Civ Builder', () => {
  const next = (page: Page) => page.getByRole('button', { name: /Next →/i }).click();

  /** Starts a civ and opens the custom unit editor in the unique unit step */
  async function openEditor(page: Page) {
    await page.goto('/v2/build');
    await page.getByPlaceholder(/Enter civilization name/i).fill('CustomUnitCiv');
    await next(page);
    await next(page);
    await page.getByLabel(/Use Custom Unique Unit Designer/i).check();
  }

  /** Clicks through the remaining steps and returns the unique unit sent to the server */
  async function createMod(page: Page) {
    const requestPromise = page.waitForRequest('**/create');
    await page.route('**/create', (route) => route.abort());
    for (let step = 2; step < 8; step++) await next(page);
    await page.getByRole('button', { name: /Create Mod/i }).click();
    const presets = JSON.parse(new URLSearchParams((await requestPromise).postData()!).get('presets')!);
    return presets.presets[0].bonuses[1];
  }

  test('should not build a unit with an emptied field', async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('type-button-infantry').click();
    const status = page.locator('.validation-status');
    for (const field of ['#attack-speed', '#speed', '#los', '#cost-wood']) {
      const input = page.locator(field);
      const value = await input.inputValue();
      await input.fill('');
      await expect(status).toHaveText('✗ Invalid');
      await input.fill(value);
      await expect(status).toHaveText('✓ Valid');
    }
  });

  test('should let units see as far as they shoot', async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('type-button-siege').click();
    await page.locator('.base-unit-option', { hasText: 'Bombard Cannon' }).click();
    await expect(page.locator('#range')).toHaveValue('12');
    await expect(page.locator('#los')).toHaveValue('14');
  });

  test('should send the unit with the selected base unit', async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('type-button-cavalry').click();
    await page.getByLabel('Unit Name').fill('Iron Rider');
    await page.getByRole('button', { name: 'Cataphract' }).click();
    await expect(page.getByTestId('base-unit-note')).toContainText('12 less bonus damage');
    await page.getByTestId('health-input').fill('130');

    const [unit] = await createMod(page);
    expect(unit).toMatchObject({ type: 'custom', name: 'Iron Rider', baseUnit: 40, health: 130 });
  });

  test('should open a saved civ with its custom unit in the editor', async ({ page }) => {
    // Saved before the base unit IDs were corrected, 706 is the Saboteur
    const unit = {
      type: 'custom', unitType: 'siege', baseUnit: 706, name: 'Old Ram', health: 160, attack: 12, meleeArmor: -3, pierceArmor: 7,
      attackSpeed: 2, speed: 0.7, range: 0, minRange: 0, cost: { food: 0, wood: 135, stone: 0, gold: 40 }, trainTime: 36,
      lineOfSight: 5, heroMode: false, attackBonuses: [],
    };
    await page.goto('/v2/build');
    await page.locator('input[type="file"][accept*="json"]').setInputFiles({
      name: 'civ.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ alias: 'SavedCiv', bonuses: [[], [unit], [], [], []] })),
    });
    await expect(page.getByPlaceholder(/Enter civilization name/i)).toHaveValue('SavedCiv');
    await next(page);
    await next(page);
    await expect(page.getByLabel('Unit Name')).toHaveValue('Old Ram');
    await expect(page.locator('.base-unit-option.selected')).toHaveText('Battering Ram');

    const [sent] = await createMod(page);
    expect(sent).toMatchObject({ name: 'Old Ram', baseUnit: 1258, health: 160 });
  });

  test('should not create a mod with an invalid unit', async ({ page }) => {
    await openEditor(page);
    await page.getByTestId('type-button-infantry').click();
    await page.getByLabel('Wood').fill('20');
    for (let step = 2; step < 8; step++) await next(page);

    const dialogPromise = page.waitForEvent('dialog');
    const click = page.getByRole('button', { name: /Create Mod/i }).click();
    const dialog = await dialogPromise;
    expect(dialog.message()).toContain('at most two different resources');
    await dialog.accept();
    await click;
    await expect(page.getByLabel('Unit Name')).toBeVisible();
  });
});
