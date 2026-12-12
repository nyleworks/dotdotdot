# Pictures, clips and how they were made

Everything shipped lives in `public/assets/`. Originals live in `reference/` (kept out of git). Pictures are **WebP**
(transparent where needed). Replace a file with one of the **same name and canvas** and it just works. If you change
the size, update `width`/`height` in `index.html` or `src/data/buns.js`.

## Buns: `public/assets/buns/<slug>/`

```
whole.webp          the bun with its floor shadow, on a transparent 960×768 (5:4) canvas (hero, menu)
clean.webp          the same bun without the shadow (shown once it leaves the hero, and in the box)
*-480 / *-720.webp  smaller copies for srcset (phones)
whole-240.webp      menu thumbnail (shown about 80 px wide)
```

The croissant uses `stage-1.webp` in place of `whole.webp`, plus `open.webp` and `seq-0..2.webp` for "see inside"
(`scripts/croissant-video.py`, `scripts/croissant-defringe.py`).

**New or changed bun:**
1. Cut it out on a Mac: `swift scripts/cutout.swift reference/buns-original/<photo>.jpg public/assets/buns/<slug>/whole.avif`,
   then save it as WebP (the site uses `whole.webp`). `scripts/bun-recut.py` re-cuts at full photo resolution.
2. Make the shadow-free copy: `python3 scripts/bun-clean.py`.
3. Make the smaller copies: `python3 scripts/bun-sizes.py` (240 / 480 / 720).
4. Add a line in `src/data/buns.js` (slug, panel colour, name, description, price) and a menu `<li>` in `index.html`.
5. If it rides too low over the box's front wall: `python3 scripts/bun-lift.py` gives its `--lift` for `main.css`.

The first bun in `buns.js` is also written into `index.html` (hero `.bun` block + two `preload` links). Update both if you reorder.

## Box: `public/assets/box/`

`box-back.webp` (the whole box) and `box-front.webp` (the front walls, drawn again over the bun), both 880×968,
made by `python3 scripts/box-cut.py` from `reference/packaging-original/box-3q-right.jpg`.
Where the bun sits inside: `.box__slot` in `src/styles/main.css`.
The `.avif` files in this folder are from an older front-on box and are not used.

## Other pictures

| File | What | Made by |
|---|---|---|
| `baking/*.mp4` + `.jpg` | the 4 baking clips and their posters | the shop's baking clips |
| `runners/runner-N*.webp` | 3 background runners: still, run strip, phone strip (`-sm`) | `scripts/runners*.py`, `scripts/runners-small.py` |
| `stickers/*.webp` | the 4 rocking stickers under bites and drinks | `scripts/sticker-cut.py` |
| `doodles/beans.png`, `hearts.png` | doodles on the card corners | `scripts/doodle-cut.py` |
| `logo*.png` | logo, and its word + three o's for the hopping logo | `scripts/logo-split.py` |
| `shop.png` | shop drawing in the footer (used as a mask) | `scripts/shop-drawing.py` |
| `map-480.webp`, `map-720.webp` | small map in the visit section (links to Google Maps) | user's map image, original in `reference/map-original/` |
| `cat/cat-cup-240.webp`, `cat-cup-400.webp`, `cat-cup-still.webp` | cat-in-a-cup under the visit hours (animated; still frame when motion is paused) | user's gif, white background keyed out; original in `reference/cat-original/` |
| `grid.svg` | wavy white gridlines on the page background | hand-made |
| `leaves.webp` | soft leaf shadow in the hero (shown at 8% opacity) | pre-drawn blur, so the browser doesn't run an SVG blur |
| `../og-image.jpg` | 1200×630 share image | screenshot of the hero |
| `../favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` | icons | from `favicon.svg` |

## Not used any more

The coffee cup, coffee spill and footer video were removed from the site. `scripts/cup-cut.py`, `scripts/packaging.swift`
(cup part) and `scripts/footer-video.py` are kept only for reference.
