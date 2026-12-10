/**
 * Search bar between the story and bites. It finds bites and drinks by name or description,
 * lists the matches in a little panel above the bar, and scrolls to the one picked (it gives
 * that row a short glow). Once the bottom of the screen reaches the bar, it docks to the bottom
 * of the screen and follows the page; scrolling back up above that point puts it back.
 */
export function initSearch(lenis) {
  const dock = document.querySelector('.search-dock');
  const form = dock?.querySelector('.search');
  if (!form) return;
  const input = form.querySelector('.search__input');
  const list = form.querySelector('.search__results');
  const status = form.querySelector('#search-status');
  // tell screen readers how many matches, once typing pauses (not on every key)
  let sayT = 0;
  const say = (t) => { clearTimeout(sayT); sayT = setTimeout(() => { if (status) status.textContent = t; }, 600); };

  // --- what can be found: every row of the bites and drinks lists
  const items = [...document.querySelectorAll('.menu__item')].map((li) => ({
    li,
    name: li.querySelector('h3').textContent.trim(),
    desc: li.querySelector('p:not(.menu__price)')?.textContent.trim() ?? '',
    price: li.querySelector('.menu__price')?.textContent.trim() ?? '',
    kind: li.closest('#coffee') ? 'drinks' : 'bites',
  }));
  const norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  let matches = [], active = -1;
  const render = () => {
    const q = norm(input.value.trim());
    if (!q) { close(); say(''); return; }
    const words = q.split(/\s+/);
    matches = items
      .map((it) => ({ it, hay: norm(`${it.name} ${it.desc} ${it.kind}`), name: norm(it.name) }))
      .filter((m) => words.every((w) => m.hay.includes(w)))
      .sort((a, b) => (b.name.startsWith(q) - a.name.startsWith(q)) || (b.name.includes(q) - a.name.includes(q)))
      .map((m) => m.it);
    active = matches.length ? 0 : -1;
    list.replaceChildren(...(matches.length
      ? matches.slice(0, 7).map((it, i) => {
        const li = document.createElement('li');
        li.role = 'option'; li.id = `search-opt-${i}`; li.className = 'search__hit';
        li.innerHTML = `<span class="search__name"></span><span class="search__meta"></span>`;
        li.firstChild.textContent = it.name;
        li.lastChild.textContent = `${it.kind} · ${it.price}`;
        li.addEventListener('pointerdown', (e) => { e.preventDefault(); go(it); });
        return li;
      })
      : [Object.assign(document.createElement('li'), { className: 'search__empty', textContent: 'nothing by that name yet. ask us at the counter!' })]));
    list.hidden = false; input.setAttribute('aria-expanded', 'true');
    say(matches.length ? `${matches.length} ${matches.length === 1 ? 'match' : 'matches'}` : 'no matches');
    mark();
  };
  const mark = () => {
    [...list.children].forEach((li, i) => li.setAttribute('aria-selected', String(i === active)));
    if (active >= 0) input.setAttribute('aria-activedescendant', `search-opt-${active}`); else input.removeAttribute('aria-activedescendant');
  };
  const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const go = (it) => {
    close(); input.blur();
    const y = it.li.getBoundingClientRect().top + scrollY - innerHeight * 0.35;
    if (lenis) lenis.scrollTo(y, { duration: 1.2 }); else scrollTo({ top: y, behavior: 'smooth' });
    it.li.classList.remove('is-found'); void it.li.offsetWidth; it.li.classList.add('is-found');
  };

  input.addEventListener('input', render);
  input.addEventListener('focus', () => input.value.trim() && render());
  input.addEventListener('blur', () => setTimeout(close, 120));
  input.addEventListener('keydown', (e) => {
    if (list.hidden || !matches.length) { if (e.key === 'Escape') { input.value = ''; close(); } return; }
    const n = Math.min(matches.length, 7);
    if (e.key === 'ArrowDown') { active = (active + 1) % n; mark(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { active = (active - 1 + n) % n; mark(); e.preventDefault(); }
    else if (e.key === 'Escape') { close(); }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (matches[active]) go(matches[active]); });
  document.querySelectorAll('.menu__item').forEach((li) => li.addEventListener('animationend', () => li.classList.remove('is-found')));

  // --- docking: the dock keeps the bar's space in the page, so nothing jumps when it lifts out
  const update = () => {
    const r = dock.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(dock).getPropertyValue('--dock-gap')) || 16;
    dock.classList.toggle('is-docked', r.bottom <= innerHeight - gap);
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}
