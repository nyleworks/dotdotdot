/**
 * Pause motion: the button by the socials stops everything on the page that moves by itself
 * (the baking clips, rocking stickers, jittering doodles, swaying lines, the hopping o's).
 * It starts paused for visitors with reduced motion turned on, and the choice is remembered.
 * Other modules ask isStill() and listen for the 'motionchange' event.
 */
const KEY = 'ddd-still';
export const isStill = () => document.documentElement.classList.contains('is-still');

export function initMotionToggle(reduce) {
  const btn = document.querySelector('.motion-toggle');
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch { /* storage blocked: just don't remember */ }
  let still = saved === null ? reduce : saved === '1';

  const apply = () => {
    document.documentElement.classList.toggle('is-still', still);
    const label = still ? 'play motion' : 'pause motion';
    btn?.setAttribute('aria-label', label);
    btn?.setAttribute('title', label);
    dispatchEvent(new CustomEvent('motionchange', { detail: { still } }));
  };
  btn?.addEventListener('click', () => {
    still = !still;
    saved = still ? '1' : '0';
    try { localStorage.setItem(KEY, saved); } catch { /* ignore */ }
    apply();
  });
  apply();
  // turning reduced motion on or off in the phone's settings mid-visit pauses or restarts the motion straight away
  // (unless the visitor already chose with the button)
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    if (saved !== null) return;
    still = e.matches; apply();
  });

  // .is-scrolling pauses the looping CSS decorations while the page moves (see main.css): frees the main thread
  // for the scroll-driven animations, which stuttered on phones with everything running at once
  const root = document.documentElement;
  let idle = 0;
  addEventListener('scroll', () => {
    if (!idle) root.classList.add('is-scrolling');
    clearTimeout(idle);
    idle = setTimeout(() => { idle = 0; root.classList.remove('is-scrolling'); }, 180);
  }, { passive: true });
}
