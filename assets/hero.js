// Portrait scroll: black-and-white back face, spins 180° → 0°, grows 0.5 → 1 while pinned.
// Measured from the live Framer site at 1440 × 900: hold until 225px, animate 225–900px.
(() => {
  const main = document.querySelector('.home main'), card = document.getElementById('card3d');
  if (!main || !card) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let z = 1, target = scrollY, current = target;
  const size = () => { z = Math.min(1, document.documentElement.clientWidth / 1440); main.style.setProperty('--z', z); };
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const phone = matchMedia('(max-width: 900px)');
  const render = (y) => {
    if (phone.matches) {
      // phones: the card flips from the grey back to the colour front as it scrolls into view
      const r = card.getBoundingClientRect(), vh = innerHeight;
      const p = clamp((vh * 0.98 - r.top) / (vh * 0.5)), scale = 0.82 + 0.18 * p, rot = 180 * (1 - p);
      card.style.transform = `scale(${scale}) rotateY(${rot}deg)`;
      return;
    }
    const s = y / z, p = clamp((s - 225) / 675), scale = 0.5 + 0.5 * p, rot = 180 * (1 - p);
    card.style.transform = `translateY(${228 * z * (1 - scale)}px) scale(${scale}) rotateY(${rot}deg)`;
  };
  const tick = () => {
    current += (target - current) * 0.12;
    if (Math.abs(target - current) < 0.1) current = target;
    render(current); requestAnimationFrame(tick);
  };
  size(); addEventListener('resize', size);
  if (reduce) { card.style.transform = 'none'; return; }
  addEventListener('scroll', () => { target = scrollY; }, { passive: true });
  render(current); requestAnimationFrame(tick);
})();

// "Powered by caffeine…" line: each word turns red one by one as you scroll through it.
(() => {
  const p = document.querySelector('.powered p');
  if (!p) return;
  const words = [];
  [...p.childNodes].forEach((n) => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { frag.append(t); return; }
        const s = document.createElement('span'); s.className = 'pw'; s.textContent = t; frag.append(s); words.push(s);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) { n.classList.add('pw'); words.unshift(n); }
  });
  const sec = p.closest('.powered');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let last = -1;
  const update = () => {
    const r = p.getBoundingClientRect(), vh = innerHeight;
    // starts when the line enters the lower part of the screen, done when it reaches the upper third
    const prog = clamp((vh * 0.85 - r.top) / (vh * 0.85 - vh * 0.3 + r.height * 0.5));
    const k = Math.round(prog * words.length);
    if (k === last) return; last = k;
    words.forEach((w, i) => w.classList.toggle('on', i < k));
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { words.forEach((w) => w.classList.add('on')); return; }
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
})();
