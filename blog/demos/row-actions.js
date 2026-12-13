// The live table in "row actions": words, icons, 3 + menu, tooltips.
(() => {
  const root = document.querySelector('.ra');
  if (!root || !HTMLElement.prototype.showPopover) return;
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const menu = $('.ra-menu'), tip = $('.ra-tip'), say = $('.ra-say'), all = [...menu.children];
  // no hover means no tooltips: there the menu lists all eight actions in words
  const touch = matchMedia('(hover: none)');
  let items = all;
  const fill = () => { all.forEach((m) => { m.hidden = ['view', 'edit', 'delete'].includes(m.dataset.a) && !touch.matches; }); items = all.filter((m) => !m.hidden); };
  fill(); touch.addEventListener('change', fill);
  const NAMES = { view: 'View', edit: 'Edit', delete: 'Delete', copy: 'Copy', export: 'Export', share: 'Share', message: 'Message', archive: 'Archive', more: 'More actions' };
  const state = () => root.dataset.state;

  // ---- the measuring line
  const measure = () => {
    const shown = [...$('tbody tr:not([hidden]) .ra-acts').children].filter((b) => !b.hidden);
    const px = Math.round(shown.at(-1).getBoundingClientRect().right - shown[0].getBoundingClientRect().left);
    $('.ra-rule').style.width = `${px}px`;
    $('.ra-px').textContent = `${px} px`;
  };
  const set = (s) => {
    closeMenu(); hideTip();
    root.dataset.state = s;
    const few = s === 'menu' || s === 'tips';
    for (const acts of $$('.ra-acts')) [...acts.children].forEach((b, i) => { b.hidden = b.dataset.a === 'more' ? !few : few && i > 2; });
    $('.ra-scroll').scrollLeft = 0;
    measure();
  };
  $('.ra-seg').addEventListener('change', (e) => set(e.target.value));

  // ---- what a press does: say it, and let people take a delete back
  const run = (a, id) => {
    if (a === 'delete') {
      const row = $(`tr[data-id="${id}"]`), undo = document.createElement('button');
      if ($$('tbody tr:not([hidden])').length === 1) { say.textContent = 'That is the last order in this demo.'; return; }
      row.hidden = true;
      undo.type = 'button'; undo.textContent = 'Undo';
      undo.onclick = () => { row.hidden = false; say.textContent = `Order ${id} is back.`; row.querySelector('[data-a="delete"]').focus(); };
      say.replaceChildren(`Order ${id} deleted.`, undo);
      undo.focus();
    } else say.textContent = `${NAMES[a]}, order ${id}.`;
  };

  // ---- the menu: one for the whole table, in the top layer, so the table cannot cut it off
  let opener = null;
  function closeMenu(back) {
    if (!opener) return;
    const o = opener;
    opener = null;
    o.setAttribute('aria-expanded', 'false');
    menu.hidePopover();
    if (back) o.focus();
  }
  const place = () => {
    const r = opener.getBoundingClientRect(), h = menu.offsetHeight, up = r.bottom + h + 8 > innerHeight && r.top > h + 8;
    menu.style.left = `${Math.max(8, Math.min(r.right, document.documentElement.clientWidth - 8) - menu.offsetWidth)}px`;
    menu.style.top = `${up ? r.top - h - 6 : r.bottom + 6}px`;
    menu.style.setProperty('--oy', up ? '100%' : '0');
  };
  const openMenu = (b, at = 0) => {
    hideTip();
    opener = b;
    b.setAttribute('aria-expanded', 'true');
    menu.showPopover(); place();
    items.at(at).focus({ preventScroll: true });
  };
  menu.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement), go = { ArrowDown: (i + 1) % items.length, ArrowUp: (i - 1 + items.length) % items.length, Home: 0, End: items.length - 1 }[e.key];
    if (go !== undefined) { e.preventDefault(); items[go].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
    else if (e.key === 'Tab') closeMenu(true);
    else if (e.key.length === 1) items.find((m, k) => k !== i && m.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()))?.focus();
  });
  menu.addEventListener('pointermove', (e) => e.target.closest('[role="menuitem"]')?.focus({ preventScroll: true }));
  menu.addEventListener('click', (e) => {
    const m = e.target.closest('[role="menuitem"]');
    if (!m) return;
    const id = opener.closest('tr').dataset.id;
    closeMenu(true); hideTip(); run(m.dataset.a, id);
  });
  addEventListener('pointerdown', (e) => { if (opener && !menu.contains(e.target) && !opener.contains(e.target)) closeMenu(); });
  addEventListener('scroll', () => { closeMenu(); hideTip(); }, { passive: true, capture: true });
  addEventListener('resize', () => { closeMenu(); hideTip(); measure(); });

  // ---- tooltips: a short wait for the first one, none for the next, and the same on keyboard focus
  let owner = null, wait = 0, leave = 0, warm = 0;
  function hideTip() {
    clearTimeout(wait); clearTimeout(leave);
    if (!owner) return;
    owner = null; warm = performance.now();
    tip.hidePopover();
  }
  const showTip = (b, now) => {
    if (opener) return;
    const quick = now || performance.now() - warm < 400;
    clearTimeout(wait); clearTimeout(leave);
    if (owner === b) return;
    const show = () => {
      if (owner) hideTip();
      owner = b;
      tip.textContent = NAMES[b.dataset.a];
      tip.classList.toggle('now', quick);
      tip.showPopover();
      const r = b.getBoundingClientRect(), w = tip.offsetWidth;
      tip.style.left = `${Math.max(8, Math.min(r.left + r.width / 2 - w / 2, document.documentElement.clientWidth - w - 8))}px`;
      tip.style.top = `${r.top - tip.offsetHeight - 6}px`;
    };
    if (quick || owner) show(); else wait = setTimeout(show, 450);
  };
  const soon = () => { clearTimeout(wait); clearTimeout(leave); leave = setTimeout(hideTip, 120); };
  const tbody = $('tbody');
  const btn = (e) => e.target.closest?.('.ra-acts button');
  tbody.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && state() === 'tips' && btn(e)) showTip(btn(e)); });
  tbody.addEventListener('pointerout', (e) => { if (btn(e) && !btn(e).contains(e.relatedTarget)) soon(); });
  tip.addEventListener('pointerenter', () => clearTimeout(leave));
  tip.addEventListener('pointerleave', soon);
  tbody.addEventListener('focusin', (e) => { if (state() === 'tips' && btn(e)?.matches(':focus-visible')) showTip(btn(e), true); });
  tbody.addEventListener('focusout', soon);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });

  tbody.addEventListener('click', (e) => {
    const b = btn(e);
    if (!b) return;
    hideTip();
    if (b.dataset.a !== 'more') run(b.dataset.a, b.closest('tr').dataset.id);
    else if (opener === b) closeMenu(true);
    else { closeMenu(); openMenu(b); }
  });
  tbody.addEventListener('keydown', (e) => {
    const b = btn(e);
    if (b?.dataset.a === 'more' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); openMenu(b, e.key === 'ArrowUp' ? -1 : 0); }
  });

  measure();
  document.fonts?.ready.then(measure);
})();
