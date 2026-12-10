/*
 * Bun config — the only place bun content lives (the menu list in index.html is separate, plain HTML).
 *
 * Paths are relative to the site root (files live in public/assets/...).
 * whole: transparent cut-out on a 5:4 canvas (scripts/cutout.swift, then sharpened from the original photo by scripts/bun-recut.py).
 * clean: the same cut-out with the floor shadow removed (scripts/bun-clean.py).
 * color: the hero panel's background colour for this bun.
 *
 * Names, descriptions and prices below are placeholders: replace with the shop's own.
 */
const bun = (slug, color, name, description, price, whole = `assets/buns/${slug}/whole.webp`) => ({
  slug, color, name, description, price, whole,
  clean: `assets/buns/${slug}/clean.webp`, // same bun without its floor shadow (scripts/bun-clean.py): shown once it leaves the hero
});

export const buns = [
  bun('milk-bun', '#EEDDB0', 'milk bun', 'soft, glossy hokkaido-style milk bread with a golden top.', 'RM 4.50'),
  bun('salt-bread-anko-butter', '#D9BCA5', 'anko butter salt bread', 'crisp-bottomed salt bread, sweet red bean and a slab of cold butter.', 'RM 7.50'),
  bun('croissant', '#B5D0DA', 'croissant', 'all-butter, laminated over three days, shatteringly flaky.', 'RM 7.00',
    'assets/buns/croissant/stage-1.webp'), // also has a see-inside animation (src/croissant.js)
  bun('pain-au-chocolat', '#E5C8BC', 'pain au chocolat', 'flaky layers rolled around two bars of dark chocolate.', 'RM 8.00'),
  bun('sausage-cheese-bun', '#C7D1B2', 'sausage cheese bun', 'smoky sausage baked into soft dough under toasted cheese.', 'RM 6.50'),
  bun('nori-bun', '#CDD6D1', 'nori bun', 'sweet-savoury glazed bun crowned with a sheet of toasted nori.', 'RM 6.00'),
  bun('chocolate-salt-roll', '#E6D3C0', 'chocolate salt roll', 'dark cocoa dough, a hidden chocolate centre and flaky sea salt.', 'RM 7.00'),
];
