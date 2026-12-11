import './styles/main.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { buns } from './data/buns.js';
import { initScroll } from './scroll.js';
import { initHero } from './hero.js';
import { initHero3d } from './hero3d.js';
import { initBunTravel } from './bunTravel.js';
import { initRunners } from './runners.js';
import { initDoodles } from './doodles.js';
import { initStickySocials } from './stickyNav.js';
import { initSearch } from './search.js';
import { initBake } from './bake.js';
import { initHeroSnap } from './heroSnap.js';
import { initMotionToggle } from './motion.js';
import { preloadAll } from './preload.js';
import { initOutlines } from './outlines.js';

// loading screen up (main.css): no scrolling until every picture and clip is in
document.documentElement.classList.add('is-preloading');

gsap.registerPlugin(ScrollTrigger);
// phones: the address bar hiding on the first scroll resizes the window; don't re-measure every trigger mid-scroll for it
ScrollTrigger.config({ ignoreMobileResize: true });


// shortcut: read once at load; a user flipping the OS setting mid-visit needs a reload.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// iPhone and iPad (every browser there runs on Safari's engine): marks the page so main.css can drop effects Safari
// draws slowly. Scrolling stays native: ScrollTrigger.normalizeScroll was tried here and made scrolling feel worse.
const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (ios || location.search.includes('ios')) document.documentElement.classList.add('is-ios');

initMotionToggle(reduce); // first: the others read whether motion is paused
const hero = initHero(buns, reduce);
initHero3d(reduce);
const lenis = initScroll(reduce);
initBunTravel(reduce);
initBake(reduce); // pins: created before the triggers further down the page, so they measure past it
initRunners(reduce);
initDoodles(reduce);
initStickySocials();
initSearch(lenis);
initOutlines();
initHeroSnap(lenis, reduce);

// calm fade-up for text blocks and menu items: starts as soon as the block peeks in and is quick, so text is already
// there by the time it is read, even on a fast phone flick. The browser runs it as a CSS transition (main.css,
// .fade-ready / .is-in) once an IntersectionObserver sees the block, so no script runs per frame while scrolling.
// Opacity only, never visibility: links in a block that hasn't faded in yet still work with Tab and screen readers.
{
  const root = document.documentElement;
  root.classList.add('fade-ready');
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
  }));
  document.querySelectorAll('[data-fade]').forEach((el) => seen.observe(el));
}

// close the loading screen once everything has loaded (see preload.js; at most 10 s), then re-measure the page
lenis?.stop();
const bar = document.querySelector('.loader__bar');
Promise.all([hero.ready, preloadAll((p) => bar?.style.setProperty('--p', p))]).then(() => {
  const root = document.documentElement;
  root.classList.remove('is-preloading');
  root.classList.add('is-loaded');
  lenis?.start();
  ScrollTrigger.refresh();
});
// Re-measure every travel path when layout shifts without a window resize:
// web fonts, lazy images, or a touch/mouse switch (arrows hide under `pointer: coarse`).
// Waits until the layout has been still for 150 ms, so a burst of changes (several images arriving) re-measures once.
let queued = 0;
const refresh = () => { clearTimeout(queued); queued = setTimeout(() => ScrollTrigger.refresh(), 150); };
new ResizeObserver(refresh).observe(document.body);
matchMedia('(pointer: coarse)').addEventListener('change', refresh);

// the hero's looping leaves only run while the hero is on screen
new IntersectionObserver(([e]) => document.documentElement.classList.toggle('hero-off', !e.isIntersecting))
  .observe(document.getElementById('hero'));

// footer year stays current
document.querySelectorAll('.year').forEach((el) => { el.textContent = new Date().getFullYear(); });
