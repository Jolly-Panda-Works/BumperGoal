import { expect, test } from '@playwright/test';
import { nightForMatch } from '../src/game/CarSignals';
import { boardToPage, waitForArenaInput } from './board3d';

for (const [night, graphics] of [
  [true, 'low'],
  [true, 'high'],
  [false, 'low'],
] as const)
  test(`car collision horn, turn halos and headlights (${night ? 'night' : 'day'}, ${graphics})`, async ({ page }) => {
    let stamp = 1900000000000;
    while (nightForMatch(0, `local-${stamp.toString(36)}`) !== night) stamp++;
    await page.addInitScript(
      ({ stamp, graphics }) => {
        Date.now = () => stamp;
        localStorage.setItem(
          'flickkick.profile.v1',
          JSON.stringify({ welcomed: true, tutorialDone: true, displayName: 'Night Driver' }),
        );
        localStorage.setItem(
          'flickkick.settings.v1',
          JSON.stringify({ language: 'en', graphics, reducedMotion: false }),
        );
      },
      { stamp, graphics },
    );
    await page.setViewportSize({ width: 1280, height: 900 });
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/play/local');
    await page.getByRole('button', { name: 'Kick off', exact: true }).click();
    const canvas = page.getByLabel('Bumper Goal 3D football arena');
    await expect(canvas).toHaveAttribute('data-time-of-day', night ? 'night' : 'day');
    await expect(canvas).toHaveAttribute('data-models-ready', '6');
    await expect(canvas).toHaveAttribute('data-turn-halo-count', '3');
    await expect(page.locator('.hud-player__name')).toHaveText(['Night Driver', 'Player 2']);
    await expect(page.locator('.hud .avatar img')).toHaveCount(2);
    await expect(page.getByRole('timer')).toHaveText(/\d{2}:\d{2}/);
    await expect(canvas).toHaveAttribute('data-headlight-count', night ? '6' : '0');
    await expect(canvas).toHaveAttribute('data-headlight-peak', night ? '2.60' : '0.00');
    await expect(page.locator('.match-banner--timed')).toHaveCount(0);
    const state = await page.evaluate(() => (window as any).__fkMatch.state());
    const startIndex = state.turn.side === 'L' ? 1 : 4;
    const car = state.bodies[startIndex],
      target = state.bodies[startIndex - 1];
    const a = await boardToPage(page, car.x, car.y);
    const distance = Math.hypot(target.x - car.x, target.y - car.y);
    const end = await boardToPage(
      page,
      car.x - ((target.x - car.x) / distance) * 3.2,
      car.y - ((target.y - car.y) / distance) * 3.2,
    );
    await waitForArenaInput(page, a);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 8 });
    await page.mouse.up();
    if (night) {
      await expect
        .poll(async () => Number(await canvas.getAttribute('data-headlight-peak')), { timeout: 6000 })
        .toBeGreaterThan(4);
      if (graphics === 'high') await page.screenshot({ path: '../../outputs/BumperGoal-night-lighting.png' });
    }
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-horn-count')), { timeout: 12000 })
      .toBeGreaterThan(0);
    await expect(canvas).toHaveAttribute('data-headlight-peak', night ? '2.60' : '0.00', { timeout: 15000 });
    await expect(canvas).toHaveAttribute('data-headlight-count', night ? '6' : '0');
    await expect(canvas).toHaveAttribute('data-turn-halo-count', '3', { timeout: 15000 });
    expect(errors).toEqual([]);
  });
