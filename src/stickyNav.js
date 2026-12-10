/**
 * The social buttons (bottom left of the hero) and the logo (bottom centre) scroll up with the
 * hero. When the top edge of one reaches its spot at the top of the screen (main.css: level with
 * the nav pills; on phones the nav and the stuck socials stack in columns down the sides), it sticks there and follows the page; scrolling back up past that point lets it go again.
 * (The top nav is simply position: fixed in main.css.)
 */
export function initStickySocials() {
  const els = [...document.querySelectorAll('.site-header .socials, .site-header .logo')];
  if (!els.length) return;
  const natural = new Map(); // each element's top edge, in page coordinates, when not stuck
  const stickAt = new Map(); // where on the screen it is held once stuck (from main.css)
  const measure = () => {
    els.forEach((el) => {
      const was = el.classList.contains('is-stuck');
      el.classList.remove('is-stuck');
      natural.set(el, el.getBoundingClientRect().top + scrollY);
      el.classList.add('is-stuck');
      stickAt.set(el, el.getBoundingClientRect().top);
      if (!was) el.classList.remove('is-stuck');
    });
    update();
  };
  const update = () => {
    els.forEach((el) => el.classList.toggle('is-stuck', natural.get(el) - scrollY <= stickAt.get(el)));
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', measure);
  measure();
}
