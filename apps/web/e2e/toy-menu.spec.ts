import { expect, test } from '@playwright/test';

test('lobby stays hidden until the car renders its first frame', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('flickkick.profile.v1', JSON.stringify({ welcomed: true, tutorialDone: true }));
    localStorage.setItem('flickkick.settings.v1', JSON.stringify({ language: 'en' }));
  });
  let releaseCar!: () => void;
  const carMayLoad = new Promise<void>((resolve) => {
    releaseCar = resolve;
  });
  await page.route(/\/assets\/cars\/[^/]+\.glb$/, async (route) => {
    await carMayLoad;
    await route.continue();
  });
  try {
    await Promise.all([page.waitForRequest('**/assets/cars/super-car-07.glb'), page.goto('/home')]);
    const loading = page.locator('.boot--stadium');
    await expect(loading).toBeVisible();
    expect(await loading.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
    await expect(loading.locator('img')).toHaveJSProperty('complete', true);
    await expect(loading.getByRole('progressbar')).toHaveAttribute('value', '93');
    await expect(loading.locator('.boot__hint')).toContainText('Pull the car back');
    await expect(loading.locator('.boot__hint')).toContainText('No clear shot', { timeout: 6000 });
    await expect(page.locator('.toy-menu__stage')).toBeHidden();
  } finally {
    releaseCar();
  }
  await expect(page.locator('.boot--stadium')).toHaveCount(0);
  await expect(page.locator('.toy-menu__car [data-ready="true"] canvas')).toBeVisible();
  await expect(page.locator('.toy-menu__car .stadium-hero__fallback')).toBeHidden();
  await expect(page.locator('.toy-menu__car .stadium-hero__fallback')).toHaveAttribute(
    'src',
    /\/super-car-07-preview\.png$/,
  );
});

for (const [width, height, language] of [
  [1280, 720, 'en'],
  [844, 390, 'en'],
  [844, 390, 'fa'],
  [640, 360, 'en'],
] as const) {
  test(`toy menu fits ${width}x${height} ${language} and opens existing actions`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((language) => {
      localStorage.setItem(
        'flickkick.profile.v1',
        JSON.stringify({ displayName: 'Turbo Panda', welcomed: true, tutorialDone: true }),
      );
      localStorage.setItem('flickkick.settings.v1', JSON.stringify({ language }));
    }, language);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/home');
    await expect(page.locator('.toy-menu__car [data-ready="true"]')).toBeVisible();
    const sideItems = page.locator('.arcade-lobby__side-actions > .toy-control');
    await expect(sideItems).toHaveCount(4);
    const playRect = await page.locator('.toy-play').boundingBox();
    const garageRect = await page.locator('.toy-garage').boundingBox();
    const firstItem = await sideItems.first().boundingBox();
    const lastItem = await sideItems.last().boundingBox();
    expect(playRect!.height).toBeGreaterThanOrEqual(48);
    expect(playRect!.width).toBeGreaterThan(garageRect!.width);
    expect(Math.abs(playRect!.y + playRect!.height - garageRect!.y - garageRect!.height)).toBeLessThan(2);
    expect(firstItem!.y + firstItem!.height).toBeLessThan(lastItem!.y);
    expect(language === 'fa' ? playRect!.x < firstItem!.x : playRect!.x > firstItem!.x).toBe(true);
    const controls = page.locator('.toy-menu a, .toy-menu button, .stadium-wallet > a');
    for (const control of await controls.all()) {
      const rect = await control.boundingBox();
      expect(rect).not.toBeNull();
      expect(rect!.width).toBeGreaterThanOrEqual(44);
      expect(rect!.height).toBeGreaterThanOrEqual(44);
      expect(rect!.x).toBeGreaterThanOrEqual(0);
      expect(rect!.y).toBeGreaterThanOrEqual(0);
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(width + 1);
      expect(rect!.y + rect!.height).toBeLessThanOrEqual(height + 1);
    }
    const modes = page.locator('.arcade-lobby__quick-mode');
    await expect(modes).toHaveCount(2);
    const friendlyRect = (await modes.first().boundingBox())!;
    const practiceRect = (await modes.last().boundingBox())!;
    expect(friendlyRect.y + friendlyRect.height).toBeLessThanOrEqual(practiceRect.y);
    expect(practiceRect.y + practiceRect.height).toBeLessThanOrEqual(playRect!.y);
    for (const rect of [friendlyRect, practiceRect]) {
      expect(Math.abs(rect.x + rect.width / 2 - playRect!.x - playRect!.width / 2)).toBeLessThan(2);
    }
    await modes.first().click();
    const friendly = page.getByRole('dialog');
    await expect(friendly.locator('.arcade-mode-tile')).toHaveCount(2);
    await expect(friendly.locator('a[href="/play/local?tab=invite"]')).toBeVisible();
    await friendly.locator('.dialog__header button').click();
    await modes.last().click();
    await expect(page).toHaveURL(/\/play\/ai$/);
    await expect(page.locator('.difficulty-grid')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/home$/);
    await page.locator('.toy-play').click();
    await expect(page).toHaveURL(/\/league$/);
    await page.goto('/home');
    await page.locator('.toy-garage').click();
    await expect(page).toHaveURL(/\/locker$/);
    expect(errors).toEqual([]);
  });
}
