/**
 * Keep browser Back and swipe-back inside the app.
 *
 * The hash router in App.tsx already owns in-app history: `#/<game>` and
 * `#/guide` are real entries, so Back from a game or the guide lands on the
 * menu, Forward reopens them, and the sticker book / Magic Puzzle consume Back
 * first. This module only guards the *bottom* of the stack: on load it plants
 * a sentinel *under* the current URL (the menu URL, no hash), and on popstate
 * it re-pushes if that sentinel is what came up. Leaving the hash off the
 * sentinel means a deep link's first Back still goes to the menu instead of
 * exiting, and a later Home-then-Back cannot resurrect the deep-link hash.
 *
 * iOS edge-swipe is an OS gesture and may still fire; the history re-push is
 * the backstop if the page would otherwise leave the app.
 */

export const BACK_GUARD_STATE = { tensaiasobiGuard: true as const };

const GUARD_KEY = 'tensaiasobiGuard';

let installed = false;

export function isBackGuardState(state: unknown): boolean {
  return !!state && typeof state === 'object' && (state as Record<string, unknown>)[GUARD_KEY] === true;
}

/** Same path and query as now, with the hash stripped (the menu). */
export function menuUrl(location: Location = window.location): string {
  return `${location.pathname}${location.search}`;
}

function onPopState(event: PopStateEvent): void {
  if (!isBackGuardState(event.state) && !isBackGuardState(window.history.state)) return;
  // Re-arm so the next Back hits the sentinel again instead of leaving the app.
  window.history.pushState(null, '', window.location.href);
}

export function installBackGuard(): void {
  if (typeof window === 'undefined' || installed) return;
  installed = true;

  const current = window.location.href;
  window.history.replaceState(BACK_GUARD_STATE, '', menuUrl());
  window.history.pushState(null, '', current);
  window.addEventListener('popstate', onPopState);
}

/** Drop the listener so unit tests can install a fresh guard. */
export function resetBackGuardForTests(): void {
  if (!installed) return;
  installed = false;
  window.removeEventListener('popstate', onPopState);
}
