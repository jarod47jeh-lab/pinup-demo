import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* ---------- Les bières : uniquement ce que dit le site de la brasserie ---------- */
const B = [
  { f: 'diva', n: 'Diva', k: 'Blonde', p: '5,5', c: '#FFC933', lab: '#E9C400', h1: 'Fruitée et florale', d: 'Les agrumes arrivent d’abord, les fleurs suivent. Une blonde dorée à 5,5 %.', x: '×3', xt: 'Eau, malts d’orge, levure, et un triple houblonnage.', fm: ['33 cl', '75 cl', 'Fût'] },
  { f: 'muse', n: 'Muse', k: 'Blanche', p: '4,8', c: '#93A9F6', lab: '#3F62D0', h1: 'Orange et coriandre', d: 'Écorce d’orange, douce et amère, puis une pointe épicée. Une blanche à 4,8 %.', x: '×3', xt: 'Eau, malts d’orge, levure, et un triple houblonnage.', fm: ['33 cl', '75 cl', 'Fût'] },
  { f: 'effrontee', n: 'Effrontée', k: 'Rousse', p: '5,7', c: '#FF8A74', lab: '#C81F2C', h1: 'Caramel et épices', d: 'Des malts caramélisés, des épices, des houblons délicats. Une rousse à 5,7 %.', x: '×3', xt: 'Eau, malts d’orge, levure, et un triple houblonnage.', fm: ['33 cl', '75 cl', 'Fût'] },
  { f: 'sauvage', n: 'Sauvage', k: 'IPA', p: '6,2', c: '#AECF55', lab: '#1F6B3A', h1: 'Papaye et mangue', d: 'Fraîcheur résineuse, amertume affirmée, et elle l’assume. Une IPA à 6,2 %.', x: 'cru', xt: 'Eau, malts d’orge, levure, et un houblonnage à cru.', fm: ['33 cl', '75 cl', 'Fût'] },
  { f: 'maia', n: 'Maïa', k: 'Printanière', p: '5,5', c: '#CFA6EE', lab: '#D9652B', h1: 'Légère et florale', d: 'Une étiquette solaire aux airs seventies. Une bière de printemps à 5,5 %.', x: '33', xt: 'Un brassin éphémère, en 33 cl, le temps d’une saison.', fm: ['33 cl'] }
];
const NB = B.length, INK = '#17120E', CREAM = '#FFF6E4';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, mod = j => ((j % NB) + NB) % NB;
const sine = t => -(Math.cos(Math.PI * t) - 1) / 2, io = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, out5 = t => 1 - Math.pow(1 - t, 4);
const src = i => `assets/bottle-${B[i].f}.webp`;

/* ---------- Contenu généré ---------- */
const letters = (el, t) => { el.innerHTML = t.split(' ').map(w => `<span class="w">${[...w].map(c => `<i data-t="${c}">${c}</i>`).join('')}</span>`).join(' '); };
$('#cards').innerHTML = B.map((b, i) => `<article class="card" data-i="${i}" style="--c:${b.c}"><h3>${b.n}</h3><p>${b.k}, ${b.p} %</p><img class="pk" src="${src(i)}" alt="Bouteille de ${b.n}" width="504" height="2048"><div class="fm">${b.fm.map(f => `<button class="chip" data-add="${b.n}, ${f}" data-i="${i}">${f}</button>`).join('')}</div></article>`).join('')
  + `<article class="card pac"><img src="assets/label-pacific.webp" alt="Étiquette de la Pacific Dream, coucher de soleil sur la côte" loading="lazy" width="1118" height="1283"><h3>Pacific Dream</h3><p>Hazy IPA, 6,5 %</p><div class="fm"><button class="chip" data-add="Pacific Dream, 33 cl">33 cl</button></div></article>`;
$('#thumbs').innerHTML = B.map((b, i) => `<button class="th" data-i="${i}" aria-label="Ajouter une ${b.n}"><span style="background:${b.c}"><img src="${src(i)}" alt=""></span><b>${b.n}</b><em></em></button>`).join('');

/* ---------- 3D ---------- */
const canvas = $('#gl');
let R3 = null, scene, cam, bars = [], VW = 0, VH = 0, D = 1500;
const img = s => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = s; });
const TEX = [], SEG = 40;
let PROF;

function profile(im) { // demi-largeur de la bouteille, ligne par ligne, lue sur la photo
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, w, h).data, P = [], N = 110;
  for (let r = 0; r <= N; r++) {
    const y = Math.min(h - 1, Math.round((r / N) * (h - 1))); let a = 0, b = w - 1;
    while (a < w && d[(y * w + a) * 4 + 3] < 200) a++; while (b > a && d[(y * w + b) * 4 + 3] < 200) b--;
    if (a >= b) { a = w * .4; b = w * .6; } P.push([y / h, (a + b) / 2 / w, (b - a) / 2 / w]);
  }
  for (let k = 0; k < 2; k++) for (let i = 2; i < P.length - 2; i++) if (P[i][0] > .09 && P[i][0] < .94) P[i] = [P[i][0], ...[1, 2].map(j => (P[i - 1][j] + P[i][j] * 2 + P[i + 1][j]) / 4)];
  const m = P[P.length - 6]; for (let k = 1; k <= 5; k++) P[P.length - 6 + k] = [P[P.length - 6 + k][0], m[1], m[2] * [1, .995, .985, .96, .9][k - 1]];
  return { P, asp: w / h };
}
function half(pr, back) { // demi-tour de bouteille, la photo projetée de face
  const pos = [], uv = [], idx = [], S = back ? -1 : 1, n = SEG + 1;
  pr.P.forEach(([y, cx, hw]) => { for (let s = 0; s <= SEG; s++) { const a = (s / SEG - .5) * Math.PI, r = hw * pr.asp; pos.push(S * Math.sin(a) * r, .5 - y, S * Math.cos(a) * r); uv.push(cx + Math.sin(a) * hw * .92, 1 - y); } });
  for (let r = 0; r < pr.P.length - 1; r++) for (let s = 0; s < SEG; s++) { const a = r * n + s, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function wrap(g, t, w) { const L = []; let l = ''; for (const m of t.split(' ')) { const n = l ? l + ' ' + m : m; if (l && g.measureText(n).width > w) { L.push(l); l = m; } else l = n; } L.push(l); return L; }
function backArt(im, b) { // contre-étiquette composée avec les informations du site
  const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  const y0 = h * .533, y1 = h * .884, bow = h * .012;
  g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(w / 2, y0 + bow, w, y0); g.lineTo(w, y1); g.quadraticCurveTo(w / 2, y1 + bow * 2.6, 0, y1); g.closePath(); g.save(); g.clip();
  g.fillStyle = b.lab; g.fillRect(0, y0, w, h); g.fillStyle = CREAM; g.beginPath(); g.roundRect(w * .13, y0 + h * .028, w * .74, h * .305, w * .05); g.fill();
  g.fillStyle = INK; g.textAlign = 'center'; const X = w / 2; let y = y0 + h * .073;
  g.font = `${w * .15}px Shrikhand`; g.fillText(b.n, X, y); y += h * .024;
  g.font = `600 ${w * .058}px Outfit`; g.fillText(`${b.k}, ${b.p} % vol.`, X, y); y += h * .014;
  g.fillRect(w * .2, y, w * .6, 3); y += h * .025;
  g.font = `500 ${w * .056}px Outfit`; for (const l of wrap(g, b.xt, w * .62)) { g.fillText(l, X, y); y += h * .0185; } y += h * .003; g.fillRect(w * .2, y, w * .6, 3); y += h * .025;
  g.font = `600 ${w * .052}px Outfit`; for (const l of ['Brassée à Ayguesvives', 'Haute-Garonne']) { g.fillText(l, X, y); y += h * .0175; }
  y += h * .004; g.font = `500 ${w * .042}px Outfit`; for (const l of ['À consommer', 'avec modération']) { g.fillText(l, X, y); y += h * .0145; }
  const s = g.createLinearGradient(0, 0, w, 0); [[0, 'rgba(0,0,0,.5)'], [.12, 'rgba(0,0,0,.12)'], [.3, 'rgba(255,255,255,.14)'], [.5, 'rgba(0,0,0,0)'], [.85, 'rgba(0,0,0,.12)'], [1, 'rgba(0,0,0,.5)']].forEach(a => s.addColorStop(...a)); g.fillStyle = s; g.fillRect(0, y0, w, h);
  g.restore(); return c;
}
const tex = c => { const t = new T.Texture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
async function init3D() {
  R3 = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); R3.toneMapping = T.NoToneMapping;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, 10, 9000);
  const pm = new T.PMREMGenerator(R3); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.add(new T.AmbientLight(0xffffff, 2.05)); const key = new T.DirectionalLight(0xffffff, .75); key.position.set(-.7, .8, 1.4); scene.add(key);
  const ims = await Promise.all(B.map(b => img(window.BT[b.f])));
  await Promise.all([document.fonts.load('40px Shrikhand'), document.fonts.load('600 20px Outfit'), document.fonts.load('500 20px Outfit')]).catch(() => { });
  PROF = profile(ims[0]); const gF = half(PROF, false), gB = half(PROF, true);
  ims.forEach((im, i) => TEX.push([tex(im), tex(backArt(im, B[i]))]));
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d'), gr = sg.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, 'rgba(40,20,8,.6)'); gr.addColorStop(1, 'rgba(40,20,8,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128); const sT = new T.CanvasTexture(sc);
  for (let i = 0; i < 12; i++) {
    const mk = () => new T.MeshPhysicalMaterial({ roughness: .5, metalness: 0, clearcoat: .55, clearcoatRoughness: .22, envMapIntensity: .16 });
    const g = new T.Group(), a = new T.Mesh(gF, mk()), b = new T.Mesh(gB, mk()), s = new T.Mesh(new T.PlaneGeometry(.5, .16), new T.MeshBasicMaterial({ map: sT, transparent: true, depthWrite: false }));
    g.rotation.order = 'ZYX'; g.add(a, b); s.renderOrder = -1; scene.add(g, s); bars.push({ g, a, b, s, fl: -1 }); g.visible = s.visible = false;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.add('no3d'); R3 = null; });
}
function put(b, i, s) {
  const op = s.op ?? 1; b.g.visible = op > .01; b.s.visible = b.g.visible && (s.sh ?? 1) > .01; if (!b.g.visible) return;
  if (b.fl !== i) { b.fl = i;[b.a, b.b].forEach((m, k) => { m.material.map = TEX[i][k]; m.material.needsUpdate = true; }); }
  [b.a, b.b].forEach(m => { const tr = op < .995; if (m.material.transparent !== tr) { m.material.transparent = tr; m.material.needsUpdate = true; } m.material.opacity = op; });
  const q = Math.PI / 180; b.g.position.set(s.x - VW / 2, VH / 2 - s.y, s.z || 0); b.g.scale.setScalar(s.h); b.g.rotation.set((s.rx || 0) * q, s.ry * q, -s.rz * q);
  const a = s.rz * q, d = s.h * .5; b.s.position.set(s.x - VW / 2 - Math.sin(a) * d, VH / 2 - s.y - Math.cos(a) * d, (s.z || 0) - s.h * .12); b.s.scale.set(s.h, s.h * .55, 1); b.s.material.opacity = (s.sh ?? 1) * op;
}

/* ---------- Mesures ---------- */
const hero = $('#bieres'), inside = $('#dedans'), front = $('#front'), box = $('#box'), shop = $('#boutique'), cards = $$('.card[data-i]');
let u = 1, spread = 1, cy = 0, small = false, heroH = 0;
const SLOT = [[0, 0, 610, 0, 0], [205, 26, 470, 4, 10], [372, 54, 432, 8, 17], [524, 92, 398, 12, 23], [662, 138, 366, 15, 28], [790, 190, 336, 18, 32]];
function size() {
  VW = document.documentElement.clientWidth; VH = innerHeight; small = VW < 820; heroH = hero.offsetHeight;
  u = small ? Math.min(VW / 540, heroH / 960) : Math.min(VW / 1440, heroH / 900); cy = small ? heroH * .425 : heroH / 2 - 42 * u;
  document.documentElement.style.setProperty('--u', u + 'px');
  const k = small ? Math.min(VW / 390, VH / 780) : Math.min(VW / 1440, VH / 900); $$('.frame').forEach(f => f.style.transform = `translate(-50%,-50%) scale(${k})`);
  if (R3) { D = cl(1500 * Math.min(VW / 1440, VH / 900), 1000, 2200); R3.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.75 : 2)); R3.setSize(VW, VH, false); canvas.style.height = VH + 'px'; cam.aspect = VW / VH; cam.fov = 2 * Math.atan(VH / 2 / D) * 180 / Math.PI; cam.near = 10; cam.far = D * 4; cam.position.set(0, 0, D); cam.updateProjectionMatrix(); }
  fitTitle(); navMark(true);
}
function arc(k, j, now) {
  const a = Math.min(Math.abs(k), 5), i = Math.min(4, Math.floor(a)), t = a - i, S = SLOT[i].map((v, q) => lerp(v, SLOT[i + 1][q], t)), g = Math.sign(k), b = calm ? 0 : Math.sin(now / 4600 * 6.283 + j * 1.37);
  return { x: VW / 2 + g * S[0] * u * spread, y: cy + S[1] * u - (b * .5 + .5) * 9 * u, h: S[2] * u, rz: g * S[3] + b * .4, ry: g * S[4], z: -Math.abs(k) * 34 * u, op: 1 - cl((a - 4.2) / .6), sh: .9 };
}

/* ---------- Choix de la bière ---------- */
let pos = calm ? 0 : -3, target = 0, tw = null, cur = -1, step = -1, flip = { v: 0, a: 0, b: 0, t0: 0, d: 1 }, entered = false;
const title = $('#title');
function fitTitle() { const n = B[Math.max(0, cur)].n; title.style.fontSize = Math.min((small ? 128 : 138) * u * (small ? 1.05 : 1), (VW - 40) / (n.length * .69)) + 'px'; }
function goTo(to, dur) { target = to; const d = Math.abs(to - pos); if (calm) { pos = to; tw = null; } else tw = { a: pos, b: to, t0: performance.now(), d: dur || 650 + 160 * Math.max(0, d - 1) }; flavour(mod(to), to > pos ? 1 : -1); }
function flavour(i, dir = 1, first) {
  if (i === cur) return; cur = i; const b = B[i], root = document.documentElement.style, rv = $('#rv');
  const done = () => { root.setProperty('--fl', b.c); rv.style.background = 'transparent'; };
  rv.getAnimations().forEach(a => a.cancel());
  if (first || calm) done(); else { rv.style.background = b.c; const c = `at 50% ${cy}px`; rv.animate([{ clipPath: `circle(0px ${c})` }, { clipPath: `circle(${Math.hypot(VW, heroH)}px ${c})` }], { duration: 620, easing: 'cubic-bezier(.3,.6,.2,1)' }).onfinish = () => { if (cur === i) done(); }; }
  title.setAttribute('aria-label', b.n); letters(title, b.n); fitTitle();
  if (!calm && !first) title.querySelectorAll('i').forEach((e, n) => e.animate([{ transform: `translateY(${dir * 90}%) rotate(${dir * 8}deg)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 560, delay: n * 26, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
  $('#kind').textContent = `${b.k}, ${b.p} %`; cards.forEach((c, j) => c.classList.toggle('live', j === i && landing < 1)); $$('.flat').forEach(e => { e.src = src(i); });
  if (step >= 0) texts(step, true);
}
const STEPS = b => [
  { h: b.h1, n: b.p, c: b.d, r: 0 },
  { h: 'Tout est écrit au dos', n: b.x, c: b.xt, r: 180 },
  { h: 'Brassée à Ayguesvives', n: '20', c: 'Une salle de brassage de 20 hectolitres, huit fermenteurs, et tout le contrôle sur place.', r: 360 },
  { h: b.n, n: '33', c: b.fm.length > 1 ? 'En 33 cl, en 75 cl ou en fût, toute l’année.' : 'En 33 cl, tant qu’il en reste.', r: 720 }];
const T3 = ['#ih', '#inum', '#icap'].map($);
function texts(s, now) {
  const S = STEPS(B[cur]), v = S[s], set = () => { letters(T3[0], v.h); T3[1].textContent = v.n; T3[2].textContent = v.c; };
  $$('#isteps button').forEach((b, i) => i === s ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
  T3.forEach(e => e.getAnimations().forEach(a => a.cancel())); if (calm || now) return set();
  let once = 0; T3.forEach(e => e.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -14px' }], { duration: 200, fill: 'forwards', easing: 'ease-in' }).onfinish = a => { if (!once++) set(); a.target.cancel(); e.animate([{ opacity: 0, translate: '0 18px' }, { opacity: 1, translate: '0 0' }], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' }); });
}
function setStep(s) { if (s === step) return; const f = step < 0; step = s; const to = [0, 180, 360, 720][s]; if (f && s === 0) { texts(0, true); return; } flip = { v: flip.v, a: flip.v, b: to, t0: performance.now(), d: calm ? 1 : 720 * cl(Math.abs(to - flip.v) / 180, .5, 2) }; texts(s, f); }
$$('#isteps button').forEach((b, i) => b.onclick = () => scrollTo({ top: inside.offsetTop + (inside.offsetHeight - VH) * (.19 * i + .1), behavior: calm ? 'instant' : 'smooth' }));

/* ---------- Glisser, cliquer, clavier ---------- */
const area = $('#arc'); let dr = null;
const at = x => { const d = (x - VW / 2) / (u * spread), a = Math.abs(d); let k = 0; while (k < 4 && a > (SLOT[k][0] + SLOT[k + 1][0]) / 2) k++; return Math.sign(d) * k; };
area.addEventListener('pointerdown', e => { if (e.button) return; dr = { x: e.clientX, p: pos, on: false, v: 0, lx: e.clientX, lt: e.timeStamp }; });
area.addEventListener('pointermove', e => { if (!dr) return; const dx = e.clientX - dr.x; if (!dr.on && Math.abs(dx) > 6) { dr.on = true; tw = null; dr.p = pos; dr.x = e.clientX; area.setPointerCapture(e.pointerId); area.classList.add('drag'); } if (dr.on) { const sl = SLOT[1][0] * u * spread; pos = dr.p - (e.clientX - dr.x) / sl; target = Math.round(pos); const dt = e.timeStamp - dr.lt; if (dt > 0) dr.v = lerp(dr.v, -(e.clientX - dr.lx) / sl / dt, .4); dr.lx = e.clientX; dr.lt = e.timeStamp; } });
const up = e => { if (!dr) return; const d = dr; dr = null; area.classList.remove('drag'); if (d.on) goTo(Math.round(pos + cl(d.v * 220, -2, 2)), 560); else if (e.type === 'pointerup') { const k = at(e.clientX); if (k) goTo(target + k); else inside.scrollIntoView({ behavior: calm ? 'instant' : 'smooth' }); } };
area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up);
$('#next').onclick = () => goTo(target + 1); $('#prev').onclick = () => goTo(target - 1);
addEventListener('keydown', e => { if (scrollY > heroH * .5 || $('#age').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight') goTo(target + 1); if (e.key === 'ArrowLeft') goTo(target - 1); });

/* ---------- Boucle ---------- */
const mix = (A, Z, t) => { const o = {}; for (const k of ['x', 'y', 'h', 'rz', 'ry', 'rx', 'z', 'op', 'sh']) o[k] = lerp(A[k] ?? (k === 'op' || k === 'sh' ? 1 : 0), Z[k] ?? (k === 'op' || k === 'sh' ? 1 : 0), t); return o; };
const dark = $('#nuit'), num = $('#inum'), frameF = $('#front .frame'); let landing = 0, tint = '';
const seed = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
function loop(now) {
  requestAnimationFrame(loop);
  if (tw) { const t = cl((now - tw.t0) / tw.d); pos = lerp(tw.a, tw.b, out5(t)); if (t >= 1) tw = null; }
  const ir = inside.getBoundingClientRect(), sr = shop.getBoundingClientRect(), p1 = cl(1 - ir.top / VH), p = cl(-ir.top / (ir.height - VH)), p3 = cl((VH - sr.top) / (.72 * VH)), q = cl((p - .76) / .24);
  if (p1 > 0 && ir.bottom > 0) setStep(Math.min(3, Math.floor(Math.min(p, .759) / .19)));
  const ft = cl((now - flip.t0) / flip.d); flip.v = lerp(flip.a, flip.b, sine(ft));
  /* calque avant de la section épinglée */
  const vis = ir.top < VH && ir.bottom > 0; front.style.visibility = vis ? '' : 'hidden'; if (vis) { front.style.transform = `translateY(${ir.top > 0 ? ir.top : Math.min(0, ir.bottom - VH)}px)`; frameF.style.opacity = 1 - cl(4 * q); front.classList.toggle('off', q > .15); num.style.opacity = (1 - cl(4 * q)); dark.style.opacity = cl(3.5 * q) * .72; }
  landing = p3; const live = cards[cur]; if (live) live.classList.toggle('live', !!R3 && p3 < 1);
  const on = R3 && p3 < 1; canvas.style.visibility = on ? '' : 'hidden';
  if (on) {
    const jT = Math.round(target); let n = 1; const A = arc(jT - pos, jT, now); let S = A;
    if (p1 > 0) { const b = box.getBoundingClientRect(), storm = calm ? 0 : q; S = mix(A, { x: b.left + b.width / 2, y: b.top + b.height / 2 + (calm ? 0 : Math.sin(now / 2600 * 6.283) * 6), h: b.height, rz: small ? 8 : 12, ry: flip.v + 720 * storm + (calm ? 0 : Math.sin(now / 3100) * 7), sh: .5 }, io(p1)); }
    if (p3 > 0 && live) { const b = live.querySelector('.pk').getBoundingClientRect(); S = mix(S, { x: b.left + b.width / 2, y: b.top + b.height / 2, h: b.height, rz: 0, ry: Math.round(S.ry / 360) * 360, sh: 0 }, io(p3)); }
    put(bars[0], mod(jT), S);
    if (p1 < 1) { const f0 = Math.floor(pos); for (let j = f0 - 4; j <= f0 + 6 && n < 12; j++) { if (j === jT) continue; const s = arc(j - pos, j, now); s.op *= 1 - cl(1.6 * p1); s.y += p1 * -60; put(bars[n++], mod(j), s); } }
    else if (q > 0 && q < 1 && !calm) { const R = .56 * Math.hypot(VW, VH), m = Math.min(VW, VH); for (let i = 0; i < 11; i++) { const s = cl((q - .4 * i / 11) / .6); if (s <= 0 || s >= 1) continue; const a = i * 2.4 + seed(i), r = (.05 + Math.pow(s, 1.5) * .98) * R; put(bars[n++], mod(cur + 1 + i % 4), { x: VW / 2 + Math.cos(a) * r, y: VH / 2 + Math.sin(a) * r * .8, h: (.12 + .62 * s) * m * (.8 + seed(i + 9) * .5), rz: (seed(i + 20) - .5) * 500 * s + a * 57, ry: 540 * s, z: (seed(i + 3) - .5) * 300, op: Math.sin(Math.PI * s) * cl(6 * (1 - q)) > .02 ? cl(8 * (1 - s)) * cl(10 * s) : 0, sh: 0 }); } }
    for (; n < 12; n++) bars[n].g.visible = bars[n].s.visible = false;
    R3.render(scene, cam);
  }
  page();
}
/* ---------- Navigation, photos ---------- */
const links = $$('.pill a'), hl = $('.pill i'), nav = $('.nav'); let act = -1;
const secs = links.map(a => $(a.getAttribute('href')));
function navMark(force) { let i = 0; secs.forEach((s, k) => { if (s.getBoundingClientRect().top < VH * .4) i = k; }); if (i === act && !force) return; act = i; links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); hl.style.width = links[i].offsetWidth + 'px'; hl.style.transform = `translateX(${links[i].offsetLeft}px)`; }
const cuve = $('#cuve'), par = $$('[data-p]');
let ly = -1; function page() {
  if (scrollY === ly) return; ly = scrollY; navMark();
  const y = 80, d = [$('#trio'), $('footer')].some(e => { const r = e.getBoundingClientRect(); return r.top < y && r.bottom > y; }); nav.classList.toggle('dark', d);
  if (calm) return; const r = cuve.getBoundingClientRect(); if (r.top < VH && r.bottom > 0) { const t = io(cl((VH - r.top) / (VH * .95))); cuve.style.clipPath = `inset(${(1 - t) * 12}% ${(1 - t) * 22}% round 28px)`; cuve.firstElementChild.style.transform = `scale(${1.22 - .2 * t})`; }
  par.forEach(i => { const r = i.parentNode.getBoundingClientRect(); if (r.top < VH && r.bottom > 0) i.style.transform = `translateY(${(cl((r.top + r.height / 2) / VH) - .5) * -8}%) scale(1.12)`; });
}
const seen = new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' }); $$('.ln,.rv').forEach(e => seen.observe(e));
if (fine && !calm) $$('.card').forEach(c => { c.onpointermove = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `perspective(1100px) translateY(-8px) rotateX(${-y * 10}deg) rotateY(${x * 12}deg)`; }; c.onpointerleave = () => c.style.transform = ''; });

/* ---------- Sélection ---------- */
let cart = new Map(); const badge = $('#n');
function show() { const t = [...cart.values()].reduce((a, b) => a + b, 0); badge.textContent = t; badge.hidden = !t; $('#sum').innerHTML = t ? '' : '<li>Rien pour l’instant. Ajoutez des bières depuis la boutique ou composez un trio.</li>'; cart.forEach((q, k) => { const li = document.createElement('li'); li.innerHTML = '<span></span><div><button type="button" aria-label="Retirer une">−</button><b></b><button type="button" aria-label="Ajouter une">+</button></div>'; li.firstChild.textContent = k; li.querySelector('b').textContent = q; const [m, p] = li.querySelectorAll('button'); m.onclick = () => add(k, -1); p.onclick = () => add(k, 1); $('#sum').append(li); }); $$('[data-add]').forEach(b => { const n = cart.get(b.dataset.add); b.textContent = b.dataset.add.split(', ')[1] + (n ? ' × ' + n : ''); b.classList.toggle('has', !!n); b.setAttribute('aria-label', 'Ajouter ' + b.dataset.add); }); }
const add = (k, d) => { const n = (cart.get(k) || 0) + d; n > 0 ? cart.set(k, n) : cart.delete(k); show(); };
function fly(els, end) {
  const to = $('#buy').getBoundingClientRect(), X = to.left + to.width / 2, Y = to.top + to.height / 2; if (calm || !els.length) return end();
  els.forEach((e, i) => { const r = e.getBoundingClientRect(), c = new Image(); c.src = e.src; c.alt = ''; c.className = 'fly'; Object.assign(c.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(c); const dx = X - r.left - r.width / 2, dy = Y - r.top - r.height / 2, k = Math.min(.2, 40 / r.height); c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .4}px,${dy * .4 - Math.min(160, Math.abs(dy) * .35 + 60)}px) scale(${.45 + k}) rotate(-10deg)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(${k}) rotate(-18deg)`, opacity: .15 }], { duration: 850, delay: i * 110, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' }).onfinish = () => { c.remove(); $('#buy').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 300 }); if (i === els.length - 1) end(); }; });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) { const im = b.closest('.card').querySelector('img'); fly([im], () => add(b.dataset.add, 1)); return; } const s = e.target.closest('[data-sujet]'); if (s) $('#form').sujet.value = s.dataset.sujet; });

/* ---------- Le trio ---------- */
let trio = [-1, -1, -1], touched = false; const slots = $$('.slot'), ths = $$('.th'), ok = $('#ok'), glow = $('#glow');
function drawTrio(ch = -1) {
  slots.forEach((s, i) => { const v = trio[i]; s.classList.toggle('full', v >= 0); s.setAttribute('aria-label', v < 0 ? 'Place libre' : 'Retirer ' + B[v].n); s.disabled = v < 0; let m = s.querySelector('img'); if (v < 0) { m && m.remove(); return; } if (!m) { m = new Image(); m.alt = ''; s.prepend(m); } m.src = src(v); if (i === ch && !calm) m.animate([{ transform: 'translateY(-60px) rotate(-8deg) scale(.85)', opacity: 0 }, { transform: 'translateY(4px) rotate(1deg)', opacity: 1, offset: .7 }, { transform: 'none' }], { duration: 480, easing: 'ease-out' }); });
  ths.forEach((t, i) => { const n = trio.filter(v => v === i).length; t.querySelector('em').textContent = n || ''; t.classList.toggle('has', !!n); });
  const f = trio.filter(v => v < 0).length; ok.disabled = !!f; ok.textContent = f ? `Encore ${f} à choisir` : 'Ajouter ce trio';
}
const fill = i => { const s = trio.indexOf(-1); if (s < 0) { slots.forEach(x => !calm && x.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 220 })); return; } trio[s] = i; glow.style.setProperty('--g', B[i].c); drawTrio(s); };
ths.forEach((t, i) => t.onclick = () => { touched = true; fill(i); }); slots.forEach((s, i) => s.onclick = () => { touched = true; trio[i] = -1; drawTrio(); });
ok.onclick = () => { const T0 = trio.slice(); fly(slots.map(s => s.querySelector('img')), () => T0.forEach(i => add(B[i].n + ', 33 cl', 1))); setTimeout(() => { trio = [-1, -1, -1]; drawTrio(); ok.textContent = 'Trio ajouté à votre demande'; setTimeout(() => drawTrio(), 1800); }, 60); };
new IntersectionObserver((L, o) => { if (L[0].isIntersecting) { o.disconnect(); if (!touched) [0, 1, 2].forEach(k => setTimeout(() => !touched && fill(mod(cur + k)), calm ? 0 : 250 + 170 * k)); } }, { threshold: .3 }).observe($('#trio'));
drawTrio(); show();

/* ---------- Demande : démonstration, rien ne part ---------- */
$('#form').addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target), o = $('#res'); o.textContent = `${f.get('sujet')}\n${[...cart].map(([k, q]) => `${q} × ${k}`).join('\n') || 'Aucune bière choisie'}\n${f.get('nom')}${f.get('date') ? ', pour le ' + f.get('date').split('-').reverse().join('/') : ''}\n${f.get('msg') || ''}\n\nDémonstration : rien n’est envoyé. Pour une vraie commande, passez par pinupbieres.com.`; o.hidden = false; o.focus(); });

/* ---------- Entrée ---------- */
function enter() { if (entered) return; entered = true; document.body.classList.add('go'); navMark(true); if (!calm) tw = { a: -3, b: 0, t0: performance.now(), d: 1700 }; }
flavour(0, 1, true); size(); addEventListener('resize', size); document.fonts.ready.then(size);
const dlg = $('#age'); let adult = false; try { adult = sessionStorage.getItem('18') === '1'; } catch { }
let ready = false; const start = () => { if (ready && adult) enter(); };
if (!adult) { dlg.showModal(); document.documentElement.style.overflow = 'hidden'; }
dlg.addEventListener('cancel', e => e.preventDefault());
$('#yes').onclick = () => { adult = true; try { sessionStorage.setItem('18', '1'); } catch { } document.documentElement.style.overflow = ''; dlg.close(); size(); start(); };
$('#no').onclick = () => { $('#agebtns').remove(); $('#ageq').textContent = 'Ce site est réservé aux adultes'; $('#agemsg').textContent = 'La vente d’alcool aux mineurs de moins de 18 ans est interdite.'; };
init3D().catch(e => { console.warn('3D indisponible', e); R3 = null; document.body.classList.add('no3d'); }).then(() => { size(); requestAnimationFrame(loop); ready = true; start(); });
