# dot dot dot pastry

One-page, scroll-animated site for a coffee & pastry shop in Kota Kinabalu.
Vite + vanilla JS, GSAP ScrollTrigger, Lenis.

## Run

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

## Deploy

- **Netlify:** connect the repo; `netlify.toml` already sets `npm run build` → `dist`. Or drag `dist/` into the Netlify dashboard.
- **GitHub Pages:** the build uses relative paths, so it works from a sub-path (`user.github.io/repo/`). Build, then publish `dist/` (e.g. `npx gh-pages -d dist`).

**Before going live:** replace `https://www.example.com` with the real domain in `index.html` (canonical, Open Graph, JSON-LD), `public/robots.txt` and `public/sitemap.xml`.

## Edit content

| What | Where |
|---|---|
| Hero buns (name, description, price, panel colour, images) | `src/data/buns.js` |
| Hero frame width, centre-panel width, bun size | `.hero` variables (`--frame`, `--pw`, `--bun-drop`) in `src/styles/main.css` |
| First hero bun (pre-rendered for fast load + SEO) | `index.html`, `.bun` block. Keep it matching the first entry in `buns.js` (if it doesn't, JS re-renders it, it just loads a touch slower) |
| Story, menu, coffee, label, visit, footer text | `index.html` (plain HTML, good for SEO) |
| Address, hours, phone for Google | JSON-LD block at the top of `index.html`. Keep it in sync with the visit section |
| Colours, fonts, spacing | `src/styles/tokens.css` |
| Images | see `ASSETS.md` |

## How the animation works

| File | Does |
|---|---|
| `src/hero.js` | Bun carousel: swipe/drag, ← → buttons, arrow keys, dots, `aria-live` announcements |
| `src/bunTravel.js` | Hero → box. The bun is moved by the measured offset between the hero slot and the box slot, scrubbed to scroll |
| `src/cup.js` | Cup appears in *coffee*, follows into *visit*, falls over, lid pops off |
| `src/spill.js` | Splash drops, spreading puddle, coffee wave and footer fill, on the cup's fall timeline |
| `src/scroll.js` | Lenis smooth scroll on GSAP's ticker |

The bun and the cup stay in the page flow (not `position: fixed`). Each one is moved from its start slot to its end slot, so once it lands it simply scrolls with the page, with no hand-off and no jump. Paths are re-measured on resize, orientation change, font load and image load.

`prefers-reduced-motion`: no smooth scroll or scrubbed travel. The bun fades into the box, the cup fades in already fallen over, lid off, puddle out, and text only fades in.

## Tuning the motion

- Where the bun lands in the box: `.box__slot` in `src/styles/main.css`.
- Cup fall angle / pivot / lid landing: `ANGLE`, `TIP`, `LANDED_LID` in `src/cup.js`. Splash origin: `.spill { left; top }`, puddle: `.puddle` in `main.css` (in `cqw`, i.e. % of the cup's width).
- Spill timing: `addSpill()` in `src/spill.js`; wave shape: `WAVE` (same command structure as `FLAT`).
