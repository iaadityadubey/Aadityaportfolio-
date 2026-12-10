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
})();
