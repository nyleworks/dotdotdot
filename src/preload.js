import { buns, srcset, SIZES } from './data/buns.js';
import { loadSheets } from './croissant.js';

/**
 * Loading screen: downloads (and decodes) every picture, clip and font on the page before the page is shown, so
 * nothing pops in or starts loading while the visitor scrolls. Reports progress as 0…1 through onProgress.
 *
 * What it waits for:
 *  - every <img> in the page (lazy ones are switched to eager), decoded
 *  - the hero's other six buns (whole + shadow-free copies, at the size this screen uses)
 *  - the runner strips (phone or desktop size), the croissant's see-inside frames
 *  - the four baking clips: downloaded whole and played from memory (blob URLs), so they never wait on the network
 *  - pictures used from CSS (grid, logo pieces, shop drawing), and the web fonts
 *
 * Never waits longer than maxWait: on a very slow connection the page opens anyway and the rest keeps loading.
 */
export function preloadAll(onProgress = () => {}, maxWait = 10000) {
  const jobs = [];
  let done = 0;
  const add = (p) => jobs.push(Promise.resolve(p).catch(() => {}).then(() => onProgress(++done / jobs.length)));
  const image = (src, srcsetValue, sizes) => {
    const im = new Image();
    if (srcsetValue) { im.sizes = sizes; im.srcset = srcsetValue; }
    im.src = src;
    return im.decode();
  };

  // pictures in the page
  document.querySelectorAll('img').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (img.dataset.src) return; // the hero's side panels: their copies are loaded below
    add(img.complete ? img.decode() : new Promise((ok) => {
      img.addEventListener('load', ok, { once: true });
      img.addEventListener('error', ok, { once: true });
    }).then(() => img.decode()));
  });

  // the hero's buns (the same pictures hero.js swaps in after a slide)
  buns.forEach((b) => [b.whole, b.clean].forEach((src) => add(image(src, srcset(src), SIZES))));

  // runner strips: runners.js uses the -sm strips below 768 px
  const small = window.innerWidth < 768;
  document.querySelectorAll('.runner[data-bg]').forEach((el) => add(image(small ? el.dataset.bg.replace('.webp', '-sm.webp') : el.dataset.bg)));

  // croissant see-inside frames
  loadSheets().forEach((p) => add(p));

  // baking clips and their posters
  document.querySelectorAll('video').forEach((v) => {
    if (v.poster) add(image(v.poster));
    const src = v.getAttribute('src');
    if (!src) return;
    add(fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject())).then((blob) => {
      v.src = URL.createObjectURL(blob);
      v.preload = 'auto';
    }));
  });

  // pictures used in CSS
  const cssUrls = new Set();
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      for (const [, u] of rule.cssText.matchAll(/url\("?([^")]+\.(?:png|webp|svg|jpg))"?\)/g)) {
        cssUrls.add(new URL(u, sheet.href || location.href).href);
      }
    }
  }
  cssUrls.forEach((u) => add(image(u)));

  add(document.fonts?.ready);

  return Promise.race([Promise.all(jobs), new Promise((ok) => setTimeout(ok, maxWait))]);
}
