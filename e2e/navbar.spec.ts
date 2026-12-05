import { test, expect, type Page } from '@playwright/test';

// Guards the shape of the header, not its pixels. A screenshot comparison would need baselines
// made on the same fonts and renderer as CI (Linux), which cannot be made on a developer's
// machine, so these are geometry assertions that hold on any platform: one row, links centered,
// nothing overflowing or colliding, at the widths and in every theme where the layout has
// broken before (the 820-960px dead zone, a CTA clipped off the edge, uneven gaps).
// Chromium only: it is about layout, not about browser engines.

const THEMES = ['dark', 'light', 'steel'] as const;
// The breakpoint moved from 960 to 1080 on 2026-11-23 when the fifth link ("reading") was
// added: five links need about 1040px, so the row now holds from 1081 up.
const DESKTOP_WIDTHS = [1440, 1280, 1160, 1100, 1081];
const MOBILE_WIDTHS = [1080, 1000, 960, 830, 600, 390];

type Box = { x: number; y: number; width: number; height: number };

async function box(page: Page, selector: string): Promise<Box> {
  const b = await page.locator(selector).first().boundingBox();
  expect(b, `${selector} should be visible`).not.toBeNull();
  return b as Box;
}

const centerY = (b: Box) => b.y + b.height / 2;

async function open(page: Page, width: number, theme: string) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(`/?theme=${theme}`);
  await page.locator('.navbar-content').waitFor();
}

test.describe('navbar layout', () => {
  test.beforeEach(({ browserName }) => {
    test.skip(browserName !== 'chromium', 'layout geometry only needs one engine');
  });

  for (const width of DESKTOP_WIDTHS) {
    test(`${width}px: one row, links centered, nothing overflowing or colliding, in every theme`, async ({ page }) => {
      for (const theme of THEMES) {
        const where = `${width}px ${theme}`;
        await open(page, width, theme);

        const logo = await box(page, '.logo-section');
        const links = await box(page, '.nav-items');
        const cta = await box(page, '.nav-cta');
        const toggle = await box(page, '.theme-toggle');

        // One row: every part's vertical center sits on the logo's, so nothing wrapped or dropped.
        for (const [name, b] of [['links', links], ['cta', cta], ['toggle', toggle]] as const) {
          expect(Math.abs(centerY(b) - centerY(logo)), `${where}: ${name} is off the row`).toBeLessThan(2);
        }

        // The hamburger belongs to the narrow layout only.
        await expect(page.locator('.nav-toggle'), `${where}: hamburger`).toBeHidden();

        // The links are centered in the space between the logo and the actions.
        const actionsLeft = cta.x;
        const middle = (logo.x + logo.width + actionsLeft) / 2;
        expect(Math.abs(links.x + links.width / 2 - middle), `${where}: links are not centered`).toBeLessThan(3);

        // Nothing collides, with room to breathe.
        expect(links.x - (logo.x + logo.width), `${where}: logo and links too close`).toBeGreaterThanOrEqual(16);
        expect(cta.x - (links.x + links.width), `${where}: links and CTA too close`).toBeGreaterThanOrEqual(16);

        // Nothing is clipped off the right edge, and the page does not scroll sideways.
        expect(toggle.x + toggle.width, `${where}: toggle past the edge`).toBeLessThanOrEqual(width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${where}: horizontal scroll`).toBe(true);

        // Each of the five top-level links has one 14px glyph (added 2026-11-17; "reading" made it five on 2026-11-23), and they share one size and weight.
        await expect(page.locator('.nav-items > li:not(.nav-sheet-only) > .nav-link:not(.nav-link--cta) .nav-glyph'), `${where}: glyphs`).toHaveCount(5);
        const glyphSizes = await page.evaluate(() =>
          [...document.querySelectorAll('.nav-items > li:not(.nav-sheet-only) .nav-glyph')].map((g) => `${g.getBoundingClientRect().width}x${g.getBoundingClientRect().height}`),
        );
        expect(glyphSizes, `${where}: glyphs are not all 14x14`).toEqual(['14x14', '14x14', '14x14', '14x14', '14x14']);
        const looks = await page.evaluate(() =>
          [...document.querySelectorAll('.nav-items > li:not(.nav-sheet-only) > .nav-link:not(.nav-link--cta)')].map((a) => {
            const c = getComputedStyle(a);
            return `${c.fontSize}/${c.fontWeight}/${c.paddingLeft}`;
          }),
        );
        expect(new Set(looks).size, `${where}: links differ in size, weight or padding: ${looks.join(' ')}`).toBe(1);
      }
    });
  }

  for (const width of MOBILE_WIDTHS) {
    test(`${width}px: collapsed into the hamburger, controls pinned right, sheet opens`, async ({ page }) => {
      for (const theme of THEMES) {
        const where = `${width}px ${theme}`;
        await open(page, width, theme);

        const logo = await box(page, '.logo-section');
        const toggle = await box(page, '.theme-toggle');
        const burger = await box(page, '.nav-toggle');

        await expect(page.locator('.nav-cta'), `${where}: desktop CTA`).toBeHidden();
        await expect(page.locator('.nav-items'), `${where}: sheet starts closed`).toBeHidden();

        // Logo, ball and hamburger share a row; the controls hug the right edge.
        expect(Math.abs(centerY(toggle) - centerY(logo)), `${where}: ball off the row`).toBeLessThan(2);
        expect(Math.abs(centerY(burger) - centerY(logo)), `${where}: hamburger off the row`).toBeLessThan(2);
        expect(toggle.x + toggle.width, `${where}: ball overlaps the hamburger`).toBeLessThanOrEqual(burger.x + 1);
        expect(width - (burger.x + burger.width), `${where}: hamburger not at the edge`).toBeLessThan(24);
        expect(logo.x + logo.width, `${where}: logo runs into the ball`).toBeLessThan(toggle.x);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${where}: horizontal scroll`).toBe(true);

        // The sheet opens with six links (about and skills are sheet-only) and a CTA, and closes again.
        await page.locator('#navToggle').click();
        await expect(page.locator('.nav-items'), `${where}: sheet opens`).toBeVisible();
        await expect(page.locator('.nav-items > li > .nav-link:not(.nav-link--cta):visible')).toHaveCount(6);
        await expect(page.locator('.nav-link--cta')).toBeVisible();
        await page.locator('#navToggle').click();
        await expect(page.locator('.nav-items'), `${where}: sheet closes`).toBeHidden();
      }
    });
  }

  test('phone sheet: covers the hero button when upright', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.locator('#navToggle').click();
    await expect
      .poll(async () => (await box(page, '.nav-items')).height + (await box(page, '.nav-items')).y)
      .toBeGreaterThan((await box(page, '.hero-inline-cta')).y + (await box(page, '.hero-inline-cta')).height);
  });

  // No scrolling before the check: a button that has to be scrolled to reads as missing on a phone.
  for (const [width, height] of [[640, 300], [800, 300], [915, 360]]) {
    test(`phone sheet: ${width}x${height} sideways shows every link and the button without scrolling`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await page.locator('#navToggle').click();
      for (const link of await page.locator('.nav-items > li > .nav-link:visible').all()) {
        await expect(link).toBeInViewport({ ratio: 1 });
      }
      await expect(page.locator('.nav-link--cta')).toBeInViewport({ ratio: 1 });
    });
  }

  test('phone sheet: rows animate in, and hold still under reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const rowAnimation = () => page.locator('.nav-items > li').first().evaluate((li) => getComputedStyle(li).animationName);
    await page.goto('/');
    await page.locator('#navToggle').click();
    expect(await rowAnimation()).toContain('sheetRow');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await rowAnimation()).toBe('none');
  });

  // The right-hand section rail uses the same hexagon glyph family as the top nav (2026-11-19):
  // seven glyphs, each with base strokes and exactly one lit part, and the lit part (only) takes
  // the accent for the current section.
  test('section rail: seven two-tone glyphs, and the lit part marks the current section', async ({ page }) => {
    for (const theme of THEMES) {
      await open(page, 1280, theme);
      await page.evaluate(() => document.getElementById('about')?.scrollIntoView());
      await expect(page.locator('.vertical-section-nav.past-hero'), `${theme}: rail reveals past the hero`).toBeVisible();
      const items = page.locator('.vsn-item');
      await expect(items, `${theme}: seven rail items`).toHaveCount(7);
      for (let i = 0; i < 7; i++) {
        await expect(items.nth(i).locator('.vsn-icon .base').first(), `${theme}: item ${i} has base strokes`).toBeAttached();
        expect(await items.nth(i).locator('.vsn-icon .lit').count(), `${theme}: item ${i} has a lit part`).toBeGreaterThan(0);
      }
      const strokeOf = (sel: string) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).stroke);
      const accentStroke = async () => {
        const probe = page.locator('.vsn-item.active .vsn-icon .lit');
        await expect(probe.first(), `${theme}: a section is current`).toBeAttached();
        return probe.first().evaluate((e) => getComputedStyle(e).stroke);
      };
      await expect.poll(accentStroke, { message: `${theme}: current section's lit part differs from a resting one` })
        .not.toBe(await strokeOf('.vsn-item:not(.active) .vsn-icon .lit'));
    }
  });

  // The rail also shows progress down the page (2026-11-19): --vsn-p is a fractional index, the
  // hairline under icon k fills as it goes from k to k+1, and passed sections get .passed.
  test('section rail: the progress line grows with the scroll and marks passed sections', async ({ page }) => {
    await open(page, 1280, 'steel');
    const p = () => page.locator('#verticalSectionNav').evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--vsn-p')));
    // Computed background-size keeps its percentage, so this is the filled share of the segment: 0 to 100.
    const segHeight = (k: number) =>
      page.locator('.vsn-item').nth(k).evaluate((el) => parseFloat(getComputedStyle(el, '::after').backgroundSize.split(' ')[1]));
    // The page smooth-scrolls, so wait until the scroll position has stopped changing.
    const settle = () =>
      page.evaluate(
        () =>
          new Promise<void>((done) => {
            let last = -1;
            let still = 0;
            const tick = () => {
              if (Math.abs(window.scrollY - last) < 1) {
                if (++still >= 8) return done();
              } else still = 0;
              last = window.scrollY;
              requestAnimationFrame(tick);
            };
            tick();
          }),
      );
    const seen: number[] = [];
    for (const id of ['about', 'experience', 'casual', 'contact']) {
      await page.evaluate((s) => document.getElementById(s)?.scrollIntoView(), id);
      await settle();
      seen.push(await p());
    }
    expect(seen, `p never decreases as the page scrolls down: ${seen.join(' < ')}`).toEqual([...seen].sort((a, b) => a - b));
    expect(seen[3], 'p is near the end at the contact section').toBeGreaterThan(5);
    expect(seen[0], 'p is small at the about section').toBeLessThan(2);

    // At the contact section, the first segment is full, and passed sections are marked.
    expect(await segHeight(0), 'first segment is full once the page is past it').toBeCloseTo(100, 0);
    expect(await page.locator('.vsn-item.passed').count(), 'sections above the current one are passed').toBeGreaterThanOrEqual(4);

    // Back at the top of the rail, nothing is filled or passed.
    await page.evaluate(() => document.getElementById('work')?.scrollIntoView());
    await settle();
    expect(await segHeight(3), 'a later segment is empty while still at work').toBeCloseTo(0, 0);
  });

  test('hovering a link draws its hairline; the current section keeps it', async ({ page }) => {
    await open(page, 1280, 'dark');
    const link = page.locator('.nav-link[href="/blog"]');
    const widthOf = () => link.evaluate((a) => parseFloat(getComputedStyle(a).backgroundSize));
    expect(await widthOf()).toBe(0);
    await link.hover();
    await expect.poll(widthOf).toBeGreaterThan(20);
  });
});
