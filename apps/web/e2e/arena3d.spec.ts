import { expect, test } from '@playwright/test';
import { boardToPage, waitForArenaInput } from './board3d';

for (const viewport of [
  { label: 'desktop', width: 1280, height: 1000 },
  { label: 'phone @mobile', width: 852, height: 393 },
]) {
  test(`3D models and a real slingshot shot (${viewport.label})`, async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('flickkick.settings.v1', JSON.stringify({ graphics: 'low', language: 'en' })),
    );
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    const models = new Set<string>();
    const effects = new Set<string>();
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.url().endsWith('.glb') && response.ok()) models.add(response.url().split('/').at(-1)!);
      if (response.url().includes('/arcade/vfx/') && response.ok()) effects.add(response.url().split('/').at(-1)!);
    });
    await page.goto('/');
    await page.getByLabel('Your player name').fill('3D Driver');
    await page.getByRole('button', { name: 'Start playing' }).click();
    await page.goto('/play/local');
    await page.getByRole('button', { name: 'Kick off' }).click();
    await expect(page.getByLabel('Bumper Goal 3D football arena')).toBeVisible();
    await expect.poll(() => models.size).toBe(2);
    await expect.poll(() => [...effects].sort()).toEqual(['goal.webp', 'impact.webp', 'nitro.webp', 'smoke.webp']);
    await expect(page.getByLabel('Bumper Goal 3D football arena')).toHaveAttribute('data-models-ready', '6');
    const canvas = await page.getByLabel('Bumper Goal 3D football arena').boundingBox();
    expect(canvas).toMatchObject({ x: 0, y: 0, width: viewport.width, height: viewport.height });
    await expect(page.locator('.hud')).toBeInViewport();
    const state = await page.evaluate(() =>
      (
        window as unknown as {
          __fkMatch: { state(): { turn: { side: string; seq: number }; bodies: { x: number; y: number }[] } };
        }
      ).__fkMatch.state(),
    );
    const car = state.bodies[state.turn.side === 'L' ? 1 : 4]!;
    const start = await boardToPage(page, car.x, car.y);
    const pull = viewport.height >= 700 ? 2.8 : 2.3;
    const ball = state.bodies.at(-1)!;
    const distance = Math.hypot(ball.x - car.x, ball.y - car.y);
    const end = await boardToPage(
      page,
      car.x - ((ball.x - car.x) / distance) * pull,
      car.y - ((ball.y - car.y) / distance) * pull,
    );
    await waitForArenaInput(page, start);
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(end.x, end.y, { steps: 10 });
    await page.mouse.up();
    await expect
      .poll(
        async () =>
          page.evaluate(
            () =>
              (
                window as unknown as {
                  __fkMatch: { state(): { turn: { seq: number } } };
                }
              ).__fkMatch.state().turn.seq,
          ),
        { timeout: 25000 },
      )
      .toBeGreaterThan(state.turn.seq);
    await expect
      .poll(async () =>
        Number(await page.getByLabel('Bumper Goal 3D football arena').getAttribute('data-impact-count')),
      )
      .toBeGreaterThan(0);
    expect([...models].sort()).toEqual(['super-car-07.glb', 'super-car-12.glb']);
    const arena = page.getByLabel('Bumper Goal 3D football arena');
    expect(Number(await arena.getAttribute('data-smoke-count'))).toBeGreaterThan(0);
    expect(Number(await arena.getAttribute('data-wheel-turns'))).toBeGreaterThan(0);
    if (viewport.height >= 700) expect(Number(await arena.getAttribute('data-nitro-count'))).toBeGreaterThan(0);
    else expect(Number(await arena.getAttribute('data-nitro-count'))).toBe(0);
    expect(errors).toEqual([]);
  });
}
