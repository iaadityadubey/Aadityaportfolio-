// Case studies: fade-in blocks, carousels (autoplay), sticky side menu,
// and instant Full read <-> Quick read switching without a page reload.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ac = null; // aborts listeners/timers of the current page view

  function init(root, { instant = false } = {}) {
    if (ac) ac.abort();
    ac = new AbortController();
    const sig = ac.signal;
    const observers = [], timers = [];
    sig.addEventListener('abort', () => { observers.forEach((o) => o.disconnect()); timers.forEach(clearInterval); });

    // fade-in
    const tiles = root.querySelectorAll('.reveal');
    if (instant) {
      tiles.forEach((t) => { const r = t.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) t.classList.add('in'); });
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      tiles.forEach((t) => { if (!t.classList.contains('in')) io.observe(t); });
      observers.push(io);
    } else tiles.forEach((t) => t.classList.add('in'));

    // carousels
    root.querySelectorAll('.carousel').forEach((car) => {
      const n = +car.dataset.count, track = car.querySelector('.car-track'), imgs = [...track.children];
      const fade = car.classList.contains('car-inner');
      const btns = [...car.parentElement.querySelectorAll('.car-btn')];
      let i = 0, timer = null, visible = false, hold = false, x0 = null, moved = false;
      const go = (k) => {
        i = (k + n) % n;
        if (fade) imgs.forEach((im, j) => im.classList.toggle('on', j === i));
        else track.style.transform = `translateX(${-100 * i}%)`;
        imgs.forEach((im, j) => { if (Math.abs(j - i) <= 1) im.loading = 'eager'; });
      };
      const stop = () => { clearInterval(timer); timer = null; };
      const start = () => {
        stop();
        if (!reduce && visible && !hold && !document.hidden) { timer = setInterval(() => go(i + 1), 4000); timers.push(timer); }
      };
      go(0);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { threshold: 0.4 });
      io.observe(car); observers.push(io);
      const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: sig });
      btns.forEach((b) => on(b, 'click', (e) => { e.stopPropagation(); go(i + (b.dataset.dir === 'next' ? 1 : -1)); start(); }));
      if (!fade) on(car, 'click', () => { if (!moved) { go(i + 1); start(); } });
      on(car, 'keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); start(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); start(); }
      });
      on(car, 'mouseenter', () => { hold = true; stop(); });
      on(car, 'mouseleave', () => { hold = false; start(); });
      on(car, 'pointerdown', (e) => { x0 = e.clientX; moved = false; });
      on(car, 'pointerup', (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 40) { moved = true; go(i + (dx < 0 ? 1 : -1)); start(); setTimeout(() => (moved = false), 0); }
      });
      on(document, 'visibilitychange', start);
    });

    // side menu
    const page = root.querySelector('.cs-page'), nav = root.querySelector('.side');
    if (page && nav) {
      const links = [...nav.querySelectorAll('.side-list a')];
      const docY = (y) => page.getBoundingClientRect().top + scrollY + y * (page.getBoundingClientRect().width / 1440);
      const setScale = () => document.documentElement.style.setProperty('--s', Math.min(1, innerWidth / 1440).toFixed(3));
      nav.querySelectorAll('a[data-y]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const y = +a.dataset.y;
        scrollTo({ top: y === 0 ? 0 : Math.max(0, docY(y) - 110), behavior: 'smooth' });
      }, { signal: sig }));
      const spy = () => {
        const pos = scrollY + 160; let k = 0;
        links.forEach((a, m) => { if (docY(+a.dataset.y) <= pos) k = m; });
        links.forEach((a, m) => a.classList.toggle('active', m === k));
        // like the Figma file: the menu disappears before the footer comes in
        // gone before "More Projects" (or the footer on pages without it)
        const navBottom = nav.getBoundingClientRect().bottom;
        const stopTop = docY(+nav.dataset.stop) - scrollY;
        const foot = document.querySelector('.footer');
        const footTop = foot ? foot.getBoundingClientRect().top : Infinity;
        nav.classList.toggle('side-gone', stopTop < innerHeight * 0.85 || footTop - 220 < navBottom + 60);
      };
      setScale(); spy();
      addEventListener('resize', () => { setScale(); spy(); }, { signal: sig });
      addEventListener('scroll', spy, { passive: true, signal: sig });
    }
  }

  // ---------- instant read-mode switching ----------
  const cache = new Map();
  const norm = (u) => new URL(u, location.href).pathname.replace(/\/$/, '');
  const fetchPage = (path) => {
    if (!cache.has(path)) cache.set(path, fetch(path).then((r) => { if (!r.ok) throw 0; return r.text(); })
      .then((html) => new DOMParser().parseFromString(html, 'text/html')).catch((e) => { cache.delete(path); throw e; }));
    return cache.get(path);
  };
  const sibling = () => {
    const p = norm(location.href);
    return p.endsWith('-quick') ? p.slice(0, -6) : p + '-quick';
  };
  const preload = (path) => fetchPage(path).then((doc) => {
    // warm the first image blocks so the switch shows pictures straight away
    [...doc.querySelectorAll('.tile > img')].slice(0, 4).forEach((im) => { const x = new Image(); x.src = im.getAttribute('src'); });
  }).catch(() => {});

  async function swap(path, push, anchor) {
    let doc;
    try { doc = await fetchPage(path); } catch { location.href = path; return; }
    const main = document.querySelector('main'), next = doc.querySelector('main');
    if (!main || !next) { location.href = path; return; }
    main.replaceWith(document.importNode(next, true));
    document.title = doc.title;
    if (push) history.pushState({ cs: true }, '', path);
    if (anchor) {
      // keep the read-mode toggle exactly where it was on screen
      const twin = document.querySelectorAll(`a.hot[aria-label="${anchor.label}"]`)[0];
      if (twin) {
        const pageEl = document.querySelector('.cs-page');
        const docTop = pageEl.getBoundingClientRect().top + scrollY + twin.parentElement.offsetTop + twin.offsetTop;
        scrollTo(0, docTop - anchor.top);
      }
    } else if (push) scrollTo(0, 0);
    init(document.querySelector('main'), { instant: true });
    preload(sibling());
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.hot');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const path = norm(a.href);
    if (path !== sibling()) return; // only the Full/Quick read switch is instant
    e.preventDefault();
    const label = a.getAttribute('aria-label');
    const isToggle = document.querySelectorAll(`a.hot[aria-label="${label}"]`)[0] === a;
    const pageEl = document.querySelector('.cs-page');
    swap(path, true, isToggle ? { label, top: pageEl.getBoundingClientRect().top + a.parentElement.offsetTop + a.offsetTop } : null);
  });
  addEventListener('popstate', () => {
    const p = norm(location.href);
    if (/^\/work\/[^/]+$/.test(p)) swap(p, false, null);
  });

  history.replaceState({ cs: true }, '');
  init(document.querySelector('main'));
  (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => preload(sibling()));
})();
