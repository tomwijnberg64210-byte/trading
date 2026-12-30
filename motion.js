// The moving parts: the coin when the app opens, the gold waves behind the month's total,
// the days as 3D bars and the card of the month's best day.
// Decoration only. Nothing here reads or writes the journal. It stands still when the phone asks for less motion,
// and stops when it is off screen, when the app is in the background or when a form is open.
window.motion = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), GAP = 1000 / 30, items = [];
  let raf = 0, before = 0;
  function fit(c) {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    return {x, w, h};
  }

  // ---- the coin
  function coin(c, a) {
    const {x, w, h} = fit(c), R = 60, T = 7, cos = Math.cos(a), sin = Math.sin(a), s = cos < 0 ? -1 : 1, cx = w / 2, cy = h / 2, rx = Math.max(R * Math.abs(cos), .6);
    const oval = (ox, r, ry, fill) => { x.beginPath(); x.ellipse(ox, cy, r, ry, 0, 0, 7); x.fillStyle = fill; x.fill() };
    for (let i = -T; i <= T; i++) oval(cx + s * i * sin, rx, R, i % 2 ? '#8a6a3a' : '#b08d50');
    const fx = cx + s * T * sin, shine = Math.min(.9, Math.max(.1, .5 + sin * s * .6)), g = x.createLinearGradient(fx - rx, cy - R, fx + rx, cy + R);
    g.addColorStop(0, '#c9a961'); g.addColorStop(shine, '#fbf0cb'); g.addColorStop(1, '#a88546');
    oval(fx, rx, R, g);
    x.save(); x.translate(fx, cy); x.scale(Math.max(Math.abs(cos), .01), 1);
    x.beginPath(); x.arc(0, 0, R - 8, 0, 7); x.strokeStyle = '#8a6a3a'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#4d3a1f';
    for (const [px, top, tall] of [[-20, 0, 20], [0, -10, 22], [20, -24, 26]]) { x.fillRect(px - 6, top, 12, tall); x.fillRect(px - 1, top - 8, 2, tall + 16) }
    x.restore();
  }
  function intro() {
    let seen = calm.matches; try { seen ||= sessionStorage.getItem('coin'); sessionStorage.setItem('coin', '1') } catch {}
    if (seen) return;
    const box = document.createElement('div'), c = document.createElement('canvas'), from = performance.now(), LONG = 1100;
    box.id = 'intro'; box.setAttribute('aria-hidden', 'true'); box.append(c); document.body.append(box);
    let over = false;
    const end = () => { if (over) return; over = true; box.classList.add('out'); setTimeout(() => box.remove(), 260) };
    box.addEventListener('pointerdown', end); setTimeout(end, LONG); // by the clock, so it can never stay in the way
    const turn = now => { const k = Math.min(1, Math.max(0, (now - from) / LONG)); coin(c, (1 - (1 - k) ** 3) * Math.PI * 4); if (box.isConnected && k < 1) requestAnimationFrame(turn) };
    coin(c, 0); requestAnimationFrame(turn);
  }

  // ---- the waves
  function waves({c}, t) {
    const {x, w, h} = fit(c), ROWS = 16;
    x.fillStyle = '#dec481';
    for (let r = 0; r < ROWS; r++) {
      const z = 1 + (ROWS - 1 - r) * .2, step = 22 / z, n = Math.ceil(w / 2 / step), dot = 1.7 / z + .4;
      x.globalAlpha = Math.min(1, 1.2 / z); x.beginPath();
      for (let q = -n; q <= n; q++) {
        const px = w / 2 + q * step, py = h * .22 + (h * .62 + Math.sin(q * .35 + t * .7) * 9 + Math.cos(r * .5 + t * .55) * 9) / z;
        x.moveTo(px + dot, py); x.arc(px, py, dot, 0, 7);
      }
      x.fill();
    }
    x.globalAlpha = 1;
  }

  // ---- the days: five weeks deep, Monday to Friday across. Gains rise from the floor, losses hang under it.
  const UP = ['#5ccaa6', '#2fae8a', '#1f7a5e'], DOWN = ['#f58d85', '#d05f55', '#93382f'], ZERO = ['#a49c8d', '#7c7568', '#5d574d'];
  const inside = (P, X, Y) => { let yes = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > Y !== P[j][1] > Y && X < (P[j][0] - P[i][0]) * (Y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) yes = !yes; return yes };
  function bars(it) {
    const {x, w, h} = fit(it.c), {days} = it, co = Math.cos(it.a), si = Math.sin(it.a), weeks = days.length / 5;
    const gap = Math.min(42, (w - 16) / (Math.SQRT2 * Math.max(5, weeks))), half = gap * .34, tilt = .42;
    const up = Math.max(0, ...days.map(d => d.pnl || 0)), down = Math.max(0, ...days.map(d => -d.pnl || 0)), room = h - gap * weeks * Math.SQRT2 * tilt - 8, unit = room / (up + down || 1), cy = h - 4 - down * unit - gap * weeks * Math.SQRT2 * tilt / 2;
    const p = (X, Y, Z) => [w / 2 + X * co + Z * si, cy + (Z * co - X * si) * tilt - Y];
    const poly = (P, fill) => { x.beginPath(); P.forEach((v, i) => i ? x.lineTo(...v) : x.moveTo(...v)); x.closePath(); x.fillStyle = fill; x.fill() };
    const B = days.map((d, i) => { const X = (i % 5 - 2) * gap, Z = (Math.floor(i / 5) - (weeks - 1) / 2) * gap; return {d, X, Z, far: Z * co - X * si, hit: []} }).sort((m, n) => m.far - n.far);
    const top = (b, Y, r = half) => [p(b.X - r, Y, b.Z - r), p(b.X + r, Y, b.Z - r), p(b.X + r, Y, b.Z + r), p(b.X - r, Y, b.Z + r)];
    const block = (b, lo, hi, C) => {
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (nz * co - nx * si <= 0) continue;
        const [m, n] = nx ? [[nx * half, -half], [nx * half, half]] : [[-half, nz * half], [half, nz * half]];
        const P = [p(b.X + m[0], lo, b.Z + m[1]), p(b.X + n[0], lo, b.Z + n[1]), p(b.X + n[0], hi, b.Z + n[1]), p(b.X + m[0], hi, b.Z + m[1])];
        poly(P, nx ? C[1] : C[2]); b.hit.push(P);
      }
      const P = top(b, hi); poly(P, b.d.date === it.picked ? '#fff' : C[0]); b.hit.push(P);
    };
    for (const b of B) if (b.d.pnl < 0) block(b, Math.min(b.d.pnl * unit, -3), 0, DOWN);
    for (const b of B) if (!(b.d.pnl < 0)) { const P = top(b, 0, gap * .44); poly(P, 'rgba(222,196,129,.10)'); b.hit.push(P) }
    for (const b of B) if (b.d.pnl > 0) block(b, 0, Math.max(b.d.pnl * unit, 3), UP); else if (b.d.pnl === 0) block(b, 0, 2, ZERO);
    it.drawn = B;
  }
  function touch(it) {
    let at = null;
    const {c} = it, here = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
    c.onpointerdown = e => { at = {x: e.clientX, a: it.a, moved: false}; it.held = true };
    c.onpointermove = e => { if (!at) return; const dx = e.clientX - at.x; if (Math.abs(dx) > 6) at.moved = true; if (at.moved) { it.a = at.a + dx * .01; now(it) } };
    c.onpointercancel = () => { at = null; it.held = false };
    c.onpointerleave = c.onpointercancel;
    c.onpointerup = e => {
      if (at && !at.moved) {
        const [X, Y] = here(e), b = [...it.drawn].sort((m, n) => (m.d.pnl < 0) - (n.d.pnl < 0) || n.far - m.far).find(b => b.d.pnl != null && b.hit.some(P => inside(P, X, Y)));
        it.picked = b && b.d.date !== it.picked ? b.d.date : ''; it.say(it.picked ? b.d : null); it.rest = performance.now() + 4000; now(it);
      }
      at = null; it.held = false;
    };
  }

  // ---- one clock for the waves and the bars
  const now = it => it.paint(it, performance.now() / 1000);
  const eye = new IntersectionObserver(es => { for (const e of es) { const it = items.find(i => i.c === e.target); if (it) it.seen = e.isIntersecting } wake() });
  const busy = () => document.hidden || calm.matches || document.querySelector('dialog[open]') || !items.some(i => i.seen);
  function frame(ms) {
    raf = 0; if (busy()) return;
    if (ms - before >= GAP - 4) {
      const dt = Math.min(.1, (ms - before) / 1000); before = ms;
      for (const it of items) if (it.seen) { if (it.a != null && !it.held && !(it.rest > ms)) it.a += dt * .22; it.paint(it, ms / 1000) }
    }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && !busy()) raf = requestAnimationFrame(frame) };
  const still = () => { for (const it of items) now(it); wake() };
  document.addEventListener('visibilitychange', wake); addEventListener('resize', still); calm.addEventListener('change', still);
  document.addEventListener('close', wake, true); // a form was closed
  let angle = .6;
  // Called after each redraw of a page, because that replaces the canvases.
  function mount(days, say) {
    const old = items.find(i => i.a != null); if (old) angle = old.a;
    eye.disconnect(); items.length = 0;
    const w = document.getElementById('waves'), b = document.getElementById('days3d');
    if (w) items.push({c: w, paint: waves});
    if (b && days) { const it = {c: b, paint: bars, a: angle, days, say, picked: ''}; items.push(it); touch(it) }
    for (const it of items) { now(it); eye.observe(it.c) }
  }

  // ---- the best day of the month: its square flies up, turns into a gold card and goes back.
  // Once for each month and amount while the app is open, so a new best day gets its moment too. A tap skips it.
  const shown = new Set(), LONG = 3.9;
  let play = null, later = null;
  const ease = k => { k = Math.min(1, Math.max(0, k)); return k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2 }, mix = (a, b, k) => a + (b - a) * k;
  function best(o) {
    later = null; if (!o) return;
    const key = o.id + o.amount;
    if (play?.key !== key) {
      if (shown.has(key) || calm.matches) return;
      if (document.hidden || document.querySelector('dialog[open]')) { later = o; return }
      shown.add(key); play = {key, from: performance.now()};
    } else if (performance.now() - play.from > LONG * 1000) return;
    const me = play, day = document.getElementById(o.id), card = day.closest('.card'), cal = day.parentNode, W = 236, H = 150;
    const c = card.getBoundingClientRect(), r = day.getBoundingClientRect(), l = cal.getBoundingClientRect(), x = r.left - c.left - card.clientLeft + r.width / 2, y = r.top - c.top - card.clientTop + r.height / 2;
    const dx = l.left - c.left + l.width / 2 - x, dy = l.top - c.top + l.height / 2 - y, add = (to, cls, text) => { const e = document.createElement('div'); e.className = cls; if (text != null) e.textContent = text; to.append(e); return e };
    const stage = add(card, 'bd'), box = add(stage, 'bd-box'), front = add(box, 'bd-side bd-front'), back = add(box, 'bd-side bd-back');
    stage.setAttribute('aria-hidden', 'true'); box.style.cssText = `left:${x - W / 2}px;top:${y - H / 2}px;width:${W}px;height:${H}px`;
    add(front, '', o.num); add(front, 'big', o.short); add(back, '', 'Best day of the month'); add(back, 'big', o.amount); add(back, '', o.date); const shine = add(back, 'bd-shine');
    const rest = [...cal.children].filter(e => e !== day); day.classList.add('wait');
    const end = () => { if (play === me) play = null; stage.remove(); day.classList.remove('wait'); day.style.opacity = ''; for (const e of rest) e.style.opacity = '' };
    stage.addEventListener('click', end); setTimeout(end, me.from + LONG * 1000 - performance.now()); // by the clock, so the month always comes back
    const step = () => {
      if (!stage.isConnected) return;
      const t = (performance.now() - me.from) / 1000, k = ease((t - .3) / .9) - ease((t - 3) / .8), hop = Math.sin(Math.PI * k), sway = k > .99 ? Math.sin((t - 1.2) * 2.2) * 9 * Math.min(1, (3 - t) * 3) : 0;
      box.style.transform = `translate3d(${dx * k}px,${dy * k - 30 * hop}px,${60 * hop}px) rotateY(${180 * k + sway}deg) rotateX(${8 * hop}deg) scale(${mix(r.width / W, 1, k)},${mix(r.height / H, 1, k)})`;
      shine.style.transform = `translateX(${mix(-130, 330, Math.min(1, Math.max(0, (t - 1.4) / 1.1)))}%) skewX(-20deg)`;
      day.style.opacity = 0; for (const e of rest) e.style.opacity = mix(1, .22, k);
      requestAnimationFrame(step);
    };
    step();
  }
  document.addEventListener('close', () => { const o = later; if (o && document.getElementById(o.id)) best(o) }, true);
  intro();
  return {mount, best, get running() { return !!raf }};
})();
