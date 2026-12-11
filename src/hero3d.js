import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cssScroll, setRules, pageTop } from './cssScroll.js';

/**
 * Hero 2.5D: the card floats in front of the page. On fine pointers it tilts towards the cursor, with the bun on a
 * nearer layer that drifts further (parallax), and as the page scrolls the card tips back and sinks a little.
 * Everything is driven by three CSS variables on .hero (--px, --py: pointer -1…1; --s: scroll 0…1), read by main.css.
 * The bun's parallax uses left/top on .bun-slot, never a transform: a transform there would trap the travelling bun
 * in a stacking context, and it couldn't drop between the box's back and front.
 */
export function initHero3d(reduce) {
  const hero = document.getElementById('hero');
  const slot = hero.querySelector('.bun-slot');
  if (reduce) return;

  const fine = matchMedia('(pointer: fine)').matches;
  if (cssScroll && !fine) {
    // touch screens (no pointer tilt): the tip-back as a CSS scroll-driven animation, moved by the browser together
    // with the scroll instead of by script each frame (see cssScroll.js)
    const write = () => {
      const top = pageTop(hero);
      setRules('hero', `@keyframes hero-tip { from { transform: perspective(1500px) rotateX(0deg) scale(1); } to { transform: perspective(1500px) rotateX(9deg) scale(.95); } }
.hero__panel { animation: hero-tip linear both; animation-timeline: scroll(root); animation-range: ${Math.round(top)}px ${Math.round(top + hero.offsetHeight)}px; }`);
    };
    write();
    ScrollTrigger.addEventListener('refresh', write);
    return;
  }

  // scroll: tips back as the hero scrolls away. --s goes on the card itself and is registered as not inherited
  // (main.css), so each scroll step restyles one element instead of everything inside the hero.
  gsap.fromTo(hero.querySelector('.hero__panel'), { '--s': 0 }, {
    '--s': 1, ease: 'none',
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
  });

  if (!fine) return;
  const p = { x: 0, y: 0 };
  const apply = () => {
    hero.style.setProperty('--px', p.x.toFixed(4));
    hero.style.setProperty('--py', p.y.toFixed(4));
    slot.style.left = `${(p.x * 16).toFixed(2)}px`; // the bun floats nearest: moves the most
    slot.style.top = `${(p.y * 10).toFixed(2)}px`;
  };
  const toX = gsap.quickTo(p, 'x', { duration: 0.9, ease: 'power3.out', onUpdate: apply });
  const toY = gsap.quickTo(p, 'y', { duration: 0.9, ease: 'power3.out', onUpdate: apply });
  const settle = () => { toX(0); toY(0); };
  hero.addEventListener('pointermove', (e) => {
    // sits still once the bun starts its trip, and while buns slide (the bun is clipped to the card's flat outline then)
    if (scrollY > 4 || hero.classList.contains('is-sliding')) return settle();
    const r = hero.getBoundingClientRect();
    toX(((e.clientX - r.left) / r.width) * 2 - 1);
    toY(((e.clientY - r.top) / r.height) * 2 - 1);
  });
  hero.addEventListener('pointerleave', settle);
  addEventListener('scroll', () => { if (scrollY > 4 && (p.x || p.y)) settle(); }, { passive: true });
}
