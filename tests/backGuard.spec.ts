import { test, expect, type Page } from '@playwright/test';

const hashOf = async (page: Page) => new URL(page.url()).hash;

const appOrigin = (page: Page) => new URL(page.url()).origin;

test.describe('Swipe-back and browser-back guard', () => {
  test('browser Back on home keeps the app put', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('launch-maze')).toBeVisible();
    const url = page.url();

    await page.goBack();
    await expect(page.getByTestId('launch-maze')).toBeVisible();
    expect(new URL(page.url()).origin).toBe(appOrigin(page));
    expect(page.url()).toBe(url);
    await expect.poll(() => hashOf(page)).toBe('');

    // A second Back still does not leave the app.
    await page.goBack();
    await expect(page.getByTestId('launch-maze')).toBeVisible();
    expect(new URL(page.url()).origin).toBe(appOrigin(page));
  });

  test('in-app Back and hash navigation still work; further Back stays on home', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('launch-maze').click();
    await expect(page.getByTestId('maze-canvas')).toBeVisible();
    await expect.poll(() => hashOf(page)).toBe('#/maze');

    await page.getByTestId('home-button').click();
    await expect(page.getByTestId('launch-maze')).toBeVisible();
    await expect.poll(() => hashOf(page)).toBe('');

    await page.goto('/#/guide');
    await expect(page.getByTestId('parent-guide')).toBeVisible();
    await expect.poll(() => hashOf(page)).toBe('#/guide');

    await page.getByTestId('guide-back').click();
    await expect(page.getByTestId('home-guide')).toBeVisible();
    await expect.poll(() => hashOf(page)).toBe('');

    // Open a game from home, then browser Back lands on the menu (hash router).
    await page.getByTestId('launch-maze').click();
    await expect(page.getByTestId('maze-canvas')).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId('launch-maze')).toBeVisible();
    await expect.poll(() => hashOf(page)).toBe('');

    // One more Back would have left the site; the guard keeps us on home.
    await page.goBack();
    await expect(page.getByTestId('launch-maze')).toBeVisible();
    expect(new URL(page.url()).origin).toBe(appOrigin(page));
    await expect.poll(() => hashOf(page)).toBe('');
  });

  test('html and body use overscroll-behavior none', async ({ page }) => {
    await page.goto('/');
    const styles = await page.evaluate<{ html: string; body: string }>(`({
      html: getComputedStyle(document.documentElement).overscrollBehavior,
      body: getComputedStyle(document.body).overscrollBehavior,
    })`);
    expect(styles.html).toBe('none');
    expect(styles.body).toBe('none');
  });
});
