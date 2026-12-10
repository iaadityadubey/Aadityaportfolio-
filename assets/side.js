// Case study side menu: jumps to sections and highlights the one you're reading.
(() => {
  const page = document.querySelector('.cs-page'), nav = document.querySelector('.side');
  if (!page || !nav) return;
  const links = [...nav.querySelectorAll('.side-list a')], all = [...nav.querySelectorAll('a[data-y]')];
  const ratio = () => page.getBoundingClientRect().width / 1440;
  const docY = (y) => page.getBoundingClientRect().top + scrollY + y * ratio();
  const setScale = () => document.documentElement.style.setProperty('--s', Math.min(1, innerWidth / 1440).toFixed(3));
  all.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const y = +a.dataset.y;
    scrollTo({ top: y === 0 ? 0 : Math.max(0, docY(y) - 110), behavior: 'smooth' });
  }));
  const spy = () => {
    const pos = scrollY + 160;
    let i = 0;
    links.forEach((a, n) => { if (docY(+a.dataset.y) <= pos) i = n; });
    links.forEach((a, n) => a.classList.toggle('active', n === i));
  };
  setScale(); spy();
  addEventListener('resize', () => { setScale(); spy(); });
  addEventListener('scroll', spy, { passive: true });
})();
