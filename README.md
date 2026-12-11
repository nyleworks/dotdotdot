# dot dot dot pastry

One-page, scroll-animated site for a coffee & pastry shop in Kota Kinabalu.
Vite + vanilla JS, GSAP ScrollTrigger, Lenis (desktop only). Fonts are self-hosted Latin subsets (`src/fonts`), no Google Fonts.

Live: https://nyleworks.github.io/dotdotdot/ (GitHub Pages, built by `.github/workflows/pages.yml` on every push to `main`).

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

## Deploy

- **GitHub Pages (current):** merge to `main`; the workflow builds and publishes `dist/`.
- **Netlify (later):** `netlify.toml` sets the build, cache headers (`/static/*` 1 year, `/assets/*` 1 week) and security headers, including a strict Content-Security-Policy. Add a host there for any new embed.

**When the shop gets its own domain:** replace `https://nyleworks.github.io/dotdotdot/` in `index.html` (canonical, Open Graph, Twitter, JSON-LD), `public/robots.txt` and `public/sitemap.xml`.

**Still placeholders:** phone number (visit section + JSON-LD), Instagram links (header, visit, footer), the "all pastries" / "all drinks" button links, the 11 drinks, and bun names/prices in `src/data/buns.js`.

## Edit content

| What | Where |
|---|---|
| Hero buns (name, description, price, panel colour, pictures) | `src/data/buns.js` |
| First hero bun (pre-rendered for a fast first paint) | `index.html` `.bun` block + the two `preload` links. Keep it matching the first entry in `buns.js` |
| Story, baking, bites, drinks, visit, footer text | `index.html` (plain HTML, good for SEO) |
| Address, hours, phone for Google | JSON-LD block at the top of `index.html`. Keep it in sync with the visit section |
| Share image (WhatsApp, Instagram, X) | `public/og-image.jpg`, 1200×630 |
| Icons | `public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` |
| Colours, fonts, spacing | `src/styles/tokens.css` |
| Pictures | see `ASSETS.md` |

## Page, top to bottom

hero (bun carousel) → story (the box that catches the bun) → before sunrise (4 baking clips) → search bar → bites (menu) → drinks → visit → footer.

## What each script does

| File | Does |
|---|---|
| `src/main.js` | Starts everything; `[data-fade]` fade-ups (opacity only, so they stay reachable by keyboard); re-measures on layout changes (150 ms debounce); marks iPhones with `html.is-ios` |
| `src/hero.js` | Bun carousel: swipe/drag, ← → buttons, arrow keys, dots, `aria-live` announcements. A ring of 7 panels; only the first panel's picture loads with the page |
| `src/hero3d.js` | Hero card tilts towards the mouse (desktop) and tips back as the page scrolls |
| `src/heroSnap.js` | If scrolling stops with the hero half scrolled away, glides back to the top |
| `src/croissant.js` | Croissant "see inside": the user's video, keyed and played on a canvas |
| `src/bunTravel.js` | Hero → box: the bun moves by the measured offset between its hero slot and the box slot, scrubbed to scroll, then the box does a squash-and-stretch catch |
| `src/bake.js` | "before sunrise": the 4 rows slide out from behind each other; each clip plays only while on screen |
| `src/runners.js` | 3 hand-drawn runners on the background grid; they move only while the page scrolls |
| `src/doodles.js` | Beans and hearts on the card corners: jitter, wiggle on hover, hop on tap |
| `src/stickyNav.js` | Social buttons and logo scroll up with the hero, then stick to the top |
| `src/search.js` | Search bar for bites and drinks; docks to the bottom of the screen |
| `src/motion.js` | Pause-motion button (starts paused with reduced motion; follows the OS setting live); `.is-scrolling` pauses looping decorations while the page scrolls |
| `src/scroll.js` | Lenis smooth scroll on GSAP's ticker, mouse/trackpad only. Phones and tablets use native scrolling |

The travelling bun stays in the page flow (not `position: fixed`), so once it lands it simply scrolls with the page. Nothing around its path may create a stacking context or clip, or the bun can't drop between the box's back and front.

`prefers-reduced-motion`: no smooth scroll or scrubbed travel; the bun fades into the box; looping decorations start paused.

## Phones, especially iPhone

- Phones use native scrolling (no Lenis). `ScrollTrigger.normalizeScroll` was tried for iPhone and made scrolling worse: don't bring it back.
- Safari draws SVG filters on the CPU, so on iPhone the wobbly pill outlines stop cycling filters (`.is-ios` in `main.css`).
- Looping CSS animations pause while the page scrolls (`.is-scrolling`).
- Test scroll changes on a real iPhone before stacking more: emulators don't show the lag.

## Tuning the motion

- Where the bun lands in the box: `.box__slot` in `src/styles/main.css`; how high it rides over the front wall: `--lift` per bun (`scripts/bun-lift.py`).
- Hero sizes: `.hero` variables (`--frame`, `--pw`, `--bun-drop`) in `main.css`.
- Baking rows: `src/bake.js` (`scrub`, slide lengths).
