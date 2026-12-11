// Sinte Kathrien — site.js: Lenis + motion-kit, заголовки и картинки «Verstek», шапка «Lijstwerk» с планкой-прогрессом, шторка «Passe-partout»,
// курсор «Hoek», прелоадер «Vier hoeken» (честный счёт), корзина в шапке, эффекты секций, фильм / 3D, ?demo=1 / ?fp= / ?p=.
// Механика (прелоадер, шторка между страницами, демо/стоп-кадры) — из janosik-polski-sklep-waalwijk/site.js; приёмы секций — свои (_notes/SECTIONS.md).
import { MK } from '/assets/vendor/motion-kit.js';
const g = window.gsap, ST = window.ScrollTrigger;
const html = document.documentElement, body = document.body;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOB = matchMedia('(max-width: 760px)').matches;
const Q = new URLSearchParams(location.search);
const DEMO = Q.has('demo'), FP = Q.get('fp'), PP = Q.get('p');
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SK = window.SK = window.SK || {};
const CFG = window.SK_CFG || { lang: 'nl', cur: {} };
Object.assign(SK, { RM, MOB, Q, CFG });
if (RM) html.classList.add('rm');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
if (g) g.registerPlugin(...[ST, window.SplitText, window.Flip, window.ScrambleTextPlugin, window.DrawSVGPlugin].filter(Boolean));

/* ── «Verstek» для заголовков: слова открываются диагональной маской 45°, две золотые планки сходятся швом ── */
const CL0 = 'polygon(0% 0%, 0% 0%, -60% 100%, -60% 100%)', CL1 = 'polygon(0% 0%, 160% 0%, 100% 100%, -60% 100%)';
function vsPrep(h) {
  if (h._vs) return h._vs;
  const t = $('.vs-t', h); let words = [];
  try { words = new window.SplitText(t, { type: 'words', wordsClass: 'vs-w' }).words; } catch (e) { words = [t]; }
  const bl = document.createElement('i'), br = document.createElement('i'), gl = document.createElement('i');
  bl.className = 'vs-bar vs-bl'; br.className = 'vs-bar vs-br'; gl.className = 'vs-gl'; bl.setAttribute('aria-hidden', 'true'); br.setAttribute('aria-hidden', 'true'); gl.setAttribute('aria-hidden', 'true');
  h.append(bl, br, gl); h.classList.add('vs-ready');
  g.set(words, { clipPath: CL0, y: 12 }); g.set(bl, { scaleX: 0, transformOrigin: '0% 50%' }); g.set(br, { scaleX: 0, transformOrigin: '100% 50%' }); g.set(gl, { opacity: 0 });
  return h._vs = { words, bl, br, gl };
}
function verstek(h, show = true, instant = false) {
  if (!h) return;
  if (RM || !g || !window.SplitText) { h.classList.add('is-in', 'vs-ready'); return; }
  const S = vsPrep(h); if (h._tl) h._tl.kill();
  const tl = h._tl = g.timeline();
  if (show) {
    h._shown = 1; h.classList.add('is-in');
    tl.to(S.words, { clipPath: CL1, y: 0, duration: 0.85, ease: 'power3.out', stagger: Math.min(0.09, 0.6 / Math.max(1, S.words.length)) }, 0)
      .to([S.bl, S.br], { scaleX: 1, duration: 0.7, ease: 'power3.inOut' }, 0.1)
      .fromTo(S.gl, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1, duration: 0.18, ease: 'power2.out' }, 0.72).to(S.gl, { opacity: 0, duration: 0.4 }, 0.92);
  } else {
    h._shown = 0;
    tl.to(S.words, { clipPath: CL0, y: 10, duration: instant ? 0 : 0.35, ease: 'power2.in', stagger: instant ? 0 : 0.02 }, 0)
      .to([S.bl, S.br], { scaleX: 0, duration: instant ? 0 : 0.35 }, 0).add(() => h.classList.remove('is-in'));
  }
  if (instant) tl.progress(1);
  return tl;
}
SK.verstek = verstek;

/* ── «Verstek» для картинок: 4 планки въезжают с 4 сторон, швы 45°, паспарту-окно раскрывается, блик по стеклу ── */
function vsImg(fig) {
  ['t', 'r', 'b', 'l'].forEach(s => { const i = document.createElement('i'); i.className = 'vb vb-' + s; i.setAttribute('aria-hidden', 'true'); fig.append(i); });
  const gl = document.createElement('i'); gl.className = 'vb-glint'; gl.setAttribute('aria-hidden', 'true'); fig.append(gl);
  if (RM || !g) { fig.classList.add('is-in'); return; }
  const img = $('img', fig), bars = $$('.vb', fig);
  const tl = g.timeline({ paused: true })
    .fromTo($('.vb-t', fig), { yPercent: -110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out' }, 0)
    .fromTo($('.vb-b', fig), { yPercent: 110 }, { yPercent: 0, duration: 0.6, ease: 'power3.out' }, 0)
    .fromTo($('.vb-l', fig), { xPercent: -110 }, { xPercent: 0, duration: 0.6, ease: 'power3.out' }, 0.06)
    .fromTo($('.vb-r', fig), { xPercent: 110 }, { xPercent: 0, duration: 0.6, ease: 'power3.out' }, 0.06)
    .fromTo(img, { clipPath: 'inset(50% 50% 50% 50%)', scale: 1.12 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.8, ease: 'power3.out' }, 0.45)
    .fromTo(gl, { xPercent: -120, opacity: 0.0 }, { xPercent: 260, opacity: 1, duration: 0.9, ease: 'power2.inOut' }, 0.9);
  g.set(bars, { opacity: 1 });
  ST.create({ trigger: fig, start: 'top 85%', onEnter: () => tl.play(), onLeaveBack: () => tl.reverse() });
}

/* ── корзина — общая для всех страниц ── */
SK.KEY = 'sk_lijst_v1';
SK.store = {
  get() { try { return JSON.parse(localStorage.getItem(SK.KEY) || '{}') || {}; } catch (e) { return {}; } },
  set(v) { try { localStorage.setItem(SK.KEY, JSON.stringify(v)); } catch (e) {} dispatchEvent(new CustomEvent('sk:cart', { detail: v })); },
};
function badge(bump) {
  const S = SK.store.get(), n = Object.values(S.items || {}).filter(x => x && x.q > 0).length;
  $$('[data-cart-n]').forEach(b => { b.textContent = n; b.classList.toggle('has', n > 0); if (bump && !RM) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); } });
}
badge(); addEventListener('sk:cart', () => badge(true)); addEventListener('storage', e => e.key === SK.KEY && badge());

/* ── шторка «Passe-partout»: лист закрывает экран, окно со скошенной кромкой сужается; на новой странице раскрывается ── */
const PC = $('.pp-cur'), PW = $('.pp-win');
const full = () => ({ width: Math.hypot(innerWidth, innerHeight) * 1.05, height: Math.hypot(innerWidth, innerHeight) * 1.05 });
function ppIn() {
  let t = null; try { t = sessionStorage.getItem('pp'); sessionStorage.removeItem('pp'); } catch (e) {}
  if (!PC || !g) return false;
  if (t && !RM) {
    html.classList.add('pp-on'); $('[data-pp-title]').textContent = t; g.set(PW, { width: 0, height: 0 });
    const f = full();
    g.timeline({ delay: 0.12 }).to(PW, { width: f.width, height: f.height * innerHeight / innerWidth, duration: 0.95, ease: 'power3.inOut' })
      .to('.pp-t', { opacity: 0, duration: 0.3 }, 0).add(() => html.classList.remove('pp-on'));
    return true;
  }
  return false;
}
function isInternal(a) {
  const h = a.getAttribute('href'); if (!h || h.startsWith('#') || a.target || a.hasAttribute('download') || /^(tel|mailto|https?:)/.test(h)) return false;
  let u; try { u = new URL(h, location.href); } catch (e) { return false; }
  return u.origin === location.origin && u.pathname !== location.pathname;
}
function go(href, title) {
  if (RM || !g || !PC) { location.href = href; return; }
  title = title || 'SINTE KATHRIEN'; $('[data-pp-title]').textContent = title;
  try { sessionStorage.setItem('pp', title); } catch (e) {}
  let done = false; const nav = () => { if (!done) { done = true; location.href = href; } };
  const f = full(); g.set(PW, { width: f.width, height: f.height * innerHeight / innerWidth }); g.set('.pp-t', { opacity: 0 }); html.classList.add('pp-on');
  g.timeline().to(PW, { width: 0, height: 0, duration: 0.6, ease: 'power3.in' }).to('.pp-t', { opacity: 1, duration: 0.25 }, 0.35).add(nav, 0.75);
  setTimeout(nav, 1400);
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
  if (!isInternal(a)) {
    const h = a.getAttribute('href') || '';
    let hash = h.startsWith('#') ? h.slice(1) : null;
    if (!hash && h.includes('#')) { try { const u = new URL(h, location.href); if (u.pathname === location.pathname) hash = u.hash.slice(1); } catch (er) {} }
    if (hash) { const t = document.getElementById(hash); if (t && SK.lenis) { e.preventDefault(); closeMenu(); SK.lenis.scrollTo(t, { offset: -90 }); } }
    return;
  }
  e.preventDefault(); closeMenu(); go(a.href, a.dataset.rt);
});
addEventListener('pageshow', e => { if (e.persisted && PC) html.classList.remove('pp-on'); });

/* ── мобильное меню ── */
const burger = $('.hd-burger'), mnav = $('#mnav');
function closeMenu() { if (!mnav || !mnav.classList.contains('is-open')) return; mnav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); setTimeout(() => mnav.hidden = true, 600); SK.lenis && SK.lenis.start(); }
if (burger && mnav) {
  burger.addEventListener('click', () => {
    if (mnav.classList.contains('is-open')) return closeMenu();
    mnav.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add('is-open'))); burger.setAttribute('aria-expanded', 'true'); SK.lenis && SK.lenis.stop();
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
}

/* ── курсор «Hoek»: золотой уголок 45°, над картинками «+ inlijsten» ── */
function cursor() {
  if (RM || !g || !matchMedia('(pointer:fine)').matches) return;
  const P = $('.hk'), T = $('.hk-t'); if (!P) return;
  html.classList.add('has-hk'); addEventListener('mousemove', () => g.set(P, { opacity: 1 }), { once: true });
  const x = g.quickTo(P, 'x', { duration: 0.18, ease: 'power3' }), y = g.quickTo(P, 'y', { duration: 0.18, ease: 'power3' });
  addEventListener('mousemove', e => { x(e.clientX); y(e.clientY); }, { passive: true });
  const L = CFG.cur || {};
  SK.cursorLabel = k => { if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t', 'is-big'); } else P.classList.remove('has-t', 'is-big'); };
  document.addEventListener('mouseover', e => {
    const el = e.target.closest('[data-cursor],a,button,select,label,input,textarea,img,[data-vsimg]');
    if (!el) { P.classList.remove('is-big', 'has-t'); return; }
    P.classList.add('is-big'); const k = (el.dataset && el.dataset.cursor) || (el.matches('img,[data-vsimg]') ? 'lijst' : null);
    if (k && L[k]) { T.textContent = L[k]; P.classList.add('has-t'); } else P.classList.remove('has-t');
  });
  document.addEventListener('mouseleave', () => g.set(P, { opacity: 0 })); document.addEventListener('mouseenter', () => g.set(P, { opacity: 1 }));
}

/* ── шапка: прячется вниз, золотая планка = прогресс ── */
function header() {
  const hd = $('[data-hd]'); if (!hd) return; let last = 0;
  const on = y => {
    const max = document.documentElement.scrollHeight - innerHeight;
    hd.style.setProperty('--p', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    hd.classList.toggle('is-solid', y > 40);
    const hide = y > last + 3 && y > 240 && !(mnav && mnav.classList.contains('is-open'));
    if (hide) hd.classList.add('is-hidden'); else if (y < last - 3 || y < 240) hd.classList.remove('is-hidden');
    last = y;
  };
  if (SK.lenis) SK.lenis.on('scroll', l => on(l.scroll)); else addEventListener('scroll', () => on(scrollY), { passive: true });
  hd.addEventListener('focusin', () => hd.classList.remove('is-hidden'));
}

/* ── эффекты секций ── */
function sections() {
  if (!g || !ST) return;
  const heads = $$('.vs').filter(h => !h.closest('.cap') && !h.closest('.k3-end'));
  heads.forEach(h => { if (RM) { h.classList.add('is-in', 'vs-ready'); return; } vsPrep(h); ST.create({ trigger: h, start: 'top 88%', onEnter: () => verstek(h, true), onLeaveBack: () => verstek(h, false) }); });
  if (!RM && 'IntersectionObserver' in window) {   // страховка: заголовок в кадре 1.6 с → доигран
    const io = new IntersectionObserver(es => es.forEach(en => { const h = en.target; clearTimeout(h._fb); if (!en.isIntersecting) return;
      h._fb = setTimeout(() => { if (!h._shown) verstek(h, true, true); else if (h._tl && h._tl.progress() < 1) h._tl.progress(1); }, 1600); }), { threshold: 0.3 });
    heads.forEach(h => io.observe(h));
  }
  $$('[data-vsimg]').forEach(vsImg);
  // история: заливка слов скраб-скроллом
  $$('[data-fill]').forEach(p => {
    const words = p.textContent.trim().split(/\s+/); p.textContent = '';
    words.forEach((w, i) => { const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; p.append(s, i < words.length - 1 ? ' ' : ''); });
    const ws = $$('.wd', p); if (RM) return ws.forEach(w => w.style.opacity = 1);
    g.to(ws, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true } });
  });
  if (RM) return;
  // путь: мерка рисуется по ходу горизонтальной ленты, риски вырастают
  const path = $('.path');
  if (path) {
    const tr = $('.track', path), rp = $('.ruler path', path);
    const end = () => '+=' + Math.max(1, tr.scrollWidth - innerWidth);
    if (rp) g.fromTo(rp, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: path, start: 'top top', end, scrub: true, invalidateOnRefresh: true } });
    g.from($$('.ruler i', path), { scaleY: 0, transformOrigin: '50% 100%', stagger: 0.01, ease: 'none', scrollTrigger: { trigger: path, start: 'top top', end, scrub: true, invalidateOnRefresh: true } });
  }
  // кинетика: строки навстречу, уголок ползёт и поворачивается до 45°
  const kin = $('.kin');
  if (kin) {
    const o = { trigger: kin, start: 'top bottom', end: 'bottom top', scrub: true };
    g.fromTo('.kin-a', { xPercent: 0 }, { xPercent: -36, ease: 'none', scrollTrigger: o });
    g.fromTo('.kin-b', { xPercent: -36 }, { xPercent: 0, ease: 'none', scrollTrigger: { ...o } });
    g.fromTo('.kin-c', { rotate: -90, x: -120 }, { rotate: 0, x: 120, ease: 'none', scrollTrigger: { ...o } });
  }
  // bento: заливка из точки курсора
  $$('.sv,.fact').forEach(f => {
    f.addEventListener('mouseenter', e => { const r = f.getBoundingClientRect(); f.style.setProperty('--mx', (e.clientX - r.left) + 'px'); f.style.setProperty('--my', (e.clientY - r.top) + 'px'); g.to(f, { '--r': '170%', duration: 0.6, ease: 'power2.out' }); });
    f.addEventListener('mouseleave', () => g.to(f, { '--r': '0%', duration: 0.5, ease: 'power2.in' }));
  });
  ST.batch($$('.sv'), { start: 'top 90%', once: true, onEnter: b => g.from(b, { y: 50, opacity: 0, rotate: i => (i % 2 ? 1.5 : -1.5), duration: 0.9, ease: 'power3.out', stagger: 0.06 }) });
  // окно-паспарту раскрывается (December, over ons)
  $$('[data-win]').forEach(w => g.fromTo(w, { clipPath: MOB ? 'inset(14% 9% 30% 9%)' : 'inset(16% 28% 22% 28%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: w.parentElement, start: 'top 70%', end: 'center 40%', scrub: true } }));
  // адрес/контакт: маршрут рисуется, пин-уголок падает
  $$('[data-map]').forEach(m => {
    const r = $('[data-route]', m), pin = $('[data-pin]', m);
    if (r) g.fromTo(r, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: m, start: 'top 80%', end: 'center 45%', scrub: true } });
    if (pin) g.from(pin, { y: -260, opacity: 0, duration: 1.1, ease: 'bounce.out', scrollTrigger: { trigger: m, start: 'top 45%' } });
    g.from($$('.blocks rect', m), { scale: 0.6, opacity: 0, transformOrigin: '50% 50%', stagger: 0.05, duration: 0.8, ease: 'back.out(2)', scrollTrigger: { trigger: m, start: 'top 85%' } });
  });
  // футер «Opgehangen»: буквы поднимаются, рама рисуется, крючок качается
  $$('[data-ft]').forEach(ft => {
    const mk = $('.ft-mark', ft);
    g.from($$('.ft-word span', mk), { yPercent: 110, ease: 'none', stagger: 0.03, scrollTrigger: { trigger: mk, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    $$('.ft-frame path', mk).forEach((p, i) => g.fromTo(p, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', scrollTrigger: { trigger: mk, start: `top ${92 - i * 4}%`, end: 'bottom bottom', scrub: true } }));
    g.fromTo($('.ft-hook', mk), { rotate: -25 }, { rotate: 0, ease: 'elastic.out(1,0.3)', duration: 2, scrollTrigger: { trigger: mk, start: 'top 70%' } });
  });
  // контакт: номер перебирается
  $$('[data-scramble]').forEach(a => { const txt = a.dataset.scramble, run = () => g.to(a, { duration: 1.4, scrambleText: { text: txt, chars: '0123456789+', speed: 0.6 } }); setTimeout(run, 500); a.addEventListener('mouseenter', run); });
  $$('[data-scr]').forEach(s => ST.create({ trigger: s, start: 'top 90%', once: true, onEnter: () => g.to(s, { duration: 1, scrambleText: { text: s.dataset.scr, chars: '0123456789', speed: 0.5 } }) }));
  // этикетки качаются при входе
  const tags = $$('.tag'); if (tags.length) ST.batch(tags, { start: 'top 94%', once: true, onEnter: b => g.from(b, { rotate: i => (i % 2 ? 3 : -3), y: 34, opacity: 0, duration: 0.9, ease: 'back.out(1.6)', stagger: 0.05 }) });
  // 404: рама качается на гвозде
  const nf = $('[data-nf] svg');
  if (nf) { let lx = 0; addEventListener('mousemove', e => { const v = Math.max(-30, Math.min(30, e.clientX - lx)); lx = e.clientX; g.to(nf, { rotate: v * 0.6, duration: 0.3, overwrite: true, onComplete: () => g.to(nf, { rotate: 0, duration: 1.6, ease: 'elastic.out(1,0.25)' }) }); });
    g.fromTo(nf, { rotate: -18 }, { rotate: 0, duration: 2, ease: 'elastic.out(1,0.25)', delay: 0.5 }); }
}

/* ── прелоадер «Vier hoeken» (честный счёт: шрифты 30% + первый кадр 40% + ровная отрисовка 30%) ── */
function preloader(fromPP) {
  let seen = false; try { seen = !!sessionStorage.getItem('sk_seen'); sessionStorage.setItem('sk_seen', '1'); } catch (e) {}
  if (!body.classList.contains('has-pre') || seen || fromPP || !g) return Promise.resolve();
  const fast = RM || DEMO || FP != null || PP != null;
  const pre = document.createElement('div'); pre.className = 'pre'; pre.setAttribute('aria-hidden', 'true');
  pre.innerHTML = `<div class="pre-win"></div><div class="pre-in"><div class="pre-fr"><i></i><i></i><i></i><i></i></div><span class="pre-n">000</span><span class="pre-t">${CFG.pre || ''}</span></div>`;
  body.append(pre);
  const n = $('.pre-n', pre), cs = $$('.pre-fr i', pre), win = $('.pre-win', pre);
  const parts = { fonts: 0, film: 0, draw: 0 };
  document.fonts && document.fonts.ready.then(() => parts.fonts = 1);
  (SK.filmReady || Promise.resolve()).then(() => parts.film = 1);
  let fr = 0, lastT = performance.now(); const cnt = t => { if (t - lastT < 34) fr++; lastT = t; if (fr < 24) requestAnimationFrame(cnt); else parts.draw = 1; }; requestAnimationFrame(cnt);
  const t0 = performance.now(); let shown = 0, skip = false;
  if (!fast) setTimeout(() => { const s = () => skip = true; addEventListener('wheel', s, { once: true, passive: true }); addEventListener('touchstart', s, { once: true, passive: true }); addEventListener('keydown', s, { once: true }); }, 1000);
  const D = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  return new Promise(res => {
    const tick = () => {
      const el = performance.now() - t0, target = Math.min(1, parts.fonts * 0.3 + parts.film * 0.4 + parts.draw * 0.3);
      shown += Math.min(1 / 30, (target - shown) * 0.12);
      if (target >= 1 && shown > 0.99) shown = 1;
      if (el > 4500 || skip || fast) shown = 1;
      n.textContent = String(Math.round(shown * 100)).padStart(3, '0');
      const far = (1 - shown) * 34;   // уголки съезжаются к раме
      cs.forEach((c, k) => c.style.transform = `translate(${D[k][0] * far}vmin,${D[k][1] * far}vmin) rotate(${k * 90}deg)`);
      if (shown >= 1 && el > (fast ? 0 : 500)) {
        const f = Math.hypot(innerWidth, innerHeight) * 1.05;
        g.timeline({ onComplete: () => pre.remove() }).to($('.pre-in', pre), { opacity: 0, scale: 0.94, duration: fast ? 0.01 : 0.35 })
          .fromTo(win, { width: 0, height: 0 }, { width: f, height: f * innerHeight / innerWidth, duration: fast ? 0.01 : 1.0, ease: 'power3.inOut' }, fast ? 0 : 0.2);
        setTimeout(res, fast ? 0 : 500); return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
}

/* ── демо и стоп-кадры ── */
const topOf = el => el.getBoundingClientRect().top + scrollY;
function scrollToY(y) { if (SK.lenis) SK.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); }
function stops() {
  const film = $('#film'), k = $('#lijst');
  if (FP != null && film) scrollToY(topOf(film) + (+FP) * (film.offsetHeight - innerHeight));
  if (PP != null && k) scrollToY(topOf(k) + (+PP) * (k.offsetHeight - innerHeight));
}
function demo() {
  const len = +(Q.get('len') || 40), film = $('#film'), k = $('#lijst');
  const H = document.documentElement.scrollHeight - innerHeight;
  const fEnd = film ? topOf(film) + film.offsetHeight - innerHeight : H * 0.4, kTop = k ? topOf(k) : H * 0.45, kEnd = k ? topOf(k) + k.offsetHeight - innerHeight : H * 0.7;
  const K = [[0, 0], [1.5, 0], [len * 0.42, fEnd], [len * 0.47, kTop], [len * 0.82, kEnd], [len * 0.84, kEnd], [len, H]];
  const ss = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
  const t0 = performance.now(); window.__demo = { t: 0, len };
  const f = () => {
    const t = (performance.now() - t0) / 1000; window.__demo.t = t; let y = H;
    for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const a = K[i], b = K[i + 1]; y = a[1] + (b[1] - a[1]) * ss((t - a[0]) / ((b[0] - a[0]) || 1)); break; }
    scrollToY(y); if (t < len) requestAnimationFrame(f); else window.__demo.done = true;
  };
  f();
}

/* ── старт ── */
async function start() {
  const fromPP = ppIn();
  if (g) { try { MK.init(); } catch (e) { console.warn('MK', e); } SK.lenis = MK.lenis; }
  if (SK.lenis) SK.lenis.stop();
  header(); cursor();
  const film = $('[data-film]');
  if (film) { try { const m = await import('/assets/js/film.js?v=' + ((window.SK_V || {}).film || '')); m.initFilm(film); } catch (e) { console.warn('film', e); } }
  try { sections(); } catch (e) { console.warn('sections', e); }
  if ($('[data-cf]') || $('.tag') || $('[data-or]')) { try { await import('/assets/js/shop.js?v=' + ((window.SK_V || {}).shop || '')); } catch (e) { console.warn('shop', e); } }
  await preloader(fromPP);
  body.classList.remove('is-locked'); if (SK.lenis) SK.lenis.start();
  const hero = $('.cap.is-on .vs'); if (hero) verstek(hero, true);
  const kEls = $$('[data-lijst]');
  if (kEls.length) {
    const load = () => import('/assets/js/lijst3d.js?v=' + ((window.SK_V || {}).lijst3d || '')).then(m => kEls.forEach(el => m.initLijst(el, el.dataset.lijst))).catch(e => { console.warn('lijst3d', e); kEls.forEach(el => (el.closest('.k3') || el).classList.add('no-gl')); });
    if (PP != null || DEMO || !film) await load(); else ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300));
  }
  if (ST) { ST.refresh(); setTimeout(() => ST.refresh(), 800); }
  if (location.hash) { const t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) setTimeout(() => SK.lenis ? SK.lenis.scrollTo(t, { offset: -100, immediate: true }) : t.scrollIntoView(), 250); }
  if (FP != null || PP != null) setTimeout(stops, 300);
  if (DEMO) setTimeout(demo, 400);
  dispatchEvent(new Event('sk:ready'));
}
start();
