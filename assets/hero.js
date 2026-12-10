// Portrait scroll: black-and-white back face, spins 180° → 0°, grows 0.5 → 1 while pinned.
// Measured from the live Framer site at 1440 × 900: hold until 225px, animate 225–900px.
(() => {
  const main = document.querySelector('.home main'), card = document.getElementById('card3d');
  if (!main || !card) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let z = 1, target = scrollY, current = target;
  const size = () => { z = Math.min(1, innerWidth / 1440); main.style.setProperty('--z', z); };
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const render = (y) => {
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
