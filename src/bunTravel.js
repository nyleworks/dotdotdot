import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cssScroll, setRules, pageTop, range } from './cssScroll.js';

// how far each bun rides above its seat on the way in (--lift) and sinks once landed (--seat): same values as main.css
const LIFT = { 'milk-bun': 38, 'salt-bread-anko-butter': 28, 'nori-bun': 28, 'chocolate-salt-roll': 28, croissant: 30, 'pain-au-chocolat': 31, 'sausage-cheese-bun': 31 };
const SEAT = { croissant: 4 };

/**
 * Hero → box. `.travel` lives inside the hero's bun slot (in normal page flow, not fixed).
 * We translate/scale it by the measured offset from the hero slot to the box slot (FLIP-style).
 * Because both slots are in the page, the tween ends with the bun exactly in the box and it then
 * simply scrolls with the page — no hand-off, nothing to jump. Re-measured on every refresh (resize).
 */
export function initBunTravel(reduce) {
  const travel = document.querySelector('.travel');
  const from = travel.parentElement;
  const to = document.querySelector('.box__slot');
  const boxEl = to.parentElement;
  const layers = boxEl.querySelectorAll('.box__back, .box__front');
  const bun = travel.querySelector('.bun');

  // rect difference is the same at any scroll position, so this is safe to measure mid-scroll
  const offset = (key) => {
    const a = from.getBoundingClientRect();
    const b = to.getBoundingClientRect();
    // leave out the hero's pointer parallax (left/top on the slot, hero3d.js): it is back at 0 by the time the bun lands
    const px = parseFloat(from.style.left) || 0, py = parseFloat(from.style.top) || 0;
    return { x: b.left - (a.left - px), y: b.top - (a.top - py), scale: b.width / a.width }[key];
  };
  const landed = { x: () => offset('x'), y: () => offset('y'), scale: () => offset('scale') };

  if (reduce) {
    // no travel: fade out of the hero, appear in the box
    const tl = gsap.timeline({ paused: true })
      .to(travel, { autoAlpha: 0, duration: 0.2 })
      .set(travel, { ...landed, '--shade': 0 })
      .to(travel, { autoAlpha: 1, duration: 0.3 });
    ScrollTrigger.create({ animation: tl, trigger: '#story', start: 'top 60%', toggleActions: 'play none none reverse', invalidateOnRefresh: true });
    return;
  }

  const tl = cssScroll ? null : gsap.timeline({ defaults: { ease: 'none' } })
    .to(travel, { ...landed, duration: 1 }, 0)
    .set(travel, { zIndex: 7 }, 0.01) // in flight it passes in front of the box, so no part of it is hidden on the way
    // the floor shadow belongs to the hero: it fades as the bun crosses the hero's edge, the bun flies on without it
    .fromTo(travel, { '--shade': 1 }, { '--shade': 0, duration: 0.22 }, 0.08)
    // nearing the box it rides a little higher than its seat, so its underside clears the box's front wall
    .fromTo(travel, { '--rise': 0 }, { '--rise': 1, duration: 0.45, ease: 'sine.inOut' }, 0.35)
    .fromTo(travel, { '--landed': 0 }, { '--landed': 1, duration: 0.15 }, 0.85) // sinks onto the paper as it drops in
    .to('.hero__controls, .hero__arrow', { autoAlpha: 0, duration: 0.12 }, 0) // the bun passes over them
    .to(travel, { rotation: 7, duration: 0.55, ease: 'sine.inOut' }, 0)
    .to(travel, { rotation: 0, duration: 0.3, ease: 'sine.inOut' }, 0.6);

  // The catch: a cartoon squash-and-stretch of the whole box, played in time when the bun drops in.
  // The box can't be transformed as one element (that would put the bun above or below all of it), so the
  // same transform goes on both box layers, and the bun gets the matching move so it stays seated inside.
  const k = { sx: 1, sy: 1, rot: 0, y: 0 };
  const apply = () => {
    gsap.set(layers, { scaleX: k.sx, scaleY: k.sy, rotation: k.rot, y: k.y });
    // where the slot's centre goes under that transform (about the box's bottom centre), in screen px
    const bw = boxEl.offsetWidth, bh = boxEl.offsetHeight;
    const sl = to.offsetLeft + to.offsetWidth / 2 - bw / 2, st = to.offsetTop + to.offsetHeight / 2 - bh;
    const px = sl * k.sx, py = st * k.sy, r = (k.rot * Math.PI) / 180;
    const nx = px * Math.cos(r) - py * Math.sin(r), ny = px * Math.sin(r) + py * Math.cos(r) + k.y;
    const s = offset('scale'); // the bun lives in .travel, scaled down to the slot
    gsap.set(bun, { x: (nx - sl) / s, y: (ny - st) / s, scaleX: k.sx, scaleY: k.sy, rotation: k.rot });
  };
  const land = gsap.timeline({ paused: true, onUpdate: apply, onComplete: () => gsap.set(bun, { x: 0, y: 0 }) })
    .to(k, { sx: 1.16, sy: 0.8, y: 6, duration: 0.11, ease: 'power2.out' })             // squashed flat by the impact
    .to(k, { sx: 0.9, sy: 1.14, y: -16, rot: -4, duration: 0.17, ease: 'power2.out' })  // springs up, tall and thin
    .to(k, { sx: 1.07, sy: 0.92, y: 3, rot: 3, duration: 0.14, ease: 'power2.inOut' })  // lands again, leaning the other way
    .to(k, { sx: 1, sy: 1, y: 0, rot: 0, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' }); // wobbles to rest
  // The plop: once over the box, the bun slips behind the front wall (its underside is clear of it at that
  // moment, so nothing pops) and drops into its seat; the box's squash starts as it hits.
  const plop = gsap.timeline({ paused: true })
    .set(travel, { zIndex: 5 })
    .to(bun, { '--drop': 1, duration: 0.16, ease: 'power2.in' });
  let last = 0;
  const checkPlop = (p) => {
    if (p >= 0.97 && last < 0.97) { plop.eventCallback('onComplete', () => land.restart()); plop.restart(); }
    else if (p < 0.97 && last >= 0.97) { land.progress(1); plop.eventCallback('onComplete', null); plop.reverse(); }
    last = p;
  };

  if (cssScroll) {
    // The trip as CSS scroll-driven keyframes (see cssScroll.js): the browser moves the bun with the scroll, so it no
    // longer trails behind the finger on iPhone. Same timing as the GSAP timeline below, as fractions of the trip E.
    document.documentElement.classList.add('css-scroll');
    let E = 1;
    const write = () => {
      const x = offset('x'), y = offset('y'), sc = offset('scale');
      E = Math.max(1, pageTop(to) + to.offsetHeight / 2 - innerHeight * 0.68); // ends when the slot's centre is at 68% of the screen
      const boxTop = pageTop(boxEl);
      const sine = 'cubic-bezier(.37, 0, .63, 1)';
      let css = `@keyframes bt-move { from { translate: 0 0; scale: 1; } to { translate: ${x.toFixed(1)}px ${y.toFixed(1)}px; scale: ${sc.toFixed(4)}; } }
@keyframes bt-tilt { 0% { transform: rotate(0deg); animation-timing-function: ${sine}; } 55% { transform: rotate(7deg); } 60% { transform: rotate(7deg); animation-timing-function: ${sine}; } 90%, 100% { transform: rotate(0deg); } }
.css-scroll .travel { animation: bt-move linear both, bt-tilt linear both; animation-timeline: scroll(root), scroll(root); animation-range: 0px ${Math.round(E)}px; }
@keyframes bt-shade { from { opacity: 1; } to { opacity: 0; } }
.css-scroll .bun > :not(.bun__clean) { animation: bt-shade linear both; ${range(E * 0.08, E * 0.3)} }
@keyframes bt-controls { from { opacity: 1; } to { opacity: 0; visibility: hidden; } }
.css-scroll :is(.hero__controls, .hero__arrow) { animation: bt-controls linear both; ${range(0, E * 0.12)} }
@keyframes bt-box { from { opacity: 0; } to { opacity: 1; } }
.css-scroll .box img { animation: bt-box linear both; ${range(boxTop - innerHeight, boxTop - innerHeight * 0.65)} }
`;
      // rides --lift above its seat from 35% to 80% of the trip, sinks --seat onto the paper from 85% to the end
      Object.entries(LIFT).forEach(([slug, lift]) => {
        const seat = SEAT[slug] || 0;
        css += `@keyframes bt-rise-${slug} { 0%, 35% { translate: 0 0; animation-timing-function: ${sine}; } 80%, 85% { translate: 0 ${-lift}%; } 100% { translate: 0 ${seat - lift}%; } }
.css-scroll .bun[data-slug="${slug}"] { animation: bt-rise-${slug} linear both; animation-timeline: scroll(root); animation-range: 0px ${Math.round(E)}px; }
`;
      });
      setRules('bun', css);
      onScroll();
    };
    // the few on/off moments of the trip (in front of the box while flying, the plop at the end): read from the scroll
    // position; nothing moves here
    const onScroll = () => {
      const p = Math.min(1, Math.max(0, scrollY / E));
      if (p < 0.97) travel.style.zIndex = p > 0.01 ? 7 : '';
      checkPlop(p);
    };
    write();
    ScrollTrigger.addEventListener('refresh', write);
    addEventListener('scroll', onScroll, { passive: true });
    return;
  }

  tl.eventCallback('onUpdate', () => checkPlop(tl.progress()));

  // the box fades in as its section arrives (and stays once the bun is in it)
  gsap.fromTo(boxEl, { '--box-in': 0 }, {
    '--box-in': 1, ease: 'none',
    scrollTrigger: { trigger: boxEl, start: 'top 100%', end: 'top 65%', scrub: true },
  });

  ScrollTrigger.create({
    animation: tl,
    start: 0,                 // page top: the bun starts at hero centre
    trigger: to,
    end: 'center 68%',        // …and lands a little before the box reaches the middle of the screen (user: land earlier)
    scrub: true,              // Lenis already smooths the scroll
    invalidateOnRefresh: true,
  });
}
