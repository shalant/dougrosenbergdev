import { test, expect, type Page } from '@playwright/test';
import { settle } from './settle';

// Covers the shared ContactDialog/ContactForm introduced when every mailto:
// CTA sitewide was swapped for the real /api/contact form - see PORT_TODO.md.
// webdesign.spec.ts already covers the dialog opening/closing from
// webdesign's own trigger button; this file covers the header CTA (present
// on every page) and the homepage's simultaneous inline form + dialog form
// not colliding on ids.

// .nav-cta (desktop) and .nav-link--cta (inside the mobile hamburger menu)
// both exist in the DOM at every viewport - CSS just toggles which is
// visible - but on mobile the whole menu also stays hidden (visibility:
// hidden until #navItems gets .active) until #navToggle is clicked, so a
// bare visible-selector isn't enough there the way it is on desktop.
async function openContactDialogFromHeader(page: Page) {
  const desktopCta = page.locator('.nav-cta');
  if (await desktopCta.isVisible()) {
    await desktopCta.click();
    return;
  }
  await page.locator('#navToggle').click();
  await page.locator('.nav-link--cta').click();
}

test.describe('shared contact dialog', () => {
  test('header "get in touch" opens the dialog on a page with no bespoke contact UI', async ({ page }) => {
    await page.goto('/consulting');
    await openContactDialogFromHeader(page);
    const dialog = page.locator('#contactDialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('#dialog-contact-name')).toBeVisible();
    await page.locator('#closeContactDialog').click();
    await expect(dialog).toBeHidden();
  });

  test('a click outside the panel closes the dialog, a click inside or a drag that ends outside does not', async ({ page }) => {
    await page.goto('/consulting');
    await openContactDialogFromHeader(page);
    const dialog = page.locator('#contactDialog');
    await expect(dialog).toBeVisible();
    const box = (await dialog.boundingBox())!;

    // Inside, on the panel's own padding: stays open.
    await page.mouse.click(box.x + 6, box.y + 6);
    await expect(dialog).toBeVisible();

    // Pressed in a field, released on the backdrop (a text-selection drag): stays open.
    const field = page.locator('#dialog-contact-name');
    await field.fill('abc');
    const f = (await field.boundingBox())!;
    await page.mouse.move(f.x + 20, f.y + 10);
    await page.mouse.down();
    await page.mouse.move(3, 3, { steps: 4 });
    await page.mouse.up();
    await expect(dialog).toBeVisible();

    // A real click on the backdrop closes it.
    await page.mouse.click(3, 3);
    await expect(dialog).toBeHidden();
  });

  test('every former mailto CTA opens the same dialog instead of linking out', async ({ page }) => {
    await page.goto('/services');
    const triggers = page.locator('[data-contact-trigger]');
    await expect(triggers).toHaveCount(5);
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  });

  test('homepage inline form and header dialog form coexist without id collisions', async ({ page }) => {
    await page.goto('/');
    const inlineForm = page.locator('#contact-form');
    await expect(inlineForm).toBeVisible();

    await openContactDialogFromHeader(page);
    const dialogForm = page.locator('#dialog-contact-form');
    await expect(dialogForm).toBeVisible();

    // Both forms present at once with distinct ids - not the same node twice.
    await expect(page.locator('#contact-form, #dialog-contact-form')).toHaveCount(2);
  });
});

test.describe('contact success toast', () => {
  async function mockContactOk(page: Page) {
    await page.route('**/api/contact', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }),
    );
  }

  test('dialog submit closes the dialog and shows the toast', async ({ page }) => {
    await mockContactOk(page);
    await page.goto('/consulting');
    await openContactDialogFromHeader(page);
    const dialog = page.locator('#contactDialog');
    await dialog.locator('#dialog-contact-name').fill('Test Person');
    await dialog.locator('#dialog-contact-email').fill('test@example.com');
    await dialog.locator('#dialog-contact-message').fill('Hello there');
    await dialog.locator('button[type="submit"]').click();

    await expect(dialog).toBeHidden();
    await expect(page.locator('.contact-toast--visible')).toContainText('Message sent');
  });

  test('inline homepage submit scrolls to top and shows the toast', async ({ page }) => {
    await mockContactOk(page);
    await page.goto('/');
    const form = page.locator('#contact-form');
    await form.scrollIntoViewIfNeeded();
    await form.locator('#contact-name').fill('Test Person');
    await form.locator('#contact-email').fill('test@example.com');
    await form.locator('#contact-message').fill('Hello there');
    await settle(form.locator('button[type="submit"]'));
    await form.locator('button[type="submit"]').click();

    await expect(page.locator('.contact-toast--visible')).toContainText('Message sent');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(50);
  });
});

// The Worker answers a tripped honeypot with { ok: true } on purpose (so bots
// can't tell), which means the client can't use the response to decide whether
// the submit was real. GA4 counted ~170 contact_form_submit key events in 28
// days while the Leads table held zero real leads - bots filling every field.
test.describe('contact_form_submit GA4 event', () => {
  const submitted = (page: Page) =>
    page.evaluate(() =>
      ((window as any).dataLayer as ArrayLike<unknown>[]).some(
        (entry) => entry[0] === 'event' && entry[1] === 'contact_form_submit',
      ),
    );

  async function fillAndSubmit(page: Page, honeypot: string) {
    await page.route('**/api/contact', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }),
    );
    await page.goto('/');
    const form = page.locator('#contact-form');
    await form.scrollIntoViewIfNeeded();
    await form.locator('#contact-name').fill('Test Person');
    await form.locator('#contact-email').fill('test@example.com');
    await form.locator('#contact-message').fill('Hello there');
    if (honeypot) await form.locator('#contact-website').fill(honeypot, { force: true });
    await settle(form.locator('button[type="submit"]'));
    await form.locator('button[type="submit"]').click();
    await expect(page.locator('.contact-toast--visible')).toContainText('Message sent');
  }

  test('a real submit fires the event', async ({ page }) => {
    await fillAndSubmit(page, '');
    expect(await submitted(page)).toBe(true);
  });

  test('a submit with the honeypot filled does not fire the event', async ({ page }) => {
    await fillAndSubmit(page, 'https://spam.example');
    expect(await submitted(page)).toBe(false);
  });
});

test.describe('contact form validation', () => {
  test('marks bad fields, focuses the first, and clears the mark on edit', async ({ page }) => {
    let posted = false;
    await page.route('**/api/contact', (route) => {
      posted = true;
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await page.goto('/');
    const form = page.locator('#contact-form');
    const name = form.locator('#contact-name');
    const email = form.locator('#contact-email');
    const message = form.locator('#contact-message');

    // WebKit has no scroll anchoring: jumping down to the form starts the
    // lazy images above it loading, and as they size in they push the
    // button down between Playwright's scroll and its tap. Let them land.
    await form.scrollIntoViewIfNeeded();
    await page.waitForLoadState('networkidle');
    // The section's scroll entrance slides it up with an overshooting ease;
    // Firefox could read the button as stable at the top of the overshoot
    // and click where it no longer was (about 3 runs in 10 on 2026-10-25).
    await page.locator('#contact').evaluate((section) =>
      Promise.all(section.getAnimations({ subtree: true })
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {}))),
    );
    await form.locator('button[type="submit"]').click();
    await expect(name).toHaveAttribute('aria-invalid', 'true');
    await expect(message).toHaveAttribute('aria-invalid', 'true');
    await expect(name).toBeFocused();

    await name.fill('Test Person');
    await expect(name).not.toHaveAttribute('aria-invalid', 'true');
    await email.fill('not-an-email');
    await message.fill('Hello there');
    await form.locator('button[type="submit"]').click();
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await expect(form.locator('.contact-form-status')).toHaveText("That email address doesn't look right.");
    await expect(email).toBeFocused();
    expect(posted).toBe(false);
  });
});
