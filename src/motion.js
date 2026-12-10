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
    try { localStorage.setItem(KEY, still ? '1' : '0'); } catch { /* ignore */ }
    apply();
  });
  apply();
}
