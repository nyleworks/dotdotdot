/**
 * Hero snap: when scrolling stops while the hero is only partly scrolled away (its top half), the page
 * glides back up to the top so the hero returns to its original state. Further down, nothing snaps.
 * The glide is slow and eased, never a jump; any new scroll from the visitor takes over at once.
 */
export function initHeroSnap(lenis, reduce) {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic
  let timer = 0;
  let snapping = false;

  const settle = () => {
    if (snapping) return;
    const y = lenis ? lenis.targetScroll : scrollY;
    const zone = hero.offsetHeight * 0.5;
    if (y <= 2 || y >= zone) return;
    snapping = true;
    const done = () => { snapping = false; };
    if (lenis) lenis.scrollTo(0, { duration: 0.6 + (y / zone) * 0.7, easing: ease, onComplete: done });
    else { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); setTimeout(done, 900); }
  };

  // settled = the smooth scroll has almost reached where the visitor sent it (skip its long, invisible tail)
  const onScroll = () => {
    clearTimeout(timer);
    const near = !lenis || Math.abs(lenis.targetScroll - lenis.animatedScroll) < 6;
    timer = setTimeout(settle, near ? 160 : 450);
  };
  if (lenis) lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  // the visitor scrolling again cancels the glide's bookkeeping (Lenis already hands control back)
  const takeOver = () => { snapping = false; };
  addEventListener('wheel', takeOver, { passive: true });
  addEventListener('touchstart', takeOver, { passive: true });
}
