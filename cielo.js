/* cielo.js — fondo de estrellas para toda la clase y visor de las Pléyades y Orión (Amós 5:8).
   Coordenadas reales aproximadas (ascensión recta en grados, declinación en grados, magnitud).
   Código original de esta clase. Respeta 🐢 (body.calm) y prefers-reduced-motion: sin parpadeo ni movimiento. */

const calm = () => document.body.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

export const ORION = {
  key: 'orion', center: [84, 0],
  stars: [
    { n: 'Betelgeuse', ra: 88.79, dec: 7.41, m: 0.5, c: '#ffb089' },
    { n: 'Bellatrix', ra: 81.28, dec: 6.35, m: 1.6, c: '#bcd4ff' },
    { n: 'Meissa', ra: 83.78, dec: 9.93, m: 3.4, c: '#cfe0ff' },
    { n: 'Mintaka', ra: 82.06, dec: -0.30, m: 2.2, c: '#bcd4ff' },
    { n: 'Alnilam', ra: 84.05, dec: -1.20, m: 1.7, c: '#bcd4ff' },
    { n: 'Alnitak', ra: 85.19, dec: -1.94, m: 1.8, c: '#bcd4ff' },
    { n: 'Saiph', ra: 86.94, dec: -9.67, m: 2.1, c: '#bcd4ff' },
    { n: 'Rigel', ra: 78.63, dec: -8.20, m: 0.1, c: '#bfd9ff' },
    { n: '', ra: 83.85, dec: -4.84, m: 4.6, c: '#dfe9ff' },
    { n: '', ra: 83.82, dec: -5.39, m: 4.0, c: '#dfe9ff' },
    { n: '', ra: 83.86, dec: -5.91, m: 2.8, c: '#dfe9ff' }
  ],
  lines: [[2, 0], [2, 1], [0, 5], [1, 3], [3, 4], [4, 5], [5, 6], [3, 7], [4, 8], [8, 9], [9, 10]],
  belt: [3, 4, 5]
};
export const PLEIADES = {
  key: 'pleiades', center: [56.9, 24.1],
  stars: [
    { n: 'Alcíone', ra: 56.87, dec: 24.11, m: 2.9, c: '#cfe0ff' },
    { n: 'Atlas', ra: 57.29, dec: 24.05, m: 3.6, c: '#cfe0ff' },
    { n: 'Electra', ra: 56.22, dec: 24.11, m: 3.7, c: '#cfe0ff' },
    { n: 'Maya', ra: 56.45, dec: 24.37, m: 3.9, c: '#cfe0ff' },
    { n: 'Mérope', ra: 56.58, dec: 23.95, m: 4.2, c: '#cfe0ff' },
    { n: 'Taígeta', ra: 56.30, dec: 24.47, m: 4.3, c: '#cfe0ff' },
    { n: 'Pléyone', ra: 57.30, dec: 24.14, m: 5.1, c: '#cfe0ff' }
  ],
  lines: [[5, 3], [3, 2], [2, 4], [4, 0], [0, 1], [1, 6]]
};

/* pseudo-aleatorio con semilla, para que el cielo sea siempre el mismo */
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const radius = m => Math.max(.9, 3.6 - m * .62);
const alphaOf = m => Math.min(1, Math.max(.45, 1.15 - m * .13));

function drawStar(ctx, x, y, r, color, a, glow = true) {
  if (glow) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
    g.addColorStop(0, color); g.addColorStop(.15, color + '99'); g.addColorStop(1, color + '00');
    ctx.globalAlpha = a * .55; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 5, 0, 6.2832); ctx.fill();
  }
  ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r * .62, 0, 6.2832); ctx.fill();
  ctx.globalAlpha = a * .85; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
}
const hex6 = c => (c.length === 4 ? '#' + [...c.slice(1)].map(x => x + x).join('') : c);

/* proyección plana: el este (ascensión recta mayor) queda a la izquierda, como en el cielo */
const proj = (ra, dec, view, w, h) => [w / 2 + (view.ra - ra) * Math.cos(view.dec * Math.PI / 180) * view.k, h / 2 + (view.dec - dec) * view.k];

/* ================= Fondo de toda la clase ================= */
export function initSky(canvas) {
  const ctx = canvas.getContext('2d'); let W = 0, H = 0, stars = [], raf = 0;
  const ev = []; let lastT = 0, mx = -999, my = -999, lastSpawn = 0, sx = null, sy = null;
  const R = (a, b) => a + Math.random() * (b - a);
  const dirRand = () => { const a = R(.35, 1.15); return Math.random() < .5 ? a : Math.PI - a; };   // siempre cayendo en diagonal

  /* Eventos del cielo que reaccionan a los toques y al cursor: meteoros, bólidos, cometas, asteroides, novas y supernovas */
  function spawn(kind, x, y, ang) {
    if (calm() || ev.length > 18) return;
    const a = ang == null ? dirRand() : ang;
    const base = { k: kind, x, y, ux: Math.cos(a), uy: Math.sin(a), age: 0 };
    if (kind === 'meteor') ev.push({ ...base, sp: R(900, 1500), len: R(90, 200), life: R(.45, .8), w: R(1.4, 2.6) });
    else if (kind === 'fireball') ev.push({ ...base, sp: R(520, 760), len: R(150, 240), life: R(1.1, 1.5), w: R(3.5, 5), sparks: [] });
    else if (kind === 'comet') ev.push({ ...base, sp: R(200, 320), len: R(220, 360), life: R(3.2, 4.4), w: R(4, 6) });
    else if (kind === 'asteroid') ev.push({ ...base, sp: R(50, 110), life: R(5, 7), r: R(11, 22), rot: R(0, 6.28), spin: R(-1.4, 1.4), pts: Array.from({ length: 9 }, () => R(.72, 1.18)), cr: Array.from({ length: 3 }, () => [R(-.5, .5), R(-.5, .5), R(.12, .26)]) });
    else if (kind === 'nova') ev.push({ ...base, life: 1.9, rad: R(80, 120), hue: R(190, 50) });
    else if (kind === 'supernova') ev.push({ ...base, life: 2.8, rad: R(170, 240) });
  }
  const pick = () => { const r = Math.random(); return r < .3 ? 'meteor' : r < .45 ? 'fireball' : r < .62 ? 'comet' : r < .78 ? 'asteroid' : r < .93 ? 'nova' : 'supernova'; };
  function drawEvents(dt) {
    for (let i = ev.length - 1; i >= 0; i--) {
      const e = ev[i]; e.age += dt; const p = e.age / e.life;
      if (p >= 1) { ev.splice(i, 1); continue; }
      if (e.sp) { e.x += e.ux * e.sp * dt; e.y += e.uy * e.sp * dt; }
      const fade = Math.min(1, p * 8, (1 - p) * 2.2);
      if (e.k === 'meteor' || e.k === 'fireball') {
        const L = e.len * (e.k === 'meteor' ? Math.min(1, p * 5) : 1), tx = e.x - e.ux * L, ty = e.y - e.uy * L;
        const g = ctx.createLinearGradient(e.x, e.y, tx, ty);
        if (e.k === 'fireball') { g.addColorStop(0, 'rgba(255,255,230,1)'); g.addColorStop(.25, 'rgba(255,170,70,.75)'); g.addColorStop(1, 'rgba(255,80,20,0)'); }
        else { g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(170,205,255,.55)'); g.addColorStop(1, 'rgba(120,160,255,0)'); }
        ctx.globalAlpha = fade; ctx.strokeStyle = g; ctx.lineWidth = e.w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(tx, ty); ctx.stroke();
        drawStar(ctx, e.x, e.y, e.w * 1.2, e.k === 'fireball' ? '#ffb070' : '#cfe0ff', fade);
        if (e.k === 'fireball' && Math.random() < .6) e.sparks.push({ x: e.x, y: e.y, vx: R(-40, 40) - e.ux * 60, vy: R(-40, 40) - e.uy * 60, a: 1 });
        if (e.sparks) for (const s of e.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.a -= dt * 1.6; if (s.a > 0) { ctx.globalAlpha = s.a * fade; ctx.fillStyle = '#ffb36b'; ctx.fillRect(s.x, s.y, 2, 2); } }
      } else if (e.k === 'comet') {
        const L = e.len, perp = [-e.uy, e.ux], r = e.w;
        const tail = (len, spread, bend, col1, col2) => {
          const tx = e.x - e.ux * len + perp[0] * bend, ty = e.y - e.uy * len + perp[1] * bend;
          const g = ctx.createLinearGradient(e.x, e.y, tx, ty); g.addColorStop(0, col1); g.addColorStop(1, col2);
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(e.x + perp[0] * spread, e.y + perp[1] * spread);
          ctx.quadraticCurveTo(e.x - e.ux * len * .5 + perp[0] * bend * .3, e.y - e.uy * len * .5 + perp[1] * bend * .3, tx, ty);
          ctx.quadraticCurveTo(e.x - e.ux * len * .5 + perp[0] * bend * .3 - perp[0] * spread, e.y - e.uy * len * .5 + perp[1] * bend * .3 - perp[1] * spread, e.x - perp[0] * spread, e.y - perp[1] * spread);
          ctx.closePath(); ctx.fill();
        };
        ctx.globalAlpha = fade * .85;
        tail(L, r * 1.1, 0, 'rgba(150,215,255,.8)', 'rgba(120,170,255,0)');          // cola de iones (azul, recta)
        tail(L * .7, r * 1.7, L * .22, 'rgba(255,225,170,.6)', 'rgba(255,200,130,0)'); // cola de polvo (dorada, curva)
        drawStar(ctx, e.x, e.y, r * 1.5, '#d8ecff', fade);
      } else if (e.k === 'asteroid') {
        e.rot += e.spin * dt; const n = e.pts.length;
        ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.rot); ctx.globalAlpha = fade;
        ctx.beginPath(); e.pts.forEach((m, j) => { const a = j / n * 6.2832; ctx[j ? 'lineTo' : 'moveTo'](Math.cos(a) * e.r * m, Math.sin(a) * e.r * m); }); ctx.closePath();
        const g = ctx.createRadialGradient(-e.r * .4, -e.r * .4, 1, 0, 0, e.r * 1.2); g.addColorStop(0, '#b4a999'); g.addColorStop(.6, '#6d6459'); g.addColorStop(1, '#2d2a31');
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,240,215,.45)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = 'rgba(30,26,32,.45)'; for (const [cx, cy, cr] of e.cr) { ctx.beginPath(); ctx.arc(cx * e.r, cy * e.r, cr * e.r, 0, 6.2832); ctx.fill(); }
        ctx.restore();
      } else if (e.k === 'nova' || e.k === 'supernova') {
        const big = e.k === 'supernova', rad = e.rad * (1 - Math.pow(1 - p, 3));
        const flash = Math.pow(1 - p, 2);
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, rad * (big ? .9 : .55));
        g.addColorStop(0, `rgba(255,255,255,${flash})`); g.addColorStop(.3, big ? `rgba(255,150,230,${flash * .6})` : `hsla(${e.hue},100%,75%,${flash * .55})`); g.addColorStop(1, 'rgba(120,150,255,0)');
        ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, 6.2832); ctx.fill();
        ctx.lineWidth = 2.5 * (1 - p) + .6;
        ctx.strokeStyle = `rgba(255,255,255,${(1 - p) * .8})`; ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, 6.2832); ctx.stroke();
        if (big) { ctx.strokeStyle = `rgba(120,210,255,${(1 - p) * .7})`; ctx.beginPath(); ctx.arc(e.x, e.y, rad * .72, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = `rgba(255,130,220,${(1 - p) * .6})`; ctx.beginPath(); ctx.arc(e.x, e.y, rad * .46, 0, 6.2832); ctx.stroke(); }
        const sp = (big ? 1.3 : .9) * rad * flash + 6; ctx.strokeStyle = `rgba(255,255,255,${flash})`; ctx.lineWidth = 1.5; ctx.beginPath();
        ctx.moveTo(e.x - sp, e.y); ctx.lineTo(e.x + sp, e.y); ctx.moveTo(e.x, e.y - sp); ctx.lineTo(e.x, e.y + sp); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
  addEventListener('pointerdown', e => { spawn(pick(), e.clientX, e.clientY); mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (sx == null) { sx = mx; sy = my; return; }
    const now = performance.now(), dx = mx - sx, dy = my - sy;
    if (now - lastSpawn > 130 && Math.hypot(dx, dy) > 70) {
      lastSpawn = now; const a = Math.atan2(dy, dx);
      spawn(Math.random() < .08 ? 'comet' : Math.random() < .1 ? 'asteroid' : 'meteor', mx, my, Math.random() < .6 ? a : null);
      sx = mx; sy = my;
    }
  }, { passive: true });
  addEventListener('pointerleave', () => { mx = my = -999; });
  const build = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    const r = rng(2026), n = Math.min(240, Math.round(W * H / 5500));
    stars = Array.from({ length: n }, () => ({ x: r() * W, y: r() * H, r: .5 + r() * 1.3, a: .25 + r() * .6, p: r() * 6.28, s: .6 + r() * 1.8 }));
  };
  const constel = (C, cx, cy, k, t) => {
    const view = { ra: C.center[0], dec: C.center[1], k };
    const pts = C.stars.map(s => proj(s.ra, s.dec, view, 0, 0).map((v, i) => v + (i ? cy : cx)));
    ctx.globalAlpha = .38; ctx.strokeStyle = '#9fc4ff'; ctx.lineWidth = 1;
    C.lines.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...pts[a]); ctx.lineTo(...pts[b]); ctx.stroke(); });
    C.stars.forEach((s, i) => { const tw = calm() ? 1 : .85 + .15 * Math.sin(t / 700 + i * 1.7); drawStar(ctx, pts[i][0], pts[i][1], radius(s.m) * 1.25, hex6(s.c), alphaOf(s.m) * tw); });
  };
  const frame = t => {
    ctx.clearRect(0, 0, W, H);
    const dt = Math.min(.05, (t - lastT) / 1000); lastT = t;
    if (calm()) ev.length = 0;
    for (const s of stars) {
      const tw = calm() ? 1 : .65 + .35 * Math.sin(t / 1000 * s.s + s.p);
      const near = calm() ? 0 : Math.max(0, 1 - Math.hypot(s.x - mx, s.y - my) / 150);   // las estrellas cercanas al cursor brillan
      ctx.globalAlpha = Math.min(1, s.a * tw + near * .7); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1 + near * 1.3), 0, 6.2832); ctx.fill();
    }
    const u = Math.min(W, H);
    constel(PLEIADES, W * (W > H ? .86 : .8), H * .2, u * .075, t);
    constel(ORION, W * (W > H ? .1 : .2), H * (W > H ? .55 : .7), u * (W > H ? .026 : .02) * 1.3, t);
    drawEvents(dt);
    ctx.globalAlpha = 1;
  };
  const loop = t => { frame(t); if (!calm()) raf = setTimeout(() => requestAnimationFrame(loop), 40); else raf = 0; };
  const start = () => { clearTimeout(raf); requestAnimationFrame(loop); };
  build(); start();
  addEventListener('resize', () => { build(); start(); });
  new MutationObserver(start).observe(document.body, { attributes: true, attributeFilter: ['class'] });
}

/* ================= Visor: acércate a las Pléyades y a Orión ================= */
export function createSkyViewer(canvas, { onPick } = {}) {
  const ctx = canvas.getContext('2d');
  const VIEWS = {
    all: { ra: 70, dec: 12, k: 8.5 },
    pleiades: { ra: 56.9, dec: 24.1, k: 330 },
    orion: { ra: 84, dec: 0, k: 22 }
  };
  const r = rng(77); const field = Array.from({ length: 700 }, () => ({ ra: 35 + r() * 70, dec: -25 + r() * 60, m: 3 + r() * 4, p: r() * 6.28 }));
  let view = { ...VIEWS.all }, from = null, to = null, t0 = 0, W = 0, H = 0, raf = 0, name = 'all', picked = null, running = true;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect(); W = b.width; H = b.height; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
  const ro = new ResizeObserver(() => { size(); if (!to && W > 10) view = { ...VIEWS[name], k: kFor(name) }; if (W > 10) draw(performance.now()); }); ro.observe(canvas);
  const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const kFor = nm => { const base = VIEWS[nm]; const f = Math.min(W / 760, H / 460); return nm === 'all' ? Math.min(W / 52, H / 36) : base.k * Math.max(.55, f); };

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    const k = view.k;
    // estrellas tenues del campo
    for (const s of field) {
      const [x, y] = proj(s.ra, s.dec, view, W, H); if (x < -5 || x > W + 5 || y < -5 || y > H + 5) continue;
      const tw = calm() ? 1 : .7 + .3 * Math.sin(t / 900 + s.p);
      ctx.globalAlpha = Math.max(.15, (1 - (s.m - 3) / 4.4)) * .8 * tw; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, .5 + (7 - s.m) * .22, 0, 6.2832); ctx.fill();
    }
    const showNames = (C, minK) => k >= minK;
    for (const [C, minLbl] of [[PLEIADES, 120], [ORION, 9]]) {
      const pts = C.stars.map(s => proj(s.ra, s.dec, view, W, H));
      const lineA = C === PLEIADES ? Math.min(.6, Math.max(0, (k - 40) / 200)) : .55;
      if (lineA > 0) {
        ctx.globalAlpha = lineA; ctx.strokeStyle = '#9fc4ff'; ctx.lineWidth = 1.5; ctx.setLineDash([6, 6]);
        C.lines.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(...pts[a]); ctx.lineTo(...pts[b]); ctx.stroke(); }); ctx.setLineDash([]);
      }
      if (C === ORION && k >= 9) { // cinturón resaltado
        ctx.globalAlpha = .75; ctx.strokeStyle = '#ffd86b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(...pts[3]); ctx.lineTo(...pts[4]); ctx.lineTo(...pts[5]); ctx.stroke();
      }
      C.stars.forEach((s, i) => {
        const zoom = C === PLEIADES ? Math.min(1, .35 + k / 120) : Math.min(1.4, .6 + k / 30);
        const tw = calm() ? 1 : .88 + .12 * Math.sin(t / 650 + i * 1.9);
        drawStar(ctx, pts[i][0], pts[i][1], radius(s.m) * 1.7 * Math.max(.5, zoom), hex6(s.c), alphaOf(s.m) * tw);
        if (s.n && showNames(C, minLbl)) {
          ctx.globalAlpha = .92; ctx.fillStyle = '#e8f0ff'; ctx.font = '700 13px Nunito, sans-serif'; ctx.textAlign = 'left';
          ctx.fillText(s.n, pts[i][0] + radius(s.m) * 2.4 + 4, pts[i][1] + 4);
        }
      });
      // etiqueta de la constelación en la vista general
      if (name === 'all') {
        const [cx, cy] = proj(C.center[0], C.center[1], view, W, H);
        ctx.globalAlpha = .95; ctx.fillStyle = '#ffd86b'; ctx.font = '800 18px Fredoka, sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(C === ORION ? 'Orión' : 'Las Pléyades', cx, cy + (C === ORION ? 150 * (k / 8.5) * .5 + 8 : -16));
      }
    }
    if (picked) {
      ctx.globalAlpha = .9; ctx.strokeStyle = '#ffd86b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(picked.x, picked.y, 18, 0, 6.2832); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function loop(t) {
    if (!running) return;
    if (W < 10) { raf = requestAnimationFrame(loop); return; }
    if (to) {
      to.k = kFor(name);
      const p = Math.min(1, (t - t0) / (calm() ? 1 : 1400)), e = ease(p);
      view = { ra: from.ra + (to.ra - from.ra) * e, dec: from.dec + (to.dec - from.dec) * e, k: Math.exp(Math.log(from.k) + (Math.log(to.k) - Math.log(from.k)) * e) };
      if (p >= 1) { view = { ...to }; to = null; }
    }
    draw(t);
    raf = requestAnimationFrame(loop);
  }
  size(); if (W > 10) view = { ...VIEWS.all, k: kFor('all') }; raf = requestAnimationFrame(loop);

  canvas.addEventListener('click', e => {
    const b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; let best = null, bd = 30;
    for (const C of [PLEIADES, ORION]) C.stars.forEach(s => { if (!s.n) return; const [sx, sy] = proj(s.ra, s.dec, view, W, H), d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = { s, C, x: sx, y: sy }; } });
    picked = best; if (best) onPick?.(best.s.n, best.C.key, e);
  });
  return {
    go(nm) { name = nm; picked = null; if (W > 10 && !(view.k > 0)) view = { ...VIEWS.all, k: kFor('all') }; from = { ...view }; to = { ...VIEWS[nm], k: kFor(nm) }; t0 = performance.now(); },
    stop() { running = false; cancelAnimationFrame(raf); },
    resume() { if (!running) { running = true; raf = requestAnimationFrame(loop); } },
    destroy() { running = false; cancelAnimationFrame(raf); ro.disconnect(); }
  };
}
