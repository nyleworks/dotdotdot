import { gsap } from 'gsap';

/**
 * Croissant "see inside": the user's video of the croissant being pulled apart
 * (reference/croissant-original/croissant-split.mp4), keyed off its white backdrop frame by frame
 * (scripts/croissant-video.py) and played on a canvas. The first and last frames are also full-size stills:
 * stage-1.webp is the croissant you see in the hero, open.webp is the two halves once it has opened.
 * Played forwards to open, backwards to close.
 */
const DIR = 'assets/buns/croissant/';
// from scripts/croissant-video.py: 55 frames at 24 fps, 684×450 each, 4×5 per sheet, drawn at (18, 42) on a 720×576 canvas
const SEQ = { frames: 55, fps: 24, w: 684, h: 450, cols: 4, rows: 5, sheets: 3, x: 18, y: 42, cw: 720, ch: 576 };

export function croissantMarkup(alt) {
  return `<div class="cr-wrap">
    <div class="cr-glow" aria-hidden="true"></div>
    <canvas class="cr cr-seq" width="${SEQ.cw}" height="${SEQ.ch}" aria-hidden="true"></canvas>
    <img class="cr cr-open" src="${DIR}open.webp" alt="" width="960" height="768" draggable="false">
    <img class="cr bun__whole cr-s1" src="${DIR}stage-1.webp" alt="${alt}" width="960" height="768" draggable="false">
  </div>`;
}

let sheets; // shared between renders: load the sequence once
export const loadSheets = () => (sheets ??= Array.from({ length: SEQ.sheets }, (_, k) => {
  const img = new Image();
  img.src = `${DIR}seq-${k}.webp`;
  return img.decode().then(() => img);
}));

/** Wires up a freshly rendered croissant inside `bunEl`. Returns { toggle, close, destroy, isOpen, isShut }. */
export function mountCroissant(bunEl, button, reduce) {
  const wrap = bunEl.querySelector('.cr-wrap');
  const clean = bunEl.querySelector('.bun__clean'); // the shadow-free croissant underneath (see bunTravel.js)
  const s1 = wrap.querySelector('.cr-s1'), last = wrap.querySelector('.cr-open'), canvas = wrap.querySelector('.cr-seq');
  const glow = wrap.querySelector('.cr-glow'); // soft off-white (warm, yellowish) light that opens up behind the croissant
  const ctx = canvas.getContext('2d');
  let imgs = null;
  const ready = Promise.all(loadSheets()).then((a) => { imgs = a; });

  let drawn = -1;
  const draw = (i) => {
    if (!imgs || i === drawn) return;
    drawn = i;
    const per = SEQ.cols * SEQ.rows, j = i % per;
    ctx.clearRect(0, 0, SEQ.cw, SEQ.ch);
    ctx.drawImage(imgs[Math.floor(i / per)], (j % SEQ.cols) * SEQ.w, Math.floor(j / SEQ.cols) * SEQ.h, SEQ.w, SEQ.h,
      SEQ.x, SEQ.y, SEQ.w, SEQ.h);
  };
  // exactly one picture is ever on show: the whole croissant, a video frame, or the open halves
  const show = (el) => {
    for (const e of [s1, canvas, last]) e.style.visibility = e === el ? 'visible' : 'hidden';
    if (clean) clean.style.visibility = el === s1 ? 'visible' : 'hidden';
  };
  show(s1);

  const state = { f: 0 };
  const end = SEQ.frames - 1;
  const dur = (end / SEQ.fps) * (reduce ? 0.5 : 1);
  const tl = gsap.timeline({ paused: true })
    // the glow opens first, so the croissant is already on soft white when it starts to come apart
    .fromTo(glow, { autoAlpha: 0, scale: 0.55 }, { autoAlpha: 1, scale: 1, duration: 0.55, ease: 'power2.out' }, 0)
    .to(state, {
      f: end, duration: dur, ease: 'none',
      onUpdate() {
        const i = Math.round(state.f);
        if (i <= 0) return show(s1);
        if (i >= end) return show(last);
        draw(i); show(canvas);
      },
    }, 0.12);

  let open = false;
  const set = (o, speed = 1.3) => {
    open = o;
    button.setAttribute('aria-pressed', String(o));
    button.textContent = o ? 'close it up' : 'see inside';
    ready.then(() => {
      if (open !== o) return; // toggled again while the frames were loading
      if (o) tl.timeScale(1).play(); else tl.timeScale(speed).reverse();
    });
  };
  const toggle = () => set(!open);
  // true: snap shut; 'fast': a quick close (scrolling away); otherwise the normal close
  const close = (how) => {
    if (how === true) {
      tl.pause(0); show(s1); open = false;
      button.setAttribute('aria-pressed', 'false'); button.textContent = 'see inside';
    } else if (open) set(false, how === 'fast' ? 3 : 1.3);
  };
  const destroy = () => { tl.kill(); };
  return { toggle, close, destroy, isOpen: () => open, isShut: () => tl.progress() === 0 };
}
