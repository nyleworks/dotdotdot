import { gsap } from 'gsap';
import { croissantMarkup, mountCroissant } from './croissant.js';
import { srcset, SIZES } from './data/buns.js';

/**
 * Hero bun picker. A horizontal carousel that never touches page scroll:
 * swipe/drag (pointer events + `touch-action: pan-y`), ← → buttons, arrow keys, dots, clicking a neighbour.
 *
 * Two layers move together:
 *  - `.hero__panels`: a ring of plain-colour panels, one per bun, each with its own name and text.
 *  - `.bun`: the real, interactive bun on top. Its parent `.travel` belongs to bunTravel.js.
 * After each slide, off-screen panels move from one end of the ring to the other (nothing visible changes).
 */
export function initHero(buns, reduce) {
  const root = document.getElementById('hero');
  const track = root.querySelector('.hero__panels');
  const bunEl = root.querySelector('.bun');
  const nameEl = root.querySelector('.hero__name');
  const descEl = root.querySelector('.hero__desc-text');
  const priceEl = root.querySelector('.hero__price');
  const live = root.querySelector('[aria-live]');
  const dotsEl = root.querySelector('.dots');
  const seeInside = root.querySelector('.see-inside');
  let cro = null; // the croissant's see-inside controls while it is the current bun
  const n = buns.length;

  let index = 0;
  let busy = false;

  // --- panels: one per bun, in a ring. The DOM order is rotated after each slide so the centred panel sits at
  // position C again; the panels that move are off screen at the far ends, so nothing visible changes and every
  // on-screen element (and its already-decoded image) stays the very same node: no blank frames, no snap.
  track.style.setProperty('--count', n);
  const C = Math.floor(n / 2);
  const panelOf = buns.map((b, i) => {
    const el = document.createElement('div');
    el.className = 'panel'; el.style.setProperty('--c', b.color); el.dataset.i = i;
    el.innerHTML = `<div class="panel__text"><p class="panel__name">${b.name}</p><p class="panel__desc">${b.description} <span class="panel__price">${b.price}</span></p></div><img ${i ? 'data-' : ''}src="${b.whole}" sizes="${SIZES}" ${i ? 'data-' : ''}srcset="${srcset(b.whole)}" alt="" width="960" height="768" draggable="false">`;
    // only the first panel's picture loads with the page; the rest wait for the load event (see warm below)
    return el;
  });
  let c = C; // DOM position of the centred panel
  const order = () => [...track.children];
  // bun i at DOM position (i - index + C) mod n
  track.replaceChildren(...buns.map((_, p) => panelOf[(((p - C) % n) + n) % n]));
  const placeX = () => gsap.set(track, { xPercent: (-c * 100) / n, x: 0 });
  // move panels between the ends of the ring, keeping what is on screen exactly where it is
  const rotate = (s) => {
    if (s > 0) for (let j = 0; j < s; j++) track.append(track.firstElementChild);
    else for (let j = 0; j < -s; j++) track.prepend(track.lastElementChild);
    c -= s; placeX();
  };
  // is-current hides the panel's own bun under the real one; is-active brightens its text (it moves at the start of
  // a slide, so the text brightens while it slides in with its panel)
  const setActive = (el) => panelOf.forEach((p) => p.classList.toggle('is-active', p === el));
  const setCurrent = (el) => panelOf.forEach((p) => p.classList.toggle('is-current', p === el));
  placeX(); setActive(panelOf[0]); setCurrent(panelOf[0]);

  // decode every bun ahead of time, so swapping in the real bun after a slide is instant. The first bun comes
  // first; the other six follow at low priority once the page has loaded, so they never hold up the hero.
  const warm = (list) => list.forEach((b) => [b.whole, b.clean].forEach((src) => {
    const im = new Image(); im.fetchPriority = 'low'; im.sizes = SIZES; im.srcset = srcset(src); im.src = src; im.decode?.().catch(() => {});
  }));
  const later = () => {
    track.querySelectorAll('img[data-src]').forEach((img) => { img.srcset = img.dataset.srcset; img.src = img.dataset.src; img.removeAttribute('data-src'); });
    warm(buns.slice(1));
  };
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });

  dotsEl.innerHTML = buns.map((b, i) => `<button type="button" aria-label="${b.name}"${i === 0 ? ' aria-current="true"' : ''}></button>`).join('');
  const dots = [...dotsEl.children];

  /** Puts bun i into the real (interactive) bun; resolves once its pictures are decoded. */
  function render(i) {
    const b = buns[i];
    root.style.setProperty('--current', b.color);
    bunEl.dataset.slug = b.slug;
    cro?.destroy(); cro = null;
    const clean = `<img class="bun__clean" src="${b.clean}" sizes="${SIZES}" srcset="${srcset(b.clean)}" alt="" width="960" height="768" draggable="false">`;
    if (b.slug === 'croissant') {
      bunEl.innerHTML = clean + croissantMarkup(b.name);
      cro = mountCroissant(bunEl, seeInside, reduce);
    } else {
      bunEl.innerHTML = clean + `<img class="bun__whole" src="${b.whole}" sizes="${SIZES}" srcset="${srcset(b.whole)}" alt="${b.name}" width="960" height="768" draggable="false">`;
    }
    seeInside.style.visibility = ''; // every bun shows the button; only the croissant's does something for now
    seeInside.setAttribute('aria-pressed', 'false'); seeInside.textContent = 'see inside';
    nameEl.textContent = b.name;
    descEl.textContent = b.description;
    priceEl.textContent = b.price;
    // only the chosen dot carries aria-current (screen readers read aria-current="false" as a state too)
    dots.forEach((d, j) => (j === i ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    live.textContent = `${b.name}, ${i + 1} of ${n}`;
    return Promise.race([
      Promise.all([...bunEl.querySelectorAll('img')].map((im) => im.decode().catch(() => {}))),
      new Promise((r) => setTimeout(r, 400)),
    ]);
  }

  // index.html ships buns[0] pre-rendered (fast first paint + SEO); re-render only if the config changed.
  if (bunEl.dataset.slug !== buns[0].slug) render(0);

  /** Hide the real bun and show the panel's copy of it (identical: same picture, size and parallax). */
  const standIn = () => { gsap.set(bunEl, { autoAlpha: 0, x: 0 }); setCurrent(null); };

  /** Slide by `delta` panels (negative = previous); always the short way round the ring. */
  async function go(delta) {
    delta = ((delta % n) + n) % n; if (delta > n / 2) delta -= n;
    if (busy || delta === 0) return;
    busy = true;
    root.classList.add('is-sliding');
    cro?.close(true); // a sliding croissant is always whole
    standIn(); // the panels' own buns (the same picture, same spot) do the whole slide: nothing is handed over mid-motion
    seeInside.style.visibility = 'hidden'; // keeps its space, so the dots don't jump
    // make room: every panel the slide passes, plus one beyond the target, must exist on that side
    if (delta > 0 && c + delta + 1 > n - 1) rotate(c + delta + 1 - (n - 1));
    if (delta < 0 && c + delta - 1 < 0) rotate(c + delta - 1);
    const target = order()[c + delta];
    setActive(target); // the text rides with its panel; only its brightness changes
    await gsap.timeline({ defaults: { duration: reduce ? 0.3 : 0.75, ease: 'power3.inOut' } })
      .to(track, { xPercent: (-(c + delta) * 100) / n, x: 0 }, 0);
    c += delta;
    rotate(c - C); // back to the centre position, off-screen panels only
    index = Number(target.dataset.i);
    await render(index);
    setCurrent(target);
    gsap.set(bunEl, { autoAlpha: 1 });
    root.classList.remove('is-sliding');
    busy = false;
  }

  // --- swipe / drag: only claim the gesture once it is clearly horizontal
  let sx = 0, sy = 0, dx = 0, tracking = false, dragging = false, justDragged = false;
  root.addEventListener('pointerdown', (e) => {
    if (busy || e.button !== 0 || e.target.closest('button, a')) return;
    sx = e.clientX; sy = e.clientY; dx = 0; tracking = true; dragging = false;
  });
  root.addEventListener('pointermove', (e) => {
    if (!tracking) return;
    dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { tracking = false; return; } // vertical: let the page scroll
      if (Math.abs(dx) < 10) return;
      dragging = true;
      root.setPointerCapture(e.pointerId);
      root.classList.add('is-touched', 'is-sliding');
      standIn();
    }
    gsap.set(track, { x: dx });
  });
  const endDrag = () => {
    if (!tracking) return;
    tracking = false;
    if (!dragging) return;
    dragging = false;
    justDragged = true;
    setTimeout(() => { justDragged = false; }); // swallow the click that follows a drag
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
    else gsap.to(track, { x: 0, duration: 0.4, ease: 'power3.out', onComplete: () => {
      setCurrent(order()[c]); gsap.set(bunEl, { autoAlpha: 1 }); root.classList.remove('is-sliding');
    } });
  };
  root.addEventListener('pointerup', endDrag);
  root.addEventListener('pointercancel', endDrag);

  // --- clicks: neighbour panels, buttons, dots, keys
  track.addEventListener('click', (e) => {
    const i = order().indexOf(e.target.closest('.panel'));
    if (!justDragged && Math.abs(i - c) === 1) go(i - c);
  });
  root.querySelector('.hero__arrow--prev').addEventListener('click', () => go(-1));
  root.querySelector('.hero__arrow--next').addEventListener('click', () => go(1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i - index)));
  document.addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.target.closest?.('input, textarea, select')) return;
    if (scrollY > innerHeight * 0.5) return; // only while the hero is on screen
    go(e.key === 'ArrowRight' ? 1 : -1);
  });

  // croissant: the button, or a tap on the croissant itself, opens it; scrolling away closes it
  seeInside.addEventListener('click', () => cro?.toggle());
  root.addEventListener('click', (e) => {
    if (!cro || justDragged || e.target.closest('button, a')) return;
    const r = bunEl.getBoundingClientRect();
    if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) cro.toggle();
  });
  // scrolling away closes it quickly; once the bun starts to leave the hero it must be whole (its shadow is about to fade)
  addEventListener('scroll', () => {
    if (!cro) return;
    if (scrollY > 70 && !cro.isShut()) cro.close(true);
    else if (scrollY > 30 && cro.isOpen()) cro.close('fast');
  }, { passive: true });

  // resolves when the first bun's images are decoded (drives the loader); never waits more than 1s, so a slow
  // phone connection sees the page (and the bun as soon as it arrives) instead of three dots
  const ready = Promise.race([
    Promise.all([...bunEl.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))),
    new Promise((r) => setTimeout(r, 1000)),
  ]);

  return { ready };
}
