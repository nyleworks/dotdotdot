import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isStill } from './motion.js';
import { cssScroll, setRules, pageTop } from './cssScroll.js';

/**
 * The morning bake, under the "baked fresh daily" heading: four rows (clip card + text card) in a column. The first row sits on top.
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

  // each clip plays only while it is on screen, unless motion is paused (the pause button, or reduced motion): then the
  // still poster shows. Watching each clip on its own (not the whole deck) means one or two decode at a time instead of
  // all four: decoding four videos at once while scrolling was the biggest cost behind the stutter on phones.
  const visible = new Set();
  let shown = rows.length; // rows 0..shown-1 are out from behind the row above (all of them without the slide)
  const sync = () => vids.forEach((v, k) => {
    if (k < shown && visible.has(v) && !isStill()) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
    sync();
  }, { threshold: 0.2 });
  vids.forEach((v) => io.observe(v));
  // start downloading every clip about a screen before the section arrives, so each one already has its first frame
  // when it slides out. Without this, a clip only started loading as it came into view and showed black meanwhile.
  const early = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    early.disconnect();
    // iPhones mostly ignore preload, so each clip also plays for a moment (muted, so that's allowed) to get its first
    // frame ready, then sync() pauses the ones that shouldn't be playing yet
    vids.forEach((v) => {
      v.preload = 'auto';
      if (isStill()) v.load(); else v.play().then(sync, () => {});
    });
  }, { rootMargin: '150% 0px' });
  early.observe(deck);
  addEventListener('motionchange', sync);

  if (reduce || rows.length < 2) return; // reduced motion: the rows just sit in their column

  // how far each row travels: from peeking a quarter under the row above, down to its own place
  const step = () => {
    const h = rows[0].offsetHeight;
    const gap = rows[1].offsetTop - rows[0].offsetTop - h;
    return h * 0.75 + gap;
  };

  // clips of rows still hidden behind the peeking row stay paused until the row in front of them starts to slide
  const setShown = (progress) => {
    const n = Math.min(rows.length, Math.floor(progress * (rows.length - 1) + 0.001) + 2);
    if (n !== shown) { shown = n; sync(); }
  };
  setShown(0);

  if (cssScroll) {
    // The same choreography as the GSAP timeline below, written as CSS scroll-driven keyframes so the browser moves
    // the rows together with the scroll (no shaking on iPhone). Row k slides down k steps, at one step per phase,
    // starting when the deck's top reaches 18% of the screen; in its own phase it also straightens and grows to full size.
    let S = 0, span = 1;
    const write = () => {
      const st = step();
      S = pageTop(deck) - innerHeight * 0.18;
      span = st * (rows.length - 1);
      let css = '';
      rows.forEach((row, k) => {
        if (!k) return;
        row.dataset.bake = k;
        css += `@keyframes bake-slide-${k} { from { translate: 0 ${-(k * st).toFixed(1)}px; } to { translate: 0 0; } }
@keyframes bake-settle-${k} { from { scale: ${1 - k * 0.03}; rotate: ${k % 2 ? 1.5 : -1.5}deg; } to { scale: 1; rotate: 0deg; } }
.bake__row[data-bake="${k}"] { animation: bake-slide-${k} linear both, bake-settle-${k} linear both;
  animation-timeline: scroll(root), scroll(root);
  animation-range: ${Math.round(S)}px ${Math.round(S + k * st)}px, ${Math.round(S + (k - 1) * st)}px ${Math.round(S + k * st)}px; }
`;
      });
      setRules('bake', css);
      onScroll();
    };
    // which clips may play: read from the scroll position (cheap; nothing is moved here)
    const onScroll = () => setShown(Math.min(1, Math.max(0, (scrollY - S) / span)));
    write();
    ScrollTrigger.addEventListener('refresh', write);
    addEventListener('scroll', onScroll, { passive: true });
    return;
  }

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
    onUpdate: (self) => setShown(self.progress),
    onRefresh: (self) => setShown(self.progress),
    start: 'top 18%',
    end: () => `+=${step() * (rows.length - 1)}`,
    animation: tl,
    scrub: 0.4,
    invalidateOnRefresh: true,
  });
}
