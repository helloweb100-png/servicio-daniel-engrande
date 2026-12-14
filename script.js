/* ==========================================================
   Servicio Daniel Engrande · «Caudal & Corriente»
   Vanilla JS. anime.js 3.2.2 (CDN) es solo una mejora opcional.
   ========================================================== */
(function () {
  'use strict';

  /* Número de WhatsApp: única fuente (formato 52 + 10 dígitos). Vacío = se oculta todo lo de WhatsApp. */
  const WA_NUMERO = "527226817375";

  window.__ok = true;
  const html = document.documentElement;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const mqDesk = window.matchMedia('(min-width: 900px)');
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const easeBack = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  let vh = window.innerHeight;

  /* ---------------- WhatsApp ---------------- */
  const waUrl = (msg) => 'https://wa.me/' + WA_NUMERO + '?text=' + encodeURIComponent(msg);
  function setupWA() {
    const els = $$('[data-wa]');
    if (!WA_NUMERO) {
      els.forEach((el) => { el.classList.add('is-hidden'); el.setAttribute('hidden', ''); });
      const send = $('#f-send'); if (send) send.classList.add('is-hidden');
      const note = $('.f-note'); if (note) note.classList.add('is-hidden');
      return;
    }
    els.forEach((el) => {
      el.href = waUrl(el.dataset.wa);
      el.target = '_blank';
      el.rel = 'noopener';
    });
  }

  /* ---------------- Utilidad: dividir titulares en palabras ---------------- */
  function splitWords() {
    $$('[data-split]').forEach((el) => {
      const text = el.textContent.trim();
      el.setAttribute('aria-label', text);
      el.textContent = '';
      let i = 0;
      text.split(/(\s+)/).forEach((part) => {
        if (/^\s+$/.test(part) || part === '') { el.appendChild(document.createTextNode(' ')); return; }
        const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
        w.appendChild(s); el.appendChild(w);
      });
    });
  }

  /* ---------------- Revelado (IO + respaldo por geometría) ---------------- */
  const pending = new Set();
  function show(el) { el.classList.add('is-in'); pending.delete(el); }
  function geoReveal() {
    vh = window.innerHeight;
    pending.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.top < vh * 0.94 && r.bottom > 0) show(el);
    });
  }
  function setupReveal() {
    const items = $$('[data-reveal],[data-split]');
    items.forEach((el) => pending.add(el));
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      items.forEach((el) => io.observe(el));
    }
    setTimeout(geoReveal, 2000);
    setTimeout(geoReveal, 3500);
    geoReveal();
  }

  /* Ayudante: ejecuta fn una vez cuando el elemento entra en pantalla */
  function onceVisible(el, fn) {
    if (!el) return;
    let done = false;
    const go = () => { if (done) return; done = true; fn(); };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); go(); } }, { threshold: 0.35 });
      io.observe(el);
    }
    onceVisible.list.push({ el, go, isDone: () => done });
  }
  onceVisible.list = [];
  function geoOnce() {
    onceVisible.list.forEach((o) => {
      if (o.isDone()) return;
      const r = o.el.getBoundingClientRect();
      if (r.top < vh * 0.78 && r.bottom > vh * 0.15) o.go();
    });
  }

  /* ---------------- Cargador: manómetro ---------------- */
  function setupLoader() {
    const loader = $('#loader');
    if (!loader) { html.classList.add('is-ready'); return; }
    const ring = $('#l-ring'), water = $('#l-water'), needle = $('#l-needle'), pct = $('#l-pct'), bolt = $('#l-bolt'), iris = $('.loader__iris');
    const DUR = reduce ? 300 : 1400;
    const t0 = performance.now();
    let finished = false;
    function finish() {
      if (finished) return; finished = true;
      html.classList.add('is-ready');
      loader.classList.add('is-opening');
      const s = performance.now(), D = reduce ? 1 : 520;
      (function open(now) {
        const k = clamp((now - s) / D, 0, 1);
        iris.style.setProperty('--hole', (ease(k) * 80).toFixed(1) + '%');
        if (k < 1) requestAnimationFrame(open);
        else { loader.classList.add('is-done'); setTimeout(() => loader.remove(), 700); }
      })(s);
    }
    function tick(now) {
      if (finished) return;
      const k = clamp((now - t0) / DUR, 0, 1), e = ease(k);
      const v = Math.round(e * 100);
      ring.style.strokeDashoffset = String(100 - v);
      water.style.transform = 'translateY(' + (170 - 150 * e).toFixed(1) + 'px)';
      needle.style.transform = 'rotate(' + (-120 + 240 * e).toFixed(1) + 'deg)';
      pct.textContent = v;
      if (k < 1) requestAnimationFrame(tick);
      else { bolt.classList.add('on'); setTimeout(finish, reduce ? 0 : 160); }
    }
    requestAnimationFrame(tick);
    setTimeout(finish, 2100); // respaldo: nunca pasa de ~2.1 s
  }

  /* ---------------- Motor de scroll con lerp ---------------- */
  const sc = $$('[data-scroll]').map((el) => ({ el, pin: el.dataset.scroll === 'pin', cur: null, tgt: 0 }));
  const hooks = [];
  let lastY = -1, pgCur = 0, vel = 0;
  function targetFor(s) {
    const r = s.el.getBoundingClientRect();
    if (s.pin) { const span = r.height - vh; return span > 1 ? clamp(-r.top / span, 0, 1) : 0; }
    return clamp((vh - r.top) / (vh + r.height), 0, 1);
  }
  function engine(now) {
    const y = window.scrollY;
    const moved = y !== lastY;
    vel = y - (lastY < 0 ? y : lastY);
    lastY = y;
    let busy = moved;
    if (moved || pgCur !== -1) {
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      const pgT = clamp(y / max, 0, 1);
      pgCur = reduce ? pgT : pgCur + (pgT - pgCur) * 0.12;
      if (Math.abs(pgT - pgCur) < 0.0005) pgCur = pgT; else busy = true;
      html.style.setProperty('--pg', pgCur.toFixed(4));
    }
    sc.forEach((s) => {
      if (!busy && s.cur !== null && Math.abs(s.tgt - s.cur) < 0.0005) return;
      s.tgt = targetFor(s);
      if (s.cur === null || reduce) s.cur = s.tgt;
      else { s.cur += (s.tgt - s.cur) * 0.085; if (Math.abs(s.tgt - s.cur) < 0.0005) s.cur = s.tgt; }
      s.el.style.setProperty('--p', s.cur.toFixed(4));
    });
    for (let i = 0; i < hooks.length; i++) hooks[i](now, y, vel);
    requestAnimationFrame(engine);
  }
  const getS = (el) => sc.find((s) => s.el === el);

  /* rAF para scroll/resize (reveal y demás respaldos) */
  let ticking = false;
  function onScrollResize() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; vh = window.innerHeight; geoReveal(); geoOnce(); rowsCheck(); });
  }

  /* ---------------- Encabezado, menú, sección activa ---------------- */
  function setupHeader() {
    const hdr = $('.hdr'), burger = $('.burger'), menu = $('#menu');
    const links = $$('.nav a');
    const ids = links.map((a) => a.getAttribute('href').slice(1));
    const secs = ids.map((id) => document.getElementById(id));
    hooks.push((now, y) => {
      hdr.classList.toggle('is-scrolled', y > 10);
    });
    let actTick = 0;
    hooks.push(() => {
      if (++actTick % 8) return;
      let cur = -1;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= vh * 0.4) cur = i; });
      links.forEach((a, i) => a.classList.toggle('is-active', i === cur));
    });
    function setMenu(open) {
      menu.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!open));
      document.body.style.overflow = open ? 'hidden' : '';
    }
    burger.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) setMenu(false); });
  }

  /* ---------------- Cursor y botones magnéticos ---------------- */
  function setupCursor() {
    if (!finePointer) return;
    const cur = $('.cur'), dot = $('.cur__dot'), ring = $('.cur__ring');
    let x = 0, y = 0, rx = 0, ry = 0;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; cur.classList.add('on');
      cur.classList.toggle('big', !!e.target.closest('a,button,summary,.cmp,.phone,input,select,textarea'));
    }, { passive: true });
    document.addEventListener('mouseleave', () => cur.classList.remove('on'));
    hooks.push(() => {
      rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    });
    $$('[data-magnet]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * 16).toFixed(1) + 'px');
        b.style.setProperty('--my', (((e.clientY - r.top) / r.height - 0.5) * 16).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* ---------------- Hilo conductor ---------------- */
  function setupRail() {
    const rail = $('.rail'); if (!rail) return;
    let last = -1;
    hooks.push(() => {
      const k = Math.floor(pgCur * 12) % 2;
      if (k !== last) { last = k; rail.classList.toggle('is-bolt', k === 1); }
    });
  }

  /* ---------------- Hero: canvas de agua y electricidad ---------------- */
  function setupHero() {
    const cv = $('#hero-fx'); if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    let W = 0, H = 0, dpr = 1, running = true, last = performance.now();
    const small = window.innerWidth < 700;
    const drops = [], ripples = [];
    let arc = null, nextArc = performance.now() + 1800;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduce) draw(performance.now(), 0);
    }
    const nD = small ? 14 : 30;
    for (let i = 0; i < nD; i++) drops.push({ x: Math.random(), y: Math.random(), v: 0.04 + Math.random() * 0.06, r: 1.6 + Math.random() * 2.6 });
    const waves = [
      { a: 9, f: 0.012, s: 0.0009, c: 'rgba(56,182,255,.20)', o: 0 },
      { a: 12, f: 0.008, s: -0.0007, c: 'rgba(27,79,216,.20)', o: 7 },
      { a: 8, f: 0.016, s: 0.0012, c: 'rgba(27,79,216,.28)', o: 14 }
    ];
    function makeArc(now) {
      const ax = W * (0.55 + Math.random() * 0.4), ay = H * (0.08 + Math.random() * 0.45);
      let bx, by, guard = 0;
      do { bx = W * (0.5 + Math.random() * 0.48); by = H * (0.1 + Math.random() * 0.6); guard++; } while (Math.hypot(bx - ax, by - ay) < W * 0.14 && guard < 20);
      const n = 10 + Math.floor(Math.random() * 5);
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const t = k / n, off = k === 0 || k === n ? 0 : (Math.random() - 0.5) * 44;
        pts.push([ax + dx * t + nx * off, ay + dy * t + ny * off]);
      }
      arc = { pts, t0: now };
    }
    function draw(now, dt) {
      ctx.clearRect(0, 0, W, H);
      const waterY = H * 0.86;
      // arco eléctrico + destello
      if (arc) {
        const a = 1 - (now - arc.t0) / 350;
        if (a <= 0) arc = null;
        else {
          ctx.fillStyle = 'rgba(255,203,69,' + (0.1 * a).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
          ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.shadowColor = '#FFB61E'; ctx.shadowBlur = 18; ctx.strokeStyle = '#FFB61E'; ctx.lineWidth = 3.2;
          ctx.beginPath(); arc.pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
          ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
        }
      }
      // gotas
      ctx.save(); ctx.shadowColor = 'rgba(56,182,255,.9)'; ctx.shadowBlur = 8;
      drops.forEach((d) => {
        d.y += d.v * dt / 16 * 0.03 * (reduce ? 0 : 1);
        const px = d.x * W, py = d.y * H;
        if (py >= waterY - 4) {
          if (ripples.length < 24 && !reduce) ripples.push({ x: px, y: waterY + 6, t: now });
          d.y = -0.05 - Math.random() * 0.2; d.x = Math.random();
        }
        ctx.fillStyle = 'rgba(56,182,255,.6)';
        ctx.beginPath(); ctx.arc(px, py, d.r, 0, 6.2832); ctx.fill();
        ctx.beginPath(); ctx.moveTo(px - d.r * 0.8, py - d.r * 0.4); ctx.lineTo(px, py - d.r * 3.2); ctx.lineTo(px + d.r * 0.8, py - d.r * 0.4); ctx.fill();
      });
      ctx.restore();
      // ondas (anillos)
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i], k = (now - r.t) / 1400;
        if (k >= 1) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = 'rgba(56,182,255,' + (0.55 * (1 - k)).toFixed(3) + ')'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(r.x, r.y, 6 + k * 46, 2 + k * 12, 0, 0, 6.2832); ctx.stroke();
      }
      // olas
      waves.forEach((w, wi) => {
        ctx.fillStyle = w.c; ctx.beginPath(); ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) ctx.lineTo(x, waterY + w.o + Math.sin(x * w.f + now * w.s * (wi % 2 ? -1 : 1) + wi * 2) * w.a);
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      });
    }
    function loop(now) {
      if (!running) return;
      const dt = Math.min(48, now - last); last = now;
      if (!arc && now > nextArc) { makeArc(now); nextArc = now + 2200 + Math.random() * 2300; }
      draw(now, dt);
      requestAnimationFrame(loop);
    }
    resize();
    window.addEventListener('resize', resize);
    if (reduce) return;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => {
        const vis = es[0].isIntersecting;
        if (vis && !running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
        else if (!vis) running = false;
      }).observe($('.hero'));
    }
    requestAnimationFrame(loop);
    // inclinación con el puntero
    if (finePointer) {
      const tilt = $('.inst__tilt');
      $('.hero').addEventListener('pointermove', (e) => {
        const px = e.clientX / window.innerWidth - 0.5, py = e.clientY / vh - 0.5;
        tilt.style.setProperty('--ry', (px * 16).toFixed(2) + 'deg');
        tilt.style.setProperty('--rx', (-py * 12).toFixed(2) + 'deg');
      });
    }
  }

  /* ---------------- Marquee reactivo al scroll ---------------- */
  function setupMarquee() {
    const marq = $('.marq'); if (!marq) return;
    const rows = $$('.marq__row', marq).map((row) => ({
      track: $('.marq__track', row), seq: $('.seq', row), dir: +row.dataset.dir || -1, x: 0, w: 0
    }));
    if (reduce) return;
    let skew = 0, hover = false;
    const measure = () => rows.forEach((r) => { r.w = r.seq.offsetWidth; if (r.dir === 1 && r.x === 0) r.x = -r.w; });
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    marq.classList.add('is-js');
    marq.addEventListener('mouseenter', () => { hover = true; });
    marq.addEventListener('mouseleave', () => { hover = false; });
    let lastT = performance.now(), sv = 0;
    hooks.push((now, y, v) => {
      const dt = Math.min(64, now - lastT); lastT = now;
      sv += (v - sv) * 0.12;
      const boost = Math.abs(sv) * 0.9;
      skew += (clamp(sv * 0.3, -3, 3) - skew) * 0.15;
      marq.style.setProperty('--skew', skew.toFixed(2) + 'deg');
      rows.forEach((r) => {
        if (!r.w) return;
        const base = hover ? 0 : (r.w / 40000) * dt;
        r.x += r.dir * (base + (hover ? 0 : boost));
        if (r.dir === -1 && r.x <= -r.w) r.x += r.w;
        if (r.dir === 1 && r.x >= 0) r.x -= r.w;
        r.track.style.transform = 'translate3d(' + r.x.toFixed(1) + 'px,0,0)';
      });
    });
  }

  /* ---------------- S3: reloj y contadores ---------------- */
  function setupClock() {
    const g = $('#clock-ticks');
    if (g) {
      const NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 24; i++) {
        const a = (i * 15 * Math.PI) / 180, major = i % 6 === 0;
        const r1 = 134, r2 = major ? 112 : 123;
        const l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', (160 + Math.sin(a) * r1).toFixed(1)); l.setAttribute('y1', (160 - Math.cos(a) * r1).toFixed(1));
        l.setAttribute('x2', (160 + Math.sin(a) * r2).toFixed(1)); l.setAttribute('y2', (160 - Math.cos(a) * r2).toFixed(1));
        l.setAttribute('stroke', major ? '#1B4FD8' : '#9fb4de'); l.setAttribute('stroke-width', major ? 4 : 2.5); l.setAttribute('stroke-linecap', 'round');
        g.appendChild(l);
      }
    }
    const hand = $('.clock__hand'), s = getS($('.always'));
    if (hand) hooks.push((now) => {
      const deg = ((now / 60000) * 360 + (s ? s.cur * 360 : 0)) % 360;
      hand.style.setProperty('--ca', deg.toFixed(2) + 'deg');
    });
    const box = $('.counters');
    onceVisible(box, () => {
      $$('[data-count]', box).forEach((n) => {
        const to = +n.dataset.count;
        if (reduce) { n.textContent = to; return; }
        n.textContent = '0';
        if (window.anime) {
          const o = { v: 0 };
          window.anime({ targets: o, v: to, round: 1, duration: 1800, easing: 'easeOutExpo', update: () => { n.textContent = o.v; }, complete: () => { n.textContent = to; } });
        } else {
          const t0 = performance.now();
          (function f(now) { const k = clamp((now - t0) / 1800, 0, 1); n.textContent = Math.round(to * ease(k)); if (k < 1) requestAnimationFrame(f); })(t0);
        }
      });
    });
  }

  /* ---------------- S4: tablero de breakers ---------------- */
  const TAB = [
    ['Lámparas', 'Instalamos lámparas LED, incandescentes y ahorradoras donde las necesitas, bien fijas y bien conectadas.'],
    ['Ventiladores', 'Instalación de todo tipo de ventiladores. Firmes, conectados y listos para el calor.'],
    ['Fotoceldas', 'Instalamos fotoceldas para que tu iluminación se encienda sola al caer la noche.'],
    ['Instalaciones', 'Instalaciones eléctricas completas para tu casa o negocio, con garantía de 90 días.'],
    ['Cortocircuitos', '¿Se botó la luz? Reparamos cualquier cortocircuito.'],
    ['Otros trabajos', '¿No ves tu caso? Cuéntanos qué necesitas y lo revisamos.']
  ];
  let rows = [];
  function rowsCheck() {
    rows.forEach((r) => { if (!r.classList.contains('is-on') && r.getBoundingClientRect().top < vh * 0.62) r.classList.add('is-on'); });
  }
  function setupTablero() {
    const tab = $('.tablero'); if (!tab) return;
    rows = $$('.tab-row', tab);
    const brks = $$('.brk', tab), spark = $('.spark', tab), bulb = $('.bulb', tab);
    const nEl = $('#scr-n'), tEl = $('#scr-t'), pEl = $('#scr-p');
    const s = getS(tab);
    let lastN = -1, typeTok = 0;
    function typeText(text) {
      const tok = ++typeTok;
      if (reduce) { pEl.textContent = text; return; }
      pEl.textContent = '';
      let i = 0;
      (function step() {
        if (tok !== typeTok) return;
        i += 2; pEl.textContent = text.slice(0, i);
        if (i < text.length) setTimeout(step, 16);
        else pEl.textContent = text;
      })();
    }
    function showItem(i) {
      tEl.textContent = TAB[i][0]; typeText(TAB[i][1]);
    }
    function sparkAt(i) {
      if (!spark || reduce) return;
      const pr = $('.panel', tab).getBoundingClientRect(), br = brks[i].getBoundingClientRect();
      spark.style.setProperty('--sx', (br.left - pr.left + br.width / 2) + 'px');
      spark.style.setProperty('--sy', (br.top - pr.top + 30) + 'px');
      spark.classList.remove('go'); void spark.offsetWidth; spark.classList.add('go');
      bulb.classList.remove('flick'); void bulb.offsetWidth; bulb.classList.add('flick');
    }
    function apply(n, from) {
      brks.forEach((b, i) => { const on = i < n; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
      tab.style.setProperty('--lit', (n / 6).toFixed(3));
      tab.classList.toggle('is-live', n === 6);
      nEl.textContent = 'LECTURA · ' + n + ' / 6 CIRCUITOS ENCENDIDOS';
      if (n === 0) { tEl.textContent = 'Enciende el primer interruptor'; pEl.textContent = 'Desliza con calma: cada tramo del scroll enciende un servicio. También puedes tocar cualquier interruptor.'; typeTok++; }
      else { showItem(n - 1); if (n > from) sparkAt(n - 1); }
    }
    hooks.push(() => {
      if (!mqDesk.matches || !s) return;
      const n = clamp(Math.floor((s.cur - 0.04) / 0.14), 0, 6);
      if (n !== lastN) { const from = lastN < 0 ? 0 : lastN; lastN = n; apply(n, from); }
    });
    brks.forEach((b, i) => b.addEventListener('click', () => {
      const wasOn = b.classList.contains('is-on');
      b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true');
      showItem(i); if (!wasOn) sparkAt(i);
      const lit = brks.filter((x) => x.classList.contains('is-on')).length;
      tab.style.setProperty('--lit', (lit / 6).toFixed(3));
      nEl.textContent = 'LECTURA · ' + lit + ' / 6 CIRCUITOS ENCENDIDOS';
      tab.classList.toggle('is-live', lit === 6);
    }));
  }

  /* ---------------- S5: comparador antes / después ---------------- */
  function setupCompare() {
    const cmp = $('#cmp'), range = $('#cmp-range'); if (!cmp || !range) return;
    let user = false, dragging = false;
    const set = (pct) => { pct = clamp(pct, 0, 100); cmp.style.setProperty('--x', pct + '%'); range.value = Math.round(pct); };
    const fromEvent = (e) => { const r = cmp.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    cmp.addEventListener('pointerdown', (e) => { dragging = true; user = true; cmp.setPointerCapture(e.pointerId); fromEvent(e); });
    cmp.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
    const end = () => { dragging = false; };
    cmp.addEventListener('pointerup', end); cmp.addEventListener('pointercancel', end);
    range.addEventListener('input', () => { user = true; set(+range.value); });
    set(50);
    if (reduce) return;
    onceVisible(cmp, () => {
      const t0 = performance.now(), D = 2600;
      (function f(now) {
        if (user) return;
        const k = clamp((now - t0) / D, 0, 1);
        let v;
        if (k < 0.45) v = 12 + (88 - 12) * ease(k / 0.45); else v = 88 + (50 - 88) * ease((k - 0.45) / 0.55);
        if (k === 0) v = 12;
        set(v);
        if (k < 1) requestAnimationFrame(f);
      })(t0);
    });
  }

  /* ---------------- S6: tubería que se llena ---------------- */
  function setupPipe() {
    const net = $('#net'); if (!net) return;
    const nodes = $$('.node', net);
    let fill = 0;
    hooks.push(() => {
      const r = net.getBoundingClientRect();
      let t = clamp((vh * 0.66 - r.top) / r.height, 0, 1);
      if (r.bottom < vh * 0.5) t = 1;
      if (reduce) fill = 1; else fill += (t - fill) * 0.1;
      if (Math.abs(t - fill) < 0.001) fill = t;
      net.style.setProperty('--fill', fill.toFixed(4));
      nodes.forEach((n) => {
        const nr = n.getBoundingClientRect();
        const c = (nr.top + nr.height / 2 - r.top) / r.height;
        n.classList.toggle('is-open', reduce || c <= fill + 0.005);
      });
    });
  }

  /* ---------------- S7: bento (spotlight + inclinación) ---------------- */
  function setupBento() {
    if (!finePointer) return;
    $$('.bcard').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        c.style.setProperty('--ry', ((px - 0.5) * 12).toFixed(2) + 'deg'); c.style.setProperty('--rx', ((0.5 - py) * 12).toFixed(2) + 'deg');
      });
      c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ---------------- S8: videos ---------------- */
  function setupVideos() {
    const vids = $$('video.vid');
    function sync(v) {
      const b = v.parentElement.querySelector('.vctl');
      if (b) { b.classList.toggle('is-paused', v.paused); b.setAttribute('aria-label', v.paused ? 'Reproducir video' : 'Pausar video'); }
    }
    vids.forEach((v) => {
      v.muted = true; v.setAttribute('playsinline', '');
      // reintento si la petición se abortó (evita falsos "recurso roto")
      v.addEventListener('error', () => { if (!v.dataset.retry) { v.dataset.retry = '1'; setTimeout(() => v.load(), 600); } });
      v.addEventListener('loadedmetadata', () => { if (v.videoHeight > v.videoWidth) v.classList.add('is-portrait'); });
      if (v.readyState >= 1 && v.videoHeight > v.videoWidth) v.classList.add('is-portrait');
      v.addEventListener('play', () => sync(v)); v.addEventListener('pause', () => sync(v));
      const b = v.parentElement.querySelector('.vctl');
      if (b) b.addEventListener('click', () => { if (v.paused) { v.play().catch(() => {}); v.dataset.manual = ''; } else { v.pause(); v.dataset.manual = '1'; } });
      sync(v);
    });
    if (reduce || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        const v = e.target;
        if (e.isIntersecting) { if (!v.dataset.manual) { const p = v.play(); if (p && p.catch) p.catch(() => sync(v)); } }
        else v.pause();
      });
    }, { threshold: 0.5 });
    vids.forEach((v) => { if (!v.classList.contains('vid--main')) io.observe(v); });
    // el video grande: el observado es el escenario sticky (nunca recortado)
    const main = $('.vid--main');
    if (main) {
      const io2 = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting) { if (!main.dataset.manual) { const p = main.play(); if (p && p.catch) p.catch(() => sync(main)); } }
          else main.pause();
        });
      }, { threshold: 0.3 });
      io2.observe($('.expand__stage'));
    }
  }

  /* ---------------- S9: manómetro de garantía ---------------- */
  function setupGauge() {
    const svg = $('#gauge'); if (!svg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const ticks = $('#g-ticks'), needle = $('#g-needle'), arc = $('#g-arc'), num = $('#g-num');
    const ang = (v) => -120 + (v / 90) * 240;
    for (let v = 0; v <= 90; v += 10) {
      const a = (ang(v) * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a);
      const l = document.createElementNS(NS, 'line');
      l.setAttribute('class', 'gtick');
      l.setAttribute('x1', (200 + s * 124).toFixed(1)); l.setAttribute('y1', (200 - c * 124).toFixed(1));
      l.setAttribute('x2', (200 + s * 136).toFixed(1)); l.setAttribute('y2', (200 - c * 136).toFixed(1));
      ticks.appendChild(l);
      const t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'gtxt'); t.setAttribute('x', (200 + s * 108).toFixed(1)); t.setAttribute('y', (200 - c * 108 + 4).toFixed(1));
      t.textContent = v; ticks.appendChild(t);
    }
    let settled = reduce;
    const paint = (v, a) => {
      needle.style.transform = 'rotate(' + a.toFixed(2) + 'deg)';
      arc.style.strokeDashoffset = String(100 - (100 * v) / 90);
      num.textContent = Math.round(v);
    };
    if (reduce) { paint(90, ang(90)); return; }
    let visible = false;
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; }).observe(svg);
    onceVisible(svg, () => {
      const t0 = performance.now(), D = 1900;
      (function f(now) {
        const k = clamp((now - t0) / D, 0, 1);
        const v = 90 * ease(k), a = -120 + 240 * easeBack(k) * (v / 90 || 0) / (ease(k) || 1);
        paint(v, -120 + (ang(90) + 120) * easeBack(k));
        if (k < 1) requestAnimationFrame(f); else settled = true;
      })(t0);
    });
    hooks.push((now) => {
      if (settled && visible) needle.style.transform = 'rotate(' + (ang(90) + Math.sin(now / 160) * 0.8).toFixed(2) + 'deg)';
    });
    paint(0, -120);
    // si por algún motivo nunca se activa, el respaldo de geometría lo hará (ver geoOnce)
  }

  /* ---------------- S10: teléfono y folleto en grande (FLIP) ---------------- */
  function setupPhone() {
    const phone = $('#phone'), dlg = $('#dlg'); if (!phone || !dlg || !dlg.showModal) return;
    const img = $('img', dlg), x = $('.dlg__x', dlg), scr = $('.phone__scr', phone);
    phone.addEventListener('click', () => {
      const first = scr.getBoundingClientRect();
      dlg.showModal();
      if (reduce) return;
      const last = img.getBoundingClientRect();
      if (last.width < 10 || !img.animate) return;
      const dx = first.left + first.width / 2 - (last.left + last.width / 2), dy = first.top + first.height / 2 - (last.top + last.height / 2);
      img.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + first.width / last.width + ',' + first.height / last.height + ')', borderRadius: '30px' },
        { transform: 'none', borderRadius: '20px' }
      ], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    x.addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  }

  /* ---------------- S11: radar ---------------- */
  function setupRadar() {
    $$('.radar .pin').forEach((p) => {
      const a = parseFloat(p.style.getPropertyValue('--a')), r = parseFloat(p.style.getPropertyValue('--r'));
      const rad = (a * Math.PI) / 180;
      p.style.left = (50 + r * 0.62 * Math.sin(rad)).toFixed(2) + '%';
      p.style.top = (50 - r * 0.62 * Math.cos(rad)).toFixed(2) + '%';
      if (a > 180) { const em = $('em', p); if (em) { em.style.left = 'auto'; em.style.right = '10px'; } }
    });
  }

  /* ---------------- S12: acordeón animado ---------------- */
  function setupFaq() {
    $$('.acc details').forEach((d) => {
      const s = $('summary', d), c = $('.acc__a', d);
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (reduce || !c.animate) { d.open = !d.open; return; }
        if (d.dataset.busy) return;
        d.dataset.busy = '1';
        if (!d.open) {
          d.open = true;
          const h = c.scrollHeight;
          const a = c.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
          a.onfinish = () => { delete d.dataset.busy; };
        } else {
          const h = c.offsetHeight;
          const a = c.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' });
          a.onfinish = () => { d.open = false; delete d.dataset.busy; };
        }
      });
    });
  }

  /* ---------------- S13: formulario → WhatsApp ---------------- */
  function setupForm() {
    const form = $('#form'); if (!form) return;
    const fields = [
      { id: 'f-n', err: 'e-n', msg: 'Dinos cómo te llamas.' },
      { id: 'f-s', err: 'e-s', msg: 'Elige qué necesitas.' },
      { id: 'f-z', err: 'e-z', msg: 'Elige tu zona.' }
    ];
    function check(f) {
      const el = document.getElementById(f.id), err = document.getElementById(f.err), ok = el.value.trim() !== '';
      el.setAttribute('aria-invalid', String(!ok)); el.setAttribute('aria-describedby', f.err);
      el.parentElement.classList.toggle('has-err', !ok);
      err.textContent = ok ? '' : f.msg;
      return ok;
    }
    fields.forEach((f) => document.getElementById(f.id).addEventListener('input', () => check(f)));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const oks = fields.map(check);
      if (oks.includes(false)) { const bad = fields.find((f, i) => !oks[i]); document.getElementById(bad.id).focus(); return; }
      if (!WA_NUMERO) return;
      const n = $('#f-n').value.trim(), s = $('#f-s').value, z = $('#f-z').value, d = $('#f-d').value.trim(), u = $('#f-u').checked;
      const msg = ('Hola, soy ' + n + '. Necesito ' + s + ' en ' + z + '. ' + d + ' ' + (u ? 'Es una urgencia.' : '')).replace(/\s+/g, ' ').trim();
      const w = window.open(waUrl(msg), '_blank', 'noopener');
      if (!w) window.location.href = waUrl(msg);
    });
  }

  /* ---------------- WhatsApp flotante: globo ---------------- */
  function setupBubble() {
    const b = $('.wa-bubble'); if (!b || !WA_NUMERO) return;
    setTimeout(() => { b.classList.add('show'); setTimeout(() => b.classList.remove('show'), 7000); }, 4000);
  }
  function hideFloatIfNoWA() { if (!WA_NUMERO) { const f = $('.wa-float'); if (f) f.classList.add('is-hidden'); } }

  /* ---------------- Arranque ---------------- */
  function init() {
    splitWords();
    setupWA();
    hideFloatIfNoWA();
    setupLoader();
    setupReveal();
    setupHeader();
    setupCursor();
    setupRail();
    setupHero();
    setupMarquee();
    setupClock();
    setupTablero();
    setupCompare();
    setupPipe();
    setupBento();
    setupVideos();
    setupGauge();
    setupPhone();
    setupRadar();
    setupFaq();
    setupForm();
    setupBubble();
    window.addEventListener('scroll', onScrollResize, { passive: true });
    window.addEventListener('resize', onScrollResize);
    window.addEventListener('load', () => { geoReveal(); geoOnce(); rowsCheck(); });
    setTimeout(() => { geoReveal(); geoOnce(); rowsCheck(); }, 2000);
    rowsCheck();
    requestAnimationFrame(engine);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
