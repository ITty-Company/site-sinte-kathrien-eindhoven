// «De Lijst» — процедурная рама 40×50 cm, Three.js r170. Собрана «как в мастерской»: 4 планки (профиль Shape → Extrude, концы срезаны 45° = verstek),
// V-nagels в углах (InstancedMesh), стекло (transmission), паспарту со скошенным окном (белая кромка), акварель (canvas), крафт-задник, кольца + тросик.
// mode 'scroll' (главная): поза = чистая функция прогресса секции (?p=0.5 — стоп-кадр; скролл назад восстанавливает всё).
//   0–.14 рама показывает спину и переворачивается · .14–.3 разлёт на 7 слоёв (планки — по диагоналям) · .32–.74 камера у каждого слоя ·
//   .76–.86 сборка, швы вспыхивают · .86–1 рама висит на стене из ~120 уголков-образцов; клик по уголку = цвет рамы.
// mode 'config' (lijsten-op-maat): рама спереди, медленно покачивается; цвет/ширина/паспарту/стекло — из конфигуратора (событие sk:config).
// Mobile: без теней/bloom/transmission, меньше уголков, DPR ≤ 1.25, выноски скрыты (названия — в панели).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SK = window.SK || {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const span = (p, a, b) => ss((p - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 1935; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ── canvas-текстуры ── */
function tex(w, h, paint, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); paint(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); }
  return t;
}
// акварель: плоский голландский пейзаж — низкий горизонт, широкое небо, башня, дерево, канал
const watercolor = (hi) => tex(hi ? 768 : 384, hi ? 960 : 480, (x, w, h) => {
  x.fillStyle = '#f6f1e4'; x.fillRect(0, 0, w, h);
  const blob = (cx, cy, rx, ry, col, a) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); for (let k = 0; k <= 24; k++) { const t = k / 24 * Math.PI * 2, r = 1 + (rnd() - .5) * .25; x.lineTo(cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r); } x.fill(); };
  const hz = h * .6;
  let gr = x.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, 'rgba(120,160,200,.75)'); gr.addColorStop(.7, 'rgba(240,220,170,.6)'); gr.addColorStop(1, 'rgba(250,236,200,.5)');
  x.fillStyle = gr; x.fillRect(0, 0, w, hz);
  for (let i = 0; i < 14; i++) blob(rnd() * w, h * (.08 + rnd() * .3), w * (.08 + rnd() * .14), h * (.025 + rnd() * .03), '#ffffff', .35);
  for (let i = 0; i < 6; i++) blob(rnd() * w, h * (.12 + rnd() * .2), w * (.1 + rnd() * .1), h * .02, '#5d7fa6', .12);
  const fields = ['#9db46a', '#c9b45a', '#7f9a55', '#b9a24e', '#8da866', '#a8b870'];
  for (let i = 0; i < 9; i++) { x.globalAlpha = .55; x.fillStyle = fields[i % fields.length]; x.beginPath(); const y0 = hz + i * (h - hz) / 9; x.moveTo(0, y0); x.lineTo(w, y0 - 6 + rnd() * 12); x.lineTo(w, y0 + (h - hz) / 9 + 8); x.lineTo(0, y0 + (h - hz) / 9 + 2); x.fill(); }
  x.globalAlpha = .7; x.strokeStyle = '#6f93b8'; x.lineWidth = w * .03; x.beginPath(); x.moveTo(w * .1, h); x.quadraticCurveTo(w * .45, h * .78, w * .62, hz + 4); x.stroke();
  x.globalAlpha = .85; x.fillStyle = '#4a4f5a';   // скайлайн: башня + дома
  x.fillRect(w * .66, hz - h * .2, w * .035, h * .2); x.beginPath(); x.moveTo(w * .66, hz - h * .2); x.lineTo(w * .6775, hz - h * .29); x.lineTo(w * .695, hz - h * .2); x.fill();
  for (let i = 0; i < 7; i++) { const bx = w * (.5 + i * .05), bh = h * (.02 + rnd() * .03); x.fillRect(bx, hz - bh, w * .04, bh); }
  x.globalAlpha = .75; x.strokeStyle = '#4b3a2a'; x.lineWidth = w * .008; x.beginPath(); x.moveTo(w * .24, hz + 6); x.lineTo(w * .25, hz - h * .1); x.stroke();
  for (let i = 0; i < 10; i++) blob(w * (.25 + (rnd() - .5) * .1), hz - h * (.1 + rnd() * .06), w * .04, h * .025, '#5f7a3e', .35);
  x.globalAlpha = .08; for (let i = 0; i < 2500; i++) { x.fillStyle = rnd() > .5 ? '#000' : '#fff'; x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  x.globalAlpha = 1;
});
const kraft = () => tex(256, 320, (x, w, h) => { x.fillStyle = '#b48a5a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { x.fillStyle = rnd() > .5 ? 'rgba(90,60,30,.18)' : 'rgba(255,230,190,.14)'; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1); }
  x.fillStyle = 'rgba(240,226,196,.9)'; x.fillRect(0, 0, w, 16); x.fillRect(0, h - 16, w, 16); x.fillRect(0, 0, 16, h); x.fillRect(w - 16, 0, 16, h); });
const plaster = () => tex(512, 512, (x, w, h) => { x.fillStyle = '#ece6d8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() > .5 ? 'rgba(160,140,110,.07)' : 'rgba(255,255,255,.12)'; x.fillRect(rnd() * w, rnd() * h, 2, 2); } }, [3, 3]);
const gesso = () => tex(256, 64, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const v = 200 + rnd() * 55 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1); } }, [6, 1]);

/* ── геометрия ── */
const OW = 4.0, OH = 5.0, MD = .28;     // рама 40×50 cm (1 = 10 cm), глубина профиля 2.8 cm
const phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
function mesh(geo, mat, cast = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; }
// профиль багета: u — от внешнего края (0) к внутреннему (MW), v — от спинки (0) к лицу; шпунт (sponning) сзади у внутреннего края
function profile(MW) {
  const s = new THREE.Shape(), r = MW / .42;
  s.moveTo(0, 0); s.lineTo(MW - .07 * r, 0); s.lineTo(MW - .07 * r, .09); s.lineTo(MW, .09); s.lineTo(MW, .15);
  s.quadraticCurveTo(MW - .005, .2, MW - .045 * r, .205);
  s.bezierCurveTo(MW - .14 * r, .33, .22 * r, .17, .12 * r, .27);
  s.quadraticCurveTo(.06 * r, .31, .02, .29); s.lineTo(0, .25); s.lineTo(0, 0);
  return s;
}
// планка длиной L с концами, срезанными под 45°: вершины торцов сдвигаются на u (внутренний край короче)
function barGeo(L, MW) {
  const g = new THREE.ExtrudeGeometry(profile(MW), { depth: L, bevelEnabled: false, curveSegments: 10, steps: 1 });
  const a = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i), v = a.getY(i); let z = a.getZ(i);
    z = z < L / 2 ? u : L - u;
    a.setXYZ(i, z - L / 2, -u, v);     // X — вдоль планки, -Y — внутрь рамы, Z — к зрителю
    uv.setXY(i, (z / L) * 6, v * 4);
  }
  g.computeVertexNormals(); return g;
}
function buildFrame(Q) {
  const M = {
    gold: phys({ color: '#B8862B', metalness: .88, roughness: .3, clearcoat: .6, clearcoatRoughness: .2, envMapIntensity: 1.5, roughnessMap: gesso() }),
    nail: phys({ color: '#9aa0a6', metalness: .95, roughness: .3 }),
    glass: Q.hi ? phys({ color: '#e8f0f4', metalness: 0, roughness: .03, transparent: true, opacity: .14, depthWrite: false, clearcoat: 1, clearcoatRoughness: .03, specularIntensity: 1, envMapIntensity: 1.6 })
                : phys({ color: '#dfeaf0', metalness: 0, roughness: .05, transparent: true, opacity: .18, depthWrite: false }),
    pp: std({ color: '#F4F1EA', roughness: .95 }), core: std({ color: '#ffffff', roughness: .85 }),
    art: std({ map: watercolor(Q.hi), roughness: .92 }),
    back: std({ map: kraft(), roughness: 1 }),
    brass: phys({ color: '#c9a04a', metalness: .9, roughness: .28 }), cord: std({ color: '#d8d2c4', roughness: .8 }),
  };
  const layers = []; const L = fn => { const g = new THREE.Group(); fn(g); layers.push(g); return g; };
  // 0 — Lijst: 4 планки; у каждой своя «внутрь»-ось для разлёта по диагонали
  L(g => {
    const bars = []; g.userData.bars = bars; g.userData.MW = .42;
    const mk = () => {
      bars.forEach(b => { g.remove(b); b.geometry.dispose(); }); bars.length = 0;
      const MW = g.userData.MW;
      [[0, OH / 2, 0, OW], [OW / 2, 0, -Math.PI / 2, OH], [0, -OH / 2, Math.PI, OW], [-OW / 2, 0, Math.PI / 2, OH]].forEach(([x, y, rz, len]) => {
        const b = mesh(barGeo(len, MW), M.gold); b.position.set(x, y, 0); b.rotation.z = rz; b.userData.base = V(x, y, 0); b.userData.out = V(x, y, 0).normalize(); g.add(b); bars.push(b);
      });
    };
    g.userData.rebuild = mk; mk();
  });
  // 1 — Hoekverbinding: 2 V-nagels в каждом углу (InstancedMesh), со спинки
  L(g => {
    const s = new THREE.Shape(); s.moveTo(-.07, .05); s.lineTo(0, -.03); s.lineTo(.07, .05); s.lineTo(.055, .05); s.lineTo(0, -.012); s.lineTo(-.055, .05);
    const vg = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); vg.translate(0, 0, -.03);
    const im = new THREE.InstancedMesh(vg, M.nail, 8), d = new THREE.Object3D();
    [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([sx, sy], k) => [0, 1].forEach(j => {
      const inset = .1 + j * .12; d.position.set(sx * (OW / 2 - inset), sy * (OH / 2 - inset), .02); d.rotation.set(0, 0, Math.atan2(sy, sx) - Math.PI / 4 + Math.PI / 2); d.scale.setScalar(1.3); d.updateMatrix(); im.setMatrixAt(k * 2 + j, d.matrix);
    }));
    im.castShadow = true; g.add(im);
  });
  const IW = OW - .7, IH = OH - .7;   // размер «внутри шпунта»
  // 2 — Glas
  L(g => { const bg = new THREE.BoxGeometry(IW, IH, .02), gl = mesh(bg, M.glass, false); gl.position.z = .085; g.add(gl);
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(bg), new THREE.LineBasicMaterial({ color: '#e8f4ff', transparent: true, opacity: .55 })); ed.position.z = .085; g.add(ed); });
  // 3 — Passe-partout: окно со скошенной кромкой 45°, белая кромка-«кернок»
  L(g => {
    const s = new THREE.Shape(); s.moveTo(-IW / 2, -IH / 2); s.lineTo(IW / 2, -IH / 2); s.lineTo(IW / 2, IH / 2); s.lineTo(-IW / 2, IH / 2); s.lineTo(-IW / 2, -IH / 2);
    const ww = IW - 1.1, wh = IH - 1.3, oy = .1, hole = new THREE.Path();
    hole.moveTo(-ww / 2, -wh / 2 + oy); hole.lineTo(-ww / 2, wh / 2 + oy); hole.lineTo(ww / 2, wh / 2 + oy); hole.lineTo(ww / 2, -wh / 2 + oy); hole.lineTo(-ww / 2, -wh / 2 + oy); s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 1, curveSegments: 1 });
    const pp = mesh(geo, [M.pp, M.core]); pp.position.z = .05; g.add(pp); g.userData.pp = pp; g.userData.win = { ww, wh, oy };
  });
  // 4 — Uw werk: акварель
  L(g => { const a = mesh(new THREE.PlaneGeometry(IW - .9, IH - 1.1), M.art, false); a.position.set(0, .1, .03); g.add(a); });
  // 5 — Rugwand: крафт-картон + бумажная лента «stofdicht»
  L(g => { const b = mesh(new THREE.BoxGeometry(IW + .08, IH + .08, .03), [M.back, M.back, M.back, M.back, M.back, M.back]); b.position.z = .0; g.add(b); });
  // 6 — Ophangsysteem: 2 латунных кольца + тросик с провисом
  L(g => {
    const y = IH * .22, x = IW / 2 - .35;
    [-1, 1].forEach(s => { const r = mesh(new THREE.TorusGeometry(.07, .014, 10, 24), M.brass); r.position.set(s * x, y, -.04); g.add(r);
      const pl = mesh(new THREE.BoxGeometry(.05, .12, .01), M.brass); pl.position.set(s * x, y - .09, -.025); g.add(pl); });
    const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16, xx = -x + 2 * x * t; pts.push(V(xx, y + .02 + Math.pow(Math.abs(t - .5) * 2, 2) * .9 - .9 + .62, -.06)); }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, .008, 6), M.cord));
    g.userData.ring = V(x, y, -.04);
  });
  return { layers, M };
}

/* ── сцена ── */
export function initLijst(root, mode = 'scroll') {
  const cv = root.querySelector('.k3-cv'); if (!cv) return;
  const mob = matchMedia('(max-width: 760px)').matches || matchMedia('(pointer:coarse)').matches, RM = !!SK.RM, SCROLL = mode === 'scroll';
  const Q = { hi: !mob, dpr: Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75) };
  let R;
  try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: !mob, powerPreference: 'high-performance', alpha: false }); if (!R.capabilities.isWebGL2) throw 0; }
  catch (e) { (root.closest('.k3') || root).classList.add('no-gl'); return; }
  R.setPixelRatio(Q.dpr); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.outputColorSpace = THREE.SRGBColorSpace;
  R.shadowMap.enabled = Q.hi; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const BG = SCROLL ? '#1C1A1F' : '#231c18';
  const S = new THREE.Scene(); S.background = new THREE.Color(BG); S.fog = new THREE.Fog(BG, 9, 22);
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  const C = new THREE.PerspectiveCamera(32, 1, .05, 60);
  S.add(new THREE.HemisphereLight('#fff1d6', '#1c1a1f', .6));
  const key = new THREE.DirectionalLight('#ffe2b0', 2.6); key.position.set(3.5, 5, 6); key.castShadow = Q.hi; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: .5, far: 20 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; S.add(key);
  const rim = new THREE.DirectionalLight('#8fa6d8', 1.0); rim.position.set(-5, 2, -3); S.add(rim);
  const spot = new THREE.SpotLight('#ffcf80', 0, 9, .5, .6, 1.2); spot.position.set(0, 3.6, 1.2); S.add(spot); S.add(spot.target);   // латунная подсветка картины на стене

  const WALLZ = -2.7;
  const wall = mesh(new THREE.PlaneGeometry(26, 14), std({ map: plaster(), roughness: .95, color: SCROLL ? '#5c4f44' : '#3e3530' }), false); wall.position.z = WALLZ; S.add(wall);
  // стена уголков-образцов: L-уголки (2 бруска с косым стыком), InstancedMesh, цвета багета
  const CC = ['#B8862B', '#1F1C1A', '#B98D58', '#5A3A26', '#A9ADB0', '#EEE9DF', '#8a6a2a', '#3A2A21', '#c9a96b', '#24427A', '#6b4a2a', '#d6c09a'];
  const cg = (() => { const a = new THREE.BoxGeometry(.62, .1, .07); a.translate(.31, 0, 0); const b = new THREE.BoxGeometry(.1, .62, .07); b.translate(0, .31, 0); return mergeGeometries([a, b]); })();
  const cols = Q.hi ? 16 : 9, rows = Q.hi ? 9 : 7, NC = cols * rows;
  const corners = new THREE.InstancedMesh(cg, phys({ roughness: .4, metalness: .35, clearcoat: .4 }), NC);
  const cdat = [], d0 = new THREE.Object3D(), ccol = new THREE.Color();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = r * cols + c, x = (c - (cols - 1) / 2) * .9 + (r % 2) * .2, y = (r - (rows - 1) / 2) * .82 + .4;
    const skip = Math.abs(x) < 2.7 && Math.abs(y - .1) < 3.2;    // в центре — место для рамы
    d0.position.set(x, y, WALLZ + .04); d0.rotation.set(0, 0, -Math.PI * .75); d0.scale.setScalar(skip ? 0.0001 : 1); d0.updateMatrix(); corners.setMatrixAt(i, d0.matrix);
    const col = CC[(i * 7 + r) % CC.length]; corners.setColorAt(i, ccol.set(col)); cdat.push({ col, skip });
  }
  corners.castShadow = Q.hi; S.add(corners);

  const rig = new THREE.Group(); S.add(rig);
  const { layers, M } = buildFrame(Q); layers.forEach(l => rig.add(l));
  layers.forEach(layer => { const mats = new Map(); layer.traverse(o => { if (!o.material) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!mats.has(m)) mats.set(m, { m, c: m.color.clone() }); }); });
    layer.userData.mats = [...mats.values()]; layer.userData.dim = 0; });
  const gold = layers[0].userData.mats.find(q => q.m === M.gold);
  const contact = mesh(new THREE.PlaneGeometry(6.5, 7.5), new THREE.MeshBasicMaterial({ map: tex(128, 128, x => { const gr = x.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }), false);
  contact.position.z = WALLZ + .01; S.add(contact);

  // позы: собранная рама и разлёт (в координатах rig)
  // разлёт по диагонали к камере: стекло/паспарту/работа — лесенкой вперёд, задник и подвес выходят из стопки (сначала назад, потом вбок-вперёд)
  // и разворачиваются лицом к зрителю — каждый из 7 слоёв читается, стена позади не мешает
  let EXP = [], EXR = [];
  const ANCH = [V(OW / 2 - .3, OH / 2 - .05, .28), V(OW / 2 - .12, OH / 2 - .12, .05), V(OW / 2 - .7, OH / 2 - .75, .09), V(OW / 2 - .55, -OH / 2 + .6, .06), V(.7, .9, .03), V(OW / 2 - .5, OH / 2 - .6, .02), V(OW / 2 - .7, OH * .17, -.05)];
  const FOC = [0, 1, 2, 3, 4, 5, 6];
  let W = 1, H = 1;
  const port = () => W / H < .8;
  const wide = () => { const a = W / H; return a < .6 ? 2.0 : a < .8 ? 1.6 : a < 1.2 ? 1.3 : a < 1.5 ? 1.1 : 1; };
  function layout() {
    const P = port();
    EXP = [V(0, 0, 0), V(.9, 1.0, .35), V(-.2, .35, 2.3), V(0, .15, 1.45), V(.1, 0, .6), P ? V(.5, -4.6, .9) : V(4.6, -.9, .8), P ? V(-.2, 4.4, 1.0) : V(-4.5, -.5, .9)];
    EXR = [0, 0, -.08, .08, -.08, P ? 0 : -.22, P ? 0 : .22];
  }
  const CO = [V(0, 0, 0), V(OW / 2 - .15, OH / 2 - .15, 0), V(0, 0, 0), V(0, 0, 0), V(0, .1, 0), V(0, 0, 0), V(0, .5, 0)];
  const ctr = i => EXP[i].clone().add(CO[i]);
  function camKeys() {
    layout();
    const k = wide(), P = port(), lx = P ? 0 : .9, all = P ? { pos: V(3.2, 1.4, 13 * k), look: V(0, -.1, .6) } : { pos: V(6.2, 2.8, 13.8 * k), look: V(0, -.25, .6) }, ks = [
      { p: 0, pos: V(-3.4 - lx, 1.8, 9.6 * k), look: V(-lx, 0, 0) }, { p: .05, pos: V(-2.8 - lx, 1.5, 9.2 * k), look: V(-lx, 0, 0) },
      { p: .14, pos: V(.4 - lx * .6, .5, 10.5 * k), look: V(-lx * .6, 0, 0) },
      { p: .3, ...all }];
    const DIR = [V(.55, .22, .8), V(.55, .22, .8), V(.55, .22, .8), V(.55, .22, .8), V(.55, .22, .8), V(.22, .15, 1), V(-.25, .15, 1)], DIST = [10, 3.2, 6.6, 6.6, 6.4, 9.2, 7.4];
    FOC.forEach((li, r) => { const c = ctr(li), a = .32 + r * .06, dir = DIR[li].clone().normalize();   // у каждого слоя — пауза камеры (2 одинаковых ключа)
      const pos = c.clone().add(dir.multiplyScalar(DIST[li] * (P ? 1.45 : 1) * (k > 1.2 ? 1.12 : 1))), look = c.clone().add(V(P ? 0 : -.5, 0, 0));
      ks.push({ p: a + .014, pos, look }, { p: a + .046, pos: pos.clone(), look: look.clone() }); });
    ks.push({ p: .76, ...all }, { p: .86, pos: V(.3, .3, 10.8 * k), look: V(0, 0, 0) },
             { p: .93, pos: V(1.2, .9, 10.4 * k + WALLZ * .2), look: V(0, .2, WALLZ + .3) }, { p: 1, pos: V(.4, .6, 11.6 * k), look: V(0, .1, WALLZ + .3) });
    return ks;
  }
  let KEYS = [];
  function camAt(p) {
    let a = KEYS[0], b = KEYS[KEYS.length - 1];
    for (let i = 0; i < KEYS.length - 1; i++) if (p >= KEYS[i].p && p <= KEYS[i + 1].p) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = ss((p - a.p) / ((b.p - a.p) || 1));
    return { pos: a.pos.clone().lerp(b.pos, t), look: a.look.clone().lerp(b.look, t) };
  }
  const focusAt = p => (p < .32 || p >= .74) ? -1 : FOC[clamp(Math.floor((p - .32) / .06), 0, 6)];
  const explodeAt = (p, i) => { const d = i * .012; return span(p, .15 + d, .29 + d) * (1 - span(p, .75 + d * .5, .85 + d * .5)); };
  const flipAt = p => SCROLL ? span(p, .04, .14) : 1;
  const hangAt = p => SCROLL ? span(p, .86, .95) : 0;

  // postFX: bloom + grade (виньетка, зерно, тёплая цветокоррекция, диагональный блик по шву)
  let comp = null, grade = null, bloom = null;
  if (Q.hi) try {
    comp = new EffectComposer(R); comp.addPass(new RenderPass(S, C));
    bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), .22, .5, .88); comp.addPass(bloom);
    comp.addPass(new OutputPass());
    grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uWave: { value: -1 }, uRes: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D tDiffuse;uniform float uTime,uWave;uniform vec2 uRes;varying vec2 vUv;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        void main(){vec4 c=texture2D(tDiffuse,vUv);vec2 q=vUv-.5;q.x*=uRes.x/uRes.y;float d=length(q);
          c.rgb*=mix(.6,1.,smoothstep(.95,.22,d));
          c.rgb=mix(c.rgb,c.rgb*vec3(1.06,1.,.92),.35);
          float w=uWave<0.?0.:exp(-pow(((vUv.x+vUv.y)*.5-uWave*1.5+.25)*9.,2.))*.2;c.rgb+=w*vec3(1.,.84,.5);
          c.rgb+=(h(vUv*uRes+uTime)-.5)*.04;gl_FragColor=c;}` });
    comp.addPass(grade);
  } catch (e) { comp = null; }
  function size() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; R.setSize(W, H, false); C.aspect = W / H; C.updateProjectionMatrix(); if (comp) { comp.setSize(W, H); comp.setPixelRatio(Q.dpr); } if (grade) grade.uniforms.uRes.value.set(W, H); KEYS = camKeys(); const k = wide(); S.fog.near = 12 * k; S.fog.far = 34 * k; }
  addEventListener('resize', size); size();

  // DOM: выноски
  const labs = SCROLL ? [...root.querySelectorAll('.klab')] : [];
  const svg = root.querySelector('.k3-lines'), lines = [];
  if (svg) labs.forEach(() => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'), c = document.createElementNS('http://www.w3.org/2000/svg', 'rect'); c.setAttribute('width', 7); c.setAttribute('height', 7); svg.append(l, c); lines.push([l, c]); });
  const head = root.querySelector('.k3-head'), panel = root.querySelector('.k3-panel'), end = root.querySelector('.k3-end'), prog = [...root.querySelectorAll('.kp-sl i')];
  const kpN = root.querySelector('[data-kp-n]'), kpT = root.querySelector('[data-kp-t]'), kpD = root.querySelector('[data-kp-d]');
  const endH = end && end.querySelector('.vs');
  const sec = root.closest('section') || root;
  const sTop = () => sec.getBoundingClientRect().top + scrollY;
  const goLayer = li => { const p = .32 + (li + .5) * .06, y = sTop() + p * (sec.offsetHeight - innerHeight); SK.lenis ? SK.lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' }); };
  let hoverDom = -1;
  labs.forEach((b, k) => { b.addEventListener('click', () => goLayer(k)); b.addEventListener('mouseenter', () => hoverDom = k); b.addEventListener('mouseleave', () => hoverDom = -1); });

  // пружины и курсор (аддитивно поверх позы)
  const spr = layers.map(() => ({ x: 0, v: 0 })), tilt = { x: 0, y: 0, vx: 0, vy: 0 };
  const mouse = new THREE.Vector2(9, 9), ray = new THREE.Raycaster(); let hover = -1, hoverC = -1, mx = .5, my = .5;
  const pointerEl = SCROLL ? root : (root.closest('section') || root);
  pointerEl.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height; mouse.set(mx * 2 - 1, -(my * 2 - 1)); });
  pointerEl.addEventListener('pointerleave', () => { mouse.set(9, 9); hover = -1; hoverC = -1; SK.cursorLabel && SK.cursorLabel(null); });
  const boxes = layers.map(() => new THREE.Box3());
  function pick() {
    hoverC = -1; if (mouse.x > 5) return -1; ray.setFromCamera(mouse, C); let best = -1, bd = 1e9; const hit = new THREE.Vector3();
    layers.forEach((l, i) => { boxes[i].setFromObject(l).expandByScalar(.01); if (ray.ray.intersectBox(boxes[i], hit)) { const d = hit.distanceTo(C.position); if (d < bd) { bd = d; best = i; } } });
    if (SCROLL && hangAt(ps) > .5) { const h = ray.intersectObject(corners, false)[0]; if (h && h.instanceId != null && !cdat[h.instanceId].skip && h.distance < bd) { hoverC = h.instanceId; best = -1; } }
    return best;
  }
  function setColor(col) {
    const c = new THREE.Color(col), metal = ['#B8862B', '#A9ADB0', '#8a6a2a', '#c9a96b'].includes(col);
    gold.c.copy(c); M.gold.color.copy(c); M.gold.metalness = metal ? .88 : .1; M.gold.roughness = metal ? .3 : .55; M.gold.clearcoat = metal ? .5 : .3;
    seam = 1;
  }
  let seam = 0;
  cv.addEventListener('click', () => {
    if (hoverC >= 0) { setColor(cdat[hoverC].col); dispatchEvent(new CustomEvent('sk:corner', { detail: cdat[hoverC].col })); return; }
    if (SCROLL && hover >= 0 && focusAt(ps) >= -1 && explodeAt(ps, hover) > .5) goLayer(hover);
  });
  // config: конфигуратор управляет рамой
  if (!SCROLL) addEventListener('sk:config', e => {
    const d = e.detail || {}; if (d.lijst) setColor(d.lijst);
    if (d.breed) { const mw = .22 + d.breed * .055; if (Math.abs(mw - layers[0].userData.MW) > .001) { layers[0].userData.MW = mw; layers[0].userData.rebuild(); } }
    const pp = layers[3].userData.pp; pp.visible = !!d.pp; if (d.pp) { M.pp.color.set(d.pp); layers[3].userData.mats.forEach(q => { if (q.m === M.pp) q.c.set(d.pp); }); }
    layers[2].visible = d.glas !== 'geen';
  });

  const P0 = SK.Q && SK.Q.get('p'); const frozen = P0 != null && SCROLL;
  function progress() { if (!SCROLL) return 0; const r = sec.getBoundingClientRect(); return clamp(-r.top / Math.max(1, sec.offsetHeight - innerHeight)); }
  let lastR = 0, ps = frozen ? +P0 : progress(), vis = true, last = performance.now(), clock = 0, lastF = -2, slowT = 0, fastT = 0, fAmt = 0, endOn = false;
  new IntersectionObserver(([e]) => vis = e.isIntersecting, { rootMargin: '15% 0px' }).observe(root);
  const tmp = new THREE.Vector3();

  function pose(p, dt) {
    const f = SCROLL ? focusAt(p) : -1, kf = frozen || RM ? 1 : 1 - Math.exp(-6 * dt);
    fAmt += ((f >= 0 ? 1 : 0) - fAmt) * kf;
    const flip = flipAt(p), hang = hangAt(p);
    // переворот: спина → лицо; поворот вокруг Y
    rig.rotation.set(SCROLL ? (1 - flip) * .25 : 0, SCROLL ? Math.PI * (1 - flip) : Math.sin(clock * .35) * (RM ? 0 : .28) - .18, 0);
    rig.position.set(0, SCROLL ? hang * .1 : 0, SCROLL ? hang * (WALLZ + .25) : 0);
    layers.forEach((Lr, i) => {
      const e = SCROLL ? explodeAt(p, i) : 0;
      Lr.userData.f = (Lr.userData.f || 0) + ((i === f ? 1 : 0) - (Lr.userData.f || 0)) * kf;
      const lift = spr[i].x + Lr.userData.f * .12;
      if (i === 0) {   // планки уходят по диагоналям наружу: верстак 45° раскрывается
        Lr.userData.bars.forEach(b => { b.position.copy(b.userData.base).addScaledVector(b.userData.out, e * .75 + lift * .5); b.position.z = e * .05; });
        Lr.position.set(0, 0, 0);
      } else {
        Lr.position.copy(EXP[i]).multiplyScalar(e);
        if (i >= 5) Lr.position.z -= Math.sin(Math.PI * e) * 1.1;   // выходит из стопки через «назад»: без пересечений с планками
        Lr.position.z += lift;
      }
      Lr.rotation.y = EXR[i] * e;
      const dim = fAmt * (1 - Lr.userData.f) * .7;
      if (Math.abs(dim - Lr.userData.dim) > .002) { Lr.userData.dim = dim; Lr.userData.mats.forEach(q => { if (q.m.transmission) return; q.m.color.copy(q.c).multiplyScalar(1 - dim); }); }
    });
    // шов вспыхивает при сборке и при смене цвета
    const join = SCROLL ? Math.sin(span(p, .82, .9) * Math.PI) : 0;
    seam = Math.max(0, seam - dt * 1.2);
    M.gold.emissive.setRGB(1, .75, .35).multiplyScalar((join + seam) * .18);
    spot.intensity = (Q.hi ? 11 : 8) * hang + (SCROLL ? 0 : 10); spot.target.position.set(0, 0, SCROLL ? WALLZ : 0);
    contact.material.opacity = SCROLL ? hang : 0;
    if (grade) grade.uniforms.uWave.value = SCROLL && p > .82 && p < .93 ? span(p, .82, .92) : -1;
    if (bloom) bloom.strength = .18 + join * .35;
    if (SCROLL) { const c = camAt(p); C.position.copy(c.pos); C.lookAt(c.look); }
    else { const k = wide(); C.position.set(port() ? 0 : -1.4, .3, 11.5 * k); C.lookAt(port() ? 0 : -1.4, port() ? -1.7 : 0, 0); rig.position.x = port() ? 0 : 1.6 * Math.min(1, W / H / 1.6); }
    return { f };
  }

  function labels(p, st) {
    if (!SCROLL) return;
    if (head) head.style.opacity = String(1 - span(p, .1, .16));
    const eo = p > .9;
    if (end && eo !== endOn) { endOn = eo; end.classList.toggle('is-on', eo); if (endH && SK.verstek) SK.verstek(endH, eo, !eo); }
    const show = span(p, .25, .31) * (1 - span(p, .74, .78));
    prog.forEach((s, k) => s.classList.toggle('on', st.f >= k));
    if (panel) panel.classList.toggle('is-on', st.f >= 0);
    if (st.f !== lastF) { lastF = st.f; if (st.f >= 0 && labs[st.f]) { kpN.textContent = '0' + (st.f + 1) + ' / 07'; kpT.textContent = labs[st.f].querySelector('b').textContent; kpD.textContent = labs[st.f].querySelectorAll('span')[1].textContent; } }
    if (!labs.length || getComputedStyle(labs[0].parentElement).display === 'none') return;
    const pts = labs.map((_, k) => { const Lr = layers[k]; tmp.copy(ANCH[k]); if (k === 0) tmp.add(Lr.userData.bars[0].position).sub(Lr.userData.bars[0].userData.base); Lr.localToWorld(tmp); tmp.project(C); const x = (tmp.x * .5 + .5) * W; return { k, x, y: (-tmp.y * .5 + .5) * H, left: x < W * .52 }; });
    ['L', 'R'].forEach(sd => {
      const col = pts.filter(q => (sd === 'L') === q.left).sort((a, b) => a.y - b.y); let minY = 110;
      col.forEach(q => { q.ly = Math.max(minY, Math.min(H - 150, q.y - 30)); minY = q.ly + 70; });
      for (let k = col.length - 1, maxY = H - 150; k >= 0; k--) { col[k].ly = Math.min(col[k].ly, maxY); maxY = col[k].ly - 70; }
    });
    pts.forEach(q => {
      const el = labs[q.k], lx = q.left ? Math.max(16, Math.min(W * .28, q.x - 320)) : Math.min(W - 250, Math.max(W * .7, q.x + 120));
      const off = st.f >= 0 && st.f !== q.k, o = off ? 0 : show;
      el.style.transform = `translate(${lx.toFixed(1)}px,${q.ly.toFixed(1)}px)`; el.style.opacity = o.toFixed(3); el.style.pointerEvents = o > .3 ? 'auto' : 'none';
      el.classList.toggle('is-focus', st.f === q.k || hoverDom === q.k || hover === q.k);
      const [ln, c] = lines[q.k], ax = q.left ? lx + 236 : lx, ay = q.ly + 22, mxp = q.left ? ax + 18 : ax - 18;
      ln.setAttribute('points', `${ax},${ay} ${mxp},${ay} ${q.x.toFixed(1)},${q.y.toFixed(1)}`); ln.style.opacity = (o * .9).toFixed(3);
      c.setAttribute('x', q.x - 3.5); c.setAttribute('y', q.y - 3.5); c.setAttribute('transform', `rotate(45 ${q.x} ${q.y})`); c.style.opacity = o.toFixed(3);
    });
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const idle = SCROLL && Math.abs((frozen ? +P0 : progress()) - ps) < 1e-4 && hover < 0 && hoverC < 0 && hoverDom < 0 && spr.every(q => Math.abs(q.v) < 1e-3) && fAmt < .01 && seam <= 0;
    if (idle && now - lastR < 32) return; lastR = now;   // в покое — 30 fps
    const dtr = (now - last) / 1000, dt = Math.max(0, Math.min(.05, dtr)); last = now;
    if (!vis || document.hidden) return;
    if (dtr > 1 / 28 && !idle) { slowT += dtr; fastT = 0; if (slowT > 1 && Q.dpr > .9) { Q.dpr = Math.max(.9, Q.dpr - .12); R.setPixelRatio(Q.dpr); size(); slowT = 0; } }
    else { fastT += dtr; slowT = 0; if (fastT > 4 && Q.dpr < Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.75)) { Q.dpr = Math.min(Q.dpr + .06, mob ? 1.25 : 1.75); R.setPixelRatio(Q.dpr); size(); fastT = 0; } }
    if (!frozen && !RM) clock += dt;
    const target = frozen ? +P0 : progress();
    ps += (target - ps) * (frozen || RM ? 1 : 1 - Math.exp(-5 * dt));
    hover = RM ? -1 : pick();
    if (hoverC >= 0) SK.cursorLabel && SK.cursorLabel('kies');
    layers.forEach((_, i) => { const s = spr[i], goal = (i === hover || i === hoverDom) && SCROLL && explodeAt(ps, i) > .5 ? .1 : 0; s.v += ((goal - s.x) * 190 - s.v * 19) * dt; s.x += s.v * dt; });
    const tx = mouse.x > 5 ? 0 : (my - .5) * .08, ty = mouse.x > 5 ? 0 : (mx - .5) * .16;
    tilt.vx += ((tx - tilt.x) * 38 - tilt.vx * 8.5) * dt; tilt.x += tilt.vx * dt; tilt.vy += ((ty - tilt.y) * 38 - tilt.vy * 8.5) * dt; tilt.y += tilt.vy * dt;
    const st = pose(ps, dt);
    if (!RM) { rig.rotation.x += tilt.x; rig.rotation.y += tilt.y; rig.position.y += frozen ? 0 : Math.sin(clock * 1.1) * .015; }
    labels(ps, st);
    if (grade) grade.uniforms.uTime.value = frozen ? 1 : clock;
    if (comp) comp.render(); else R.render(S, C);
  }
  requestAnimationFrame(frame);
  root.classList.add('gl-ok');
  SK.lijst = SK.lijst || []; SK.lijst.push({ mode, get p() { return ps; }, dbg: () => ({ cam: C.position.toArray().map(v => +v.toFixed(2)), layers: layers.map(l => l.position.toArray().map(v => +v.toFixed(3))) }) });
}
