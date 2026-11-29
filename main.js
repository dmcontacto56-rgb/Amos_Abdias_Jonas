import { setClickSound, click, cheer, fanfare, sparkle, oops, setMuted, isMuted } from './audio.js?v=13';
import { confettiFrom, shake, ripple, sparkBurst, sparkFrom } from './effects.js?v=13';
import { initCursor } from './cursor.js?v=13';
import { createOrbitImages } from './orbitimages.js?v=13';
import { createScrollStack } from './scrollstack.js?v=13';
import { initSky, createSkyViewer } from './cielo.js?v=13';

const $ = (s, r = document) => r.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const shuffle = a => [...a].sort(() => Math.random() - .5);
const calm = () => document.body.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const VER = 13;
const U = f => encodeURI(f) + '?v=' + VER;   // la versión evita que el navegador use archivos viejos
const GRAD = 'linear-gradient(135deg,#1c2a78,#4b2579 60%,#8a4bb8)';
const inits = {};
/* Clase corta: las secciones con data-off no se muestran (siguen en el código para volver a activarlas) */
const sections = [...document.querySelectorAll('main section:not([data-off])')];
let cur = 0, D, skyCtl = null, closeOpenCard = null;

/* Fondo con imagen; si el archivo aún no está en el repo, queda el degradado de la paleta */
function setBg(el, file, clear) {
  el.style.backgroundImage = clear ? 'none' : GRAD;
  if (clear) el.classList.add('sky-through');
  if (!file) return;
  const im = new Image();
  im.onload = () => { el.style.backgroundImage = `url("${U(file)}")`; };
  im.src = U(file);
}

async function boot() {
  try { D = await (await fetch('content.json?v=' + VER)).json(); }
  catch (e) { $('#stage').innerHTML = '<p class="card">No se pudo cargar content.json. Abre la página desde GitHub Pages o un servidor local (python servir.py), no con doble clic.</p>'; return; }
  window.__app = 13;
  const M = D.meta;
  setClickSound(U(M.clickSound));
  document.addEventListener('click', click);
  // Cada toque: ondas de agua + muchas chispas de colores
  addEventListener('pointerdown', e => { ripple(e.clientX, e.clientY); });
  initCursor();
  initSky($('#sky'));
  $('#logoEnd').onerror = e => { e.target.hidden = true; }; $('#logoEnd').src = U(M.logo);
  const ci = $('#coverImg');
  ci.onerror = () => { const g = h('div', 'coverGrad', '⛵🐟'); ci.replaceWith(g); };
  ci.src = U(M.cover); $('#coverSea').style.backgroundImage = `url("${U(M.cover)}")`;
  setBg($('#applyScroll'), M.templo, true);
  setBg($('#weekBg'), M.playa, true); setBg($('#temploBg'), M.templo, true);
  initNav(); initTimer(); initControls(); initNudge(); initBgScroll();
  /* ---- 1. Música de la clase: suena todo el tiempo (en bucle), con su propio volumen, independiente de 🔊 y de los demás sonidos ---- */
  const au = new Audio(); au.loop = true; au.preload = 'auto';
  const box = $('#musicBox'), mus = $('#btnMusic'), pop = $('#musicPop'), mPlay = $('#musPlay'), tPlay = $('#musTop'), vol = $('#musVol'), pct = $('#musPct');
  const play = $('#himnoPlay'), seek = $('#himnoSeek'), tm = $('#himnoTime'), hVol = $('#himnoVol'), hPct = $('#himnoPct');
  let hasHymn = false, userPaused = false;
  const VKEY = 'valientes-amos-volumen';
  let v0 = .3; try { const s = parseFloat(localStorage.getItem(VKEY)); if (s >= 0 && s <= 1) v0 = s; } catch (e) { /* sin almacenamiento */ }
  const setVol = v => {
    v = Math.max(0, Math.min(1, v)); au.volume = v; const p = Math.round(v * 100);
    vol.value = hVol.value = p; pct.textContent = hPct.textContent = p + '%'; mus.dataset.low = v === 0 ? 1 : '';
    try { localStorage.setItem(VKEY, v); } catch (e) { /* sin almacenamiento */ }
  };
  setVol(v0);
  const fmt = s => isFinite(s) ? Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') : '0:00';
  const hymnUi = () => {
    const on = !au.paused;
    play.textContent = on ? '⏸ Pausar' : '▶ Escuchar'; mPlay.textContent = on ? '⏸' : '▶'; tPlay.textContent = on ? '⏸' : '▶'; tPlay.title = on ? 'Pausar la música' : 'Iniciar la música';
    $('#eq').classList.toggle('on', on); mus.classList.toggle('on', on); mus.textContent = "🔉";
  };
  const start = () => { if (hasHymn && !userPaused && au.paused) au.play().catch(() => {}); };
  au.addEventListener('canplay', () => { hasHymn = true; box.hidden = false; $('#himnoMsg').hidden = true; start(); });
  au.addEventListener('error', () => { hasHymn = false; box.hidden = true; $('#himnoMsg').hidden = false; $('#himnoMsg').textContent = '⚠ ' + D.himno.missing; });
  au.addEventListener('timeupdate', () => { tm.textContent = fmt(au.currentTime) + ' / ' + fmt(au.duration); if (!seek.dataset.drag && au.duration) seek.value = au.currentTime / au.duration * 1000; });
  ['play', 'pause'].forEach(ev => au.addEventListener(ev, hymnUi));
  au.src = U(M.himno);
  let ducked = false;
  window.__duck = on => { if (on) { if (!au.paused) { ducked = true; au.pause(); } } else if (ducked) { ducked = false; au.play().catch(() => {}); } };
  const toggle = () => { if (!hasHymn) return; if (au.paused) { userPaused = false; au.play().catch(() => {}); } else { userPaused = true; au.pause(); } };
  /* los navegadores exigen un toque antes de reproducir sonido: arranca con el primer toque o tecla de la clase */
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, function f(e) { if (e.target.closest?.('#musicBox')) return; start(); if (!au.paused) ['pointerdown', 'keydown'].forEach(x => removeEventListener(x, f)); }, { passive: true }));
  play.onclick = () => { toggle(); sparkFrom(play, 2); };
  mPlay.onclick = toggle; tPlay.onclick = toggle;
  mus.onclick = () => { const open = pop.hidden; pop.hidden = !open; mus.setAttribute('aria-expanded', open); };
  addEventListener('pointerdown', e => { if (!pop.hidden && !e.target.closest('#musicBox')) { pop.hidden = true; mus.setAttribute('aria-expanded', false); } }, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape') { pop.hidden = true; mus.setAttribute('aria-expanded', false); } });
  vol.oninput = () => setVol(vol.value / 100); hVol.oninput = () => setVol(hVol.value / 100);
  seek.oninput = () => { seek.dataset.drag = 1; if (au.duration) au.currentTime = seek.value / 1000 * au.duration; };
  seek.onchange = () => { delete seek.dataset.drag; };
  $('#himnoHint').textContent = D.himno.hint;
  inits['s-himno'] = () => { hymnUi(); };   // reiniciar la sección no corta la música
  $('#goBtn').onclick = e => { sparkFrom(e.currentTarget, 3); confettiFrom(e.currentTarget, 120); fanfare(); setTimeout(() => show(1), 600); };

  /* Portada: la imagen del mar se mueve con el mouse (capas con distinta profundidad) */
  const cv = $('#s-cover');
  addEventListener('pointermove', e => {
    if (calm() || !cv.classList.contains('on')) return;
    cv.style.setProperty('--px', (e.clientX / innerWidth * 2 - 1).toFixed(3)); cv.style.setProperty('--py', (e.clientY / innerHeight * 2 - 1).toFixed(3));
  }, { passive: true });

  /* ---- 0. Portada: AMÓS · ABDÍAS · JONÁS aparecen letra por letra; la respuesta se revela al tocar ---- */
  const NAMES = [['AMÓS', 'c1'], ['ABDÍAS', 'c3'], ['JONÁS', 'c5']];
  const nb = $('#nameBig');
  nb.innerHTML = NAMES.map(([n, c], wi) => (wi ? '<span class="sep">·</span>' : '') + `<span class="w ${c}">` + [...n].map(l => `<span class="ltr">${l}</span>`).join('') + '</span>').join('');
  const buildArticle = () => {
    const A = D.articulo, g = $('#artGrid'); g.innerHTML = '';
    $('#artTitle').textContent = `${A.icon} ${A.t} · ${A.ref}`; $('#artText').textContent = '«' + A.text + '»'; $('#artTip').textContent = '👆 ' + A.tip;
    A.pasos.forEach(([ic, tx], i) => {
      const b = h('button', 'artBtn k' + (i % 5)); b.innerHTML = `<span>${ic}</span><b></b>`; $('b', b).textContent = tx;
      b.onclick = e => { b.classList.add('on'); sparkBurst(e.clientX, e.clientY, 2); cheer(); if (g.querySelectorAll('.artBtn.on').length === A.pasos.length) { confettiFrom($('.artCard'), 80); fanfare(); } };
      g.append(b);
    });
  };
  inits['s-cover'] = () => {
    buildArticle();
    const L = [...nb.querySelectorAll('.ltr')];
    nb.classList.remove('on'); L.forEach(l => l.classList.remove('in'));
    if (calm()) { L.forEach(l => l.classList.add('in')); nb.classList.add('on'); }
    else { L.forEach((l, i) => setTimeout(() => l.classList.add('in'), 250 + i * 90)); setTimeout(() => nb.classList.add('on'), 250 + L.length * 90); }
    $('#meaning').classList.remove('unblur'); $('#meaningHint').hidden = false;
  };
  const reveal = () => { const m = $('#meaning'); if (m.classList.contains('unblur')) return; m.classList.add('unblur'); $('#meaningHint').hidden = true; sparkFrom(m, 3); confettiFrom(m, 90); fanfare(); };
  $('#meaning').onclick = reveal; $('#meaning').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } };
  nb.onclick = e => { nb.style.animation = 'none'; void nb.offsetWidth; nb.style.animation = 'pop .7s'; sparkle(); };

  /* ---- 1. Misión de lectura: corazón de OrbitImages alrededor del Cristo ---- */
  $('#saviorIn').onerror = e => { e.target.hidden = true; }; $('#saviorIn').src = U(M.cristo);
  initCards();
  inits['s-cards'] = () => initCards();
  $('#finishCards').onclick = () => show(cur + 1);

  /* ---- 2c. Video: YouTube, archivo o aviso; la música se pausa mientras se ve y se reanuda al salir ---- */
  inits['s-video'] = () => {
    const V = D.video, box = $('#videoBox'); box.innerHTML = '';
    $('#videoHint').textContent = V.hint; $('#videoRef').textContent = V.ref || '';
    if (V.youtube) { const f = h('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(V.youtube) + '?rel=0'; f.allow = 'accelerometer; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = V.t; box.append(f); }
    else if (V.file) { const v = h('video'); v.src = U(V.file) + '#t=0.5'; v.controls = true; v.preload = 'auto'; v.playsInline = true; box.append(v); }
    else { const p = h('p', 'note'); p.textContent = '🎬 ' + V.empty; box.append(p); }
  };
  window.__vidStop = () => { const b = $('#videoBox'); b.querySelector('video')?.pause(); const f = b.querySelector('iframe'); if (f) { const s = f.src; f.src = ''; f.src = s; } };

  /* ---- 2b. Cristo y las estrellas: el texto de Amós 5:8 desaparece al tocarlo y deja ver el cielo ---- */
  const cx = D.christ;
  $('#christImg').onerror = e => { e.target.hidden = true; }; $('#christImg').src = U(M.cristo);
  $('#christVerse').textContent = '«' + cx.verse + '»'; $('#christRef').textContent = cx.ref; $('#christHint').textContent = cx.hint; $('#christShow').textContent = cx.show;
  const setText = on => { $('#christText').classList.toggle('gone', !on); $('#christShow').hidden = on; $('#christStage').classList.toggle('clear', !on); };
  $('#christText').onclick = e => { setText(false); sparkBurst(e.clientX, e.clientY, 3); sparkle(); };
  $('#christShow').onclick = () => { setText(true); sparkle(); };
  inits['s-christ'] = () => setText(true);

  /* ---- 1b. El cielo de Amós: Pléyades y Orión ---- */
  let sky = null;
  const skyInfo = (txt, extra) => { const i = $('#skyInfo'); i.innerHTML = '<p></p>' + (extra ? '<p class="note"></p>' : ''); i.children[0].textContent = txt; if (extra) i.children[1].textContent = extra; };
  inits['s-sky'] = () => {
    const C = D.cielo;
    $('#skyVerse').textContent = '«' + C.verse + '»'; $('#skyRef').textContent = C.ref;
    if (!sky) {
      skyCtl = null;
      sky = createSkyViewer($('#skyView'), { onPick: (n, key, e) => { skyInfo(`⭐ ${n}: ${C.stars[n] || C.defaults[key]}`); sparkBurst(e.clientX, e.clientY, 2); sparkle(); } });
      document.querySelectorAll('#skyTools [data-view]').forEach(b => b.onclick = () => {
        document.querySelectorAll('#skyTools [data-view]').forEach(x => x.classList.toggle('on', x === b));
        sky.go(b.dataset.view); skyInfo(C.views[b.dataset.view], C.question); cheer();
      });
    }
    document.querySelectorAll('#skyTools [data-view]').forEach(x => x.classList.toggle('on', x.dataset.view === 'all'));
    skyCtl = sky; sky.go('all'); skyInfo(C.views.all);
  };

  /* ---- 2. La senda de los convenios (ScrollStack) ---- */
  let stack = null;
  inits['s-senda'] = () => {
    if (stack) { stack.reset(); return; }
    const cards = D.senda.map((x, i) => {
      const c = h('div', 'sd', `<span class="step">Paso ${i + 1}</span><h3><span class="ico">${x.icon}</span>${x.t}</h3>
        <p>${x.d}</p><p class="ref">${x.r}</p><p class="ask">💭 ${x.q}</p>`);
      if (x.song) c.append(h('p', 'song', `🎶 Cantemos: «${x.song.t}» <small>(${x.song.r})</small>`));
      if (x.icon === '🍞') {
        const b = h('button', 'doorbtn', '🍞 Prometo…'); const out = h('p', 'note', '');
        b.onclick = () => { out.textContent = '🙏 ' + D.prometo[Math.floor(Math.random() * D.prometo.length)]; sparkFrom(b, 2); sparkle(); };
        c.append(b, out);
      }
      return c;
    });
    cards.push(h('div', 'sd', `<h3><span class="ico">❓</span>Para pensar</h3><div class="qs">${D.sendaQ.map((q, i) => `<p><b>${i + 1}.</b>${q}</p>`).join('')}</div>`));
    const intro = h('div', 'intro', '<span class="imgcap">🚪 Una puerta que se abre a una senda</span><button class="scrollHint">⬇ Desliza para recorrer la senda</button>');
    stack = createScrollStack($('#sendaStack'), cards, { intro, className: 'bgstack', itemDistance: 100, itemStackDistance: 24, stackPosition: '12%', holdDistance: 160 });
    setBg(stack.root, D.meta.templo, true);
    $('.scrollHint', intro).onclick = () => stack.scrollTo(stack.root.clientHeight * .9);
  };

  /* ---- 2b. El templo y la lectura: reflexión que une Amós, Abdías y Jonás con el templo ---- */
  inits['s-templo'] = () => {
    const T = D.templo, body = $('#temploBody'), sc = $('#temploScroll'), layer = $('#temploBg'); sc.scrollTop = 0;
    const blur = () => { const max = sc.scrollHeight - sc.clientHeight, p = max > 0 ? Math.min(1, sc.scrollTop / max) : 0; layer.style.filter = `blur(${((1 - p) * 14).toFixed(1)}px)`; layer.style.opacity = (.6 + .4 * p).toFixed(2); };
    if (!sc.dataset.blur) { sc.dataset.blur = 1; sc.addEventListener('scroll', blur, { passive: true }); addEventListener('resize', blur); }
    requestAnimationFrame(blur);
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    body.innerHTML = `<div class="temploPics"><figure><img src="${U(M.templo1)}" alt="${esc(T.cap1)}"><figcaption>${esc(T.cap1)}</figcaption></figure><figure><img src="${U(M.templo2)}" alt="${esc(T.cap2)}"><figcaption>${esc(T.cap2)}</figcaption></figure></div>
      <div class="temploGrid">${D.temploAp.items.map((it, i) => `<div class="card tone${(i + 2) % 5} temploItem"><h3><span class="ic">${it.icon}</span> ${esc(it.tema)}</h3><p class="apVis">${esc(it.visual)}</p><p>${esc(it.ejemplo)}</p><p class="tv"><small>${esc(it.ref)}</small></p></div>`).join('')}</div>`;
  };

  /* ---- 3. Relaciona ideas ---- */
  inits['s-match'] = () => {
    const Lc = $('#mL'), R = $('#mR'); Lc.innerHTML = R.innerHTML = ''; Lc.className = R.className = 'pair';
    let sel = null, done = 0; const total = D.match.length; $('#matchCount').textContent = `0/${total}`;
    D.match.forEach((m, i) => { const b = h('button', '', m[0]); b.dataset.k = i; b.onclick = () => { Lc.querySelectorAll('button').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; }; Lc.append(b); });
    shuffle(D.match.map((m, i) => [m[1], i])).forEach(([t, i]) => {
      const b = h('button', '', t); b.dataset.k = i;
      b.onclick = () => {
        if (!sel) return;
        if (sel.dataset.k === b.dataset.k) { const ico = D.match[i][0].split(' ')[0]; sel.classList.remove('sel'); sel.classList.add('done'); b.classList.add('done'); b.innerHTML = '<span class="ic">' + ico + '</span> ' + b.textContent; confettiFrom(b, 50); sparkFrom(b, 2); cheer(); sel = null; done++; $('#matchCount').textContent = `${done}/${total}` + (done === total ? ' 🎉' : ''); if (done === total) fanfare(); }
        else { b.classList.add('bad'); shake(b); oops(); setTimeout(() => b.classList.remove('bad'), 600); }
      };
      R.append(b);
    });
  };

  /* ---- 4. ¿Qué harías? ---- */
  inits['s-apply'] = () => {
    const box = $('#apply'); box.innerHTML = '';
    D.apply.forEach((a, k) => {
      const d = h('div', 'card tone' + [0, 4, 1, 3, 2][k % 5], `<b class="sit"></b><div class="grid" style="margin-top:10px"></div><div class="reflect card rev"></div>`);
      $('.sit', d).textContent = a.s;
      const g = $('.grid', d), r = $('.reflect', d);
      a.o.forEach((o, i) => {
        const b = h('button', 'opt o' + i); b.textContent = o.t;
        b.onclick = () => { g.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); r.className = 'reflect card rev on tone' + [0, 1, 4][i]; r.innerHTML = '<span class="note"></span>'; $('.note', r).textContent = '💭 ' + o.r; sparkle(); };
        g.append(b);
      });
      box.append(d);
    });
    $('#homeQ').textContent = D.applyHome;
    $('#refOut').textContent = ''; $('#refTxt').value = ''; $('#applyScroll').scrollTop = 0;
  };
  $('#refBtn').onclick = e => { const t = $('#refTxt').value.trim(); if (!t) return; $('#refOut').textContent = '💗 ' + t; confettiFrom(e.currentTarget, 80); sparkFrom(e.currentTarget, 3); fanfare(); };

  /* ---- 5. Mi árbol familiar ---- */
  const AKEY = 'valientes-amos-ancestro';
  inits['s-tree'] = () => {
    const A = D.arbol; let n = 0;
    $('#treeCount').textContent = '0/3';
    $('#treeQ').textContent = A.q;
    const v = $('#treeVerse'); v.className = 'card tone3 rev treeVerse'; v.innerHTML = '';
    document.querySelectorAll('#tree .tpart').forEach(b => {
      b.classList.remove('done'); $('.lbl', b).textContent = '?';
      b.onclick = e => {
        if (b.classList.contains('done')) return;
        b.classList.add('done'); $('.lbl', b).textContent = { ramas: A.ramas, tronco: A.tronco, raices: A.raices }[b.dataset.k];
        sparkBurst(e.clientX, e.clientY, 2.5); cheer(); n++; $('#treeCount').textContent = n + '/3';
        if (n === 3) {
          v.classList.add('on');
          v.innerHTML = '<p></p><p class="note"></p><p style="margin-top:8px"></p><p class="note"></p>';
          const p = v.children; p[0].textContent = '«' + A.dyc + '».'; p[1].textContent = A.dycRef; p[2].textContent = '«' + A.abd + '»'; p[3].textContent = A.abdRef;
          confettiFrom(v, 100); fanfare();
        }
      };
    });
    const inp = $('#ancName'); try { inp.value = localStorage.getItem(AKEY) || ''; } catch (e) { /* sin almacenamiento */ }
    inp.oninput = () => { try { localStorage.setItem(AKEY, inp.value); } catch (e) { /* ok */ } };
  };

  initColoring();
  inits['s-color'] = () => {};

  /* ---- 6. Misión de la semana: cada misión cumplida saca a un Jonás del pez ---- */
  const KEY = 'valientes-amos-week';
  let round = [], kidN = 0;   // misiones ya repartidas en esta ronda (no se repiten hasta que salgan todas)
  inits['s-week'] = () => {
    const box = $('#week'); box.innerHTML = ''; let saved = [];
    try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { /* sin almacenamiento */ }
    const cards = () => [...box.querySelectorAll('button.week')];
    const fish = () => { const lit = cards().filter(x => !x.classList.contains('esp')).map(x => x.classList.contains('lit')); $('#lions').innerHTML = lit.map(on => `<span class="${on ? 'zz' : ''}" title="${on ? 'Jonás en la playa' : 'Jonás en el pez'}">${on ? '🏖️' : '🐟'}</span>`).join(''); };
    const N = D.week.filter(w => !w.especial).length, done = () => box.querySelectorAll('.week:not(.esp).lit').length;
    const upd = () => {
      const n = done();
      $('#weekCount').textContent = `Jonás en la playa: ${n}/${N}` + (n === N ? ' 🏆 ¡Buscaste al Señor y viviste!' : '');
      try { localStorage.setItem(KEY, JSON.stringify(cards().map(x => x.classList.contains('lit')))); } catch (e) { /* ok */ }
      fish();
    };
    D.week.forEach((w, i) => {
      const esp = !!w.especial, mark = on => esp ? (on ? '✅' : '⭐') : (on ? '🏖️' : '🐟');
      if (esp && !box.querySelector('.espLabel')) box.append(h('div', 'espLabel', '⭐ Misiones especiales: las asigna tu maestro'));
      const b = h('button', 'week tone' + (i % 5) + (esp ? ' esp' : ''), `<span class="lion">${mark(saved[i])}</span><span class="ico"></span><b></b><span class="wt"></span><small></small>`);
      $('.ico', b).textContent = w.icon; $('b', b).textContent = w.d; $('.wt', b).textContent = w.t; $('small', b).textContent = w.r;
      b.classList.toggle('lit', !!saved[i]);
      b.onclick = () => { const on = b.classList.toggle('lit'); $('.lion', b).textContent = mark(on); if (on) { confettiFrom(b, 50); sparkFrom(b, 2.5); cheer(); } upd(); if (done() === N) fanfare(); };
      box.append(b);
    });
    round = []; kidN = 0; $('#myMission').textContent = '🎲 Toca el dado: ¡a cada valiente le toca la misión que caiga!';
    upd();
  };
  // Dado: a cada valiente le toca la misión que caiga; no se repite ninguna hasta que salgan todas
  $('#dice').onclick = () => {
    const btns = [...$('#week').querySelectorAll('button.week:not(.esp)')]; if (!btns.length) return;   // las misiones especiales no entran al azar
    let aviso = '';
    if (round.length >= btns.length) { round = []; kidN = 0; btns.forEach(b => $('.kid', b)?.remove()); aviso = '🔄 ¡Ya salieron todas! Nueva ronda. '; }
    const pool = btns.map((_, i) => i).filter(i => !round.includes(i));
    const idx = pool[Math.floor(Math.random() * pool.length)];
    btns.forEach(b => b.classList.remove('pick', 'flash'));
    const dice = $('#dice'); dice.disabled = true;
    const total = calm() ? 0 : 16; let n = 0;
    const spin = () => {
      btns.forEach(b => b.classList.remove('flash'));
      if (n >= total) {
        const b = btns[idx], w = D.week[idx]; round.push(idx); kidN++;
        b.append(h('span', 'kid', `Valiente ${kidN}`)); b.classList.add('pick');
        $('#myMission').textContent = `${aviso}🎯 Valiente ${kidN}, misionero o misionera: te tocó ${w.icon} ${w.d} — ${w.t} (${round.length}/${btns.length})`;
        sparkFrom(b, 3); confettiFrom(b, 80); fanfare(); dice.disabled = false; return;
      }
      btns[((idx - (total - 1 - n)) % btns.length + btns.length) % btns.length].classList.add('flash'); sparkle(); n++; setTimeout(spin, 60 + n * 8);
    };
    spin();
  };
  $('#homeEnd').onclick = e => { sparkFrom(e.currentTarget, 3); show(0); };
  $('#home').onclick = () => show(0);

  Object.values(inits).forEach(f => f());
  document.querySelectorAll('.rs').forEach(b => b.onclick = () => {
    const s = b.closest('section');
    if (s.id === 's-week') { try { localStorage.removeItem(KEY); } catch (e) { /* ok */ } }
    if (s.id === 's-color') clearSheet();
    inits[s.id]?.(); sparkle();
  });
  show(0);
}

/* ================= 5. Colorear: relleno con estilos y pinceles divertidos ================= */
const PALETTE = ['#e84a4a', '#f08a3c', '#f5cf3a', '#86c94f', '#2e9e4f', '#6fc2f2', '#1f7fe0', '#7650d6', '#f07ab0', '#a8682f', '#f0c49a', '#9aa3b5', '#1c2347', '#ffffff'];
const SHEET_W = 1400;
let color = PALETTE[0], tool = 'fill', fillStyle = 'solid', brush = 14;
let pctx, dctx, base = null, baseCv = null, lum = null, undo = [], redo = [];
function initColoring() {
  const sw = $('#swatches');
  const pickColor = (c, el) => { color = c; sw.querySelectorAll('.swatch').forEach(x => x.classList.toggle('on', x === el)); $('.picker').classList.toggle('on', !el); };
  PALETTE.forEach((c, i) => { const b = h('button', 'swatch' + (i ? '' : ' on')); b.style.background = c; b.setAttribute('aria-label', 'Color ' + c); b.onclick = () => pickColor(c, b); sw.append(b); });
  $('#customColor').addEventListener('input', e => pickColor(e.target.value, null));
  $('#surprise').onclick = e => { const c = '#' + [0, 0, 0].map(() => (60 + Math.floor(Math.random() * 190)).toString(16).padStart(2, '0')).join(''); $('#customColor').value = c; pickColor(c, null); sparkFrom(e.currentTarget, 1.5); sparkle(); };
  document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => {
    tool = b.dataset.tool;
    document.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b));
    $('#sheetWrap').classList.toggle('draw', tool !== 'fill');
    $('#fillRow').hidden = tool !== 'fill'; $('#sizeRow').hidden = tool === 'fill';
  });
  document.querySelectorAll('[data-fill]').forEach(b => b.onclick = () => { fillStyle = b.dataset.fill; document.querySelectorAll('[data-fill]').forEach(x => x.classList.toggle('on', x === b)); });
  document.querySelectorAll('[data-size]').forEach(b => b.onclick = () => { brush = +b.dataset.size; document.querySelectorAll('[data-size]').forEach(x => x.classList.toggle('on', x === b)); });

  const pc = $('#paint'), dc = $('#drawLayer');
  pctx = pc.getContext('2d', { willReadFrequently: true }); dctx = dc.getContext('2d', { willReadFrequently: true });
  const img = new Image();
  img.onload = () => {
    const W = SHEET_W, H = Math.round(img.naturalHeight * W / img.naturalWidth);
    pc.width = dc.width = W; pc.height = dc.height = H;
    pctx.fillStyle = '#fff'; pctx.fillRect(0, 0, W, H); pctx.drawImage(img, 0, 0, W, H);
    base = pctx.getImageData(0, 0, W, H);
    baseCv = document.createElement('canvas'); baseCv.width = W; baseCv.height = H; baseCv.getContext('2d').putImageData(base, 0, 0);
    lum = new Uint8Array(W * H);
    for (let i = 0, d = base.data; i < lum.length; i++) lum[i] = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000;
    $('#sheetLoading').remove();
  };
  img.onerror = () => { $('#sheetLoading').textContent = '⚠ No se encontró la imagen: ' + D.meta.hoja; };
  img.src = U(D.meta.hoja);
  const pos = (cv, e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  const scale = () => dc.width / dc.getBoundingClientRect().width;
  pc.addEventListener('click', e => { if (tool !== 'fill' || !lum) return; const [x, y] = pos(pc, e); if (fill(Math.floor(x), Math.floor(y))) { sparkle(); sparkBurst(e.clientX, e.clientY, 1.2); } });

  let drawing = false, last = null, hue = 0, dist = 0;
  const dab = (x, y) => {
    const s = brush * scale();
    if (tool === 'spray') {
      dctx.fillStyle = color;
      for (let n = 0; n < 26; n++) { const a = Math.random() * 6.283, r = Math.random() * s * 1.6; dctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(1.5, s / 9), Math.max(1.5, s / 9)); }
    } else if (tool === 'stars') {
      star(dctx, x, y, s * (0.9 + Math.random() * 0.8), Math.random() * 6.283, color);
    } else if (tool === 'eraser') {
      dctx.save(); dctx.globalCompositeOperation = 'destination-out'; dctx.beginPath(); dctx.arc(x, y, s, 0, 6.283); dctx.fill(); dctx.restore();
      pctx.save(); pctx.beginPath(); pctx.arc(x, y, s, 0, 6.283); pctx.clip(); pctx.drawImage(baseCv, 0, 0); pctx.restore();
    } else {
      dctx.fillStyle = tool === 'rainbow' ? `hsl(${hue},90%,58%)` : color;
      dctx.beginPath(); dctx.arc(x, y, s / 2, 0, 6.283); dctx.fill();
    }
  };
  const segment = (a, b) => {
    const s = brush * scale(), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (tool === 'brush' || tool === 'rainbow') {
      dctx.lineCap = dctx.lineJoin = 'round'; dctx.lineWidth = s;
      if (tool === 'rainbow') hue = (hue + len / 6) % 360;
      dctx.strokeStyle = tool === 'rainbow' ? `hsl(${hue},90%,58%)` : color;
      dctx.beginPath(); dctx.moveTo(...a); dctx.lineTo(...b); dctx.stroke(); return;
    }
    const step = tool === 'stars' ? s * 2.4 : tool === 'spray' ? s * 0.6 : s * 0.4;
    dist += len;
    while (dist >= step) { dist -= step; const t = 1 - dist / Math.max(len, 1e-6); dab(a[0] + dx * t, a[1] + dy * t); }
  };
  dc.addEventListener('pointerdown', e => {
    if (!lum || tool === 'fill') return;
    drawing = true; last = pos(dc, e); dist = 0; dc.setPointerCapture(e.pointerId); pushUndo(); dab(...last);
  });
  dc.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(dc, e); segment(last, p); last = p; });
  const stop = () => { if (drawing && tool === 'stars') sparkle(); drawing = false; };
  dc.addEventListener('pointerup', stop); dc.addEventListener('pointercancel', stop);
  $('#undoBtn').onclick = () => { const st = undo.pop(); if (!st) return; redo.push(snap()); restore(st); };
  $('#redoBtn').onclick = () => { const st = redo.pop(); if (!st) return; undo.push(snap()); restore(st); };
  $('#printBtn').onclick = () => window.print();
  $('#saveImg').onclick = saveSheet;
}
function star(ctx, x, y, r, rot, c) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = i * Math.PI / 5; ctx.lineTo(Math.sin(a) * rr, -Math.cos(a) * rr); }
  ctx.closePath(); ctx.fillStyle = c; ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.12); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
  ctx.restore();
}
const snap = () => { const W = $('#paint').width, H = $('#paint').height; return { p: pctx.getImageData(0, 0, W, H), d: dctx.getImageData(0, 0, W, H) }; };
const restore = st => { pctx.putImageData(st.p, 0, 0); dctx.putImageData(st.d, 0, 0); };
function pushUndo() { if (!lum) return; undo.push(snap()); if (undo.length > 8) undo.shift(); redo = []; }
const hex = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
function hsl(hh, s, l) { s /= 100; l /= 100; const k = n => (n + hh / 30) % 12, a = s * Math.min(l, 1 - l); const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0) * 255, f(8) * 255, f(4) * 255]; }
// Relleno: pinta todos los píxeles claros conectados al punto tocado; las líneas negras hacen de borde.
function fill(x0, y0) {
  const cv = $('#paint'), W = cv.width, H = cv.height, LINE = 150;
  if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H || lum[y0 * W + x0] < LINE) return false;
  pushUndo();
  const seen = new Uint8Array(W * H), stack = [y0 * W + x0], idx = [];
  let minX = W, maxX = 0, minY = H, maxY = 0;
  while (stack.length) {
    let i = stack.pop(); if (seen[i]) continue;
    const y = (i / W) | 0; let x = i - y * W;
    while (x > 0 && !seen[i - 1] && lum[i - 1] >= LINE) { x--; i--; }
    let up = false, down = false;
    if (x < minX) minX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    for (; x < W && !seen[i] && lum[i] >= LINE; x++, i++) {
      seen[i] = 1; idx.push(i);
      if (y > 0) { const u = i - W; if (!seen[u] && lum[u] >= LINE) { if (!up) { stack.push(u); up = true; } } else up = false; }
      if (y < H - 1) { const v = i + W; if (!seen[v] && lum[v] >= LINE) { if (!down) { stack.push(v); down = true; } } else down = false; }
    }
    if (x - 1 > maxX) maxX = x - 1;
  }
  // bordes grises (antialias) junto a lo pintado, para que no queden halos blancos
  for (let i = W; i < W * (H - 1); i++) {
    if (seen[i] || lum[i] < 60 || lum[i] >= LINE) continue;
    if (seen[i - 1] || seen[i + 1] || seen[i - W] || seen[i + W]) idx.push(i);
  }
  const img = pctx.getImageData(0, 0, W, H), d = img.data;
  const [r, g, b] = hex(color), bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY);
  const hue0 = Math.random() * 360;
  for (const i of idx) {
    const k = lum[i] / 255, p = i * 4, y = (i / W) | 0, x = i - y * W;
    let c;
    if (fillStyle === 'soft') { const t = (y - minY) / bh * 0.65; c = [r + (255 - r) * t, g + (255 - g) * t, b + (255 - b) * t]; }
    else if (fillStyle === 'rainbow') c = hsl((hue0 + (x - minX) / bw * 300) % 360, 85, 62);
    else if (fillStyle === 'glitter') { const n = Math.random(); c = n < 0.05 ? [255, 255, 255] : n < 0.12 ? [r + (255 - r) * .55, g + (255 - g) * .55, b + (255 - b) * .55] : n < 0.16 ? [r * .7, g * .7, b * .7] : [r, g, b]; }
    else c = [r, g, b];
    d[p] = c[0] * k; d[p + 1] = c[1] * k; d[p + 2] = c[2] * k;
  }
  pctx.putImageData(img, 0, 0);
  return true;
}
function clearSheet() { if (!base) return; pctx.putImageData(base, 0, 0); const dc = $('#drawLayer'); dctx.clearRect(0, 0, dc.width, dc.height); undo = []; redo = []; }
function saveSheet() {
  const pc = $('#paint'); if (!lum) return;
  const out = document.createElement('canvas'); out.width = pc.width; out.height = pc.height;
  const o = out.getContext('2d'); o.drawImage(pc, 0, 0); o.drawImage($('#drawLayer'), 0, 0);
  const a = document.createElement('a'); a.download = 'mi-hoja-jonas.png'; a.href = out.toDataURL('image/png'); a.click();
  fanfare();
}

/* ================= 3. Misión de lectura (OrbitImages en forma de corazón) ================= */
let orbit = null;
const doneCards = new Set();
function updCount() {
  const n = doneCards.size, all = n === D.cards.length;
  $('#cardsCount').textContent = `Misiones completadas: ${n}/${D.cards.length}` + (all ? ' 🏆' : '');
  $('#finishCards').hidden = !all;
  $('.mhint').hidden = all;
}
// Que el corazón quepa en el espacio libre (proyector 1280×720 y celular) y el Salvador quede adentro
function sizeOrbit() {
  const wrap = $('#orbitWrap'), el = $('#orbit');
  if (!wrap.clientHeight) return;
  const aspect = parseFloat(el.style.aspectRatio) || 1.2;
  const w = Math.max(220, Math.min(wrap.clientWidth, wrap.clientHeight * aspect));
  wrap.style.setProperty('--ow', w + 'px');   // el componente reescribe su style.width; la variable manda
  $('#saviorIn').style.height = Math.min(wrap.clientHeight, w / aspect * 1.05) + 'px';
}
function initCards() {
  closeOpenCard?.();
  orbit?.destroy(); doneCards.clear();
  const C = D.cards;
  orbit = createOrbitImages($('#orbit'), {
    images: C.map(k => ({ src: k.icon, alt: k.title })),
    renderItem: (_, i) => { const t = h('div', `otile k${i % 5}`); t.innerHTML = `<span class="ico">${C[i].icon}</span><b>${C[i].title}</b>`; return t; },
    shape: 'heart', radiusX: 340, radiusY: 80, rotation: -5, duration: 36, itemSize: 112, depth: 0, showPath: true,
    radius: 260, itemRadius: 37, shadow: 0.3, hoverScale: 1.08, hoverSpeed: 0.8, pathDash: 0,
    direction: 'normal', easing: 'linear', fill: true, alignToPath: false, draggable: true, clickToFront: true, paused: false, intro: true,
    pathColor: '#ffb3ec', pathWidth: 3,
    onItemClick: i => openCard(i)
  });
  updCount(); sizeOrbit();
}
function openCard(i) {
  if (closeOpenCard) return;
  const k = D.cards[i];
  const tile = orbit.item(i);
  const from = tile.getBoundingClientRect();
  const view = h('div', 'mview');
  const wasDone = doneCards.has(i);
  const c = h('div', `mcard k${i % 5}` + (wasDone ? ' done' : ''));
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const lo = k.v.toLowerCase().indexOf(k.mark.toLowerCase());
  const vtxt = lo < 0 ? esc(k.v) : esc(k.v.slice(0, lo)) + '<mark>' + esc(k.v.slice(lo, lo + k.mark.length)) + '</mark>' + esc(k.v.slice(lo + k.mark.length));
  c.innerHTML = `<p class="ref">${k.icon} ${k.ref}</p>
    <p class="ins">📖 Leamos juntos en la pantalla y luego platicamos lo que entendimos.</p>
    <div class="verseRead">«${vtxt}»</div>
    <div class="hid q${wasDone ? ' show' : ''}" role="button" tabindex="0"><span class="txt">🧠 ${esc(k.u)}</span></div>
    <div class="hid q${wasDone ? ' show' : ''}" role="button" tabindex="0"><span class="txt">💭 ${esc(k.q)}</span></div>
    <p class="close">👆 Toca la tarjeta para cerrarla</p>`;
  view.append(c); document.body.append(view);
  orbit.update({ paused: true });
  tile.classList.add('open');
  cheer();
  // Crece desde el recuadro del corazón (FLIP)
  const to = c.getBoundingClientRect();
  const fx = (from.left + from.width / 2) - (to.left + to.width / 2), fy = (from.top + from.height / 2) - (to.top + to.height / 2);
  if (!calm()) c.animate([{ transform: `translate(${fx}px,${fy}px) scale(${from.width / to.width})`, opacity: .6 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.2,.4,1)' });
  requestAnimationFrame(() => view.classList.add('on'));

  const reveal = (el, e) => {
    el.classList.add('show'); sparkle();
    if (e) sparkBurst(e.clientX, e.clientY, 2); else sparkFrom(el, 2);
    if (c.querySelectorAll('.hid.show').length === 2 && !c.classList.contains('done')) { c.classList.add('done'); confettiFrom(c, 60); }
  };
  let finished = false;
  const finish = () => {
    if (finished) return; finished = true;
    view.remove(); tile.classList.remove('open'); closeOpenCard = null;
    orbit.update({ paused: false });
    if (c.classList.contains('done') && !doneCards.has(i)) {
      doneCards.add(i); tile.classList.add('done'); updCount();
      if (doneCards.size === D.cards.length) { fanfare(); confettiFrom($('#finishCards'), 160); $('#next').classList.add('nudge'); setTimeout(() => $('#next').classList.remove('nudge'), 3200); }
    }
  };
  const close = (instant) => {
    if (view.dataset.closing) return; view.dataset.closing = '1';
    view.classList.remove('on');
    if (instant === true || calm() || !tile.isConnected) return finish();
    const back = tile.getBoundingClientRect(), now = c.getBoundingClientRect();
    const bx = (back.left + back.width / 2) - (now.left + now.width / 2), by = (back.top + back.height / 2) - (now.top + now.height / 2);
    c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${bx}px,${by}px) scale(${back.width / now.width})`, opacity: .3 }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).onfinish = finish;
    setTimeout(finish, 380);   // respaldo por si el navegador no avisa el fin de la animación
  };
  closeOpenCard = () => close(true);
  // Tocar un blur lo revela; tocar cualquier otra parte de la tarjeta (o el fondo) la cierra
  view.addEventListener('click', e => {
    const hid = e.target.closest('.hid');
    if (hid && !hid.classList.contains('show')) { reveal(hid, e); return; }
    close();
  });
  view.addEventListener('keydown', e => {
    if (e.key === 'Escape') close();
    const hid = e.target.closest?.('.hid');
    if (hid && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hid.classList.contains('show') ? close() : reveal(hid); }
  });
  c.querySelector('.hid:not(.show)')?.focus({ preventScroll: true });
}

/* ---- Fondos: la imagen se ve completa y se oscurece un poco al bajar ---- */
function initBgScroll() {
  document.querySelectorAll('.bgscroll').forEach(sc => {
    sc.addEventListener('scroll', () => sc.classList.toggle('is-scrolled', sc.scrollTop > 30), { passive: true });
    const hint = $('.scrollHint', sc); if (hint) hint.onclick = () => sc.scrollTo({ top: sc.clientHeight * .9, behavior: calm() ? 'auto' : 'smooth' });
  });
}

function show(n) {
  cur = Math.max(0, Math.min(sections.length - 1, n));
  sections.forEach((s, i) => s.classList.toggle('on', i === cur));
  document.querySelectorAll('#dots i').forEach((d, i) => d.classList.toggle('on', i === cur));
  $('#bar').style.width = ((cur + 1) / sections.length * 100) + '%';
  const s = sections[cur]; $('#label').textContent = `${cur + 1}/${sections.length} · ${s.dataset.title} · ${s.dataset.time}`;
  $('#stage').scrollTop = 0;
  if (s.id === 's-cover') inits['s-cover']?.();
  closeOpenCard?.();
  if (s.id === 's-cards') requestAnimationFrame(sizeOrbit);
  window.__duck?.(s.id === 's-video'); if (s.id !== 's-video') window.__vidStop?.();
  if (skyCtl) { if (s.id === 's-sky') skyCtl.resume(); else skyCtl.stop(); }
}
function initNav() {
  sections.forEach((s, i) => { const d = h('i'); d.title = s.dataset.title; d.onclick = () => show(i); $('#dots').append(d); });
  $('#prev').onclick = () => show(cur - 1);
  $('#next').onclick = e => { show(cur + 1); confettiFrom(e.currentTarget, 14); };
  addEventListener('keydown', e => {
    if (e.target.closest?.('textarea, input, .orbit-container')) return;
    if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1);
  });
}
// Si los niños se quedan quietos 6 s, la próxima cosa por tocar "se menea" para llamar su atención
function initNudge() {
  let t; const wake = () => { document.querySelectorAll('.nudge').forEach(x => x.classList.remove('nudge')); clearTimeout(t); t = setTimeout(() => {
    const s = sections[cur];
    const el = s.querySelector('.meaning:not(.unblur), .finish:not([hidden]), .orbit-item:not(.done) .orbit-item-inner, .tpart:not(.done), .scrollHint, .opt:not(.sel), button.week:not(.lit)') || $('#next');
    el.classList.add('nudge'); }, 6000); };
  ['pointermove', 'pointerdown', 'keydown'].forEach(ev => addEventListener(ev, wake, { passive: true })); wake();
}
function initTimer() {
  let sec = 0, run = false; const t = $('#timer'), go = $('#tStart');
  const fmt = () => { t.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); t.classList.toggle('late', sec > 1800); };
  let warned = false;
  setInterval(() => { if (run) { sec++; fmt(); if (sec >= 1500 && !warned) { warned = true; timeWarning(); } } }, 1000);
  go.onclick = () => { run = !run; go.textContent = run ? '⏸' : '▶'; };
  $('#tReset').onclick = () => { if (confirm('¿Reiniciar el cronómetro?')) { sec = 0; run = false; go.textContent = '▶'; warned = false; fmt(); } };
}
/* Aviso a los 25 minutos: la pantalla parpadea dos veces (suave y lento; con 🐢 solo sale el mensaje) */
function timeWarning() {
  const f = document.createElement('div'); f.className = 'timeFlash' + (calm() ? ' still' : ''); f.setAttribute('role', 'alert');
  f.innerHTML = '<span>⏰ ¡Van 25 minutos!</span>';
  document.body.append(f); setTimeout(() => f.remove(), calm() ? 4000 : 2600);
}
function initControls() {
  new ResizeObserver(() => requestAnimationFrame(sizeOrbit)).observe($('#orbitWrap'));
  $('#btnSound').onclick = e => { setMuted(!isMuted()); e.currentTarget.textContent = isMuted() ? '🔇' : '🔊'; };
  $('#btnMotion').onclick = () => document.body.classList.toggle('calm');
}
boot();
