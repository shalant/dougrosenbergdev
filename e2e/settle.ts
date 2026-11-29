import type { Locator } from '@playwright/test';

// Scrolls to the target and waits until it has held still for 300ms. The site
// scrolls smoothly and sections slide in as they appear, so a click made too
// early can press on the target and release somewhere else: Firefox recorded
// pointerdown on the Send button and the click on the form, 100px further down
// the page, with no submit (2026-11-28). Playwright's own stability check
// passed first.
export async function settle(target: Locator) {
  await target.scrollIntoViewIfNeeded();
  await target.evaluate((el) => new Promise<void>((resolve) => {
    let last = NaN;
    let since = performance.now();
    const tick = () => {
      const top = el.getBoundingClientRect().top;
      const now = performance.now();
      if (top !== last) {
        last = top;
        since = now;
      }
      if (now - since > 300) resolve();
      else requestAnimationFrame(tick);
    };
    tick();
  }));
}
