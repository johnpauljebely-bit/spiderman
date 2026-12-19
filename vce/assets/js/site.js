// Menu, routing, inner pages, lightbox and the halftone footer. The keychain hero lives in keychain.js.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const body = document.body;
  const projects = window.VCE_PROJECTS || [];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');

  /* ---------- Search panel (a command menu: type to filter, arrows to move, Enter to open) ---------- */
  const searchEl = $('#search');
  const searchBtn = $('#searchBtn');
  const input = $('#cmdInput');
  const list = $('#cmdList');
  const content = $('#cmdContent');
  const hl = $('.cmd-hl', list);
  const emptyEl = $('#cmdEmpty');
  const touch = matchMedia('(hover: none)').matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  if (!isMac) $$('.k-mod').forEach(k => { k.textContent = 'Ctrl'; });
  let searchOpen = false;
  let activeId = null;
  let pendingJump = null; // a policy card to scroll to once the legal page is showing

  // Lucide icons (ISC), drawn at 24 and shown at 16
  const ICONS = {
    home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    message: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    out: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  };
  const icon = (name, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  // Everything the panel can find. `search: true` groups only show while there's a query.
  function groups() {
    const legal = $('[data-page="legal"]');
    return [
      { label: 'Pages', items: [
        { label: 'Home', desc: 'Start here', icon: 'home', href: '#/', kw: 'start landing' },
        { label: 'Work', desc: 'Everything I’ve made', icon: 'grid', href: '#/work', kw: 'portfolio projects' },
        { label: 'About', desc: 'Who’s behind VCE', icon: 'user', href: '#/about', kw: 'vance designer me' },
        { label: 'Services', desc: 'What I make and how ordering works', icon: 'briefcase', href: '#/services', kw: 'commission order process price' },
        { label: 'Contact', desc: 'Start a commission on Discord', icon: 'message', href: '#/contact', kw: 'hire message dm' },
        { label: 'Legal', desc: 'Order policies and privacy', icon: 'file', href: '#/legal', kw: 'terms rules privacy refunds' },
      ] },
      { label: 'Work', items: projects.flatMap(p => [p, ...(p.children || []).map(c => ({ ...c, parent: p }))]).map(p => ({
        label: p.title, desc: p.parent ? `${p.parent.title} · ${p.tags.join(' · ')}` : p.tags.join(' · '), thumb: p.cover.sm,
        href: p.parent ? `#/work/${p.parent.slug}/${p.slug}` : `#/work/${p.slug}`,
        meta: p.price || '', kw: `${p.short || ''} ${p.role || ''} ${p.parent ? p.parent.title : ''}`,
      })) },
      { label: 'Policies', search: true, items: $$('.policy > li', legal).map(li => ({
        label: $('h3', li).textContent,
        desc: li.closest('section').dataset.toc,
        icon: 'scale', href: '#/legal', jump: li.id, kw: $('p', li).textContent,
      })) },
      { label: 'Elsewhere', items: [
        { label: 'Discord', desc: 'Message me directly', icon: 'chat', href: 'https://discord.com/users/1349737404449296414', external: true, kw: 'dm social' },
        { label: 'Join Vance Collective', desc: 'The Discord server', icon: 'users', href: 'https://discord.gg/r8BqJbk7ga', external: true, kw: 'discord server community invite members' },
        { label: 'Instagram', desc: 'Not linked yet', icon: 'at', disabled: true, meta: 'Soon', kw: 'social' },
      ] },
    ];
  }

  let items = []; // { el, text, group }
  function build() {
    let n = 0;
    content.innerHTML = groups().map((g, gi) => `
      <div class="cmd-group" role="group" aria-labelledby="cmdg${gi}"${g.search ? ' data-search' : ''}>
        <div class="cmd-label" id="cmdg${gi}">${esc(g.label)}</div>
        ${g.items.map(it => `
          <div class="cmd-item" role="option" id="cmdo${n++}" aria-selected="false"${it.disabled ? ' aria-disabled="true"' : ''}
            data-href="${esc(it.href || '')}"${it.jump ? ` data-jump="${esc(it.jump)}"` : ''}${it.external ? ' data-external' : ''}>
            ${it.thumb ? `<img class="cmd-thumb" src="${esc(it.thumb)}" alt="" loading="lazy" decoding="async">` : `<span class="cmd-ico">${icon(it.icon)}</span>`}
            <span class="cmd-text"><span class="cmd-name">${esc(it.label)}</span><span class="cmd-desc">${esc(it.desc || '')}</span></span>
            ${it.meta ? `<span class="cmd-meta">${esc(it.meta)}</span>` : ''}
            ${it.external || (it.href && it.href[0] === '/') ? `<span class="cmd-go">${icon('out')}</span>` : ''}
          </div>`).join('')}
      </div>`).join('');
    const all = groups().flatMap(g => g.items);
    items = $$('.cmd-item', content).map((el, i) => ({ el, text: `${all[i].label} ${all[i].desc || ''} ${all[i].kw || ''}`.toLowerCase() }));
  }

  const visible = () => items.filter(it => !it.el.hidden && !it.el.closest('[hidden]') && it.el.getAttribute('aria-disabled') !== 'true').map(it => it.el);

  function filter(q) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    // Remember where rows were, so survivors can slide to their new place (FLIP)
    const before = new Map(items.map(it => [it.el.id, it.el.hidden ? null : it.el.offsetTop]));
    for (const it of items) it.el.hidden = !terms.every(t => it.text.includes(t));
    for (const g of $$('.cmd-group', content)) g.hidden = (g.hasAttribute('data-search') && !terms.length) || !$('.cmd-item:not([hidden])', g);
    const none = !$('.cmd-group:not([hidden])', content);
    emptyEl.hidden = !none;
    emptyEl.innerHTML = none ? `<span class="cmd-empty-ico">${icon('file')}</span><b>No results for “${esc(q.trim())}”</b><span>Try “logo”, “refund” or “discord”.</span>` : '';
    input.setAttribute('aria-expanded', String(!none));
    if (!reduced) {
      for (const it of items) {
        if (it.el.hidden || !it.el.closest('.cmd-group:not([hidden])')) continue;
        const from = before.get(it.el.id);
        if (from == null) it.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'ease-out' });
        else if (Math.abs(from - it.el.offsetTop) > .5) it.el.animate([{ translate: `0 ${from - it.el.offsetTop}px` }, { translate: '0 0' }], { duration: 200, easing: 'cubic-bezier(.23,1,.32,1)' });
      }
    }
    // Start on the first row whose own name matches (so "refund" lands on Refunds, not on the Legal page)
    const rows = visible();
    const named = terms.length && rows.find(el => terms.every(t => $('.cmd-name', el).textContent.toLowerCase().includes(t)));
    setActive((named || rows[0])?.id ?? null, true);
    if (named) named.scrollIntoView({ block: 'nearest' });
    paintMatches(terms);
    fitHeight();
  }

  // The list follows its results' height
  function fitHeight() {
    list.style.height = `${content.offsetHeight + (emptyEl.hidden ? 0 : emptyEl.offsetHeight)}px`;
  }

  // One shared highlight slides to the active row
  function setActive(id, jumpTo) {
    activeId = id;
    for (const it of items) {
      const on = it.el.id === id;
      it.el.toggleAttribute('data-active', on);
      it.el.setAttribute('aria-selected', String(on));
    }
    const row = id && document.getElementById(id);
    if (!row) {
      hl.style.opacity = '0';
      input.removeAttribute('aria-activedescendant');
      return;
    }
    input.setAttribute('aria-activedescendant', id);
    const hidden = hl.style.opacity !== '1';
    if (hidden || jumpTo) hl.style.transitionProperty = 'none';
    hl.style.translate = `0 ${row.offsetTop}px`;
    hl.style.height = `${row.offsetHeight}px`;
    hl.style.opacity = '1';
    if (hidden || jumpTo) {
      void hl.offsetHeight;
      hl.style.transitionProperty = '';
    }
  }

  // Matched letters, marked with the CSS Custom Highlight API so the rows' text is never rewritten
  function paintMatches(terms) {
    if (!window.CSS || !CSS.highlights || typeof Highlight === 'undefined') return;
    const ranges = [];
    if (terms.length) {
      for (const it of items) {
        if (it.el.hidden) continue;
        const walker = document.createTreeWalker(it.el, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const text = node.textContent.toLowerCase();
          for (const t of terms) {
            for (let at = text.indexOf(t); at !== -1; at = text.indexOf(t, at + t.length)) {
              const r = new Range();
              r.setStart(node, at);
              r.setEnd(node, at + t.length);
              ranges.push(r);
            }
          }
        }
      }
    }
    CSS.highlights.set('vce-match', new Highlight(...ranges));
  }

  function choose(el) {
    if (!el || el.getAttribute('aria-disabled') === 'true') return;
    el.toggleAttribute('data-running', true);
    setTimeout(() => el.removeAttribute('data-running'), 140);
    const href = el.dataset.href;
    if (el.hasAttribute('data-external')) {
      window.open(href, '_blank', 'noopener');
      setSearch(false);
      return;
    }
    if (href[0] === '/') {
      location.href = href;
      return;
    }
    pendingJump = el.dataset.jump || null;
    // Same page: no hashchange, so close here (and jump, if it's a policy)
    if (routeOf(href).key === current.key) {
      setSearch(false);
      runJump();
    } else location.hash = href;
  }
  function runJump() {
    if (!pendingJump) return;
    const card = document.getElementById(pendingJump);
    pendingJump = null;
    if (!card) return;
    card.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    card.classList.toggle('flash', false);
    void card.offsetWidth;
    card.classList.toggle('flash', true);
  }

  content.addEventListener('pointermove', e => {
    const el = e.target.closest('.cmd-item:not([aria-disabled="true"])');
    if (el && el.id !== activeId) setActive(el.id);
  });
  content.addEventListener('click', e => choose(e.target.closest('.cmd-item')));
  input.addEventListener('input', () => filter(input.value));
  input.addEventListener('keydown', e => {
    const rows = visible();
    const at = rows.findIndex(r => r.id === activeId);
    let to;
    if (e.key === 'ArrowDown') to = rows[(at + 1) % rows.length];
    else if (e.key === 'ArrowUp') to = rows[(at - 1 + rows.length) % rows.length];
    else if (e.key === 'Home') to = rows[0];
    else if (e.key === 'End') to = rows[rows.length - 1];
    else if (e.key === 'Enter') {
      if (e.isComposing) return;
      e.preventDefault();
      choose(rows[at]);
      return;
    } else if (e.key === 'Escape') {
      // First Escape clears the search, the next one closes
      if (input.value) {
        e.preventDefault();
        e.stopPropagation();
        input.value = '';
        filter('');
      }
      return;
    } else return;
    e.preventDefault();
    if (!to) return;
    list.toggleAttribute('data-repeat', e.repeat);
    setActive(to.id);
    to.scrollIntoView({ block: 'nearest' });
  });
  input.addEventListener('keyup', () => list.removeAttribute('data-repeat'));

  function setSearch(open) {
    if (open === searchOpen) return;
    searchOpen = open;
    if (open) {
      if (menuOpen) setMenu(false);
      if (!items.length) build();
      input.value = '';
      filter('');
    }
    body.classList.toggle('search-on', open);
    searchEl.classList.toggle('open', open);
    searchEl.setAttribute('aria-hidden', String(!open));
    searchEl.inert = !open;
    searchBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      input.focus({ preventScroll: true });
      requestAnimationFrame(() => setActive(activeId, true));
    } else if (searchEl.contains(document.activeElement) || document.activeElement === body) searchBtn.focus({ preventScroll: true });
  }
  searchBtn.addEventListener('click', () => (searchOpen ? input.focus() : setSearch(true)));
  $('#searchScrim').addEventListener('click', () => setSearch(false));
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setSearch(!searchOpen);
    } else if (e.key === '/' && !searchOpen && !e.target.closest('input, textarea, [contenteditable]')) {
      e.preventDefault();
      setSearch(true);
    }
  });

  /* ---------- Navbar (Jet PDP): Work opens a menu of the categories; under 980px a burger opens the page list ---------- */
  const menu = $('#navMenu');
  const menuBtn = $('#menuBtn');
  let menuOpen = false;
  function setMenu(open) {
    if (open === menuOpen) return;
    menuOpen = open;
    if (open && searchOpen) setSearch(false);
    body.classList.toggle('menu-on', open);
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (!open && menu.contains(document.activeElement)) menuBtn.focus({ preventScroll: true });
  }
  menuBtn.addEventListener('click', () => setMenu(!menuOpen));
  // On a mouse, resting on the dots opens the page list; it closes once the pointer has left both
  let menuTimer = 0;
  [menuBtn, menu].forEach(el => {
    el.addEventListener('mouseenter', () => { if (canHover()) { clearTimeout(menuTimer); setMenu(true); } });
    el.addEventListener('mouseleave', () => { if (canHover()) menuTimer = setTimeout(() => setMenu(false), 180); });
  });
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('pointerdown', e => {
    if (menuOpen && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
  });

  const workItem = $('#workItem');
  const workLink = $('a', workItem);
  const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  let dropTimer = 0;
  function setDrop(open) {
    clearTimeout(dropTimer);
    workItem.classList.toggle('is-open', open);
    workLink.setAttribute('aria-expanded', String(open));
  }
  workItem.addEventListener('mouseenter', () => { if (canHover()) setDrop(true); });
  workItem.addEventListener('mouseleave', () => { dropTimer = setTimeout(() => setDrop(false), 140); });
  workItem.addEventListener('focusin', () => setDrop(true));
  workItem.addEventListener('focusout', e => { if (!workItem.contains(e.relatedTarget)) setDrop(false); });
  workItem.addEventListener('click', e => { if (e.target.closest('a')) setDrop(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && workItem.classList.contains('is-open')) { setDrop(false); workLink.focus(); } });

  /* ---------- Content ---------- */

  // Categories, in two groups (the aircraft page's Gulfstream and Bombardier)
  const bySlug = Object.fromEntries(projects.map(p => [p.slug, p]));
  const GROUPS = [
    ['Logos and identity', ['vector-logos', 'logos', 'brand-identities']],
    ['Graphics', ['gfx-renders', 'clothing', 'embed-banners', 'misc']],
  ].map(([title, slugs]) => [title, slugs.map(s => bySlug[s]).filter(Boolean)]);
  const sizeOf = p => p.children?.length
    ? `${p.children.length} ${p.children.length === 1 ? 'brand' : 'brands'}`
    : p.video ? 'Clip' : `${p.images.length} pieces`;

  $('#workCats').innerHTML = GROUPS.map(([title, list]) => `
    <div class="cat-group rv">
      <h2 class="cat-title">${esc(title)}</h2>
      <ul>${list.map(p => `
        <li><a href="#/work/${p.slug}"><span class="n">${esc(p.title)}</span><span class="r">${sizeOf(p)}</span><span class="go" aria-hidden="true">&rarr;</span></a></li>`).join('')}
      </ul>
    </div>`).join('');

  $('#workDrop').innerHTML = `<div class="drop-grid">${GROUPS.map(([title, list]) => `
    <div class="drop-col"><small>${esc(title)}</small>${list.map((p, i) => `
      <a href="#/work/${p.slug}" role="menuitem" style="--d:${i}"><span class="thumb${p.onBlack || p.contain ? ' fit' : ''}"><img src="${p.cover.sm}" alt="" loading="lazy" decoding="async"></span><span class="txt"><b>${esc(p.title)}</b><em>${sizeOf(p)}</em></span></a>`).join('')}
    </div>`).join('')}
    <a class="drop-feature" href="#/work" role="menuitem"><span class="art"><img src="assets/work/brand-identities/valens-studio/02-sm.webp" alt="" loading="lazy"></span><b>All work <span aria-hidden="true">&rarr;</span></b><span>The reel, then every set.</span></a>
  </div>`;

  // The reel: five pieces, each at its own shape (the V square), in colour
  const REEL = [
    { folder: 'brand-identities/valens-studio', name: '02', cat: 'Valens Studio', label: 'Billboard' },
    { folder: 'misc', name: 'r-02', cat: 'Misc', label: 'Metropolitan Police livery', crop: [72, 72, 72, 120], mark: true }, // the file has a white rounded frame, and its mark sat on it
    { folder: 'misc', name: 'p-09', cat: 'Misc', label: 'V emblem', ratio: 1 },
    { folder: 'vector-logos', name: '05', cat: 'Vector Logos', label: 'Florida Roleplay', bg: '#224859', glow: '#3d5f6c' }, // same slate as the Manchester chip in the statement
    { folder: 'misc', name: 'p-07', cat: 'Misc', label: 'Porsche poster' },
    { folder: 'gfx-renders', name: '01', cat: 'GFX Renders', label: 'Christmas street render' },
  ].map(it => ({ ...it, src: `assets/work/${it.folder}/${it.name}.webp`, alt: `${it.cat}: ${it.label}`, href: `#/work/${it.folder}` }));
  const reelCap = $('#reelCap');
  const reelView = $('#reelView');
  window.VCEReel && VCEReel($('#reel'), {
    images: REEL,
    label: 'Selected work',
    onActive: i => {
      const it = REEL[i];
      reelCap.innerHTML = `<b>${esc(it.label)}</b><span class="maker">${esc(it.cat)}</span>`;
      reelView.href = it.href;
    },
    onSelect: i => { location.hash = REEL[i].href; },
  });

  $('#aboutRows').innerHTML = projects.map((p, i) => `
    <li class="rv"><a href="#/work/${p.slug}"><span class="num">${pad(i + 1)}</span><h3>${esc(p.title)}</h3><p>${esc(p.short)}</p><span class="go">See the work &rarr;</span></a></li>`).join('');

  $('#footWork').innerHTML = projects.slice(0, 4).map(p => `<li><a href="#/work/${p.slug}">${esc(p.title)}</a></li>`).join('')
    + '<li><a href="#/work">All work</a></li>';

  /* ---------- Home sections (after butter.video) ---------- */
  // Trusted by. Not all of these are clients (some are people Vance has worked for, some just trust the work),
  // so the heading says exactly that and nothing here should call them clients.
  const TRUSTED = [
    { logo: 'assets/trusted/lumis.webp', name: 'lumis' },
    { logo: 'assets/trusted/pulse.webp', name: 'Pulse' },
    { logo: 'assets/trusted/cove.webp', name: 'cove' },
    { logo: 'assets/trusted/ile-customs.webp', name: 'ILE Customs' },
    { logo: 'assets/trusted/texas-state.webp', name: 'Texas State' },
    { logo: 'assets/trusted/oversite.webp', name: 'Oversite' },
    { logo: 'assets/trusted/prc.webp', name: 'Police Roleplay Community', size: 1.6 }, // three lines of text: shown bigger
    { logo: 'assets/trusted/asb-customs.webp', name: 'ASB Customs' },
    { logo: 'assets/trusted/torrance.webp', name: 'Torrance' },
    { logo: 'assets/trusted/erlc-packages.webp', name: 'ERLC Packages' },
    { logo: 'assets/trusted/ascendra.webp', name: 'Ascendra' },
    { logo: 'assets/trusted/nycrp.webp', name: 'New York Roleplay', size: 1.3 }, // detailed badge beside the word: shown a little bigger
  ];
  const trustedItem = t => t.logo
    ? `<li><img src="${t.logo}" alt="${esc(t.name)}" loading="lazy"${t.size ? ` style="--size:${t.size}"` : ''}></li>`
    : `<li><span>${esc(t.name)}</span></li>`;
  // The row is drawn twice so the loop has no seam; the second copy is hidden from screen readers
  $('#trusted').innerHTML = `<ul>${TRUSTED.map(trustedItem).join('')}</ul><ul aria-hidden="true">${TRUSTED.map(trustedItem).join('')}</ul>`;

  /* ---------- Home motion (after butter.video) ---------- */
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const home = $('#home');
  const clamp01 = v => Math.min(1, Math.max(0, v));
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  // How far a pinned section has scrolled through: 0 when it reaches the top, 1 when its end does
  const pinProgress = el => { const r = el.getBoundingClientRect(); return clamp01(-r.top / Math.max(1, r.height - innerHeight)); };

  // The statement: words light up, then the pictures fly out of the sentence into the panel's tiles
  const stmtSec = $('#statement');
  const stmt = $('#stmt');
  stmt.innerHTML = stmt.innerHTML.replace(/(<img[^>]*>)|([^\s<]+)/g, (m, img, word) => img ? `<span class="w chip">${img}</span>` : `<span class="w">${word}</span>`);
  const stmtWords = $$('.w', stmt);
  const chips = $$('.chip', stmt);
  const slots = $$('.tl-slots span', stmtSec);
  const tl = $('#tl');
  const tlTime = $('#tlTime');
  $('#tlRuler').innerHTML = Array.from({ length: 36 }, (_, i) => i % 6 ? '<i></i>' : `<i class="s"><em>${i / 6}s</em></i>`).join('');
  const fliers = chips.map(c => {
    const f = document.createElement('img');
    f.className = 'fly' + (c.firstChild.classList.contains('clear') ? ' clear' : '');
    f.src = c.firstChild.src;
    f.alt = '';
    $('.stmt-pin', stmtSec).append(f);
    return f;
  });
  function paintStatement() {
    if (reducedMotion) { stmtWords.forEach(w => w.classList.add('lit')); return; }
    const p = pinProgress(stmtSec);
    const lit = Math.round(clamp01(p / .26) * stmtWords.length);
    stmtWords.forEach((w, i) => w.classList.toggle('lit', i < lit));
    // The panel rises in from below
    const rise = ease(clamp01((p - .22) / .3));
    tl.style.transform = `translateY(${(1 - rise) * 70}vh)`;
    tl.style.opacity = rise;
    tlTime.textContent = `00:${(p * 12).toFixed(2).padStart(5, '0')}`;
    // Each picture leaves its place in the sentence for its tile, one after another
    const host = stmtSec.querySelector('.stmt-pin').getBoundingClientRect();
    chips.forEach((c, i) => {
      const t = ease(clamp01((p - .36 - i * .05) / .3));
      const from = c.getBoundingClientRect();
      const to = slots[i].getBoundingClientRect();
      const f = fliers[i];
      const x = lerp(from.left, to.left, t) - host.left, y = lerp(from.top, to.top, t) - host.top;
      const w = lerp(from.width, to.width, t), h = lerp(from.height, to.height, t);
      f.style.transform = `translate(${x}px, ${y}px)`;
      f.style.width = `${w}px`;
      f.style.height = `${h}px`;
      f.classList.toggle('landed', t > .98);
    });
    // The sentence drifts up and fades back as the panel takes over
    const away = ease(clamp01((p - .55) / .35));
    stmt.style.transform = `translateY(${-away * 8}vh)`;
    stmt.style.opacity = 1 - away * .75;
  }

  // Headings light up word by word as they scroll in (each word's opacity follows the scroll)
  const wordHeads = $$('.words', home);
  wordHeads.forEach(h => { h.innerHTML = h.textContent.split(' ').map(w => `<span>${esc(w)}</span>`).join(' '); });
  function paintWords() {
    const vh = innerHeight;
    wordHeads.forEach(h => {
      const words = h.children;
      const r = h.getBoundingClientRect();
      const t = reducedMotion ? 1 : clamp01((vh * .92 - r.top) / (vh * .45));
      [...words].forEach((w, i) => { w.style.opacity = Math.max(.14, Math.min(1, t * (words.length + 1) - i)).toFixed(3); });
    });
  }

  // Big pictures: they grow from slightly small as they come up, and the image drifts inside its frame
  const pars = $$('[data-par]', home);
  function paintPars() {
    const vh = innerHeight;
    pars.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const enter = reducedMotion ? 1 : ease(clamp01((vh - r.top) / (vh * .75)));
      const drift = reducedMotion ? 0 : (r.top + r.height / 2 - vh / 2) / vh; // -1 … 1 around the middle
      el.style.setProperty('--in', enter.toFixed(4));
      el.style.setProperty('--drift', drift.toFixed(4));
    });
  }

  // Valens Studio's "at scale": the logos as app icons around the VCE tile
  // 11–14 are vector logos in one colour, to fill the corners
  const APP_ICONS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13', '14'];
  const tiles = [10, 0, 1, 2, 3, 4, 5, 'c', 6, 7, 11, 8, 9, 12, 13]; // 5 × 3, the studio in the middle
  $('#scGrid').innerHTML = tiles.map(t => t === 'c' ? '<span class="sc-tile spacer"></span>'
    : `<span class="sc-tile${t === null ? ' empty' : ''}">${t === null ? '' : `<span class="sc-mark" style="--m:url(/assets/home/icons/${APP_ICONS[t]}.png)"></span>`}</span>`).join('');
  $('#scTop').innerHTML = tiles.map(t => t === 'c'
    ? '<span class="sc-tile center"><canvas class="sc-shimmer"></canvas><span class="sc-vce"></span></span>' : '<span class="sc-slot"></span>').join('');
  const pieceCount = projects.reduce((n, p) => n + (p.children ? p.children.reduce((m, c) => m + c.images.length, 0) : p.images.length), 0);
  const STATS = [
    { value: pieceCount, suffix: '+', label: 'Pieces in the portfolio' },
    { value: 16, suffix: 'px', label: 'Smallest size a mark is tested at' },
    { value: 1, label: 'Designer, brief to final file' },
    { value: 0, label: 'Templates used' },
  ];
  $('#scStats').innerHTML = STATS.map(st => `<div class="sc-stat"><p class="sc-num"><span class="reserve">${st.value}${st.suffix || ''}</span><span class="count" data-v="${st.value}" data-s="${st.suffix || ''}">${st.value}${st.suffix || ''}</span></p><p class="sc-label">${esc(st.label)}</p></div>`).join('<i></i>');
  const scale = $('#scale');
  let counted = false;
  function countUp() {
    counted = true;
    if (reducedMotion) return;
    $$('.count', scale).forEach(el => {
      const v = +el.dataset.v, suf = el.dataset.s;
      const t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / 900);
        el.textContent = Math.round(v * (1 - Math.pow(1 - k, 3))) + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = '0' + suf;
      requestAnimationFrame(step);
    });
  }
  function paintScale() {
    const p = reducedMotion ? 1 : pinProgress(scale);
    scale.style.setProperty('--p', p.toFixed(4));
    if (p > .66 && !counted) countUp();
    if (p < .3) counted = false;
  }
  // The lit VCE tile: a grid of tiny lights, each with a small chance of changing every frame
  (() => {
    const canvas = $('.sc-shimmer', scale);
    const ctx = canvas.getContext('2d');
    const cols = 34, rows = 34;
    let lights = [];
    const draw = initial => {
      const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
      if (!w) return;
      if (initial) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        lights = Array.from({ length: cols * rows }, () => Math.random() * .4);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const unit = w / (cols * 4);
      lights.forEach((o, i) => {
        if (!initial && Math.random() < .015) lights[i] = Math.random() * .4;
        ctx.fillStyle = `rgba(255,255,255,${lights[i]})`;
        ctx.fillRect(Math.floor(i / rows) * 4 * unit, (i % rows) * 4 * unit, 1.5 * unit, 1.5 * unit);
      });
    };
    new ResizeObserver(() => draw(true)).observe(canvas);
    if (!reducedMotion) setInterval(() => { if (!document.hidden && body.classList.contains('at-home')) { const r = canvas.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) draw(false); } }, 50);
  })();

  function paintHome() { paintStatement(); paintWords(); paintPars(); paintScale(); }

  /* ---------- Smooth scrolling (Butter uses Lenis): the wheel eases each page instead of jumping ---------- */
  // Wheel scrolling with weight, like Lenis on Butter: the page glides to where the wheel sends it and eases to a
  // stop. `glide` is how quickly it catches up (per second: lower is heavier) and `push` how far each wheel step
  // goes. The landing page is heavier, so it carries on a moment after you stop; the other pages are lighter.
  function smoothScroll(el, { glide = 9, push = 1 } = {}) {
    if (reducedMotion || !matchMedia('(pointer: fine)').matches) return;
    let target = el.scrollTop, cur = target, raf = 0, ours = false, last = 0;
    const tick = now => {
      const dt = Math.min(.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      cur += (target - cur) * (1 - Math.exp(-glide * dt));
      if (Math.abs(target - cur) < .5) cur = target;
      ours = true;
      el.scrollTop = cur;
      if (cur !== target) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
    };
    el.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // Leave inner scrolling boxes (the search list, a sideways row) alone
      for (let n = e.target; n && n !== el; n = n.parentElement) {
        if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return;
      }
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientHeight : 1;
      if (!raf) cur = target = el.scrollTop;
      target = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, target + e.deltaY * unit * push));
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: false });
    // Keys, the scrollbar or a jump to the top: follow along
    el.addEventListener('scroll', () => { if (ours) { ours = false; return; } if (!raf) cur = target = el.scrollTop; });
  }
  smoothScroll(home, { glide: 4.2, push: .9 });
  $$('[data-page]').forEach(el => smoothScroll(el, { glide: 10, push: 1 }));

  // Two-line title: the last word in the grey gradient, as in the other headlines
  function titleLines(title) {
    const words = title.split(' ');
    const last = words.pop();
    return (words.length ? `<span class="t" data-t>${esc(words.join(' '))}</span>` : '') + `<span class="t g" data-t>${esc(last)}</span>`;
  }

  let shots = [];
  // A project page shows one set of work. A section (Brand Identities) uses the same page to list its brands,
  // and each brand is a project inside it: #/work/brand-identities/valens-studio.
  function findProject(slug, sub) {
    const parent = projects.find(p => p.slug === slug);
    if (!parent || !sub) return parent || null;
    return (parent.children || []).find(c => c.slug === sub) || null;
  }
  function renderProject(slug, sub) {
    const i = projects.findIndex(p => p.slug === slug);
    const parent = projects[i];
    if (!parent) return false;
    const kids = parent.children || [];
    const k = sub ? kids.findIndex(c => c.slug === sub) : -1;
    const p = sub ? kids[k] : parent;
    if (!p) return false;
    const isSection = !sub && kids.length > 0;

    const back = $('.pj-bar .back');
    back.href = sub ? `#/work/${parent.slug}` : '#/work';
    back.textContent = `← ${sub ? parent.title : 'All work'}`;
    $('#pjCount').textContent = sub ? `${pad(k + 1)} / ${pad(kids.length)}` : `${pad(i + 1)} / ${pad(projects.length)}`;
    $('#pjTitle').innerHTML = titleLines(p.title);
    delete $('#pjTitle').dataset.glow;
    glowSplit($('#pjTitle'));
    $('#pjDesc').textContent = p.desc;
    const rows = [
      ['Role', p.role],
      ['Scope', p.tags.join(' · ')],
      isSection
        ? ['In this section', `${kids.length} ${kids.length === 1 ? 'brand' : 'brands'}`]
        : ['In this set', p.video ? 'In-game clip' : `${p.images.length} ${p.images.length === 1 ? 'piece' : 'pieces'}`],
    ];
    $('#pjSpec').innerHTML = rows.map(([key, v]) => `<div><dt>${key}</dt><dd>${esc(v)}</dd></div>`).join('')
      + (p.price ? `<div class="is-price"><dt>Price</dt><dd>${esc(p.price)}${p.price_note ? `<small>${esc(p.price_note)}</small>` : ''}</dd></div>` : '');
    $('#pjCta').textContent = p.cta || 'Start a commission';
    // Beside the title: an illustration, not the work (the work is the gallery below). A brand shows its own cover.
    const cover = $('#pjCover');
    cover.classList.toggle('is-work', !!sub);
    cover.innerHTML = `<img src="${p.art.src}" width="${p.art.w}" height="${p.art.h}" alt="">`;

    const g = $('#pjGallery');
    if (isSection) {
      g.className = 'gallery wrap brands';
      g.setAttribute('aria-label', `Brands in ${p.title}`);
      shots = [];
      g.innerHTML = kids.map((c, n) => `
        <a class="card brand rv" href="#/work/${parent.slug}/${c.slug}">
          <figure><img src="${c.cover.sm}" width="${c.cover.w}" height="${c.cover.h}" alt="${esc(c.title)}: cover image" loading="lazy" decoding="async"></figure>
          <div class="card-meta"><span class="num">${pad(n + 1)}</span><h3>${esc(c.title)}</h3><span class="card-tags">${c.tags.map(esc).join(' · ')}</span><span class="card-price">${esc(c.short)}</span></div>
        </a>`).join('');
    } else {
      g.className = `gallery wrap ${p.video ? 'single' : p.layout || ''}${p.onBlack ? ' on-black' : ''}`;
      g.setAttribute('aria-label', 'Gallery');
      shots = p.images;
      g.innerHTML = p.video
        ? `<video src="${p.video}" poster="${p.cover.src}" controls muted loop playsinline preload="metadata"></video>`
        : p.images.map((im, n) => `
          <button class="shot rv" type="button" data-k="${n}" aria-label="Open image ${n + 1} of ${p.images.length}">
            <img src="${im.sm}" width="${im.w}" height="${im.h}" alt="${esc(p.title)}, piece ${n + 1}" loading="lazy" decoding="async">
          </button>`).join('');
    }

    // Next: the next brand in the section, then back out to the project after the section
    const nx = $('#pjNext');
    const nextKid = sub && kids[k + 1];
    const next = projects[(i + 1) % projects.length];
    nx.href = nextKid ? `#/work/${parent.slug}/${nextKid.slug}` : `#/work/${next.slug}`;
    $('small', nx).textContent = nextKid ? `Next in ${parent.title}` : 'Next project';
    $('span', nx).textContent = nextKid ? nextKid.title : next.title;
    return true;
  }

  /* ---------- Legal: a contents list that jumps within the page and follows your place ---------- */
  const legalPage = $('[data-page="legal"]');
  $('#legalToc').innerHTML = $$('section[data-toc]', legalPage).map(sec => {
    const rows = $$('.policy > li', sec).map((li, i) => {
      li.id = `${sec.id}-${i + 1}`;
      return `<li><button type="button" data-jump="${li.id}"><span class="num">${pad(i + 1)}</span>${esc($('h3', li).textContent)}</button></li>`;
    }).join('');
    return `<div class="toc-group"><button type="button" class="toc-head" data-jump="${sec.id}">${esc(sec.dataset.toc)}</button><ol>${rows}</ol></div>`;
  }).join('');
  legalPage.addEventListener('click', e => {
    const b = e.target.closest('[data-jump]');
    if (!b) return;
    const el = document.getElementById(b.dataset.jump);
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    if (el.matches('li')) {
      el.classList.toggle('flash', false);
      void el.offsetWidth;
      el.classList.toggle('flash', true);
    }
  });
  // The card nearest the top third of the screen is "here" in the contents
  function markLegal() {
    const line = innerHeight * .34;
    let here = null, best = -Infinity;
    // Cards side by side share a top: the left one of the lowest row above the line wins
    for (const li of $$('.policy > li', legalPage)) {
      const top = li.getBoundingClientRect().top;
      if (top < line && top > best + 1) { best = top; here = li.id; }
    }
    $$('#legalToc [data-jump]').forEach(b => b.classList.toggle('here', b.dataset.jump === here));
  }
  legalPage.addEventListener('scroll', markLegal, { passive: true });

  /* ---------- Lightbox ---------- */
  const lb = $('#lightbox');
  // Made here rather than in the markup so there's never an <img> without a src
  const lbImg = lb.insertBefore(document.createElement('img'), lb.firstChild);
  let lbAt = 0;
  let lbFrom = null;
  function showShot(k) {
    lbAt = (k + shots.length) % shots.length;
    const im = shots[lbAt];
    lbImg.src = im.src;
    lbImg.alt = `Image ${lbAt + 1} of ${shots.length}`;
    $('#lbCount').textContent = `${lbAt + 1} / ${shots.length}`;
  }
  function openLightbox(k) {
    lbFrom = document.activeElement;
    showShot(k);
    lb.hidden = false;
    $('.lb-close', lb).focus({ preventScroll: true });
  }
  function closeLightbox() {
    lb.hidden = true;
    lbImg.removeAttribute('src');
    lbFrom && lbFrom.focus({ preventScroll: true });
  }
  $('#pjGallery').addEventListener('click', e => {
    const b = e.target.closest('.shot');
    if (b) openLightbox(Number(b.dataset.k));
  });
  $('.lb-close', lb).addEventListener('click', closeLightbox);
  $('.lb-prev', lb).addEventListener('click', () => showShot(lbAt - 1));
  $('.lb-next', lb).addEventListener('click', () => showShot(lbAt + 1));
  lb.addEventListener('click', e => { if (e.target === lb) closeLightbox(); });

  addEventListener('keydown', e => {
    if (!lb.hidden) {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft') showShot(lbAt - 1);
      else if (e.key === 'ArrowRight') showShot(lbAt + 1);
      else if (e.key === 'Tab') {
        // Keep focus inside the viewer
        const f = $$('button', lb);
        const at = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (searchOpen) setSearch(false);
      else if (menuOpen) setMenu(false);
    }
  });

  /* ---------- Pages and routing (Jet PDP) ---------- */
  const pageEls = Object.fromEntries($$('[data-page]').map(el => [el.dataset.page, el]));
  const foot = $('#siteFoot');
  const TITLES = { work: 'Work', about: 'About', services: 'Services', contact: 'Contact', legal: 'Legal' };
  let activePage = null;
  let current = { key: null };

  function routeOf(hash) {
    const path = hash.replace(/^#\/?/, '').replace(/\/$/, '');
    const [name, slug, sub] = path.split('/');
    if (name === 'work' && slug && findProject(slug, sub)) return { name: 'project', slug, sub, key: sub ? `work/${slug}/${sub}` : `work/${slug}` };
    if (TITLES[name]) return { name, key: name };
    return { name: 'home', key: '' };
  }

  function setTitle(route) {
    const p = route.name === 'project' && findProject(route.slug, route.sub);
    const t = p ? p.title : TITLES[route.name];
    document.title = t ? `${t} | Vance Creative Enterprises` : 'Vance Creative Enterprises';
  }

  // Butter's heading reveal: each letter arrives as a cyan glow, turns violet then red, and settles into the ink,
  // one after another. Headings are split into letters once; .seen (set as they come into view) plays it.
  function glowSplit(el) {
    if (el.dataset.glow === '1') return;
    el.dataset.glow = '1';
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 1) return walk(n);
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.append(part);
        const w = document.createElement('span');
        w.className = 'gw';
        w.setAttribute('aria-hidden', 'true');
        for (const ch of part) {
          const c = document.createElement('span');
          c.className = 'gc';
          c.style.setProperty('--i', i++);
          c.textContent = ch;
          w.append(c);
        }
        frag.append(w);
      });
      n.replaceWith(frag);
    });
    walk(el);
  }
  $$('.page h1, .page .sec-head h2, .glow').forEach(el => { el.classList.add('glow'); glowSplit(el); });

  function revealInView() {
    if (!activePage) return;
    const vh = innerHeight;
    $$('.glow:not(.seen)', activePage).forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * .86 && r.bottom > 0) el.classList.add('seen');
    });
    $$('.t:not(.seen)', activePage).forEach(el => {
      if (el.parentElement.getBoundingClientRect().top < vh * .94) {
        const lines = [...el.parentElement.children];
        el.style.transitionDelay = `${.05 + lines.indexOf(el) * .09}s`;
        el.classList.add('seen');
      }
    });
    $$('.rv:not(.seen)', activePage).forEach(el => {
      if (el.getBoundingClientRect().top < vh * .92) el.classList.add('seen');
    });
  }

  // Butter's navbar: scroll down and the links fold into the left panel; scroll up (or point at it) and they come back
  const nav = $('#nav');
  let lastY = 0;
  function foldNav(el) {
    const y = el.scrollTop;
    if (Math.abs(y - lastY) < 6) return;
    nav.classList.toggle('folded', y > lastY && y > 120);
    lastY = y;
  }
  $('.nav-l', nav).addEventListener('mouseenter', () => nav.classList.remove('folded'));

  function setPage(route) {
    Object.values(pageEls).forEach(el => el.classList.remove('active'));
    $$('video', pageEls.project).forEach(v => v.pause());
    const home = route.name === 'home';
    body.classList.toggle('at-home', home);
    body.classList.toggle('page-on', !home);
    // The navbar marks where you are; project pages count as Work
    const section = route.name === 'project' ? 'work' : route.name;
    $$('#nav [data-route], #navMenu [data-route]').forEach(a => a.dataset.route === section ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    nav.classList.remove('folded');
    lastY = 0;
    if (home) {
      const el = $('#home');
      activePage = el;
      $$('.seen', el).forEach(n => n.classList.remove('seen'));
      $('.foot-slot', el).append(foot);
      el.scrollTop = 0;
      window.VCECrowd && VCECrowd.arrive();
      halftone.relayout();
      revealInView();
      paintHome();
    } else {
      window.VCECrowd && VCECrowd.leave();
      if (route.name === 'project') renderProject(route.slug, route.sub);
      const el = pageEls[route.name];
      activePage = el;
      $$('.seen', el).forEach(n => n.classList.remove('seen'));
      $('.foot-slot', el).append(foot);
      el.classList.add('active');
      el.scrollTop = 0;
      halftone.relayout();
      revealInView();
      if (route.name === 'legal') runJump();
    }
  }
  Object.values(pageEls).forEach(el => el.addEventListener('scroll', () => { revealInView(); foldNav(el); }, { passive: true }));
  let homeFrame = 0;
  home.addEventListener('scroll', () => {
    revealInView();
    foldNav(home);
    if (!homeFrame) homeFrame = requestAnimationFrame(() => { homeFrame = 0; paintHome(); });
  }, { passive: true });
  addEventListener('resize', () => { if (body.classList.contains('at-home')) paintHome(); });
  addEventListener('resize', revealInView);

  function navigate(route) {
    if (menuOpen) setMenu(false);
    if (searchOpen) setSearch(false);
    setDrop(false);
    if (route.key === current.key) return;
    current = route;
    setTitle(route);
    setPage(route);
    (activePage || $('#home')).focus({ preventScroll: true });
  }

  /* ---------- Footer wordmark: "Vance" in halftone dots (the Move footer's mechanics) ---------- */
  const halftone = (() => {
    const root = $('#halftone');
    const canvas = $('canvas', root);
    const ctx = canvas.getContext('2d');
    const GAP = 5; // px between dot centres
    const PUSH = 80; // px the pointer reaches
    const REST = .07; // dot opacity at rest
    const STIRRED = .2; // opacity of a dot pushed well off its place
    const markImg = new Image();
    markImg.src = 'assets/brand/wm.png';
    let w = 0, h = 0, dpr = 1, px = -1e5, py = -1e5, raf = 0, visible = false;
    let ring = { x: 0, y: 0, t: -1 };
    let dots = new Float32Array(0); // x, y, vx, vy, hx, hy, r per dot
    let count = 0;

    const radius = c => Math.sqrt(Math.min(1, Math.max(0, c))) * GAP * .56;
    function step(x, y, vx, vy, hx, hy) {
      const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
      if (d2 < PUSH * PUSH) {
        const d = Math.sqrt(d2) + .001;
        const f = (1 - d / PUSH) * 2.6;
        vx += (dx / d) * f;
        vy += (dy / d) * f;
      }
      vx = (vx + (hx - x) * .05) * .84;
      vy = (vy + (hy - y) * .05) * .84;
      return [x + vx, y + vy, vx, vy];
    }

    function layout() {
      // Hidden (its page is off) reads as 0 wide: bail without touching w, or draw() stops clearing
      const cw = Math.round(root.clientWidth);
      if (cw < 2 || !markImg.naturalWidth) return false;
      w = cw;
      const aspect = markImg.naturalWidth / markImg.naturalHeight;
      const markW = w * .95;
      const markH = markW / aspect;
      const top = markH * .04;
      h = Math.round(top + markH * .5); // only the top half: the page ends through the middle of the mark
      root.style.height = `${h}px`;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      // Set the mark once on a 1× mask, then read coverage per cell
      const mask = document.createElement('canvas');
      mask.width = w;
      mask.height = h;
      const m = mask.getContext('2d', { willReadFrequently: true });
      m.drawImage(markImg, w * .025, top, markW, markH);
      const img = m.getImageData(0, 0, w, h).data;
      const tmp = [];
      for (let gy = 0; gy < Math.ceil(h / GAP); gy++) {
        for (let gx = 0; gx < Math.ceil(w / GAP); gx++) {
          let sum = 0; // coverage: average alpha over a 3×3 sample of the cell
          for (let sy = 0; sy < 3; sy++) {
            for (let sx = 0; sx < 3; sx++) {
              const x = Math.min(w - 1, Math.floor(gx * GAP + ((sx + .5) * GAP) / 3));
              const y = Math.min(h - 1, Math.floor(gy * GAP + ((sy + .5) * GAP) / 3));
              sum += img[(y * w + x) * 4 + 3];
            }
          }
          const cover = sum / (9 * 255);
          if (cover < .06) continue;
          const hx = gx * GAP + GAP / 2, hy = gy * GAP + GAP / 2;
          tmp.push(hx, hy, 0, 0, hx, hy, radius(cover));
        }
      }
      dots = new Float32Array(tmp);
      count = tmp.length / 7;
      return true;
    }

    function draw(now) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ringAge = ring.t < 0 ? 1e9 : now - ring.t;
      const ringR = ringAge * .9;
      let moving = false;
      for (let i = 0; i < count; i++) {
        const j = i * 7;
        let x = dots[j], y = dots[j + 1], vx = dots[j + 2], vy = dots[j + 3];
        const hx = dots[j + 4], hy = dots[j + 5];
        if (!reduced) {
          if (ringAge < 900) {
            const dx = hx - ring.x, dy = hy - ring.y;
            const d = Math.sqrt(dx * dx + dy * dy) + .001;
            const band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
            if (band > 0) {
              const f = band * 3.2 * (1 - ringAge / 900);
              vx += (dx / d) * f;
              vy += (dy / d) * f;
            }
          }
          [x, y, vx, vy] = step(x, y, vx, vy, hx, hy);
          if (Math.abs(vx) + Math.abs(vy) > .02 || Math.abs(x - hx) + Math.abs(y - hy) > .05) moving = true;
          else { x = hx; y = hy; vx = vy = 0; }
          dots[j] = x; dots[j + 1] = y; dots[j + 2] = vx; dots[j + 3] = vy;
        }
        const stir = Math.min(1, Math.hypot(x - hx, y - hy) / 28);
        ctx.fillStyle = `rgb(255 255 255 / ${REST + (STIRRED - REST) * stir})`;
        ctx.beginPath();
        ctx.arc(x, y, dots[j + 6], 0, Math.PI * 2);
        ctx.fill();
      }
      return moving || ringAge < 900 || px > -1e4; // sleep once everything is home
    }

    const loop = now => {
      raf = 0;
      if (visible && draw(now)) raf = requestAnimationFrame(loop);
    };
    const wake = () => { if (!raf && visible) raf = requestAnimationFrame(loop); };
    const local = e => {
      const b = canvas.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    root.addEventListener('pointermove', e => { [px, py] = local(e); wake(); });
    root.addEventListener('pointerleave', () => { px = py = -1e5; wake(); });
    root.addEventListener('pointerdown', e => {
      if (reduced) return;
      const [x, y] = local(e);
      ring = { x, y, t: performance.now() };
      wake();
    });

    let lastWidth = 0;
    function relayout() {
      const cw = root.clientWidth;
      if (cw === lastWidth && count) return;
      if (!layout()) return;
      lastWidth = cw;
      draw(performance.now());
      wake();
    }
    new ResizeObserver(() => relayout()).observe(root);
    new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible) wake();
    }).observe(root);
    Promise.resolve(markImg.decode()).catch(() => {}).then(() => { lastWidth = 0; relayout(); });
    return { relayout };
  })();

  /* ---------- Start ---------- */
  const first = routeOf(location.hash);
  current = first;
  setTitle(first);
  setPage(first);
  addEventListener('hashchange', () => navigate(routeOf(location.hash)));
})();
