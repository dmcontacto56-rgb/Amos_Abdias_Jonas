/* Cursor "gota" en JavaScript puro: crece y cambia de color sobre lo tocable,
   respira y suelta burbujas cuando se queda quieto, y salpica al hacer clic. */
export function initCursor(o = {}) {
  const opt = { color: '#3B82F6', size: 46, trail: 16, lag: 0.55, splashCount: 0, splashSpeed: 0.5, splashSize: 0.5, ...o };
  if (matchMedia('(pointer:coarse)').matches || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'blob-cursor'; c.style.opacity = 0; document.body.append(c);
  const x = c.getContext('2d');
  let m = { x: -100, y: -100 }, pts = Array.from({ length: opt.trail }, () => ({ x: -100, y: -100 })), sp = [], bub = [];
  let grow = 1, growT = 1, hue = 0, hueT = 0, lastMove = Date.now(), tick = 0;
  const HOT = 'button,a,.rv,.opt,.chip,.dots i,[role=button]';
  const resize = () => { const d = devicePixelRatio || 1; c.width = innerWidth * d; c.height = innerHeight * d; x.setTransform(d, 0, 0, d, 0, 0); };
  addEventListener('resize', resize); resize();
  const native = t => !!(t && t.closest && t.closest('video,iframe,input,select,textarea'));
  const hide = on => { c.style.opacity = on ? 0 : 1; document.body.classList.toggle('blob-off', on); };
  addEventListener('pointermove', e => {
    if (!document.body.classList.contains('has-blob')) { document.body.classList.add('has-blob'); pts.forEach(p => { p.x = e.clientX; p.y = e.clientY; }); }
    m = { x: e.clientX, y: e.clientY }; lastMove = Date.now(); hide(native(e.target));
    const hot = !!(e.target.closest && e.target.closest(HOT)); growT = hot ? 1.6 : 1; hueT = hot ? 1 : 0;
  }, { passive: true });
  document.addEventListener('mouseleave', () => { c.style.opacity = 0; });
  document.addEventListener('pointerout', e => { if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') hide(true); });
  addEventListener('pointerdown', e => {
    if (native(e.target)) return;
    growT = 0.7; setTimeout(() => { growT = 1; }, 160);
    for (let i = 0; i < opt.splashCount; i++) {
      const a = Math.random() * 6.28, v = (2 + Math.random() * 4) * (opt.splashSpeed * 2);
      sp.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: opt.size * opt.splashSize * (.3 + Math.random() * .5), life: 1 });
    }
  });
  function loop() {
    try {
      tick++; x.clearRect(0, 0, innerWidth, innerHeight);
      const idle = Date.now() - lastMove > 2500;
      grow += (growT - grow) * .18; hue += (hueT - hue) * .15;
      const pulse = idle ? 1 + Math.sin(tick / 9) * .22 : 1;
      if (idle && tick % 14 === 0 && m.x > 0) bub.push({ x: m.x + (Math.random() - .5) * 26, y: m.y, r: 3 + Math.random() * 6, v: 1 + Math.random() * 1.4, life: 1 });
      const k = 1 - opt.lag;
      pts.forEach((p, i) => { const t = i ? pts[i - 1] : m; p.x += (t.x - p.x) * k; p.y += (t.y - p.y) * k; });
      const rgb = hue > .5 ? '201,123,240' : '59,130,246';
      /* canica translúcida: cuerpo casi transparente, borde de cristal, reflejos y un tinte suave (morado sobre lo tocable) */
      for (let i = pts.length - 1; i >= 1; i--) {   // estela muy tenue
        const p = pts[i], r = Math.max(1, (opt.size / 2) * grow * (1 - (i / pts.length) * 0.7));
        x.globalAlpha = .018 * (1 - i / pts.length); x.fillStyle = `rgb(${rgb})`; x.beginPath(); x.arc(p.x, p.y, r, 0, 6.28); x.fill();
      }
      x.globalAlpha = 1;
      const p = pts[0], r = Math.max(2, (opt.size / 2) * grow * pulse), spin = tick / 140;
      /* pompa de jabón: centro transparente, borde iridiscente (amarillo, verde, azul, magenta) y reflejos de colores */
      const film = x.createRadialGradient(p.x, p.y, r * .55, p.x, p.y, r);
      film.addColorStop(0, 'rgba(255,255,255,0)'); film.addColorStop(.7, 'rgba(160,90,255,.10)'); film.addColorStop(.92, 'rgba(255,200,90,.30)'); film.addColorStop(1, 'rgba(255,255,255,.38)');
      x.fillStyle = film; x.beginPath(); x.arc(p.x, p.y, r, 0, 6.28); x.fill();
      try {
        const cg = x.createConicGradient(spin, p.x, p.y);
        [[0, '255,230,90'], [.14, '120,255,140'], [.3, '90,210,255'], [.46, '150,110,255'], [.62, '255,70,210'], [.8, '255,160,90'], [1, '255,230,90']].forEach(([s, col]) => cg.addColorStop(s, `rgba(${col},.8)`));
        x.strokeStyle = cg;
      } catch (err) { x.strokeStyle = 'rgba(255,150,230,.7)'; }
      x.lineWidth = Math.max(2, r * .17); x.beginPath(); x.arc(p.x, p.y, r - x.lineWidth / 2, 0, 6.28); x.stroke();
      [[-.42, .35, '255,60,200', .45, spin], [.4, -.38, '60,220,255', .38, spin + 2]].forEach(([dx, dy, col, al, ph]) => {   // manchas de reflejo dentro de la pompa
        const bx = p.x + (dx * Math.cos(ph * .6) - dy * Math.sin(ph * .6)) * r * .95, by = p.y + (dx * Math.sin(ph * .6) + dy * Math.cos(ph * .6)) * r * .95;
        const bg = x.createRadialGradient(bx, by, 0, bx, by, r * .42); bg.addColorStop(0, `rgba(${col},${al})`); bg.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = bg; x.beginPath(); x.arc(p.x, p.y, r - 2, 0, 6.28); x.save(); x.clip(); x.beginPath(); x.arc(bx, by, r * .42, 0, 6.28); x.fill(); x.restore();
      });
      x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.arc(p.x, p.y, r - .5, 0, 6.28); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.arc(p.x, p.y, r * .74, Math.PI * 1.08, Math.PI * 1.32); x.stroke();   // brillo arriba a la izquierda
      x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(p.x + r * .5, p.y + r * .5, Math.max(1, r * .06), 0, 6.28); x.fill();                                      // chispa abajo a la derecha
      bub.forEach(b => { b.y -= b.v; b.x += Math.sin(b.y / 12) * .6; b.life -= 0.012; });
      bub = bub.filter(b => b.life > 0);
      bub.forEach(b => { x.globalAlpha = b.life * .7; x.strokeStyle = '#24B5EF'; x.lineWidth = 1.5; x.beginPath(); x.arc(b.x, b.y, b.r, 0, 6.28); x.stroke(); });
      sp.forEach(s => { s.x += s.vx; s.y += s.vy; s.life -= 0.03; });
      sp = sp.filter(s => s.life > 0);
      sp.forEach(s => { x.globalAlpha = s.life * .55; x.fillStyle = opt.color; x.beginPath(); x.arc(s.x, s.y, Math.max(0.1, s.r * s.life), 0, 6.28); x.fill(); });
      x.globalAlpha = 1;
    } catch (e) { /* un fotograma fallido no debe detener el cursor */ }
    requestAnimationFrame(loop);
  }
  loop();
}
