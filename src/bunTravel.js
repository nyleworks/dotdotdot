import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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

  const tl = gsap.timeline({ defaults: { ease: 'none' } })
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
  tl.eventCallback('onUpdate', () => {
    const p = tl.progress();
    if (p >= 0.97 && last < 0.97) { plop.eventCallback('onComplete', () => land.restart()); plop.restart(); }
    else if (p < 0.97 && last >= 0.97) { land.progress(1); plop.eventCallback('onComplete', null); plop.reverse(); }
    last = p;
  });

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
