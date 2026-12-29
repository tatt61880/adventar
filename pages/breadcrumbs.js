'use strict';

(() => {
  const nav = document.querySelector('.breadcrumbs');
  const list = nav.querySelector('ol');
  const calendar = list.children[1];
  const slot = document.createElement('li');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  calendar.id = 'calendar-crumb';
  toggle.setAttribute('aria-controls', calendar.id);
  slot.className = 'toggle';
  slot.append(toggle);
  calendar.before(slot);

  function show(expanded) {
    calendar.hidden = !slot.hidden && !expanded;
    toggle.textContent = expanded ? '×' : '…';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? '目次へのリンクを折りたたむ' : '目次へのリンクを表示');
  }

  function fit() {
    // 展開ボタンの幅を除き、すべてのリンクが一行に収まるか測る。
    const focused = document.activeElement;
    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    calendar.hidden = false;
    list.classList.add('measuring');
    const fits = list.getBoundingClientRect().width <= nav.getBoundingClientRect().width;
    list.classList.remove('measuring');
    slot.hidden = fits;
    show(!fits && (expanded || calendar.contains(focused)));
    if (fits && focused === toggle) calendar.firstElementChild.focus({ preventScroll: true });
  }

  toggle.addEventListener('click', () => show(calendar.hidden));
  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !slot.hidden && !calendar.hidden) {
      show(false);
      toggle.focus({ preventScroll: true });
    }
  });
  new ResizeObserver(fit).observe(nav);
  document.fonts.ready.then(fit);
  fit();
})();
