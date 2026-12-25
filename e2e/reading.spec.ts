import { test, expect, type Page, type Locator } from '@playwright/test';

// /reading: a shelf with one spine per subject (2026-12-12). Opening a subject adds a spine for
// each of its papers and article groups; picking one leans it 30 degrees and narrows the panel.

const topic = (page: Page, name: string) => page.locator('.spine--topic', { hasText: name });
const books = (page: Page) => page.locator('.spine--group:not(.is-closing)');

// Every spine carries a 3D transform, so read the matrix3d: the first two entries give the rotation.
const angle = (loc: Locator) =>
  loc.evaluate((e) => {
    const m = getComputedStyle(e).transform;
    if (m === 'none') return 0;
    const v = m.replace(/^matrix3d\(|^matrix\(|\)$/g, '').split(',').map(parseFloat);
    return Math.round((Math.atan2(v[1], v[0]) * 180) / Math.PI);
  });

// The shelf is one row if every upright spine ends on the same line.
const rows = (page: Page) =>
  page.locator('.shelf').evaluate((el) =>
    new Set(
      [...el.querySelectorAll<HTMLElement>('.spine:not([aria-current="true"])')].map((s) => s.offsetTop + s.offsetHeight),
    ).size);

test.describe('/reading', () => {
  test('title, subtitle and a nav link that lands here', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('.nav-items a.nav-link[href="/reading"]');
    await expect(link).toHaveCount(1);
    // At 1080px and below the links live in the hamburger sheet.
    if (!(await link.isVisible())) await page.locator('#navToggle').click();
    await link.click();
    await expect(page).toHaveURL(/\/reading\/?$/);
    await expect(page.locator('h1')).toHaveText("What I'm Reading");
    await expect(page.locator('.reading-head__sub')).toContainText('Yes, I read');
    await expect(page.locator('.nav-link[href="/reading"]'), 'the current page is marked in the nav').toHaveClass(/active/);
  });

  test('loads with one spine per subject, the first open and its panel the only one showing', async ({ page }) => {
    await page.goto('/reading');
    await expect(page.locator('.spine--topic')).toHaveCount(4);
    await expect(page.locator('.spine--topic[aria-expanded="true"]')).toHaveCount(1);
    await expect(books(page)).toHaveCount(1);
    await expect(page.locator('.paper:visible')).toHaveCount(1);
    await expect(page.locator('.paper.is-current h2')).toHaveText('AI math and theory');
  });

  test('a subject opens into its paper and groups, and closes again with its panel', async ({ page }) => {
    await page.goto('/reading');
    const dotnet = topic(page, 'C# and .NET');
    await dotnet.click();
    await expect(dotnet).toHaveAttribute('aria-expanded', 'true');
    await expect(books(page).locator('.spine__label')).toHaveText(['Monad Manifesto', 'Upgrading to .NET 11', 'Blazor', 'My white papers', 'EF Core and data access', 'Sign-in, cookies and proxies']);
    await expect(page.locator('.paper.is-current h2')).toHaveText('C# and .NET');
    await dotnet.click();
    await expect(dotnet).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.spine--group')).toHaveCount(0);
    await expect(page.locator('.paper:visible')).toHaveCount(0);
    // Reopening straight away must not be wiped out by the closing animation.
    await dotnet.click();
    await dotnet.click();
    await dotnet.click();
    await expect(books(page)).toHaveCount(6);
    await expect(page.locator('.paper.is-current h2')).toHaveText('C# and .NET');
  });

  test('picking a book leans it 30 degrees and narrows the panel to it', async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto('/reading');
    await topic(page, 'C# and .NET').click();
    const blazor = books(page).filter({ hasText: 'Blazor' });
    await blazor.click();
    await expect(blazor).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => angle(blazor), { message: 'the picked spine leans 30 degrees' }).toBe(30);
    await expect(page.locator('.paper.is-current [data-group]:visible')).toHaveCount(1);
    await expect(page.locator('.paper.is-current .articles h3:visible')).toHaveText(['Blazor']);
    await page.mouse.move(0, 0);
    await expect.poll(() => angle(topic(page, 'UX and CSS'))).toBe(0);
    await expect.poll(() => rows(page)).toBe(1);
    // The key brings the whole list back.
    await page.locator('.stop', { hasText: 'C# and .NET' }).click();
    await expect(page.locator('.paper.is-current [data-group]:visible')).toHaveCount(6);
    await expect(page.locator('.spine[aria-current="true"]')).toHaveCount(0);
  });

  test('a long group shows five links until asked for the rest', async ({ page }) => {
    await page.goto('/reading');
    await topic(page, 'C# and .NET').click();
    const upgrading = page.locator('.paper.is-current .articles section', { hasText: 'Upgrading to .NET 11' });
    await expect(upgrading.locator('li:visible')).toHaveCount(5);
    await upgrading.getByRole('button', { name: 'show all 6' }).click();
    await expect(upgrading.locator('li:visible')).toHaveCount(6);
  });

  test('a hash opens that subject, and the arrow keys move along the shelf', async ({ page }) => {
    await page.goto('/reading#paper-3');
    await expect(page.locator('.paper.is-current h2')).toHaveText('C# and .NET');
    await topic(page, 'C# and .NET').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(topic(page, 'UX and CSS')).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.paper.is-current h2')).toHaveText('UX, accessibility and CSS');
    await page.keyboard.press('ArrowRight');
    await expect(books(page).first()).toBeFocused();
    await expect(books(page).first()).toHaveAttribute('aria-current', 'true');
  });

  test('works without JavaScript: every panel is readable', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/reading');
    await expect(page.locator('.paper:visible')).toHaveCount(4);
    await expect(page.locator('.articles a:visible')).toHaveCount(43);
    await ctx.close();
  });

  test('spine labels are readable on their color in every theme', async ({ page }) => {
    for (const theme of ['dark', 'light', 'steel']) {
      await page.goto(`/reading?theme=${theme}`);
      await expect(books(page)).toHaveCount(1);
      const ratios = await page.locator('.spine').evaluateAll((els) => {
        // Painting to a canvas converts any color syntax (color-mix included) to sRGB bytes.
        const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
        const lum = (css: string) => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = css;
          ctx.fillRect(0, 0, 1, 1);
          const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        return els.map((e) => {
          const cs = getComputedStyle(e);
          const [hi, lo] = [lum(cs.color), lum(cs.backgroundColor)].sort((a, b) => b - a);
          return (hi + 0.05) / (lo + 0.05);
        });
      });
      for (const [i, r] of ratios.entries()) expect(r, `${theme}: spine ${i}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  // One row, nothing pushed off the shelf, whichever subject is open.
  for (const width of [320, 390, 768]) {
    test(`the shelf stays on one row at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/reading');
      await page.evaluate(() => document.fonts.ready);
      const shelf = page.locator('.shelf');
      for (let i = 1; i < 4; i++) {
        await page.locator('.spine--topic').nth(i).dispatchEvent('click');
        const outside = await shelf.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return [...el.querySelectorAll('.spine')].filter((s) => {
            const r = s.getBoundingClientRect();
            return r.left < box.left - 1 || r.right > box.right + 1;
          }).length;
        });
        expect(outside, `subject ${i} open: spines cut off`).toBe(0);
        expect(await rows(page), `subject ${i} open: more than one row`).toBe(1);
      }
    });
  }

  test('no horizontal scroll on a phone, in every theme', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    for (const theme of ['dark', 'light', 'steel']) {
      await page.goto(`/reading?theme=${theme}`);
      await page.locator('.shelf').waitFor();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${theme}: page scrolls sideways`).toBe(true);
    }
  });

  test('articles sit in their subject panel: ten groups, forty-three outside links', async ({ page }) => {
    await page.goto('/reading');
    await expect(page.locator('.articles h3')).toHaveText(['Releases and deployment', 'Memory and App Service health', 'Type and design for 2027', 'Accessibility', 'CSS and Sass', 'Upgrading to .NET 11', 'Blazor', 'My white papers', 'EF Core and data access', 'Sign-in, cookies and proxies']);
    const links = page.locator('.articles a');
    await expect(links).toHaveCount(43);
    for (const link of await links.all()) await expect(link).toHaveAttribute('href', /^https:/);
    await topic(page, 'UX and CSS').click();
    await expect(page.locator('.paper.is-current .articles a')).toHaveCount(11);
  });

  test('links inside a panel resolve (posts and the source)', async ({ page, request }) => {
    await page.goto('/reading');
    const hrefs = await page.locator('.paper a[href^="/blog/"]').evaluateAll((els) => els.map((e) => (e as HTMLAnchorElement).getAttribute('href')));
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of new Set(hrefs)) {
      const res = await request.get(h as string);
      expect(res.status(), `${h} should resolve`).toBe(200);
    }
  });
});
