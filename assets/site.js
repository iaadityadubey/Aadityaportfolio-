(() => {
  const nav = document.getElementById('nav'), btn = document.getElementById('navBtn');
  if (nav && btn) {
    const set = (open) => { nav.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); set(!nav.classList.contains('open')); });
    document.addEventListener('click', (e) => { if (!nav.contains(e.target)) set(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    const path = location.pathname.replace(/\/$/, '') || '/';
    nav.querySelectorAll('.nav-links a').forEach((a) => {
      const href = a.getAttribute('href');
      if (href === path || (href === '/work' && path.startsWith('/work'))) a.setAttribute('aria-current', 'page');
    });
  }

  // Featured: Case studies / Blogs tabs (home)
  const tabs = [...document.querySelectorAll('.ftabs [role="tab"]')];
  if (tabs.length) {
    const show = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      const fc = document.querySelector('.fcats'); if (fc) fc.hidden = tab.id === 'tab-blogs';
      if (focus) tab.focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => {
        show(t);
        history.replaceState(null, '', t.id === 'tab-blogs' ? '#blogs' : location.pathname);
      });
      t.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (step) { e.preventDefault(); show(tabs[(i + step + tabs.length) % tabs.length], true); }
      });
    });
    if (location.hash === '#blogs') show(document.getElementById('tab-blogs'));
  }

  // Featured: category filter (home)
  const cats = [...document.querySelectorAll('.fcats .fcat')];
  if (cats.length) {
    const cards = [...document.querySelectorAll('#panel-cs .grid > .card')];
    cats.forEach((b) => b.addEventListener('click', () => {
      const cat = b.dataset.cat;
      cats.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      cards.forEach((c) => {
        const show = cat === 'all' ? !c.hasAttribute('data-extra') : (c.dataset.cats || '').split(' ').includes(cat);
        c.hidden = !show;
        c.classList.remove('cat-in');
        if (show) { void c.offsetWidth; c.classList.add('cat-in'); }
      });
    }));
  }
  // Nav: invert over dark sections
  const navEl = document.getElementById('nav');
  if (navEl) {
    const darks = () => [...document.querySelectorAll('.powered, .footer, [data-nav-dark]')];
    let ticking = false;
    const check = () => {
      ticking = false;
      const n = navEl.getBoundingClientRect();
      const y = n.top + 30; // middle of the nav's top row
      const over = darks().some((d) => { const r = d.getBoundingClientRect(); return r.height && r.top <= y && r.bottom >= y; });
      navEl.classList.toggle('inv', over);
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    check();
  }
})();
