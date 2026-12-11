// Фильм «De juiste rand: één dag in de lijstenmakerij»: 7 кадров k1–k7 + 6 клипов c1–c6 (скраб по скроллу, mp4 -g 1). Механика — janosik/film.js.
// Нет клипа → ken-burns + crossfade. Подписи глав — музейные этикетки «Verstek». HUD — угломер 0→45° + STAP 0X / 07. В конце кадр обрамляется 4 планками.
const JN = window.SK || {};
const ATM = [['#e8e2d4', '#c9b79a', '#fff6e0'], ['#e6dccb', '#b99a72', '#fff1d0'], ['#e2d6c2', '#a8845a', '#ffe9c0'], ['#e4dccb', '#b89a74', '#fff4dc'],
             ['#dcd2c0', '#8a6e50', '#f3e2c0'], ['#d9c9ac', '#8a6436', '#f6d79a'], ['#1c2238', '#2a3456', '#f2c46a']];
const PPSEG = 5, HOLD = 0.6, NK = 7, UNITS = NK * HOLD + (NK - 1);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };

export function initFilm(sec) {
  const F = window.FILM || { k: [], c: [] };
  const mob = matchMedia('(max-width: 760px)').matches, RM = !!JN.RM;
  const cv = sec.querySelector('.film-cv'), ctx = cv.getContext('2d', { alpha: false });
  const caps = [...sec.querySelectorAll('.cap')], deg = sec.querySelector('[data-deg]'), arm = sec.querySelector('.hud-arm'), chn = sec.querySelector('[data-chn]');
  const hud = [...sec.querySelectorAll('.hud-st i')], hint = sec.querySelector('.film-hint'), frm = [...sec.querySelectorAll('.film-frame i')];
  let dirty = true;
  const imgs = Array.from({ length: NK }, (_, i) => {
    const k = F.k && F.k[i]; if (!k) return null;
    const im = new Image(); im.decoding = 'async'; im.src = mob ? k.m : k.d; im._ok = false;
    im.onload = () => { im._ok = true; dirty = true; }; im.onerror = () => { im._ok = false; };
    return im;
  });
  JN.filmReady = new Promise(res => { const f = imgs[0]; if (!f) return res(); if (f.complete && f.naturalWidth) return res(); f.addEventListener('load', res); f.addEventListener('error', res); setTimeout(res, 3500); });
  const vids = Array.from({ length: NK - 1 }, (_, i) => (F.c && F.c[i] && i !== PPSEG) ? { src: mob ? F.c[i].m : F.c[i].mp4, el: null, ok: false } : null);
  function loadClip(i) {
    const v = vids[i]; if (!v || v.el) return;
    const el = v.el = document.createElement('video');
    el.muted = true; el.playsInline = true; el.preload = 'auto'; el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
    el.addEventListener('loadeddata', () => { v.ok = true; dirty = true; });
    el.addEventListener('seeked', () => { dirty = true; });
    el.addEventListener('error', () => { v.ok = false; });
    el.src = v.src; el.load();
  }
  let W = 0, H = 0, dpr = 1, p = 0, ps = 0, vis = true, last = performance.now();
  function size() { dpr = Math.min(devicePixelRatio || 1, mob ? 1.5 : 1.75); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
  addEventListener('resize', size); size();
  function cover(src, sw, sh, scale = 1, ox = 0, oy = 0, alpha = 1) {
    if (!sw || !sh) return;
    const cw = cv.width, ch = cv.height, r = Math.max(cw / sw, ch / sh) * scale, dw = sw * r, dh = sh * r;
    ctx.globalAlpha = alpha; ctx.drawImage(src, (cw - dw) / 2 + ox * cw, (ch - dh) / 2 + oy * ch, dw, dh); ctx.globalAlpha = 1;
  }
  function atmos(i, alpha = 1) {   // пока кадр грузится — атмосфера главы (не пустой экран)
    const [a, b, c] = ATM[i], cw = cv.width, ch = cv.height;
    ctx.globalAlpha = alpha;
    let gr = ctx.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, a); gr.addColorStop(0.62, b); gr.addColorStop(1, a);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch);
    gr = ctx.createRadialGradient(cw * 0.62, ch * 0.5, 0, cw * 0.62, ch * 0.5, Math.max(cw, ch) * 0.5); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * 0.4; ctx.fillStyle = gr; ctx.fillRect(0, 0, cw, ch); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha * 0.5; ctx.fillStyle = '#8a5a34'; ctx.fillRect(cw * 0.08, ch * 0.62, cw * 0.84, ch * 0.08); ctx.fillRect(0, ch * 0.8, cw, ch * 0.2);   // силуэт верстака
    ctx.globalAlpha = 1;
  }
  function frame(i, scale, ox, alpha) { const im = imgs[i]; if (im && im._ok) cover(im, im.naturalWidth, im.naturalHeight, scale, ox, 0, alpha); else atmos(i, alpha); }
  function seg(p) {
    let u = clamp(p) * UNITS;
    for (let i = 0; i < NK; i++) {
      if (u <= HOLD) return { i, t: 0, hold: true, h: u / HOLD };
      u -= HOLD;
      if (i < NK - 1) { if (u <= 1) return { i, t: u, hold: false }; u -= 1; }
    }
    return { i: NK - 1, t: 0, hold: true, h: 1 };
  }
  function draw(p) {
    const s = seg(p);
    ctx.fillStyle = '#F3F0E8'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (s.hold) { frame(s.i, 1 + (RM ? 0 : 0.025 * s.h), 0, 1); return s; }          // кадр «дышит»
    if (s.i === PPSEG) return ppCut(s);
    const v = vids[s.i];
    if (v && v.ok && v.el && v.el.duration) {
      const target = s.t * (v.el.duration - 0.06);
      if (!v.el.seeking && Math.abs(v.el.currentTime - target) > 1 / 60) { try { v.el.currentTime = target; } catch (e) {} }
      cover(v.el, v.el.videoWidth, v.el.videoHeight, 1 + (RM ? 0 : 0.025 * (1 - s.t)));
      return s;
    }
    const t = s.t, kb = RM ? 0 : 1;
    frame(s.i, 1.025 + 0.09 * ss(t) * kb, -0.015 * t * kb, 1);
    const a = ss((t - 0.22) / 0.6);
    if (a > 0) frame(s.i + 1, 1.06 - 0.035 * ss(t) * kb, 0.012 * (1 - t) * kb, a);
    return s;
  }
  // K6 → K7: не растворение между ракурсами, а шторка «Passe-partout» — лист закрывает кадр K6 окном со скошенной кромкой
  // и золотыми планками «verstek», на листе — «December», окно раскрывается уже на K7 (вход в новую главу)
  function ppCut(s) {
    const t = s.t, cw = cv.width, ch = cv.height, kb = RM ? 0 : 1, close = t < .5;
    const u = close ? 1 - ss(t / .44) : ss((t - .56) / .44);   // размер окна 1 → 0 → 1
    if (close) frame(s.i, 1.025 + .06 * ss(t * 2) * kb, 0, 1); else frame(s.i + 1, 1.08 - .055 * ss((t - .5) * 2) * kb, 0, 1);
    const ww = cw * u, wh = ch * u, x0 = (cw - ww) / 2, y0 = (ch - wh) / 2, d = dpr;
    ctx.save(); ctx.fillStyle = '#F3F0E8'; ctx.beginPath(); ctx.rect(0, 0, cw, ch); if (u > 0.001) ctx.rect(x0, y0, ww, wh); ctx.fill('evenodd');
    if (u > 0.12 && u < .999) {
      const b = Math.min(14 * d, ww * .5, wh * .5), g = ctx.createLinearGradient(x0, y0, x0 + ww, y0 + wh);
      g.addColorStop(0, '#D9B25A'); g.addColorStop(.45, '#9C6E1E'); g.addColorStop(.7, '#E2C27A'); g.addColorStop(1, '#8A5F17');
      const bx = x0 - b - 8 * d, by = y0 - b - 8 * d, bw = ww + 2 * (b + 8 * d), bh = wh + 2 * (b + 8 * d);   // золотая рама вокруг окна: 4 трапеции, швы 45°
      ctx.fillStyle = g; ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.rect(bx + b, by + b, bw - 2 * b, bh - 2 * b); ctx.fill('evenodd');
      ctx.strokeStyle = 'rgba(43,29,23,.45)'; ctx.lineWidth = 1 * d; ctx.beginPath();
      [[bx, by, 1, 1], [bx + bw, by, -1, 1], [bx + bw, by + bh, -1, -1], [bx, by + bh, 1, -1]].forEach(([x, y, sx, sy]) => { ctx.moveTo(x, y); ctx.lineTo(x + sx * b, y + sy * b); }); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6 * d; ctx.strokeRect(x0 - 3 * d, y0 - 3 * d, ww + 6 * d, wh + 6 * d);   // белая кромка скошенной снедe
    }
    const a = 1 - Math.min(1, u / .12);
    if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = '#231915'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `italic 500 ${Math.round(Math.min(cw * .09, 120 * d))}px "Bodoni Moda", Didot, serif`; ctx.fillText('December', cw / 2, ch / 2);
      ctx.font = `500 ${Math.round(12 * d)}px "Red Hat Mono", monospace`; ctx.fillStyle = '#7A5715'; ctx.fillText('STAP 07 / 07  ·  45°', cw / 2, ch / 2 + Math.min(cw * .07, 92 * d)); ctx.globalAlpha = 1; }
    ctx.restore(); return s;
  }
  let cur = 0;
  function chapter(i) {
    if (i === cur) return;
    const prev = caps[cur], next = caps[i];
    if (prev) { prev.classList.remove('is-on'); JN.verstek && JN.verstek(prev.querySelector('.vs'), false, true); }
    if (next) { next.classList.add('is-on'); JN.verstek && JN.verstek(next.querySelector('.vs'), true); }
    cur = i;
  }
  function hudUp(p, s) {
    const ci = s.hold ? s.i : (s.t > 0.5 ? s.i + 1 : s.i);
    const a = Math.round(45 * clamp(p / 0.93));   // угломер: 0° → 45° (verstek) к концу фильма
    if (deg) deg.textContent = a + '°';
    if (arm) { const r = a * Math.PI / 180; arm.setAttribute('d', `M4 36L${(4 + 32 * Math.cos(r)).toFixed(2)} ${(36 - 32 * Math.sin(r)).toFixed(2)}`); }
    const txt = 'STAP 0' + (ci + 1) + ' / 07';
    if (chn.textContent !== txt) { chn.textContent = txt; if (window.gsap && !RM) window.gsap.fromTo(chn, { yPercent: -40, opacity: .2 }, { yPercent: 0, opacity: 1, duration: .45, ease: 'back.out(2)' }); }
    hud.forEach((f, k) => f.classList.toggle('on', k <= ci));
    chapter(ci);
    sec.classList.toggle('is-cut', !s.hold && s.i === PPSEG && s.t > .16 && s.t < .86);   // шторка: этикетки уходят
    if (hint) hint.style.opacity = p > 0.02 ? 0 : 1;
    const c = ss((p - 0.95) / 0.045);   // кадр обрамляется: 4 планки въезжают — эстафета 3D-раме
    frm.forEach((f, k) => f.style.setProperty('--k', c.toFixed(4)));
  }
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) vids.forEach((v, i) => v && loadClip(i)); }, { rootMargin: '100% 0px' }).observe(sec);
  function progress() { const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); }
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
    if (!vis) return;
    p = progress();
    const k = RM ? 1 : 1 - Math.exp(-9 * dt), np = ps + (p - ps) * k;
    if (Math.abs(np - ps) > 1e-5 || dirty) { ps = Math.abs(p - np) < 1e-4 ? p : np; const s = draw(ps); hudUp(ps, s); dirty = false; }
  }
  requestAnimationFrame(loop);
  JN.film = { seg, get p() { return ps; } };
}
