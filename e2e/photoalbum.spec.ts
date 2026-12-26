import { test, expect } from '@playwright/test';
import data from '../src/data/photoalbum.json' with { type: 'json' };

// /photoalbum/ and /photoalbum/memories/ link to standalone concept pages in public/photoalbum/.

const all = [...data.concepts.groups, ...data.memories.groups].flatMap((g) =>
  g.items.map((i) => ({ ...i, path: `/photoalbum/${g.dir}/${i.slug}/` })),
);

test('both galleries show every concept and link to each other', async ({ page }) => {
  await page.goto('/photoalbum/');
  await expect(page.locator('.concept')).toHaveCount(32);
  await page.locator('.concepts-more a').click();
  await expect(page).toHaveURL(/\/photoalbum\/memories\/$/);
  await expect(page.locator('.concept')).toHaveCount(5);
});

test('every concept page loads and links back', async ({ request }) => {
  for (const c of all) {
    const res = await request.get(c.path);
    expect(res.status(), c.path).toBe(200);
    const html = await res.text();
    expect(html, c.path).toContain('class="pa-bar"');
    // Inline scripts would need a CSP hash, and canvas leftovers would show as text.
    expect(html, c.path).not.toMatch(/<script(?![^>]*\bsrc=)|\{\{|fonts\.googleapis/);
  }
});

test('the three-step mockups move forward, wrap round and keep focus', async ({ page }) => {
  await page.goto('/photoalbum/branding/dialback/');
  const step = (n: number) => page.locator(`[data-step="${n}"]`);
  await expect(step(0).locator('[data-go="next"]')).toBeVisible();
  for (const n of [1, 2, 0]) {
    await page.locator('[data-go="next"]:visible').click();
    await expect(step(n).locator('[data-go="next"]')).toBeVisible();
    await expect(page.locator('[data-go]:visible')).toHaveCount(2);
    await expect(step(n).locator('[data-go]:focus')).toHaveCount(1);
  }
});

test('Slide night plays a photo picked from the device', async ({ page }) => {
  await page.goto('/photoalbum/memories/slide-night/');
  await page.locator('#file').setInputFiles('public/icon-192.png');
  await expect(page.locator('#cap')).toHaveText('Your photo 1 of 1');
  await expect.poll(() => page.locator('#img canvas').evaluate((c: HTMLCanvasElement) => c.width)).toBe(192);
});

test('Turn it over keeps what was written on the back', async ({ page }) => {
  await page.goto('/photoalbum/memories/turn-it-over/');
  await page.locator('#turn').click();
  await page.locator('#note').fill('We never did find the other shoe.');
  await page.reload();
  await expect(page.locator('#note')).toHaveValue('We never did find the other shoe.');
});
