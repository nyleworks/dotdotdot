import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isStill } from './motion.js';

/**
 * "before sunrise": four rows (clip card + text card) in a column. The first row sits on top.
 * Rows 2 and 3 start tucked behind the row above, peeking out under it by a quarter. As the page
 * scrolls, row 2 slides down out from behind row 1 (carrying row 3 behind it), then row 3 slides
 * down out from behind row 2. Each slide is as long as the scroll, so the card coming out holds
 * still on screen while the one above it moves up and away: the page stretches to make room.
 * The clips play only while the section is on screen and motion isn't paused (src/motion.js).
 */
export function initBake(reduce) {
  const deck = document.querySelector('.bake__deck');
  if (!deck) return;
  const rows = [...deck.querySelectorAll('.bake__row')];
  const vids = [...deck.querySelectorAll('video')];

  // the clips play while on screen, unless motion is paused (the pause button, or reduced motion): then the still poster shows
  let onScreen = false;
  const sync = () => vids.forEach((v) => {
    if (onScreen && !isStill()) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  });
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { threshold: 0.05 });
  io.observe(deck);
  addEventListener('motionchange', sync);

  if (reduce || rows.length < 2) return; // reduced motion: the rows just sit in their column

  // how far each row travels: from peeking a quarter under the row above, down to its own place
  const step = () => {
    const h = rows[0].offsetHeight;
    const gap = rows[1].offsetTop - rows[0].offsetTop - h;
    return h * 0.75 + gap;
  };

  // row k starts k steps up (behind the rows above), a touch smaller and tilted. In scroll phase p
  // every row from p on moves down one step: row p comes out into its own place, the rest stay behind it.
  const tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 } });
  for (let k = 1; k < rows.length; k++) {
    for (let p = 1; p <= k; p++) {
      tl.fromTo(rows[k], { y: () => -(k - p + 1) * step() }, { y: () => -(k - p) * step(), immediateRender: p === 1 }, p - 1);
    }
    tl.fromTo(rows[k], { scale: 1 - k * 0.03, rotation: k % 2 ? 1.5 : -1.5 }, { scale: 1, rotation: 0 }, k - 1);
  }

  ScrollTrigger.create({
    trigger: deck,
    start: 'top 18%',
    end: () => `+=${step() * (rows.length - 1)}`,
    animation: tl,
    scrub: 0.4,
    invalidateOnRefresh: true,
  });
}
