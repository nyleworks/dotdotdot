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

gsap.registerPlugin(ScrollTrigger);

// shortcut: read once at load; a user flipping the OS setting mid-visit needs a reload.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
initHeroSnap(lenis, reduce);

// calm fade-up for text blocks and menu items
gsap.utils.toArray('[data-fade]').forEach((el) => {
  gsap.from(el, {
    autoAlpha: 0, y: reduce ? 0 : 24, duration: 0.8, ease: 'power2.out',
    scrollTrigger: { trigger: el, start: 'top 88%', once: true },
  });
});

hero.ready.then(() => document.documentElement.classList.add('is-loaded'));
// Re-measure every travel path when layout shifts without a window resize:
// web fonts, lazy images, or a touch/mouse switch (arrows hide under `pointer: coarse`).
let queued = 0;
const refresh = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(() => ScrollTrigger.refresh()); };
new ResizeObserver(refresh).observe(document.body);
matchMedia('(pointer: coarse)').addEventListener('change', refresh);
