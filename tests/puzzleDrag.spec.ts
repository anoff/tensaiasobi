import { readdirSync } from 'node:fs';
import { test, expect, Page } from '@playwright/test';
import { openGame, type Band, type Level } from './ageLevels';

async function center(page: Page, selector: string) {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function firstTrayPieceId(page: Page) {
  return Number(await page.getByTestId('puzzle-tray-piece').first().getAttribute('data-piece-id'));
}

/** Open Magic Puzzle, tap the first gallery picture, then pick a level. */
async function openPuzzle(page: Page, band?: Band, level?: Level) {
  if (band) await openGame(page, 'launch-puzzle', band);
  else {
    await page.goto('/');
    await page.getByTestId('launch-puzzle').click();
  }
  await page.getByTestId('puzzle-tile').first().click();
  if (level) {
    await page.getByTestId(`difficulty-${level}`).click();
    await expect(page.getByTestId(`difficulty-${level}`)).toHaveAttribute('aria-pressed', 'true');
  }
}

async function mouseDrag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
}

test.describe('Magic Puzzle drag and drop', () => {
  test.beforeEach(async ({ page }) => {
    await openPuzzle(page);
    await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(4);
  });

  test('dragging every piece onto its spot solves the puzzle', async ({ page }) => {
    for (let placed = 0; placed < 4; placed++) {
      const id = await firstTrayPieceId(page);
      const from = await center(page, `[data-testid="puzzle-tray-piece"][data-piece-id="${id}"]`);
      const to = await center(page, `[data-puzzle-slot="${id}"]`);
      await mouseDrag(page, from, to);
      await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(3 - placed);
    }
    await expect(page.getByText(/Superb/)).toBeVisible();
  });

  test('hard is a 5×5 that can be solved by dragging, with tap-sized slots', async ({ page }) => {
    await openPuzzle(page, 'big', 'hard');
    await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(25);
    const slot = await page.locator('[data-puzzle-slot="0"]').boundingBox();
    expect(slot!.width).toBeGreaterThanOrEqual(64);
    for (let placed = 0; placed < 25; placed++) {
      const id = await firstTrayPieceId(page);
      const piece = page.locator(`[data-testid="puzzle-tray-piece"][data-piece-id="${id}"]`);
      // Later tray pieces sit off to the right; scroll them into the tray before dragging.
      await piece.scrollIntoViewIfNeeded();
      const from = await center(page, `[data-testid="puzzle-tray-piece"][data-piece-id="${id}"]`);
      const to = await center(page, `[data-puzzle-slot="${id}"]`);
      await mouseDrag(page, from, to);
      await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(24 - placed);
    }
    await expect(page.getByText(/Superb/)).toBeVisible();
  });

  test('dropping outside the board keeps the piece in the tray', async ({ page }) => {
    const id = await firstTrayPieceId(page);
    const from = await center(page, `[data-testid="puzzle-tray-piece"][data-piece-id="${id}"]`);
    await mouseDrag(page, from, { x: 5, y: 5 });
    await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(4);
  });

  test('tap a piece then tap its spot still works', async ({ page }) => {
    const id = await firstTrayPieceId(page);
    await page.locator(`[data-testid="puzzle-tray-piece"][data-piece-id="${id}"] button`).click();
    await page.locator(`[data-puzzle-slot="${id}"]`).click();
    await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(3);
  });
});

test.describe('Magic Puzzle drag with touch', () => {
  test.use({ hasTouch: true });

  test('a finger can drag every piece onto its spot, diagonals included', async ({ page }) => {
    await openPuzzle(page);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });

    for (let placed = 0; placed < 4; placed++) {
      const id = await firstTrayPieceId(page);
      const from = await center(page, `[data-testid="puzzle-tray-piece"][data-piece-id="${id}"]`);
      const to = await center(page, `[data-puzzle-slot="${id}"]`);
      await touch('touchStart', from);
      for (let i = 1; i <= 8; i++) {
        await touch('touchMove', { x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 });
      }
      await touch('touchEnd');
      await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(3 - placed);
    }
    await expect(page.getByText(/Superb/)).toBeVisible();
  });

  test('a sideways swipe on a piece scrolls the tray instead of grabbing it', async ({ page }) => {
    await openPuzzle(page, 'big', 'hard');
    await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(25);
    const tray = page.getByTestId('puzzle-tray-piece').first().locator('..');
    const from = await center(page, '[data-testid="puzzle-tray-piece"]:nth-child(3)');

    const cdp = await page.context().newCDPSession(page);
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] });
    await touch('touchStart', from);
    for (let i = 1; i <= 8; i++) await touch('touchMove', { x: from.x - i * 15, y: from.y });
    await touch('touchEnd');

    expect(await tray.evaluate((el) => el.scrollLeft)).toBeGreaterThan(50);
    await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(25);
    await expect(page.locator('[data-puzzle-slot] [data-testid="puzzle-tray-piece"]')).toHaveCount(0);
  });
});

// One tile per picture in public/puzzles (src/data/puzzleImages.ts).
const PUZZLE_COUNT = readdirSync(new URL('../public/puzzles/', import.meta.url)).filter((f) => f.endsWith('.webp')).length;

test.describe('Magic Puzzle gallery', () => {
  const columns = (page: Page) =>
    page.getByTestId('puzzle-gallery-grid').evaluate((el) => el.ownerDocument.defaultView!.getComputedStyle(el).gridTemplateColumns.split(' ').length);

  test('opens on a picture grid that never scrolls sideways', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/');
    await page.getByTestId('launch-puzzle').click();
    const tiles = page.getByTestId('puzzle-tile');
    await expect(tiles).toHaveCount(PUZZLE_COUNT);
    const box = await tiles.first().boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(96);
    expect(Math.abs(box!.width - box!.height)).toBeLessThanOrEqual(1);
    const overflow = await page.locator('main').evaluate((main) => {
      const page = main.ownerDocument.scrollingElement!;
      return { scroll: page.scrollWidth, client: page.clientWidth, main: main.scrollWidth - main.clientWidth };
    });
    expect(overflow.scroll).toBeLessThanOrEqual(overflow.client);
    expect(overflow.main).toBeLessThanOrEqual(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => columns(page)).toBe(3);
    await page.setViewportSize({ width: 820, height: 1180 });
    await expect.poll(() => columns(page)).toBe(4);
  });

  test('a tile starts its puzzle and Back returns to the same scroll spot', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByTestId('launch-puzzle').click();
    const main = page.locator('main');
    const last = page.getByTestId('puzzle-tile').last();
    await last.scrollIntoViewIfNeeded();
    const scrolled = await main.evaluate((el) => el.scrollTop);
    expect(scrolled).toBeGreaterThan(0);

    await last.click();
    await expect(page.getByTestId('puzzle-gallery')).toHaveCount(0);
    await expect(page.getByTestId('puzzle-tray-piece').first()).toBeVisible();
    await expect(page.getByTestId('difficulty-easy')).toBeVisible();

    const pill = await page.getByTestId('puzzle-back').boundingBox();
    expect(pill!.height).toBeGreaterThanOrEqual(44);
    await page.getByTestId('puzzle-back').click();
    await expect(page.getByTestId('puzzle-gallery')).toBeVisible();
    expect(Math.abs((await main.evaluate((el) => el.scrollTop)) - scrolled)).toBeLessThanOrEqual(1);

    // Android's hardware Back (Capacitor's App backButton event) does the same from a puzzle.
    const hardwareBack = () =>
      page.evaluate(() => {
        const cap = (globalThis as unknown as { Capacitor: { Plugins: { App: { notifyListeners: (e: string, d: unknown) => Promise<void> } } } }).Capacitor;
        return cap.Plugins.App.notifyListeners('backButton', { canGoBack: false });
      });
    await last.click();
    await expect(page.getByTestId('puzzle-tray-piece').first()).toBeVisible();
    await hardwareBack();
    await expect(page.getByTestId('puzzle-gallery')).toBeVisible();
    expect(Math.abs((await main.evaluate((el) => el.scrollTop)) - scrolled)).toBeLessThanOrEqual(1);

    // From the gallery, hardware Back leaves the game as it always did.
    await hardwareBack();
    await expect(page.getByTestId('launch-puzzle')).toBeVisible();
    await page.getByTestId('launch-puzzle').click();

    // Back from the gallery leaves the game, as before.
    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('launch-puzzle')).toBeVisible();
  });
});

test.describe('Magic Puzzle levels', () => {
  for (const band of ['little', 'big'] as const) {
    test(`${band}: every level is open and the age switch only sets the start`, async ({ page }) => {
      await openGame(page, 'launch-puzzle', band);
      await page.getByTestId('puzzle-tile').first().click();
      const start = band === 'little' ? 'easy' : 'medium';
      await expect(page.getByTestId(`difficulty-${start}`)).toHaveAttribute('aria-pressed', 'true');
      for (const [level, pieces] of [['easy', 4], ['medium', 9], ['hard', 25]] as const) {
        const button = page.getByTestId(`difficulty-${level}`);
        await expect(button).toBeEnabled();
        await button.click();
        await expect(button).toHaveAttribute('aria-pressed', 'true');
        await expect(page.getByTestId('puzzle-tray-piece')).toHaveCount(pieces);
      }
    });
  }

  test('the play view fits a phone screen without scrolling, on every level', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openPuzzle(page);
    for (const level of ['easy', 'medium', 'hard'] as const) {
      await page.getByTestId(`difficulty-${level}`).click();
      await expect(page.getByTestId('puzzle-tray-piece').first()).toBeVisible();
      const overflow = await page.locator('main').evaluate((main) => main.scrollHeight - main.clientHeight);
      expect(overflow).toBeLessThanOrEqual(0);
      const board = await page.locator('[data-puzzle-slot="0"]').locator('..').boundingBox();
      expect(board!.width).toBeGreaterThan(290);
    }
  });
});
