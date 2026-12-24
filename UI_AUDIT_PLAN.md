# Homepage UI Audit Plan

Started 2026-10-25. Goal: take the homepage (`/`) from the audit's **68/100** (roughly better than 75-80% of developers with ~4 years' experience) to **85+**, which is the bar for "better than 95%". The audit screenshots were taken at 1440px and 390px wide, in dark and light themes, from a production build of `master` at `3ceaf92`.

**Closed 2026-10-25 at 85/100** (re-audit of the live site after #59, scored on the same seven areas). The goal is met. What's left is deliberate or minor; see "Closing re-audit" at the end of the branch sections.

The work is split into five branches. Each one branches from a freshly pulled `master` after the previous branch has merged, because they touch the same section headers and CSS.

## How every branch runs

1. `git switch master && git pull`, then create the branch.
2. **Before:** build `master` and capture screenshots with `scripts/ui-shots.mjs` (added in branch 1). It covers the sections the branch touches at desktop and mobile widths, in dark and light themes.
3. Make the change.
4. **Verify:** `npm run build`, `npm run test:unit`, `npm run verify-csp`, `npm run test:e2e` (all five browsers), `node scripts/check-links.mjs`, and `npx lhci autorun`. Accessibility, best-practices and SEO must stay at 1.0.
5. **After:** capture the same screenshots and publish a private **before/after Artifact** that shows them side by side with a re-score. Doug reviews it, and nothing is committed until he approves. Revise and republish as often as needed.
6. On approval, commit and push the branch, then open a PR. The no-commit window (8:30am-5pm CT, Mon-Fri) still applies. **Merging to `master` is the deploy** (Cloudflare git integration), so merge only when Doug says to. Afterwards, confirm the merge commit appears under Deployments and check the live page.
7. Update this file's status line, plus `DESIGN_NOTES.md` and `PORT_TODO.md` where relevant, in the same branch.

## Kept on purpose (not part of this plan)

- **The `login` nav link stays at full nav visibility.** It was kept out of the `more` dropdown deliberately so Doug can demo the admin app in interviews (see `PORT_TODO.md`, 2026-09-21).
- **All entrance motion Doug restored on 2026-10-18 stays:** section fade/slide, `h2` `fadeInDown`, chip stagger and the scroll-arrow bounce (see `DESIGN_NOTES.md` principle 5).
- **No new colors or type families.** Every change reuses the navy, teal and brass tokens and the three existing font families.
- **No invented copy.** Anything client-facing that needs new wording is flagged for Doug to write or approve.

---

## Branch 1: `ui-audit-tells-cleanup`, remove the AI-site tells

**Status:** approved by Doug from the before/after artifact and committed on `ui-audit-tells-cleanup-2026-10-25` (2026-10-25). He liked the eyebrows as a look but agreed they read as an AI tell. Branch 3 may give section headings a device that is specific to this site in their place.
- **Verified:** build, `test:unit` (9/9), `verify-csp`, `test:e2e` (181 passed, 4 skipped), `check-links`, and Lighthouse (accessibility, best-practices and SEO assertions all passed).
- **Also fixed:** a Firefox flake in `e2e/contact.spec.ts` that predates this branch. It failed 3 of 10 runs on `master`. Now 75/75 across all five browsers.
- **Left as is:** the Music caption text is unchanged and still reads `Better Than TV — live`, because no new wording has been confirmed. Only its styling changed.

**Expected gain:** about +6.

The page currently uses patterns that `CLAUDE.md` and `DESIGN_NOTES.md` list as banned.

- **Remove the `// eyebrow` labels** (`.section-eyebrow`) from About, Experience, Skills, Casual, Music and Contact. Also check other pages that use the class.
- **Remove tracked ALL-CAPS text.** Change these to sentence or lower case with normal letter spacing: the Skills category labels (`LANGUAGES`...), the GitHub stat labels, `DOWNLOAD RÉSUMÉ`, `SEND MESSAGE`, the contact form labels, and the Music photo caption.
- **Use monospace only for facts.** Switch these to Montserrat: nav links, the footer `// douglas rosenberg`, hobby details, collaborator chips, `Visit <company>` links, and the `// discography` and `// performed with` labels. Keep monospace for dates, numbers, percentages and the heatmap month labels.
- **Footer:** remove the middle-dot string `© 2026 · built with Astro`. The footer is sitewide, so check every page.
- **Music caption:** `Better Than TV — live` is an em-dash label, and the image is the album cover, not a live shot. **Doug to confirm the wording.**
- **Emoji:** remove the 🛠️ and 🎨 still in `aboutme.json`'s `detailOrQuote` (shown in About's pull-quote).
- **Tooling:** add `scripts/ui-shots.mjs`. It captures per-section screenshots with the fixed header hidden and waits long enough for entrance animations to finish. The audit's element screenshots came out wrong without both of those.
- **Docs:** record the removals in `DESIGN_NOTES.md`.

## Branch 2: `ui-audit-selected-work`, show client work on the homepage

**Status:** approved by Doug from the before/after artifact (four revisions) and committed on `ui-audit-selected-work-2026-10-25` (2026-10-25). This branch was cut from `ui-audit-skills-section-2026-10-25` rather than a fresh `master`, at Doug's request, so it carries that branch's plan update instead of a separate docs PR.
- **Picks:** ArborKin (large), Hardware Etc, Guacamayo: a C# full-stack app, a small-business client site and a musician site, so the strip shows C# full-stack depth alongside client sites. ArborKin leads because Doug rates it his strongest work by a wide margin (C#, complex RBAC, 593 tests per the FamilyTree README as of 2026-10-25); its strip image is the dark-theme tree view. The proposed Sonus Construction was dropped on 2026-10-25 after Doug judged its screenshots weak; it's still on `/webdesign`. The picks live in `siteproperties.json` as the ordered `featuredWork` list of `{ slug, image }`; the first gets the large slot. Each `image` is a file in `src/assets/images/webdesign/` used only by this strip (the build fails with a message naming the file if it's missing).
- **Screenshots:** Hardware Etc's strip image is a fresh capture of the live hardwareetc.net homepage (1440px viewport at 2x, 2026-10-25), because the case study's existing hero crop read poorly as a thumbnail. ArborKin and Guacamayo reuse case-study images. The case-study pages themselves are unchanged.
- **Also changed:** the hero's scroll arrow now lands on `#work` instead of `#about`. ArborKin's case-study numbers in `webdesign.json` were stale (`~8k` lines, 12 migrations, 11 xUnit tests). They now read ~14k lines of C# (application code, excluding tests and migrations), 18 EF migrations and 593 automated tests, counted from the `shalant/FamilyTree` repo and README on 2026-10-25. Its `industry` line now names C#/.NET and role-based access control. The 2026-09 blog post's older figures were left as they were, since the post is dated.
- **Verified:** build, `test:unit` (9/9), `verify-csp`, `test:e2e` (190 passed, 5 skipped), `check-links`, and Lighthouse (accessibility, best-practices and SEO assertions all passed). The new selected-work and view-transition tests also passed 85/85 with `--repeat-each=5`.
- **Copy still open:** the heading "Selected Work", the link "all web design work" and Guacamayo's third-person `industry` line ("Doug's own band site") shipped as-is. Doug hasn't confirmed them.

**Expected gain:** about +6.

The site targets small-business and musician clients, yet `/` reads like a résumé. This branch adds a selected-work strip directly after the hero.

- **New component** `SelectedWork.astro`, driven by `webdesign.json`. A `featuredOnHome` flag (or an ordered slug list in `siteproperties.json`) decides which projects show, so BackendTools can still write the data.
- **Layout:** one large project plus two stacked, not three identical cards. Corners are sharp because this is content, not a control. Each item shows the hero screenshot, name and industry.
- **Images:** the screenshots live in `public/images/webdesign/`. To get a responsive `srcset`, they'll be routed through `astro:assets` (copy or import from `src/assets`), following the hero portrait's pattern.
- **Transitions:** each project name gets the existing `vt-wd-<slug>` name so it morphs into the case-study title. `e2e/view-transitions.spec.ts` already enforces that names are unique on each page.
- **Navigation:** add the strip to `VerticalSectionNav` and to the "on this page" group of the header's `more` menu.
- **Tests:** an e2e test that each item links to its case study.
- **Doug to pick the three projects.** Proposed: Hardware Etc (a small business with a before/after story), Guacamayo (musician) and Sonus Construction (small business).

## Branch 3: `ui-audit-section-rhythm`, vary the sections and tame the background

**Status:** built on `ui-audit-section-rhythm-2026-10-25` (2026-10-25), approved by Doug and committed as `ebe0a84` (2026-10-25). Stacked on branch 2 (`1feb271`) rather than a freshly merged `master`, because Doug asked to keep going before branch 2 merged. Branches 2 and 3 (and the branch 5 docs commit) shipped together in PR #57, merged 2026-10-25 as `bd25e5f`; the live site showed the selected-work strip and two-column Contact afterward.
- **Gap:** one rule, `h2:has(+ .section-divider)`, sets every section heading's bottom margin to 0.75rem, replacing the per-section 2.5-3.5rem that left the waveform about 80px below its heading. The waveform's own bottom margin went from 1.75rem to 2.5rem so the header group still has room before the content.
- **Background:** the first build deleted the Bauhaus layers on About, Experience, Skills, Casual and Contact. Doug reversed that on 2026-10-25: he likes the texture, and at most one homepage section may go without it. That section is the selected-work strip. Every other section keeps its layer at its old opacity. To remove the seams instead, the About, Experience, Casual, Music and Contact layers are now boxes shaped like the 2:3 artwork, with a mask that fades out the open edge. Before, the image stopped partway across a full-width box and left a hard line. Skills is full-bleed `cover`, so it had no seam and is unchanged. Music's layer moved from the left to the right edge, because the photo panel now covers the left.
- **Music:** the photo is a panel flush with the viewport's left edge (46% of the width), pinned while the text scrolls; the heading moved into the text column. The letterbox bars are cropped with `aspect-ratio` and `object-fit: cover`, not by editing the JPEG. The discography rows share one column grid through `subgrid`. Below 1050px the photo runs full width above the text.
- **Contact:** two columns, pitch left and form right, with the frosted card (`.contact-glass`) removed. The form's centered 420px column is dropped only inside `.contact-container`, since the header dialog renders the same form.
- **Casual:** container widened from 900px to the shared 1180px so content starts at x=194, with the description and the hobby grid capped at 760px. Hobbies are a 2×2 grid (one column below 600px).
- **Verified:** build, `test:unit` (9/9), `verify-csp`, `test:e2e` (190 passed, 5 skipped, Playwright's own exit code 0), `check-links`, and Lighthouse (accessibility, best-practices and SEO assertions passed; performance gave its usual local warning).

**Expected gain:** about +5.

- **Spacing:** close the gap of about 80px between each `h2` and its brass waveform.
- **Background motif:** ~~keep the Bauhaus layer strong in the hero and the Music section, and remove it or turn it way down elsewhere~~ (overruled 2026-10-25: keep the texture everywhere except one section). Fix the hard seams in Casual (a vertical edge at about x=630) and behind Contact.
- **Break the repeated layout twice:**
  - **Music** becomes a full-bleed spread with the sax photo as a large panel. Also fix the photo's black letterbox bars and align the discography columns on one grid.
  - **Contact** becomes left-aligned and two columns, with the pitch on the left and the form on the right. That replaces the centered heading and the card-inside-a-section.
- **Casual:** line its content up with the shared left edge (it starts at x=334 while the other sections start at x=194), and change the hobby cards from an uneven 1/2/1 wrap to a regular 2×2 grid.
- **Motion:** the restored entrance animations stay as they are.

## Branch 4: `ui-audit-hero-contrast`, client-facing hero and readable body text

**Status:** contrast and mobile work built on `ui-audit-hero-contrast-2026-10-25` (2026-10-25), stacked on branch 3 (`0a875fd`, already on `master` via #57). Approved by Doug from the before/after artifact (two revisions) and committed.
- **Hero subtitle:** Doug picked option A (2026-10-25): "Full-stack .NET developer in Chicago. I build ERP systems for organizations and custom websites for small businesses." It lives in `aboutme.json` as `heroSubtitle`. Before, the hero took the first sentence of `detailOrQuote`, which About also shows in full, so the sentence appeared twice; now it appears once.
- **Mobile hero:** stays centered. A left-aligned version was built and dropped: Doug prefers centered on a phone. The "centered hero" tell is the desktop two-button template, and the short subtitle A takes care of centered text's readability cost.
- **Expected gain:** about +3.
- **Dark-mode contrast** (text blended over the section background):
  - Hero subtitle: 0.55 → 0.78 opacity, 5.7 → 7.4:1.
  - Experience bullets: 0.865rem/300/55% → 0.95rem/400/75%, 5.6 → 9.5:1. Light mode already used that size and weight.
  - Inactive tab titles: 0.38 → 0.62.
  - About "currently" paragraph: 0.9rem/50% → 1rem/70%.
  - Discography artist: 3.3:1 (failing AA) → 6.9:1.
- **Experience tab logos:** they sit on the fixed light plate that `.tech-chip__logo-wrap--light` already uses, and the inactive dim went from `grayscale(70%) brightness(0.9)` to `grayscale(40%)`. Tackle's and Shift's dark wordmarks disappeared on the old navy disc.
- **Ghost numeral:** removed `.experience-detail__num-bg`, a 4% teal `01` that was invisible in practice.
- **Contact inputs:** the border went from 20% teal (about 1.4:1) to 45% text color, which is 60% in light mode. Measured 4.1:1 dark and 3.3:1 light, against WCAG 1.4.11's 3:1. Focus now shows a solid teal border.
- **Verified:** build, `test:unit` (9/9), `verify-csp`, `check-links`, `test:e2e` (190 passed, 5 skipped, exit 0), and Lighthouse (accessibility, best-practices and SEO passed; performance gave its usual local warning). In the first full e2e run, Firefox's "inline homepage submit scrolls to top and shows the toast" timed out once waiting for the toast. It then passed 5 of 5 times alone, and the full rerun passed, so it was flaky under load rather than broken by this branch. After subtitle A went in, the same thing happened to a different test: WebKit's "theme toggle switches light/dark" timed out once on the click. It passed 5 of 5 times alone, and the full rerun passed (190 passed, 5 skipped, exit 0). Two different one-off timeouts across runs point to suite-level flakiness worth a separate look, not to this branch.

- **Hero subtitle:** replace the ERP/data-masking résumé sentence with a line aimed at clients. **Doug writes or approves the copy.** Claude can draft options, but nothing goes on the page unapproved. Also raise its opacity from 0.55.
- **About pull-quote:** stop repeating the hero sentence word for word.
- **Mobile hero:** left-align it instead of centering, and tighten the subtitle so part of the portrait shows in the first 844px of height.
- **Contrast pass:**
  - Experience bullets: currently 0.865rem, weight 300, 55% opacity.
  - Inactive Experience tab logos: Tackle and Shift are nearly invisible.
  - The faint `01` ghost numeral.
  - Contact input borders.

  Check every change against WCAG AA and keep the Lighthouse accessibility score at 1.0.

## Branch 5: `ui-audit-skills-section`, Skills and GitHub stats

**Status:** closed with no code change (2026-10-25). Doug tried monochrome logos in a before/after and preferred the brand colors on every chip, so the Skills chips stay as they were, including the Syncfusion and DevExpress plates. He also chose to keep all six GitHub tiles and the full-year heatmap. The estimate below was not earned.

**Expected gain:** about +2.

- **Logo chips:** render vendor logos in one color so purple, orange and red don't leak into the palette, and stop Syncfusion and DevExpress from rendering as white chips.
- **Chip layout:** reduce the uniform chip wall. A good option is plain text lists per category, keeping icons only where they help.
- **GitHub stats:** **Doug decides** whether to drop `current streak` and `years active`, and whether the heatmap should keep showing the quiet Feb-May stretch or switch to a shorter window. The data is real, so this is a framing choice, not a correction.

## Re-audit after branch 4, and branch 6: `ui-audit-final-polish`

**Re-audit (2026-10-25, live site after #58):** **82/100**, not the 87 the running estimates added up to. Each branch had been scored by adding its planned gain, without re-auditing the page. Scores by area: hero 17/20, typography 13/15, color 12/15, layout 12/15, showing work 12/15, motion 9/10, polish 7/10. The original audit's table rows summed to 58, not the 68 it reported: it was unclear whether polish earned its 10. This re-audit counts every row.

**Branch 6 status:** merged as #59 (2026-10-25) and confirmed live; built on `ui-audit-final-polish-2026-10-25`, approved by Doug from the before/after artifact, including the new copy (2026-10-25). Doug asked for all three fixes from the re-audit:
- **GitHub stats:** dropped the `years active` and `current streak` tiles, leaving commits, repositories, contributions and longest streak. The heatmap shows the last 26 weeks, beside the languages panel from 900px up; the stat totals still cover the past year. This reverses Doug's branch 5 choice to keep all six tiles and the full year, at his request.
- **Hardware Etc image:** the strip uses a fresh 1280×720 capture of hardwareetc.net's Products page (`hardwareetc-products.jpg`). It replaces the home-page capture, which was mostly black with text too small to read at strip size.
- **Copy (approved by Doug):**
  - Music caption: "Better Than TV — live" (wrong, since it's an album cover) is now "Cover of Better Than TV, my album as leader and composer".
  - Contact heading: "Get In Touch" is now "Let's talk".
  - Contact line: "Tell me what you need built: a website, a web app, or help with a .NET or ERP system. I'll reply by email."

## Closing re-audit (2026-10-25)

Live site after #59: **85/100**. By area: hero 17/20, typography 13/15, color 12/15, layout 12/15, showing work 13/15, motion 9/10, polish 9/10. Branch 6's estimate was 86.

Left open on purpose, about a point each:
- **Skills logos** keep their brand colors. That was Doug's branch 5 choice, so it isn't a defect.
- **About, Experience, Skills and Casual** still open the same way (heading, waveform, content). Changing that means redesigning sections that work, against Doug's "avoid changing the site too much".
- **Mobile Music:** the Bauhaus layer is scaled very large on a tall phone layout, so one of its shapes shows as a hard horizontal edge behind the heading.

Process note for future audits: re-score the whole page after each merge rather than adding planned gains. The running estimate drifted to 87 against a measured 82.

---

## Score log

| Date | Branch | Score | Notes |
|---|---|---|---|
| 2026-10-25 | audit (`3ceaf92`) | 68 | Baseline |
| 2026-10-25 | 1, tells cleanup | 73 (est.) | Eyebrows, caps, decorative mono, middle dot and emoji removed |
| 2026-10-25 | 2, selected work | 79 (est.) | ArborKin, Hardware Etc and Guacamayo strip after the hero |
| 2026-10-25 | 3, section rhythm | 84 (est.) | Music spread, two-column Contact, heading gap, seamless texture |
| 2026-10-25 | 4, hero and contrast | 87 (est.) | Subtitle A, dark-mode contrast, visible field borders and tab logos |
| 2026-10-25 | re-audit, live after #58 | 82 | First full re-score since the baseline; the running estimates overshot by 5 |
| 2026-10-25 | 6, final polish (live after #59) | 85 | GitHub stats trimmed, Hardware Etc recaptured, Music and Contact copy; audit closed |
| 2026-11-01 | live re-audit (desktop dark only) | 86 | Found five flaws: ArborKin gap, Guacamayo caption, Contact space, no Hardware Etc, dim Contact intro |
| 2026-11-01 | good cop, after #68 (branch build, my judgment) | 89 | Gap closed, four projects, texture on every section; mobile and light eyeballed, not measured |
| 2026-11-01 | bad cop, same build (my judgment) | 76 | Stock palette, Experience card kit, Skills chip wall and a small saxophone; separate lens, not comparable to the good-cop score |
| 2026-11-14 | good cop, `master` after #77 (my judgment, desktop dark plus light and mobile spot checks) | 88 | Experience bullets are now nine same-weight paragraphs, so scannability slipped a point |
| 2026-11-14 | bad cop, same build (my judgment) | 77 | Friars wall of text, 265px job tabs, Skills chip wall, small Music section, stock palette |
| 2026-11-14 | bad cop, after the figure ledger and compact sticky rail (estimate, my judgment) | 78 to 79 | About +1 each for the ledger and the rail; the palette and the Skills chips still cost the most |
| 2026-11-19 | good cop, live site after #92 (my judgment; desktop 1440 and mobile 390, all three themes, reduced motion, Chromium emulation) | 90 | Hero 19/20, typography 14/15, color 14/15, layout 12/15, showing work 13/15, motion 9/10 (carried over, not re-seen), polish 9/10. Steel is now the default first view, the nav and rail glyphs landed, and the three themes read as one system. Layout holds at 12 for the Skills chip wall and the 1,180px Friars panel (nine bullets). (An earlier draft of this row also cited an Experience "dead zone"; that was a screenshot artifact, since a one-shot capture of the tall element dropped its lower bullets, so it is not a flaw.) Same model that built part of it scored it: allow about three points either way |
| 2026-11-19 | bad cop, same build (my judgment) | 82 | Up from 78 to 79: steel as the first view mostly lifts the stock-palette cost, and the dial, lit grid and metal name are memorable. Still costing: Skills chip wall, the small Music strip, Friars still dense (nine bullets in a 1,180px panel). Dark and light keep the navy and teal look, so the palette gain applies to the steel first view |
| 2026-11-19 | good cop, live site after #93 (skills layers) (my judgment; viewport screenshots at 1440 and 390, all three themes, reduced motion, Chromium emulation) | 91 | Layout 12 to 13 (the chip wall is gone); hero 19, typography 14, color 14, showing work 13, motion 9 (carried over, not re-seen), polish 9. Same model that built part of it scored it: allow about three points either way. Live first-visit default checked: a light OS gets steel, a dark OS gets dark |
| 2026-11-19 | bad cop, same build (my judgment) | 84 | Up from 82: the Skills chip wall, a top cost, is now a layered ledger with the brand logos. New small cost: About, Casual, Skills and Contact are all ruled lists, so the page leans on one device. Still costing: Friars panel (nine bullets in 1,180px), small Music strip, Casual intro as a long italic block, navy and teal palette on dark and light (steel is the first view for most visitors) |
| 2026-11-24 | good cop, live site after #104 (my judgment; home viewport screenshots at 1440 and 390, all three themes, reduced motion, Chromium emulation) | 90 | Hero 19, typography 14, color 14, layout 13, showing work 13, motion 9 (carried over, not re-seen), polish 8 (was 9): on a phone the "kids" aside in When I'm Not Coding sits directly on the intro paragraph, with two offset rules. Not checked whether this predates 11-19. Same model that built part of the site scored it: allow about three points either way |
| 2026-11-24 | bad cop, same build (my judgment) | 83 | Down from 84, within noise: the phone Casual collision above. Still costing: Friars panel density on desktop, small Music strip, long italic Casual intro, ruled lists as the one device, navy and teal on dark and light |
| 2026-11-24 | good cop, live site after #107 (my judgment; home viewport screenshots at 1440 and 390, all three themes, reduced motion, Chromium emulation) | 91 | Hero 19, typography 14, color 14, layout 13, showing work 13, motion 9 (carried over, not re-seen), polish 9 (the phone Casual overlap is fixed). The grouped Friars panel reads better but is taller, so layout stays 13. Same model that built the change scored it: allow about three points either way |
| 2026-11-24 | bad cop, same build (my judgment) | 85 | Up from 83: Casual overlap fixed, and the Friars panel now skims as three topics with ERP work first. Still costing: Friars panel length, Selected Work images hard to read at strip size, long italic Casual intro, ruled lists as the one device, navy and teal on dark and light. The small Music section is dropped from this list as a recorded deliberate decision; no points were added for that |
| 2026-12-04 | good cop, live site (my judgment; live homepage, 1440 and 390, all three themes, reduced motion, Chromium emulation) | 88 | Hero 18, typography 14, color 14, layout 13, showing work 12, motion 9 (carried over, not re-seen), polish 8. Harsher judgment more than a site change: portrait reads as generated or composited, teal logo clashes on steel, website status was out of date. Allow about three points either way |
| 2026-12-04 | bad cop, same build (my judgment) | 83 | Down from 85, within noise. Costing, biggest first: portrait; Friars panel length (nine bullets, three groups); Selected Work images hard to read, slide counters over their middle; teal logo on steel; long italic Casual intro; ruled lists as the one device; navy and teal on dark and light. Not viewed: real device, motion, menus, form, other pages |
| 2026-12-04 | good cop, local build of `content-fixes-score-2026-12-04`, uncommitted (my judgment; 1440 dark, light and steel, 390 dark, reduced motion, Chromium emulation) | 91 | Hero 18, typography 14, color 14, layout 14, showing work 13, motion 9 (carried over; the new ring and underline were not judged in motion), polish 9. Shorter Friars panel, readable crops, steel logo and counters fixed. Same model that made the changes scored it: allow about three points either way |
| 2026-12-04 | bad cop, same build (my judgment) | 85 | Up from 83, within noise. Costing: portrait still reads as generated; outlined hero button is quieter than the solid nav button beside it; Hardware Etc crop cuts off mid-sentence; ruled lists as the one device; long italic About and Casual leads; navy and teal on dark and light |
| 2026-12-04 | good cop, live site after #117 (my judgment; 1366 dark, light and steel, 390 dark, reduced motion, Chromium emulation) | 90 | Hero 18, typography 14, color 14, layout 14, showing work 13, motion 9 (carried over; Doug reports the menu looks good on an S21, I did not see it move), polish 8 (footer tagline lowercases ".NET" and "ERP"). Same model that made the changes scored it: allow about three points either way |
| 2026-12-04 | bad cop, same build (my judgment) | 84 | Within noise of 85. Costing, biggest first: portrait reads as generated; Selected Work crops show little of each product; GitHub panel leads with JavaScript on a .NET page; long Friars and Skills run; "detail-obsessed by nature" style About lead; ruled lists as the one device; footer ".net" and "erp". Not viewed: real device, motion, form, other pages |
| 2026-12-05 | good cop, live site after #120 (my judgment; homepage full-page screenshots at 1366 dark, light and steel, 390 dark, reduced motion, Chromium emulation) | 91 | Hero 18, typography 14, color 14, layout 14, showing work 13, motion 9 (carried over, not seen), polish 9 (was 8: the footer now keeps ".NET" and "ERP"). Same model that made the changes scored it: allow about three points either way |
| 2026-12-05 | bad cop, same build (my judgment) | 85 | Up from 84, within noise: C# now leads the GitHub languages and the footer is fixed. Costing: portrait reads as generated; Selected Work crops show little of each product; long Friars and Skills run; "detail-obsessed by nature" style About lead; ruled lists as the one device. Not viewed: real device, motion, menus, form, other pages |
| 2026-12-11 | good cop, live site after #124 (my judgment; homepage 1366 steel in screen-sized slices, 1366 light full page at overview size, 390 steel in four slices, reduced motion, Chromium emulation) | 91 | Hero 18 (the portrait is the edited photo and still looks composited), typography 14, color 14, layout 14, showing work 13, motion 9 (carried over, not seen), polish 9. Same as 2026-12-05. First score since the portrait swap, the steel logo and the corner slide counters: those three are confirmed live. Same model family that built part of the site scored it: allow about three points either way |
| 2026-12-11 | bad cop, same build (my judgment) | 84 | Down from 85, within noise. Costing, biggest first: portrait reads as edited (saturated cyan monitors against a navy sweater); on a phone the slide counter sits on the last row of the Customer Intake crop ("MusicBooking"); ArborKin crop clips the INVITE button at the top edge; long italic About and Casual leads; ruled lists as the one device. Not viewed: real device, motion, the new case study page, form, menus, dark at 390, light at 390 |
| 2026-12-20 | good cop, live site after #133 (my judgment; homepage at 1366 dark in screen-sized slices, plus `/reading` with the C# and .NET panel open; Chromium on a real Windows window) | 91 | Hero 18, typography 14, color 14, layout 14, showing work 13, motion 9 (carried over, not seen), polish 9. Unchanged from 2026-12-11: nothing visible on the homepage changed in between except the ArborKin case study data (not on the homepage). Same model family that built part of the site scored it: allow about three points either way |
| 2026-12-20 | bad cop, same build (my judgment) | 84 | Same as 2026-12-11. Costing, biggest first: ArborKin crop still clips the INVITE button at the top edge; portrait still reads as edited; about 300px of empty dark space between the hero and Selected Work at 1366x850; long italic About lead; ruled lists as the one device. Conceded: the hero ring, the Where I've Worked panel with real numbers, and the GitHub panel leading with C#. Not viewed: a phone (Chrome would not go narrower than 516px wide, so 390 was not checked), light and steel themes, motion, menus, the form |
| 2026-12-21 | good cop, live site after #134 (my judgment; homepage at 1366 dark, the hero and the Selected Work lead card, plus a 390 phone hero; Chromium via Playwright) | 92 | Hero 18, typography 14, color 14, layout 14, showing work 14, motion 9 (carried over, not seen), polish 9. Up one from 2026-12-20: the ArborKin lead card now shows the whole INVITE button, which is real evidence instead of a clipped crop. Same model family that built part of the site scored it: allow about three points either way |
| 2026-12-21 | bad cop, same build (my judgment) | 86 | Up two from 84: the INVITE crop and the empty band under the hero are gone (hero floor is 832px at tall viewports). Costing, biggest first: portrait still reads as edited; long italic About lead; ruled lists as the one device; the Selected Work lead card still crops the tree mid-row. Conceded: the hero ring, the Where I've Worked panel, the GitHub panel leading with C#. The 390 phone hero fits with no sideways scroll (scrollWidth 390). Not viewed: the rest of the phone page, light and steel themes, motion, menus, the form |
| 2026-12-21 | good cop, live site after #137 and #138 (my judgment; homepage at 1366 in the navy, steel and light themes: hero, Selected Work, Who I Am and Where I've Worked; Chromium via Playwright) | 93 | Hero 19, typography 14, color 14, layout 14, showing work 14, motion 9 (carried over, not seen), polish 9. Up one from the 2026-12-21 rows above: the hero portrait is now a real photo (gray blazer, bright window) instead of the edited sweater-and-monitors image. Same model family that built part of the site scored it: allow about three points either way |
| 2026-12-21 | bad cop, same build (my judgment) | 88 | Up two from 86: the edited-looking portrait, the biggest cost, is gone. Costing, biggest first: the portrait's bright window background is a pale slab on navy and steel, softened but not hidden by the bottom fade; long italic About lead; ruled lists as the one device; the ArborKin lead card still crops the tree mid-row. Conceded: the hero ring, the Where I've Worked panel with real numbers, the GitHub panel leading with C#. Not viewed: a phone at this build, motion, menus, the form |
| 2026-12-22 | good cop, live site after #140 (my judgment; homepage at 1440 and 390 in dark, plus the 1440 light hero; sections: hero, Who I Am, Selected Work; Chromium via Playwright, `scripts/ui-shots.mjs`) | 93 | Hero 19, typography 14, color 14, layout 14, showing work 14, motion 9 (carried over, not seen), polish 9. Unchanged from 2026-12-21: the edge tint on the portrait and the two-line About lead are improvements but not a full point each. The tap-target padding changes nothing visible and was not re-measured on a phone. Same model family that built part of the site scored it: allow about three points either way |
| 2026-12-22 | bad cop, same build (my judgment) | 89 | Up one from 88: ~~the portrait's bright window background is a pale slab on navy and steel~~ is now a soft grey-blue in dark and no longer reads as a slab (light still shows the window, which suits that theme); ~~long italic About lead~~ is now two lines on desktop and three on a phone. Costing, biggest first: ruled lists as the one device (About figures, Experience, Skills); the ArborKin lead card still crops the tree mid-row; the lower half of the page is dense text at both widths. Conceded: the hero ring, the Where I've Worked panel with real numbers, the GitHub panel leading with C#, the portrait photo. Not viewed: the steel theme, a real phone, motion, menus, the form, the Casual and Music sections |
| 2026-12-23 | good cop, live site after #143 (my judgment; Selected Work, Where I've Worked and Casual at 1440 dark and light, Selected Work on a 390 phone; Chromium via Playwright, `scripts/ui-shots.mjs`) | 93 | Unchanged. The unruled Casual set and the folded Friars panel read cleaner, but they sit in sections that already scored full marks, so no points move. Motion still carried over, not seen |
| 2026-12-23 | bad cop, same build (my judgment) | 92 | Up three from 89 (91 when first scored, 92 after the phone crop and picture retake below): ~~ruled lists as the one device~~ is limited to the About figures, Friars figures and Skills, and Casual is now unruled (a stepped set at first scoring, an aligned 2x2 grid with icons since PR #145); ~~ArborKin crops the tree mid-row~~ now shows whole rows at desktop and on a phone, from a retaken strip (new ArborKin UI, 2.25:1, cropped between two rows, with the lead frame at 9:4 on a phone so the sides are no longer trimmed); ~~lower half is dense text~~ eased on desktop, the Friars panel opens on one group. Costing, biggest first: the About paragraph is still dense (left alone by choice); the tree's labels are small in the strip, though whole and larger than before; the case-study login, drawer and edit pictures still show the old ArborKin UI. Not viewed: the steel theme, a real phone, motion, menus, the form, the mobile Casual and Experience sections. **Confirmed on the live site 2026-12-23** (1440 and 390, dark) after #144: the ArborKin strip shows the whole tree on desktop and on a phone, and Casual is a single clean column on a phone. Correction: an earlier version of this row listed the Friars panel as long on a phone, but the existing "Read more" clamp already keeps it short there, so that cost is removed and the 92 stands. Two stacked italic quotes in Casual on a phone read as redundant (older than today's changes). Icons in Casual (#145) spend teal on four small marks; check them against the one-accent rule at the next rescore |
| 2026-12-24 | good cop, live site after #145, #147 and #148 (my judgment; homepage at 1440 and 390 in dark, light and steel: hero, Selected Work, Where I've Worked, Casual, the contact dialog open in all three themes at both widths; hero parallax measured with a pointer at the left and right edges; Chromium via Playwright, `scripts/ui-shots.mjs`) | 93 | Hero 19, typography 14, color 14, layout 14, showing work 14, motion 9, polish 9. Unchanged. The frosted dialog over the Bauhaus artwork now matches the hero's identity and the tilt that read as strange is gone, but the hero and polish rows were already near full marks, so no whole point moves. Motion stays at 9: the parallax was measured (photo moves about 4px each way, back to 0 on leave) but only on an emulated pointer, never watched on a real laptop or phone. Same model family that built part of the site scored it: allow about three points either way |
| 2026-12-24 | bad cop, same build (my judgment) | 92 | Unchanged from 2026-12-23. The glass dialog is the baseline's glassmorphism tell, but Doug chose it on 2026-12-23 and it is recorded in `PORT_TODO.md`, so by the process rules it is listed, not deducted; the artwork under it and the 4px radius keep it from reading as the stock kit. Teal icons in Casual (dark and light) and orange ones (steel) are four small marks beside an accent already used on the hero button and nav, so no deduction. Costing, biggest first: ~~Casual's two italic quotes (the lead and the side quote) say the same thing and stack on a phone~~ now one block (lead plus aside under one rule, same day, checked in all three themes at 1440 and 390 on a local build, not yet live, so the score is not moved until it is rescored live); the About paragraph is still dense (left by choice); the tree labels are small in the ArborKin strip; the case-study login, drawer and edit pictures still show the old ArborKin UI. Conceded: the hero ring, the Where I've Worked panel with real numbers, the portrait photo, the dialog's dialled-back artwork, the aligned Casual grid. Not viewed: a real phone or laptop, motion by eye, menus, the dialog's error and success states |

`/reading` on 2026-12-20, **not included in either number** (homepage only, as before): the shelf, the C# and .NET panel with the new "My white papers" group and the eight-spine shelf all read well at 1366. Still open: "Yes, I read" still ends in an emoji (item 4 above). Item 1 (sideways scroll on a phone) was fixed 2026-11-26 and was not rechecked on a phone here.

Follow-up on the 2026-12-20 rows (PR #134, merged 2026-12-21 and live; re-scored in the 2026-12-21 rows above): fixed two bad-cop items. ~~ArborKin crop clips the INVITE button~~: the lead frame now crops from the top (`object-position: 50% 0`), and the button shows whole in a local preview at 1366. ~~Empty dark space under the hero~~: the hero floor is `min(100dvh, 52rem)`, so the gap below the content, measured with Playwright at 1366 wide, went from 141px to 67px at 980 tall and from 251px to 67px at 1200 tall, and is unchanged at 720 tall. Re-scored on the live site 2026-12-21: good cop 91 to 92, bad cop 84 to 86.

Follow-up on the 2026-12-11 rows: a first capture of the steel Friars panel showed about 330px of blank space where "Email platform replacement" should be. It was a capture-timing artifact: after the page settled the item was visible at full opacity in steel, light and dark, so no point was taken for it. Dark at 1366 was captured but not looked at in detail.

Follow-up on the 2026-12-04 rows (same day, not deployed, **not re-scored**): replaced the portrait with an AI-edited version of a real photo (so the "reads as generated" item is not closed), moved the steel logo off teal and moved the Selected Work slide counters to the frame corner. Score again on the live site after merge.

`/reading` (new in #104), reviewed the same day and **not included in either number**, which stay homepage scores. Desktop 1440 and phone 390, all three themes:
1. On a phone the shelf scrolls sideways and the C# column, with the Monad Manifesto, is off screen with only a sliver to hint at it.
2. Three dashed "next:" slots against three books reads as unfinished to a stranger.
3. No notes yet on why each paper was picked (Doug plans to write them the week of 2026-11-23).
4. ~~"Yes, I read" ends in an emoji; branch 1 removed emoji from About as a template tell.~~ Removed 2026-12-21 (Doug asked); `papers.json` `subtitle` is now "Yes, I read".
5. Keep: the shelf is not a stock pattern, subject color is used as a mark and holds up in all three themes.

Not viewed in this pass: a real device, motion, interaction (shelf selection, menus, form), blog and web design pages, widths between 390 and 1440.

## Live re-audit (2026-11-01) and follow-up polish

Desktop dark only, scored about 86 against the same seven areas (not logged as a score: mobile and light weren't re-checked). Branch `polish-gap-contact-2026-11-01` fixes the five flaws it found:
- **Selected Work layout:** the strip now has four projects (ArborKin, Customer Intake Backend, Hardware Etc, Guacamayo) in two staggered rows (3/5 + 2/5, then 2/5 + 3/5) with frames of equal height within a row. This replaces the large-plus-stacked layout, whose ArborKin caption left a gap of about 130px under it. At 900px and narrower it is still one column.
- **Hardware Etc is back in the strip** (Doug approved 2026-11-01, reversing its removal in #65) to restore the small-business client signal. It sits beside Guacamayo; Customer Intake Backend stays, so the engineering projects still lead.
- **Guacamayo caption:** "Chicago funky Latin groove band, Doug's own band site" is now "A new band playing music from South America", Doug's wording (2026-11-01). It also shows on `/webdesign`.
- **Contact:** section padding went from 8rem top and bottom to 6rem top and 3.5rem bottom, which shortens the empty band above the footer.
- **Contact intro line:** weight 300 to 400 and opacity 0.55 to 0.78 in dark mode (light mode was already 0.85).
- **Selected Work Bauhaus layer restored** (Doug, 2026-11-01): the strip was the one section allowed to go without the texture (2026-10-25). It now has the arches layer on the right at 10% opacity, so every homepage section carries one.

### Bad-cop follow-ups (2026-11-01, branch `polish-crops-cover-2026-11-01`)
- **Intake strip image:** re-cropped from the Leads screen to the Name-to-Email columns (900×625) so the strip shows a whole table with a clean right edge instead of cutting "Created" in half. Only the strip copy in `src/assets` changed; the case-study screenshots are untouched.
- **Guacamayo strip image:** recaptured from the live band site (1424×715, headless, 2026-11-01). The old capture showed a scrollbar down the right edge and the mouse cursor over the logo.
- **Casual quote contrast:** measured with a screenshot of the element with its text hidden: dark mode was 3.50:1 (fails AA 4.5:1) at 40% opacity, now 7.54:1 at 65%. Light mode already used 85% (6.39:1).
- **Album cover:** the compact Music layout forced a 1:1 crop that kept the JPEG's 36px top letterbox bar. It now uses the base `818 / 750` crop and `50% 47%` position, which sits between the bars (rows 36 to 796).
- **Not touched:** the Experience section (Doug is overhauling it), and Hardware Etc's small in-image text.
