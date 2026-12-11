// Lijsten op maat (конфигуратор 6 шагов + живой предпросмотр + 3D sk:config) и Winkel (каталог с Flip-фильтром, корзина в localStorage, заказ).
// Сайт ничего не отправляет сам: mailto на sintekathrien@ziggo.nl, tel:, WhatsApp-share (получателя выбирает человек), копия в буфер. Цен нет — «op aanvraag / in de winkel».
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SK = window.SK || {}, T = window.SK_SHOP || { prods: {}, cfg: {} }, g = window.gsap;
const store = SK.store || { get: () => ({}), set: () => {} };
let S = store.get(); S.items = S.items || {}; S.form = S.form || {};
const save = () => store.set(S);
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0'; document.body.append(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} ta.remove(); return ok;
  }
}
const flash = (btn, txt) => { const o = btn.textContent; btn.textContent = txt; setTimeout(() => btn.textContent = o, 1800); };
const invalid = (el, on) => el && (on ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid'));
const pick = (k, v) => (T.cfg[k] || []).find(o => String(o[0]) === String(v)) || [];
function done(root) { const d = $('[data-done]', root); if (d) { d.hidden = false; g && !SK.RM && g.fromTo(d, { scale: 2.2, rotate: -20, opacity: 0 }, { scale: 1, rotate: -8, opacity: 1, duration: .7, ease: 'back.out(2)' }); } }
function wireSend(root, getMsg, subj) {
  $$('[data-send]', root).forEach(b => b.addEventListener('click', async e => {
    const kind = b.dataset.send, m = getMsg(kind !== 'call');
    if (m == null) { if (kind === 'call') return; e.preventDefault(); return; }
    if (kind === 'mail') { location.href = `mailto:${T.mail}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(m)}`; done(root); }
    else if (kind === 'wa') { window.open(`https://wa.me/?text=${encodeURIComponent(m)}`, '_blank', 'noopener'); done(root); }
    else if (kind === 'copy') { if (await copy(m)) { flash(b, T.copied); done(root); } }
    else if (kind === 'call') { copy(m); done(root); }
  }));
}

/* ── КОНФИГУРАТОР ── */
function configurator() {
  const form = $('[data-cf]'); if (!form) return;
  const panes = $$('[data-step]', form), tabs = $$('[data-tab]'), prev = $('[data-prev]', form), next = $('[data-next]', form), err = $('[data-err]', form);
  const pv = $('[data-pv]'), pvSize = $('[data-pv-size]'), pvMsg = $('[data-pv-msg]');
  const val = n => { const el = form.elements[n]; return el ? (el.value != null ? el.value : '') : ''; };
  const C = S.cfg || {};
  Object.entries(C).forEach(([k, v]) => { const el = form.elements[k]; if (!el) return; if (el instanceof RadioNodeList || el.length) { [...(el.length ? el : [el])].forEach(r => { if (r.type === 'radio') r.checked = r.value === String(v); }); if (el.value === undefined) {} } else el.value = v; });
  ['naam', 'tel', 'opm'].forEach(k => { if (C[k] != null && form.elements[k]) form.elements[k].value = C[k]; });
  function state() {
    const w = parseFloat(val('w')), h = parseFloat(val('h'));
    return { werk: val('werk'), w, h, lijst: val('lijst'), breed: val('breed'), pp: val('pp'), marge: +val('marge') || 5, glas: val('glas'), naam: val('naam').trim(), tel: val('tel').trim(), opm: val('opm').trim() };
  }
  function msg(strict, only) {
    const s = state(); invalid(form.elements.w, false); invalid(form.elements.h, false); invalid(form.elements.naam, false); err.textContent = '';
    const need = only == null ? [1, 5] : [only];
    const okSize = v => v >= 5 && v <= 300;
    if (strict && need.includes(1) && (!okSize(s.w) || !okSize(s.h))) { invalid(form.elements.w, !okSize(s.w)); invalid(form.elements.h, !okSize(s.h)); err.textContent = T.err_size; return null; }
    if (strict && need.includes(5) && !s.naam) { invalid(form.elements.naam, true); err.textContent = T.err_name; form.elements.naam.focus(); return null; }
    const ppTxt = s.pp === 'geen' ? pick('pp', 'geen')[1] : `${pick('pp', s.pp)[1]}, ${s.marge} ${T.marge}`;
    return T.cf_msg.replace('{werk}', pick('werk', s.werk)[1] || '—').replace('{w}', isFinite(s.w) ? s.w : '—').replace('{h}', isFinite(s.h) ? s.h : '—')
      .replace('{lijst}', pick('lijst', s.lijst)[1] || '—').replace('{breed}', (pick('breed', s.breed)[1] || '').toLowerCase()).replace('{pp}', ppTxt)
      .replace('{glas}', pick('glas', s.glas)[1] || '—').replace('{naam}', (s.naam || '—') + (s.tel ? ' (' + s.tel + ')' : '')).replace('{opm}', s.opm || '—');
  }
  function preview() {
    const s = state(), L = pick('lijst', s.lijst), B = pick('breed', s.breed), P = pick('pp', s.pp);
    const w = isFinite(s.w) && s.w > 0 ? s.w : 30, h = isFinite(s.h) && s.h > 0 ? s.h : 40, bw = B[2] || 4, m = s.pp === 'geen' ? 0 : s.marge;
    const ow = w + 2 * m + 2 * bw, oh = h + 2 * m + 2 * bw, sc = Math.min(1, 260 / Math.max(ow, oh)) * 1;
    pv.style.setProperty('--lc', L[2] || '#B8862B'); pv.style.setProperty('--pc', P[2] || 'transparent');
    pv.style.setProperty('--fw', (ow / Math.max(ow, oh) * 100).toFixed(2) + '%'); pv.style.setProperty('--ar', `${ow} / ${oh}`);
    pv.style.setProperty('--bw', (bw / ow * 100).toFixed(2) + '%'); pv.style.setProperty('--m', (m / (ow - 2 * bw) * 100).toFixed(2) + '%');
    pv.classList.toggle('no-pp', s.pp === 'geen'); pv.classList.toggle('no-glas', s.glas === 'geen'); pv.dataset.werk = s.werk;
    pvSize.textContent = `${+ow.toFixed(1)} × ${+oh.toFixed(1)} cm`;
    pvMsg.textContent = msg(false) || '';
    S.cfg = { werk: s.werk, w: val('w'), h: val('h'), lijst: s.lijst, breed: s.breed, pp: s.pp, marge: s.marge, glas: s.glas, naam: val('naam'), tel: s.tel, opm: s.opm }; save();
    dispatchEvent(new CustomEvent('sk:config', { detail: { lijst: L[2], breed: bw, pp: P[2] || '', glas: s.glas } }));
  }
  form.addEventListener('input', preview); form.addEventListener('change', preview);
  addEventListener('sk:corner', e => {});
  let cur = 0;
  const show = i => {
    cur = i; panes.forEach((p, k) => p.classList.toggle('is-on', k === i));
    tabs.forEach((t, k) => { t.classList.toggle('is-on', k === i); t.classList.toggle('is-done', k < i); t.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    const ts = $('.tabs'); ts && ts.style.setProperty('--sp', String((i + 1) / panes.length));
    prev.disabled = i === 0; next.hidden = i === panes.length - 1;
    if (g && !SK.RM) g.from(panes[i], { y: 24, opacity: 0, duration: .45, ease: 'power3.out', clearProps: 'all' });
    if (i === panes.length - 1) { const pvEl = $('.cf-prev'); pvEl && pvEl.classList.add('is-final'); } else { const pvEl = $('.cf-prev'); pvEl && pvEl.classList.remove('is-final'); }
  };
  next.addEventListener('click', () => { if (msg(true, cur) == null) return; show(Math.min(panes.length - 1, cur + 1)); });
  prev.addEventListener('click', () => { err.textContent = ''; show(Math.max(0, cur - 1)); });
  tabs.forEach((t, k) => t.addEventListener('click', () => { if (k <= cur) return show(k); for (let j = cur; j < k; j++) if (msg(true, j) == null) return show(j); show(k); }));
  wireSend(form, strict => msg(strict), T.cf_subj);
  show(0); preview();
}

/* ── WINKEL: каталог + корзина ── */
const ids = () => Object.keys(S.items).filter(id => S.items[id] && S.items[id].q > 0 && T.prods[id]);
function setQ(id, q) { q = Math.max(0, Math.min(99, q)); if (q === 0) delete S.items[id]; else S.items[id] = { ...(S.items[id] || {}), q }; save(); render(); }
function fly(fromEl) {
  if (!g || SK.RM) return;
  const r = fromEl.getBoundingClientRect(), d = document.createElement('i'); d.className = 'fly';
  d.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 21V3h18"/><path d="M3 3l6 6"/></svg>'; d.style.left = r.left + r.width / 2 + 'px'; d.style.top = r.top + 'px'; document.body.append(d);
  const tgt = ([...$$('[data-cart-n]')].find(b => b.offsetParent && b.getBoundingClientRect().top < innerHeight && b.getBoundingClientRect().top >= 0) || fromEl).getBoundingClientRect();
  g.to(d, { left: tgt.left + tgt.width / 2, top: tgt.top + tgt.height / 2, rotate: 405, scale: .5, duration: .8, ease: 'power2.in', onComplete: () => d.remove() });
}
const list = $('[data-list]'), empty = $('[data-empty]');
function render() {
  const all = ids();
  if (empty) empty.hidden = all.length > 0;
  if (list) {
    list.innerHTML = '';
    all.forEach(id => {
      const it = S.items[id], P = T.prods[id], li = document.createElement('li');
      li.innerHTML = `<b></b><span class="qty"><button type="button" aria-label="−">−</button><b>${it.q}</b><button type="button" aria-label="+">+</button></span><input type="text" maxlength="80">`;
      li.querySelector('b').textContent = P.n;
      const inp = li.querySelector('input'); inp.placeholder = T.or_note; inp.value = it.note || ''; inp.setAttribute('aria-label', T.or_note + ' — ' + P.n);
      inp.addEventListener('input', () => { it.note = inp.value; save(); });
      const [dec, inc] = li.querySelectorAll('.qty button'); dec.addEventListener('click', () => setQ(id, it.q - 1)); inc.addEventListener('click', () => setQ(id, it.q + 1));
      list.append(li);
    });
  }
  $$('.tag').forEach(c => { const it = S.items[c.dataset.id], q = it ? it.q : 0;
    c.classList.toggle('is-in', q > 0); $('[data-add]', c).hidden = q > 0; $('.qty', c).hidden = q === 0; $('[data-q]', c).textContent = q; });
}
function winkel() {
  const cards = $$('.tag'); if (!cards.length) return;
  cards.forEach(c => {
    const id = c.dataset.id;
    $('[data-add]', c).addEventListener('click', e => { setQ(id, 1); fly(e.currentTarget); if (g && !SK.RM) g.fromTo(c, { rotate: -3 }, { rotate: 0, duration: 1.1, ease: 'elastic.out(1,.35)' }); });
    $('[data-inc]', c).addEventListener('click', () => setQ(id, (S.items[id]?.q || 0) + 1));
    $('[data-dec]', c).addEventListener('click', () => setQ(id, (S.items[id]?.q || 0) - 1));
  });
  const chips = $$('.chip'), heads = $$('.cat-h');
  function filter(f) {
    chips.forEach(c => c.classList.toggle('is-on', c.dataset.f === f));
    const all = [...cards, ...heads], Flip = window.Flip, state = Flip && g && !SK.RM ? Flip.getState(all) : null;
    all.forEach(el => el.style.display = (f === 'all' || el.dataset.cat === f) ? '' : 'none');
    if (state) Flip.from(state, { duration: .6, ease: 'power2.inOut', scale: true, onEnter: els => g.fromTo(els, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .55 }), onLeave: els => g.to(els, { opacity: 0, duration: .2 }) });
    window.ScrollTrigger && setTimeout(() => window.ScrollTrigger.refresh(), 650);
  }
  chips.forEach(c => c.addEventListener('click', () => { filter(c.dataset.f); const d = $('[data-tags]'), y = d.getBoundingClientRect().top + scrollY - 160; if (scrollY > y) (SK.lenis ? SK.lenis.scrollTo(y) : scrollTo(0, y)); }));
  const or = $('[data-or]');
  if (or) {
    const err = $('[data-err]', or), f = n => or.elements[n];
    ['naam', 'tel', 'opm'].forEach(k => { if (S.form[k] != null) f(k).value = S.form[k]; f(k).addEventListener('input', () => { S.form[k] = f(k).value; save(); }); });
    const msg = strict => {
      err.textContent = ''; invalid(f('naam'), false);
      if (strict && !ids().length) { err.textContent = T.err_empty; return null; }
      if (strict && !f('naam').value.trim()) { invalid(f('naam'), true); err.textContent = T.err_name; f('naam').focus(); return null; }
      const lijst = ids().map(id => `– ${S.items[id].q} × ${T.prods[id].n}${S.items[id].note ? ' — ' + S.items[id].note : ''}`).join('\n') || '—';
      const tel = f('tel').value.trim();
      return T.or_msg.replace('{lijst}', lijst).replace('{naam}', (f('naam').value.trim() || '—') + (tel ? ' (' + tel + ')' : '')).replace('{opm}', f('opm').value.trim() || '—');
    };
    wireSend(or, msg, T.or_subj);
    const cl = $('[data-clear]', or); cl && cl.addEventListener('click', () => { S.items = {}; save(); render(); });
  }
}
configurator(); winkel(); render();
addEventListener('storage', e => { if (e.key === SK.KEY) { S = store.get(); S.items = S.items || {}; S.form = S.form || {}; render(); } });
