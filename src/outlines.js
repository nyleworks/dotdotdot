import { ScrollTrigger } from 'gsap/ScrollTrigger';

/**
 * iPhone only: the wobbly hand-drawn outlines, drawn once instead of live.
 *
 * Elsewhere every card, pill and button gets its wobble from an SVG displacement filter (#wobble-a/b/c in index.html).
 * Safari runs those filters on the CPU, and it has to re-run them for every piece of page it draws while scrolling;
 * with ~58 of them along the page, fast scrolls ran out of time and showed blank areas. Here each outline is traced
 * once (a rounded rectangle with a gentle, random wobble, like the filter's) into a small SVG picture, used as the
 * line's background; the filters are switched off (main.css, .is-ios). Redrawn when the layout changes size.
 */
export function initOutlines() {
  if (!document.documentElement.classList.contains('is-ios')) return;

  const svgNS = 'http://www.w3.org/2000/svg';
  const scratch = document.createElementNS(svgNS, 'svg');
  scratch.setAttribute('aria-hidden', 'true');
  scratch.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  const path = document.createElementNS(svgNS, 'path');
  scratch.append(path);
  document.body.append(scratch);

  // every element whose ::after is a wobbly line (main.css: the doodle cards and pills, the baking cards, the search bar)
  const els = [...document.querySelectorAll(`.story__head, .story__text, .section-head, .menu__list, .coffee__intro, .label,
    .visit__info, .nav a, .socials a, .socials button, .see-inside, .btn, .menu__full, .bake__clip, .bake__text, .search`)];
  const seeds = new Map(els.map((el) => [el, [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28]]));
  const sizes = new Map();

  // "255px 18px" → [255, 18]; "12px" → [12, 12]
  const radius = (v) => { const [a, b = a] = v.split(' ').map(parseFloat); return [a || 0, b || 0]; };

  const draw = (el) => {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    const key = `${w}x${h}`;
    if (sizes.get(el) === key) return;
    sizes.set(el, key);

    // read the real line colour: once .has-outline is on, CSS makes the border transparent,
    // so a redraw (after fonts or layout change the size) would otherwise trace an invisible line
    el.classList.remove('has-outline');
    const cs = getComputedStyle(el, '::after');
    const line = parseFloat(cs.borderTopWidth) || 2.5;
    const color = cs.borderTopColor;
    let [tl, tr, br, bl] = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(radius);
    // the browser shrinks radii that don't fit; do the same
    const f = Math.min(1, w / (tl[0] + tr[0]), w / (bl[0] + br[0]), h / (tl[1] + bl[1]), h / (tr[1] + br[1]));
    [tl, tr, br, bl] = [tl, tr, br, bl].map(([x, y]) => [x * f, y * f]);

    const amp = 2.2, i = line / 2 + amp; // keep the wobble inside the box
    const r = ([x, y]) => [Math.max(0, x - i), Math.max(0, y - i)];
    const [a, b, c, d] = [tl, tr, br, bl].map(r);
    const W = w - i, H = h - i;
    path.setAttribute('d', `M${i + a[0]},${i} H${W - b[0]} A${b[0]},${b[1]} 0 0 1 ${W},${i + b[1]} V${H - c[1]} A${c[0]},${c[1]} 0 0 1 ${W - c[0]},${H} H${i + d[0]} A${d[0]},${d[1]} 0 0 1 ${i},${H - d[1]} V${i + a[1]} A${a[0]},${a[1]} 0 0 1 ${i + a[0]},${i} Z`);

    // walk round the shape, pushing each point in or out along its normal by a smooth random amount
    const len = path.getTotalLength();
    const n = Math.max(24, Math.round(len / 6));
    const [p1, p2, p3] = seeds.get(el);
    const pts = [];
    for (let k = 0; k < n; k++) {
      const s = (k / n) * len;
      const p = path.getPointAtLength(s), q = path.getPointAtLength((s + 1) % len);
      const dx = q.x - p.x, dy = q.y - p.y, m = Math.hypot(dx, dy) || 1;
      const t = (s / len) * Math.PI * 2;
      // whole number of waves round the outline, so the start and end meet without a step
      const waves = Math.max(2, Math.round(len / 70)), small = Math.max(3, Math.round(len / 29));
      const off = amp * (0.65 * Math.sin(waves * t + p1) + 0.35 * Math.sin(small * t + p2) * Math.sin(t * 2 + p3));
      pts.push(`${(p.x - (dy / m) * off).toFixed(1)},${(p.y + (dx / m) * off).toFixed(1)}`);
    }
    const svg = `<svg xmlns='${svgNS}' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'><path d='M${pts.join('L')}Z' fill='none' stroke='${color}' stroke-width='${line}' stroke-linejoin='round'/></svg>`;
    el.style.setProperty('--outline', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
    el.classList.add('has-outline');
  };

  const drawAll = () => els.forEach(draw);
  drawAll();
  ScrollTrigger.addEventListener('refresh', drawAll);
}
