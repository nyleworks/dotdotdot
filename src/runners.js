import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * Background runners: three hand-drawn figures on the fixed yellow grid behind the page.
 * Each one is a 30-frame run cycle (cut from the GIF in reference/runners-original/) laid out
 * as a strip; the strip only steps forward while the page is scrolling, so they freeze mid-stride
 * when the scroll stops. While scrolling they also travel right across the screen, at their own
 * pace and height, and wrap round when they leave. Scrolling up turns them round.
 * Reduced motion: they stand still on their first frame.
 */
const FRAMES = 30;
const PX_PER_FRAME = 14; // scroll distance for one frame: one full stride every 420px

const RUNNERS = [
  // start: where along the screen they begin (0 = left, 1 = right); speed: screen widths per page scrolled;
  // offset: first frame, so the three are not in step
  { start: 0.06, speed: 2.2, offset: 0 },
  { start: 0.42, speed: 1.7, offset: 11 },
  { start: 0.74, speed: 2.6, offset: 21 },
];

export function initRunners(reduce) {
  const els = gsap.utils.toArray('.runner');
  if (!els.length) return;
  // their pictures (about 750 KB of animation strips) load once the page is up, so they never hold up the hero
  // Phones get strips at 160 px a frame (-sm, made by scripts/runners-small.py) instead of 286: the runners are only about
  // 55 px wide there, and the full strips (8,500 px wide) were slow for a phone to redraw from on every step.
  const small = window.innerWidth < 768;
  const pick = (src) => (small ? src.replace('.webp', '-sm.webp') : src);
  const strips = els.map((el) => el.querySelector('.runner__strip'));
  const loadPictures = () => els.forEach((el, i) => { if (el.dataset.bg) strips[i].style.backgroundImage = `url(${pick(el.dataset.bg)})`; });
  const later = () => (window.requestIdleCallback ? requestIdleCallback(loadPictures, { timeout: 2000 }) : setTimeout(loadPictures, 300));
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });

  const setX = els.map((el) => gsap.quickSetter(el, 'x', 'px'));
  const flip = els.map((el) => gsap.quickTo(el, 'scaleX', { duration: 0.3, ease: 'power2.out' }));
  const shown = els.map(() => -1);
  let facing = 1;
  let travelled = 0; // total scroll distance, both directions: drives the run cycle
  let lastScroll = window.scrollY;

  // sizes are measured only on load and resize (ScrollTrigger refresh). Reading offsetWidth on every scroll frame,
  // right after moving the previous runner, forced a full page layout three times per frame: the main cause of the
  // stutter on phones.
  let vw = window.innerWidth;
  let widths = els.map((el) => el.offsetWidth);
  const measure = () => { vw = window.innerWidth; widths = els.map((el) => el.offsetWidth); };
  const place = (p) => {
    els.forEach((el, i) => {
      const r = RUNNERS[i];
      const w = widths[i];
      const span = vw + w; // from off the left edge to off the right edge
      const travel = reduce ? 0 : p * r.speed * vw;
      setX[i](gsap.utils.wrap(-w, vw, r.start * span - w + travel)); // wrap: off the right, back in on the left
      const frame = reduce ? r.offset : (Math.floor(travelled / PX_PER_FRAME) + r.offset) % FRAMES;
      if (frame !== shown[i]) {
        shown[i] = frame;
        strips[i].style.transform = `translate3d(${(-frame * 100) / FRAMES}%, 0, 0)`; // percent of the strip's own width
      }
    });
  };

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      if (!reduce) {
        travelled += Math.abs(self.scroll() - lastScroll);
        lastScroll = self.scroll();
        if (self.direction !== facing) { facing = self.direction; flip.forEach((f) => f(facing)); }
      }
      place(self.progress);
    },
    onRefresh: (self) => { measure(); lastScroll = self.scroll(); place(self.progress); },
  });
  place(0);
}
