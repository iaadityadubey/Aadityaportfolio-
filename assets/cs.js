// Case studies: fade-in blocks as they scroll into view, and working carousels.
(() => {
  // fade-in
  const tiles = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    tiles.forEach((t) => io.observe(t));
  } else tiles.forEach((t) => t.classList.add('in'));

  // carousels
  document.querySelectorAll('.carousel').forEach((car) => {
    const n = +car.dataset.count, track = car.querySelector('.car-track'), imgs = [...track.children];
    const fade = car.classList.contains('car-inner');
    const tile = car.parentElement, btns = [...tile.querySelectorAll('.car-btn')];
    let i = 0;
    const go = (k) => {
      i = (k + n) % n;
      if (fade) imgs.forEach((im, j) => im.classList.toggle('on', j === i));
      else track.style.transform = `translateX(${-100 * i}%)`;
      imgs.forEach((im, j) => { if (Math.abs(j - i) <= 1) im.loading = 'eager'; });
    };
    go(0);
    btns.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); go(i + (b.dataset.dir === 'next' ? 1 : -1)); }));
    if (!fade) car.addEventListener('click', () => { if (!moved) go(i + 1); });
    car.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(i + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(i - 1); }
    });
    // swipe
    let x0 = null, moved = false;
    car.addEventListener('pointerdown', (e) => { x0 = e.clientX; moved = false; });
    car.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { moved = true; go(i + (dx < 0 ? 1 : -1)); setTimeout(() => (moved = false), 0); }
    });
  });
})();
