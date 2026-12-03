import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { installBackGuard, isBackGuardState, menuUrl, resetBackGuardForTests } from './backGuard';

function go(path: string) {
  window.history.replaceState(null, '', path);
}

/** jsdom applies history.back() on a later turn and then fires popstate. */
function goBack(): Promise<PopStateEvent> {
  return new Promise((resolve) => {
    window.addEventListener('popstate', (event) => resolve(event as PopStateEvent), { once: true });
    window.history.back();
  });
}

afterEach(() => {
  resetBackGuardForTests();
});

describe('menuUrl', () => {
  it('strips the hash and keeps path and query', () => {
    go('/pr-preview/pr-1/?x=1#/maze');
    expect(menuUrl()).toBe('/pr-preview/pr-1/?x=1');
  });
});

describe('installBackGuard', () => {
  beforeEach(() => {
    go('/');
  });

  it('plants a sentinel under a deep-link hash so the first Back goes to the menu', async () => {
    go('/#/maze');
    installBackGuard();
    expect(window.location.hash).toBe('#/maze');
    expect(window.history.state).toBeNull();

    const event = await goBack();
    expect(isBackGuardState(event.state)).toBe(true);
    expect(window.location.hash).toBe('');
    expect(`${window.location.pathname}${window.location.search}`).toBe('/');
    // The guard already re-pushed, so another Back still cannot leave.
    expect(window.history.state).toBeNull();
    await goBack();
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/');
  });

  it('re-pushes when Back reaches the sentinel on the menu', async () => {
    installBackGuard();
    const url = window.location.href;
    await goBack();
    expect(window.location.href).toBe(url);
    expect(window.history.state).toBeNull();
    await goBack();
    expect(window.location.href).toBe(url);
  });

  it('does not re-push when Back is an in-app hash entry', async () => {
    installBackGuard();
    window.history.pushState({ inApp: true }, '', '/#/guide');
    const event = await goBack();
    expect(window.location.hash).toBe('');
    expect(isBackGuardState(event.state)).toBe(false);
    expect(isBackGuardState(window.history.state)).toBe(false);
    // One more Back hits the sentinel and stays on the menu.
    await goBack();
    expect(window.location.hash).toBe('');
    expect(window.location.pathname).toBe('/');
  });

  it('is a no-op if called twice', () => {
    installBackGuard();
    const length = window.history.length;
    const href = window.location.href;
    installBackGuard();
    expect(window.history.length).toBe(length);
    expect(window.location.href).toBe(href);
  });
});
