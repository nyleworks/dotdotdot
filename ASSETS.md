# Swapping in real assets

Buns, box and cup are cut-outs of real photos (AVIF in `public/assets/`, originals in `reference/`). Replace a file with one of the
**same name and canvas** and it just works. If you change format or size, update the paths/`width`/`height` in `src/data/buns.js` (buns)
or `index.html` (box, cup, menu, first hero bun).

Use **transparent AVIF** (or WebP/PNG/SVG). Export at **2× display size** and keep each image under ~150 KB.

## Buns: `public/assets/buns/<slug>/`

```
whole.avif             the bun, cut out on a transparent 5:4 canvas (hero, box, menu)
```

**From a photo (the way the current 7 were made):** shoot or export the bun on a plain background, put the original in
`reference/buns-original/`, then on a Mac run:

```bash
swift scripts/cutout.swift reference/buns-original/1-milk-bun.jpg public/assets/buns/milk-bun/whole.avif
```

It lifts the bun off the background (macOS Vision), centres it on a 960×768 transparent canvas, adds a soft shadow underneath
and saves AVIF (~50 KB). Same canvas and placement for every bun, so they all sit at the same height in the hero.

- New bun? Make its `whole.avif`, add a line in `src/data/buns.js` (slug, panel colour, name, description, price), add a menu `<li>` in `index.html`.
- First bun in `buns.js` is also hard-coded in `index.html` (hero `.bun` block + the `preload` link) for a fast first paint. Update both if you reorder.

## Box + cup: made from `reference/packaging-original/` with one command (Mac)

```bash
swift scripts/packaging.swift
```

**Box** (`public/assets/box/`, front-on photo `box-front.jpg`, all three layers on the same 880×993 canvas):

```
box-lid.avif    the open lid above the hinge (flaps on catch)
box-back.avif   inside + side flaps (behind the bun)
box-front.avif  the front wall from its top edge down (in front of the bun, hides its base)
```

The split lines (`hinge`, `wallTop`, lid edges) are fractions measured on this exact photo, at the top of the script.
New photo → re-measure them. Where the bun sits inside: `.box__slot` in `src/styles/main.css` (`left`, `width`, `top`).
The other box angles in `reference/` are not used.

**Cup** (`public/assets/cup/cup-body.avif` + `cup-lid.avif`, both 600×881, layered). Motion follows the reference video:
it falls over to the right, the lid pops off and lands beside it, coffee splashes out of the open mouth and pools.
The body's open mouth is drawn by the script (hidden under the lid until it pops). With a different cup photo, line up:
- fall angle and pivot: `ANGLE` / `TIP` in `src/cup.js`; where the lid lands: `LANDED_LID`
- splash origin (the fallen cup's mouth): `.spill { left; top }` in `src/styles/main.css` (in `cqw` = % of the cup's width)
- puddle size and spot: `.puddle` in `main.css`; its shape is an inline SVG in `index.html` (redraw freely, keep it flat and wide)

## Other

- `public/assets/leaves.svg`: soft leaf shadow in the hero (shown at 10% opacity).
- `public/favicon.svg`: tab icon.
- `reference/theme.jpg`: the coffee-bag photo used as the design reference (not shipped on the site).
- Social share image: none yet. For nice link previews add a 1200×630 JPG to `public/` and an `<meta property="og:image" content="https://your-domain/og.jpg">` in `index.html`.
