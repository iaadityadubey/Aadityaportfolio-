// Case studies (coded from the Figma frames): page scaling, fade-ins, hero carousel,
// step carousels, sticky side menu with scroll-spy, and instant Full read <-> Quick read switching.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = 1440; // design width
  let ac = null;

  const MOBILE = 900; // at or below this width the case study switches to the fluid phone layout
  const vw = () => document.documentElement.clientWidth;
  const zoomOf = () => (vw() <= MOBILE ? 1 : Math.min(1, vw() / D));
  // fixed-size pieces (charts, read toggle) are scaled to fit the phone width
  const fit = () => document.querySelectorAll('.csx .m-fit').forEach((e) => {
    if (vw() > MOBILE) { e.style.zoom = ''; return; }
    const p = e.parentElement, s = getComputedStyle(p);
    const avail = p.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    e.style.zoom = Math.min(1, avail / (+e.dataset.w || e.scrollWidth)).toFixed(4);
  });
  const setZoom = () => { document.documentElement.style.setProperty('--z', zoomOf().toFixed(4)); fit(); };
  setZoom();
  addEventListener('resize', setZoom);

  function init(root, { instant = false } = {}) {
    if (ac) ac.abort();
    ac = new AbortController();
    const sig = ac.signal, observers = [], timers = [];
    sig.addEventListener('abort', () => { observers.forEach((o) => o.disconnect()); timers.forEach(clearInterval); });
    const on = (el, ev, fn, o = {}) => el.addEventListener(ev, fn, { signal: sig, ...o });

    // fade-in sections
    const rev = root.querySelectorAll('.reveal');
    if (instant) rev.forEach((t) => { const r = t.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) t.classList.add('in'); });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }),
        { rootMargin: '0px 0px -6% 0px', threshold: 0.02 });
      rev.forEach((t) => { if (!t.classList.contains('in')) io.observe(t); });
      observers.push(io);
      // fast scrolls and menu jumps can skip past a block between checks: show anything already reached
      let busy = false;
      const sweep = () => {
        busy = false;
        root.querySelectorAll('.reveal:not(.in)').forEach((t) => {
          if (t.getBoundingClientRect().top < innerHeight * 0.94) { t.classList.add('in'); io.unobserve(t); }
        });
      };
      on(window, 'scroll', () => { if (!busy) { busy = true; setTimeout(sweep, 120); } }, { passive: true });
    } else rev.forEach((t) => t.classList.add('in'));

    // hero carousel
    root.querySelectorAll('[data-hero]').forEach((car) => {
      const track = car.querySelector('[data-name="Track"]');
      // only the "Slide N" children are slides; other children are overlays drawn on the track
      const all = [...track.children], named = all.filter((c) => /^Slide \d+$/.test(c.dataset.name || ''));
      const slides = named.length ? named : all, n = slides.length;
      const dots = [...car.querySelectorAll('[data-name="Dots"] > span')];
      const [dOn, dOff] = JSON.parse(car.dataset.dots || '["",""]');
      const row = car.previousElementSibling;
      const btns = row ? [...row.querySelectorAll('[data-act]')] : [];
      // a "1 / 5" counter in the caption under the carousel follows the slide
      const cap = car.nextElementSibling && car.nextElementSibling.dataset.name === 'Caption' ? car.nextElementSibling : null;
      const counter = cap ? [...cap.querySelectorAll('p')].find((p) => /^\d+\s*\/\s*\d+$/.test(p.textContent.trim())) : null;
      let i = 0, timer = null, visible = false, hold = false, x0 = null;
      const go = (k) => {
        i = (k + n) % n;
        if (counter) counter.textContent = `${i + 1} / ${n}`;
        if (cap && cap.dataset.caps) {
          const t = JSON.parse(cap.dataset.caps)[i], p = cap.querySelector('p'), sp = p && p.querySelectorAll('span');
          if (t && p) {
            const cut = t.indexOf(' — ');
            if (sp && sp.length === 2 && cut > 0) { sp[0].textContent = t.slice(0, cut); sp[1].textContent = t.slice(cut); }
            else p.textContent = t;
          }
        }
        track.style.transform = `translateX(${(-100 / n) * i}%)`;
        dots.forEach((d, j) => { d.className = j === i ? dOn : dOff; });
        slides.forEach((s, j) => { const im = s.querySelector('img'); if (im && Math.abs(j - i) <= 1) im.loading = 'eager'; s.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
      };
      const stop = () => { clearInterval(timer); timer = null; };
      const start = () => { stop(); if (!reduce && visible && !hold && !document.hidden) { timer = setInterval(() => go(i + 1), 4000); timers.push(timer); } };
      go(0);
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { threshold: 0.4 });
      io.observe(car); observers.push(io);
      btns.forEach((b) => on(b, 'click', () => { go(i + (b.dataset.act === 'next' ? 1 : -1)); start(); }));
      on(car, 'keydown', (e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); start(); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); start(); }
      });
      on(car, 'mouseenter', () => { hold = true; stop(); });
      on(car, 'mouseleave', () => { hold = false; start(); });
      on(car, 'pointerdown', (e) => { x0 = e.clientX; });
      on(car, 'pointerup', (e) => {
        if (x0 === null) return;
        const dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 30) go(i + (dx < 0 ? 1 : -1)); else go(i + 1);
        start();
      });
      on(document, 'visibilitychange', start);
    });

    // step carousels (edge cases, app structure): one slide shown, arrows switch
    root.querySelectorAll('[data-vcar]').forEach((w) => {
      const slides = [...w.children], n = slides.length;
      let i = 0;
      const go = (k, focus) => {
        i = (k + n) % n;
        slides.forEach((s, j) => { s.hidden = j !== i; });
        if (focus) { const b = slides[i].querySelector(`[data-act="${focus}"]`); if (b) b.focus({ preventScroll: true }); }
      };
      on(w, 'click', (e) => {
        const b = e.target.closest('[data-act]');
        if (!b || !w.contains(b)) return;
        // keep the controls where they are on screen while the slide height changes
        const before = b.getBoundingClientRect().top;
        go(i + (b.dataset.act === 'next' ? 1 : -1), b.dataset.act);
        const nb = slides[i].querySelector(`[data-act="${b.dataset.act}"]`);
        if (nb) scrollBy(0, nb.getBoundingClientRect().top - before);
      });
      on(w, 'keydown', (e) => {
        if (e.key === 'ArrowRight') go(i + 1, 'next');
        if (e.key === 'ArrowLeft') go(i - 1, 'prev');
      });
    });

    // charts: bars grow, waffle squares fill in, numbers count up when the chart scrolls into view
    root.querySelectorAll('[data-name^="Chart · "]').forEach((chart) => {
      const plot = chart.querySelector('[data-name="Plot"]');
      if (!plot || plot.classList.contains('cg') || reduce || !('IntersectionObserver' in window)) return;
      const rects = [...plot.querySelectorAll(':scope > div')];
      const items = [];
      const px = (r, k) => { const m = r.className.match(new RegExp(`(?:^|\\s)${k}-\\[([\\d.]+)px\\]`)); return m ? +m[1] : 0; };
      const dim = (r) => { const s = px(r, 'size'); return [px(r, 'w') || s, px(r, 'h') || s]; };
      const waffle = rects.filter((r) => px(r, 'size') === 12);
      rects.forEach((r) => {
        const [w, h] = dim(r), c = r.className;
        if (h <= 1 || w <= 10) return; // axis lines and legend swatches stay put
        if (waffle.includes(r)) return;
        if (/rounded-t/.test(c) || h > w) { r.classList.add('cg-v'); items.push(r); }
        else if (w > h && h >= 20) { r.classList.add('cg-h'); items.push(r); }
      });
      const pos = (r, k) => px(r, k) || 0;
      items.sort((a, b) => pos(a, 'left') - pos(b, 'left') || pos(a, 'top') - pos(b, 'top'));
      items.forEach((r, k) => r.style.transitionDelay = `${k * 70}ms`);
      waffle.sort((a, b) => (pos(b, 'top') - pos(a, 'top')) || (pos(a, 'left') - pos(b, 'left'))); // fill from the bottom row up
      waffle.forEach((r, k) => { r.classList.add('cg-w'); r.style.transitionDelay = `${k * 9}ms`; });
      const nums = [...plot.querySelectorAll('p')].map((p) => {
        const m = p.textContent.trim().match(/^([~$₹]?)(\d+(?:\.\d+)?)(%?)$/);
        return m ? { p, pre: m[1], val: +m[2], dec: (m[2].split('.')[1] || '').length, suf: m[3], txt: p.textContent } : null;
      }).filter(Boolean);
      nums.forEach((n) => { n.p.textContent = n.pre + (0).toFixed(n.dec) + n.suf; });
      plot.classList.add('cg');
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        plot.classList.add('cg-in');
        const t0 = performance.now(), dur = 1200;
        const step = (t) => {
          const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
          nums.forEach((n) => { n.p.textContent = k >= 1 ? n.txt : n.pre + (n.val * ease).toFixed(n.dec) + n.suf; });
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, { threshold: 0.2 });
      io.observe(plot); observers.push(io);
    });

    // side menu: smooth jumps + scroll-spy
    const side = root.querySelector('nav[data-side]');
    if (side) {
      const spec = JSON.parse(side.dataset.side || '{}');
      const links = [...side.querySelectorAll('a[data-spy]')];
      const targets = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
      const top = (el) => el.getBoundingClientRect().top + scrollY;
      const offset = () => 150;
      const stop = root.querySelector('[data-cs-stop]');
      side.querySelectorAll('a[href^="#"]').forEach((a) => on(a, 'click', (e) => {
        e.preventDefault();
        const id = a.getAttribute('href').slice(1);
        const el = id === 'top' ? null : document.getElementById(id);
        scrollTo({ top: el ? Math.max(0, top(el) - offset()) : 0, behavior: reduce ? 'auto' : 'smooth' });
      }));
      const paint = (k) => links.forEach((a, m) => {
        const st = m === k ? spec.on : spec.off;
        if (!st) return;
        a.className = st[0];
        const p = a.querySelector('p'); if (p && st[1]) p.className = st[1];
        if (m === k) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
      // the coloured bar beside the menu slides to the current item
      const marker = side.querySelector('[data-name="Active marker"]');
      const place = (k) => {
        if (!marker || !links[k]) return;
        const base = marker.offsetParent || side;
        const r = links[k].getBoundingClientRect(), b = base.getBoundingClientRect();
        marker.style.top = `${r.top - b.top + (r.height - marker.offsetHeight) / 2}px`;
      };
      if (marker) marker.style.transition = reduce ? 'none' : 'top .35s cubic-bezier(.2,.7,.2,1)';
      let last = -1;
      const spy = () => {
        const pos = scrollY + offset() + 40; let k = 0;
        targets.forEach((t, m) => { if (t && top(t) <= pos) k = m; });
        // near the end of the story, light up the last chapter even if it is short
        const lastT = links.length - 1 - (targets[links.length - 1] === stop ? 1 : 0);
        if (stop && stop.getBoundingClientRect().top < innerHeight * 0.9 && k < lastT) k = lastT;
        if (k !== last) { paint(k); place(k); last = k; }
        // fade the menu out once "More Projects" reaches it
        if (stop) side.classList.toggle('side-gone', stop.getBoundingClientRect().top < Math.max(...[...side.children].map((c) => c.getBoundingClientRect().bottom)) + 16);
      };
      spy();
      on(window, 'scroll', spy, { passive: true });
      on(window, 'resize', spy);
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
  const sibling = () => { const p = norm(location.href); return p.endsWith('-quick') ? p.slice(0, -6) : p + '-quick'; };
  const preload = (path) => fetchPage(path).then((doc) => {
    [...doc.querySelectorAll('[data-hero] img')].slice(0, 1).forEach((im) => { const x = new Image(); x.src = im.getAttribute('src'); });
  }).catch(() => {});

  async function swap(path, push, keep) {
    let doc;
    try { doc = await fetchPage(path); } catch { location.href = path; return; }
    const main = document.querySelector('main'), next = doc.querySelector('main');
    if (!main || !next) { location.href = path; return; }
    main.replaceWith(document.importNode(next, true));
    document.title = doc.title;
    if (push) history.pushState({ cs: true }, '', path);
    const tog = keep ? document.querySelector('[data-toggle]') : null;
    if (tog) scrollTo(0, tog.getBoundingClientRect().top + scrollY - keep);
    else if (push) scrollTo(0, 0);
    init(document.querySelector('main'), { instant: true });
    fit();
    if (document.querySelector('[data-toggle]')) preload(sibling());
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.hot');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const path = norm(a.href);
    if (path === norm(location.href)) return; // already on this read
    if (path !== sibling()) { location.href = a.href; return; }
    const tog = a.closest('[data-toggle]');
    swap(path, true, tog ? tog.getBoundingClientRect().top : null);
  });
  addEventListener('popstate', () => { const p = norm(location.href); if (/^\/work\/[^/]+$/.test(p)) swap(p, false, null); });

  history.replaceState({ cs: true }, '');
  init(document.querySelector('main'));
  fit();
  if (document.querySelector('[data-toggle]')) (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => preload(sibling()));
})();
