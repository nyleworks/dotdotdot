/**
 * Scroll-linked motion run by the browser itself (CSS scroll-driven animations), not by JavaScript on every frame.
 *
 * Why: on iPhone, JavaScript only gets to move things after the page has already scrolled, so anything moved by
 * script each frame (the travelling bun, the baking cards, the hero tilt) trails a step behind the finger and shakes.
 * A CSS animation tied to the scroll position is moved by the browser together with the scroll (on iOS 26.4+ and in
 * Chrome it runs off the main thread), so it stays glued to the page.
 *
 * Each module measures its positions (on load and on every ScrollTrigger refresh) and writes plain keyframes with
 * concrete pixel values into one <style> element here. Browsers without scroll-driven animations keep the old
 * GSAP versions.
 */
export const cssScroll = typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');

let sheet = null;
const parts = new Map();

/** Replaces the rules stored under `key` and rewrites the shared <style> element. */
export function setRules(key, css) {
  if (!sheet) { sheet = document.createElement('style'); sheet.dataset.cssScroll = ''; document.head.append(sheet); }
  parts.set(key, css);
  sheet.textContent = [...parts.values()].join('\n');
}

/** Distance from the top of the page to the element's top edge, in px (unaffected by the current scroll). */
export const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY;

/** Shorthand for the timeline and range of one scroll-linked animation, in page scroll px. */
export const range = (from, to) => `animation-timeline: scroll(root); animation-range: ${Math.round(from)}px ${Math.round(Math.max(to, from + 1))}px;`;
