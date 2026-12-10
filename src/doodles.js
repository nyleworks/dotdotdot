/**
 * The beans and hearts on the card corners: they "boil" a little on their own (CSS), wiggle when
 * the pointer is over their card (CSS), and on a click or tap they hop and toss out a few tiny
 * copies of themselves that float up and fade.
 */
export function initDoodles(reduce) {
  if (reduce) return;
  document.querySelectorAll('.doodle').forEach((d) => {
    d.addEventListener('click', () => {
      d.classList.remove('is-pop');
      void d.offsetWidth; // restart the hop on every click
      d.classList.add('is-pop');
      burst(d);
    });
    d.addEventListener('animationend', (e) => { if (e.animationName === 'doodle-pop') d.classList.remove('is-pop'); });
  });
}

function burst(d) {
  const host = d.offsetParent;
  if (!host) return;
  const w = d.offsetWidth * 0.38;
  for (let i = 0; i < 4; i++) {
    const bit = d.cloneNode();
    bit.className = 'doodle-bit';
    bit.style.width = `${w}px`;
    bit.style.left = `${d.offsetLeft + d.offsetWidth / 2 - w / 2}px`;
    bit.style.top = `${d.offsetTop + d.offsetHeight / 2 - w / 2}px`;
    host.append(bit);
    const dx = (i - 1.5) * 26 + (Math.random() - 0.5) * 16;
    const dy = -50 - Math.random() * 40;
    const spin = (Math.random() - 0.5) * 120;
    bit.animate(
      [
        { transform: 'translate(0, 0) scale(.4) rotate(0deg)', opacity: 0 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.6}px) scale(1) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${dx}px, ${dy}px) scale(.8) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: 900 + i * 90, easing: 'cubic-bezier(.2,.7,.3,1)' },
    ).onfinish = () => bit.remove();
  }
}
