// Última Señal — supervivencia en primera persona en una isla invadida por robots.
{
'use strict';
const V3 = THREE.Vector3, $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SEA = -2.5, C = { x: 6, z: 6 }, CR = 78, MAPW = 185;

// ---------- Zonas y relieve ----------
const ZONES = [
  { id: 'bosque', n: 'Bosque del Naufragio', clima: 'Templado', d: null, col: 0x4f7d3b },
  { id: 'selva', n: 'Selva de las Lluvias', clima: 'Lluvia constante', d: 0, col: 0x2f6b2a },
  { id: 'desierto', n: 'Dunas de Ceniza', clima: 'Calor: el hambre sube rápido', d: Math.PI / 2, col: 0xd5b06a },
  { id: 'pantano', n: 'Ciénaga Gris', clima: 'Niebla y barro: caminas lento', d: Math.PI, col: 0x56603f },
  { id: 'montanas', n: 'Picos Helados', clima: 'Frío: pierdes salud sin abrigo', d: -Math.PI / 2, col: 0x8a9086 }
];
function zoneAt(x, z) {
  if (Math.hypot(x, z) < CR) return 0;
  const k = ((Math.round(Math.atan2(z, x) / (Math.PI / 2)) % 4) + 4) % 4; return [1, 2, 3, 4][k];
}
const _w = [0, 0, 0, 0, 0];
function zoneW(x, z) {
  const r = Math.hypot(x, z), a = Math.atan2(z, x), t = smooth(CR - 20, CR + 14, r); let s = 0;
  for (let i = 1; i < 5; i++) { const c = Math.max(0, Math.cos(a - ZONES[i].d)); _w[i] = c ** 6 + 1e-6; s += _w[i]; }
  for (let i = 1; i < 5; i++) _w[i] = _w[i] / s * t; _w[0] = 1 - t; return _w;
}
const gs = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (s * s));
function H(x, z) {
  const w = zoneW(x, z);
  let h = 0;
  if (w[0] > 0) { let f = Math.sin(x * .045) * 2.2 + Math.cos(z * .05) * 2 + Math.sin((x + z) * .09) + Math.cos(x * .12 - z * .08) * .6 + 3; f += 13 * Math.exp(-((x - 46) ** 2 + (z + 40) ** 2) / 420); h += w[0] * f; }
  if (w[1] > 0) h += w[1] * (4.5 + 3.5 * Math.sin(x * .07) * Math.cos(z * .06) + 1.6 * Math.sin(x * .19 + z * .13));
  if (w[2] > 0) h += w[2] * (3.4 + 2.6 * Math.sin(x * .055 + 2 * Math.sin(z * .03)) + 1.2 * Math.cos(z * .08 + x * .02));
  if (w[3] > 0) h += w[3] * (SEA + 1.2 + .9 * Math.sin(x * .11) * Math.cos(z * .13) + .6 * Math.sin(x * .31 + z * .23));
  if (w[4] > 0) h += w[4] * (8 + 30 * gs(x, z, 0, -124, 26) + 22 * gs(x, z, -42, -106, 22) + 20 * gs(x, z, 44, -110, 20) + 4 * Math.sin(x * .05) * Math.cos(z * .045) + 2 * Math.abs(Math.sin(x * .13 + z * .07)));
  const c = Math.exp(-((x - C.x) ** 2 + (z - C.z) ** 2) / 260); h = lerp(h, 3.2, c * .8);
  const r = Math.hypot(x, z), a = Math.atan2(z, x), cr = 165 + Math.sin(a * 3) * 8 + Math.cos(a * 5 + 1) * 5;
  if (r > cr - 22) h -= (r - (cr - 22)) * .42;
  return Math.max(h, -16);
}
function land(x, z, min = SEA + 1) { for (let r = 0; r < 30; r += 1.5) for (let k = 0; k < 12; k++) { const px = x + Math.cos(k / 12 * 6.28) * r, pz = z + Math.sin(k / 12 * 6.28) * r; if (H(px, pz) > min) return new V3(px, H(px, pz), pz); } return new V3(x, H(x, z), z); }
function peak(x, z, R) { let b = null, bh = -99; for (let i = -R; i <= R; i += 2) for (let j = -R; j <= R; j += 2) { const h = H(x + i, z + j); if (h > bh) { bh = h; b = new V3(x + i, h, z + j); } } return b; }

// ---------- Motor ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, .1, 1200);
camera.rotation.order = 'YXZ'; scene.add(camera);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
scene.fog = new THREE.Fog(0x9cc3d5, 45, 240); scene.background = new THREE.Color(0x9cc3d5);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x3a4a2a, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, .9); scene.add(sun, sun.target);
const fireLight = new THREE.PointLight(0xff8a3c, 0, 24, 1.4); scene.add(fireLight);
const beaconLight = new THREE.PointLight(0xff5030, 0, 70, 1.2); scene.add(beaconLight);
const lamp = new THREE.SpotLight(0xfff0d0, 0, 48, .55, .5, 1.1); lamp.position.set(.2, -.2, 0); camera.add(lamp);
const lampT = new THREE.Object3D(); lampT.position.set(0, 0, -6); camera.add(lampT); lamp.target = lampT;
const matCache = {};
const M = (c, o) => { const k = c + JSON.stringify(o || {}); return matCache[k] || (matCache[k] = new THREE.MeshLambertMaterial(Object.assign({ color: c }, o))); };
const B = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }

// ---------- Sonido ----------
let ac = null;
function tone(f, d, type = 'sine', v = .15, f2) {
  if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
function noise(d, v = .2, fq = 1000) {
  if (!ac) return; const t = ac.currentTime, n = ac.sampleRate * d | 0, buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = fq; g.gain.value = v;
  s.connect(f).connect(g).connect(ac.destination); s.start(t);
}
const sfx = {
  swing: () => noise(.12, .05, 2500), chop: () => { noise(.15, .3, 900); tone(180, .1, 'square', .05, 120); },
  hit: () => tone(220, .18, 'square', .1, 70), growl: () => { tone(140, .35, 'square', .035, 320); setTimeout(() => tone(320, .2, 'square', .03, 120), 200); }, boomS: () => noise(.5, .35, 700), hurt: () => tone(160, .25, 'triangle', .2, 90),
  pick: () => tone(660, .12, 'sine', .12, 990), done: () => { tone(523, .15, 'triangle', .12); setTimeout(() => tone(784, .3, 'triangle', .12), 140); },
  craft: () => { noise(.2, .2, 1500); tone(440, .2, 'triangle', .1, 660); }, boom: () => { noise(2.2, .6, 400); tone(60, 1.5, 'sine', .4, 25); },
  laser: () => tone(1400, .15, 'square', .04, 300), eat: () => noise(.25, .15, 700), radio: () => { for (let i = 0; i < 4; i++) setTimeout(() => tone(900 + i * 120, .08, 'square', .05), i * 90); },
  unlock: () => { tone(392, .2, 'triangle', .12); setTimeout(() => tone(523, .2, 'triangle', .12), 160); setTimeout(() => tone(784, .4, 'triangle', .12), 320); }
};

// ---------- Terreno, mar y cielo ----------
const _gc = new THREE.Color(), _zc = new THREE.Color();
function groundColor(x, z, h, c) {
  const w = zoneW(x, z), n = Math.sin(x * .3) * Math.cos(z * .27) + Math.sin(x * .07 + z * .11);
  c.setRGB(0, 0, 0);
  const add = (hex, k) => { if (k > 0) { _zc.set(hex); c.r += _zc.r * k; c.g += _zc.g * k; c.b += _zc.b * k; } };
  add(n > .6 ? 0x6d9244 : n < -.6 ? 0x3e6a34 : 0x4f7d3b, w[0]);
  add(n > .5 ? 0x3c7a30 : n < -.5 ? 0x24561f : 0x2f6b2a, w[1]);
  add(n > .4 ? 0xe2c07e : n < -.6 ? 0xc0954f : 0xd5b06a, w[2]);
  add(n > .5 ? 0x66704a : n < -.5 ? 0x3e4632 : 0x56603f, w[3]);
  add(h > 17 ? 0xeef2f4 : h > 12 ? 0xb9bfba : n > .3 ? 0x7c8270 : 0x6a7360, w[4]);
  if (h < SEA - .3) c.set(w[3] > .5 ? 0x3c4030 : 0xb7a679); else if (h < SEA + 1.1 && w[3] < .5) c.set(w[4] > .5 ? 0x8a8d86 : 0xe2d29b);
  const dC = Math.hypot(x - C.x, z - C.z); if (dC < 11 && h > SEA + 1) c.lerp(_gc.set(0x3f3226), clamp(1 - dC / 11, 0, 1) * .8);
  return c;
}
{
  const tg = new THREE.PlaneGeometry(400, 400, 200, 200); tg.rotateX(-Math.PI / 2);
  const p0 = tg.attributes.position; for (let i = 0; i < p0.count; i++) p0.setY(i, H(p0.getX(i), p0.getZ(i)));
  const g = tg.toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, h = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    groundColor(x, z, h, c); const j = 1 + (Math.random() - .5) * .08;
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r * j; col[(i + k) * 3 + 1] = c.g * j; col[(i + k) * 3 + 2] = c.b * j; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); tg.dispose();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })));
}
const sea = mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshLambertMaterial({ color: 0x2a7f95, transparent: true, opacity: .84 }), 0, SEA, 0, scene); sea.rotation.x = -Math.PI / 2;
const starGeo = new THREE.BufferGeometry(); { const a = []; for (let i = 0; i < 700; i++) { const u = Math.random() * Math.PI * 2, v = Math.random() * .9 + .08; a.push(Math.cos(u) * Math.cos(v) * 600, Math.sin(v) * 600, Math.sin(u) * Math.cos(v) * 600); } starGeo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); }
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })); scene.add(stars);
const mother = new THREE.Group(); mother.position.set(-90, 290, -700); mother.scale.setScalar(.9); scene.add(mother);
{
  const dark = new THREE.MeshLambertMaterial({ color: 0x2c303b, fog: false });
  mesh(new THREE.CylinderGeometry(80, 95, 10, 28), dark, 0, 0, 0, mother); mesh(new THREE.CylinderGeometry(40, 70, 12, 28), dark, 0, 10, 0, mother);
  mesh(new THREE.SphereGeometry(16, 16, 10), B(0xff3b30, { fog: false }), 0, -6, 0, mother);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; mesh(new THREE.SphereGeometry(2.2, 6, 4), B(0xff6a4a, { fog: false }), Math.cos(a) * 88, -4, Math.sin(a) * 88, mother); }
  mesh(new THREE.CylinderGeometry(10, 26, 180, 20, 1, true), B(0xff4a3a, { fog: false, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }), 0, -95, 0, mother).name = 'beam';
}
// Lluvia y nieve
const WN = 1400, wGeo = new THREE.BufferGeometry(), wPos = new Float32Array(WN * 3);
for (let i = 0; i < WN; i++) { wPos[i * 3] = rand(-30, 30); wPos[i * 3 + 1] = rand(0, 25); wPos[i * 3 + 2] = rand(-30, 30); }
wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
const weather = new THREE.Points(wGeo, new THREE.PointsMaterial({ color: 0xaabbcc, size: .09, transparent: true, opacity: .7, depthWrite: false })); weather.visible = false; weather.frustumCulled = false; scene.add(weather);

// ---------- Utilidades de mundo ----------
const colliders = [], steps = [], ints = [], trees = [], cull = [];
function addCol(x, z, r) { const c = { x, z, r, on: true }; colliders.push(c); return c; }
// Objetos bajos: el jugador se sube encima en vez de atravesarlos
function addStep(x, z, r, top, on) { const s = { x, z, r, top, on: on || (() => true) }; steps.push(s); return s; }
function groundAt(x, z) { let g = H(x, z); for (const s of steps) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < s.r * s.r && s.top > g && s.on()) g = s.top; } return g; }
function label(text, color = '#fff', w = 2.4) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const x = cv.getContext('2d');
  x.font = '700 36px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.7)';
  x.strokeText(text, 128, 32); x.fillStyle = color; x.fillText(text, 128, 32);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); s.scale.set(w, w / 4, 1); return s;
}
// Lugares importantes
const GENPOS = { selva: land(68, 4), desierto: land(4, 68), pantano: land(-68, 14), montanas: land(8, -68) };
const RUINS = land(126, 8, SEA + 1.5), DRONE = land(8, 128, SEA + 1.5), PEAK = peak(0, -124, 14), LAB = land(-124, 8, SEA + .7);
const BEACON = new V3(46, H(46, -40), -40), CAPS = land(54, 8), NEST = land(-48, 46), SENT = land(40, -112);
const keep = [[46, -40, 9], [-58, -6, 8], [-14, -62, 6], [NEST.x, NEST.z, 10], [-26, 28, 5], [CAPS.x, CAPS.z, 6], [RUINS.x, RUINS.z, 12], [DRONE.x, DRONE.z, 10], [PEAK.x, PEAK.z, 8], [LAB.x, LAB.z, 10], [SENT.x, SENT.z, 10], [100, -18, 5], [22, 112, 5], [-62, 24, 5]].concat(Object.values(GENPOS).map(p => [p.x, p.z, 8]));
const nearKeep = (x, z) => keep.some(k => Math.hypot(x - k[0], z - k[1]) < k[2]);
const freeSpot = (x, z, d) => Math.hypot(x - C.x, z - C.z) > d;
function spot(zones, minD = 10, cond) {
  for (let i = 0; i < 80; i++) {
    const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 160, x = Math.cos(a) * r, z = Math.sin(a) * r, h = H(x, z);
    if (!zones.includes(zoneAt(x, z)) || !freeSpot(x, z, minD) || nearKeep(x, z) || Math.abs(Math.hypot(x, z) - CR) < 2.5) continue;
    if (cond ? cond(h, x, z) : h > SEA + .8) return [x, z];
  }
  return null;
}

// ---------- Vegetación ----------
const gTrunk = new THREE.CylinderGeometry(.22, .34, 2.6, 6); gTrunk.translate(0, 1.3, 0);
const gTall = new THREE.CylinderGeometry(.25, .4, 5.5, 6); gTall.translate(0, 2.75, 0);
const gCone1 = new THREE.ConeGeometry(1.7, 3.2, 7); gCone1.translate(0, 3.6, 0);
const gCone2 = new THREE.ConeGeometry(1.2, 2.5, 7); gCone2.translate(0, 5.1, 0);
const gSnow = new THREE.ConeGeometry(.75, 1.2, 7); gSnow.translate(0, 5.8, 0);
const gRound = new THREE.IcosahedronGeometry(1.9, 0); gRound.translate(0, 4, 0);
const gCanopy = new THREE.IcosahedronGeometry(2.6, 0); gCanopy.translate(0, 6.2, 0);
const gPalmSeg = new THREE.CylinderGeometry(.16, .2, 1.3, 6);
const gLeaf = new THREE.BoxGeometry(.5, .06, 2.6); gLeaf.translate(0, 0, 1.3);
const gBranch = new THREE.CylinderGeometry(.06, .1, 1.6, 5); gBranch.translate(0, .8, 0);
const mTrunk = M(0x6b4a2e), mPalm = M(0x8a6b45), mStump = M(0x8d6a44), mDead = M(0x6e6a62);
const leafCols = [0x2f5d32, 0x3b6e35, 0x4a7d39].map(c => M(c)), jungleCols = [0x1f5a26, 0x2a6a2a, 0x1c4d22].map(c => M(c));
function makeTree(x, z, type) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); g.position.set(x, H(x, z) - .1, z); g.rotation.y = Math.random() * 6.28;
  const s = rand(.8, 1.35); inner.scale.setScalar(s); let wood = 3;
  if (type === 'palm') {
    let px = 0, py = 0; const lean = rand(.1, .25);
    for (let i = 0; i < 5; i++) { const seg = mesh(gPalmSeg, mPalm, px, py + .65, 0, inner); seg.rotation.z = -lean * i * .5; px += Math.sin(lean * i * .5) * 1.25; py += 1.25; }
    for (let i = 0; i < 7; i++) { const l = mesh(gLeaf, M(0x3f8a3a), px, py + .2, 0, inner); l.rotation.y = i / 7 * 6.28; l.rotation.x = .35; }
  } else if (type === 'jungle') {
    mesh(gTall, M(0x55402a), 0, 0, 0, inner); mesh(gCanopy, jungleCols[Math.random() * 3 | 0], 0, 0, 0, inner);
    mesh(gRound, jungleCols[Math.random() * 3 | 0], 1, .5, 0, inner).scale.setScalar(.7); wood = 4;
  } else if (type === 'dead') {
    mesh(gTrunk, mDead, 0, 0, 0, inner).scale.y = 1.4;
    for (let i = 0; i < 3; i++) { const b = mesh(gBranch, mDead, 0, 2 + i * .6, 0, inner); b.rotation.set(rand(.6, 1.1), i * 2.1, 0); } wood = 2;
  } else {
    mesh(gTrunk, mTrunk, 0, 0, 0, inner); const lm = leafCols[Math.random() * 3 | 0];
    if (type === 'pine' || type === 'snowpine') { mesh(gCone1, lm, 0, 0, 0, inner); mesh(gCone2, lm, 0, 0, 0, inner); if (type === 'snowpine') mesh(gSnow, M(0xf4f7f8), 0, 0, 0, inner); }
    else mesh(gRound, lm, 0, 0, 0, inner);
  }
  scene.add(g); cull.push(g);
  const t = { g, inner, x, z, hp: 4, wood, fall: -1, col: addCol(x, z, .55 * s) }; trees.push(t); return t;
}
const plant = (n, zones, fn, minD = 13, cond) => { for (let i = 0; i < n; i++) { const p = spot(zones, minD, cond); if (p) fn(p[0], p[1], H(p[0], p[1])); } };
plant(230, [0], (x, z, h) => makeTree(x, z, h > 9 ? 'pine' : Math.random() < .6 ? 'pine' : 'round'), 13, h => h > SEA + 1.5);
plant(190, [1], (x, z, h) => makeTree(x, z, h < SEA + 2.4 ? 'palm' : Math.random() < .8 ? 'jungle' : 'round'), 10, h => h > SEA + .8);
plant(40, [2, 0], (x, z) => makeTree(x, z, 'palm'), 10, h => h > SEA + .6 && h < SEA + 2.2);
plant(95, [4], (x, z) => makeTree(x, z, 'snowpine'), 10, h => h > SEA + 1.5 && h < 22);
plant(75, [3], (x, z) => makeTree(x, z, 'dead'), 10, h => h > SEA + .3);
// Juncos del pantano y matorrales secos del desierto (decoración)
{ const gReed = new THREE.BoxGeometry(.05, 1.2, .05); gReed.translate(0, .6, 0); const mReed = M(0x8a8a4a);
  plant(70, [3], (x, z, h) => { const g = new THREE.Group(); g.position.set(x, h, z); for (let i = 0; i < 6; i++) mesh(gReed, mReed, rand(-.4, .4), 0, rand(-.4, .4), g).rotation.z = rand(-.2, .2); scene.add(g); cull.push(g); }, 8, h => h > SEA - .6 && h < SEA + 1.2);
  const gScrub = new THREE.IcosahedronGeometry(.5, 0);
  plant(60, [2], (x, z, h) => { const m = mesh(gScrub, M(0x8a7a4a), x, h + .2, z, scene); m.scale.set(1, .6, 1); cull.push(m); addStep(x, z, .5, h + .45); }, 8); }

// ---------- Piedras, arbustos, hongos, cactus ----------
const gRock = new THREE.DodecahedronGeometry(.32, 0), gBoulder = new THREE.DodecahedronGeometry(1.4, 0);
plant(70, [0, 1, 2, 3, 4], (x, z, h) => { const z0 = zoneAt(x, z); const b = mesh(gBoulder, M(z0 === 2 ? 0xb08a5a : z0 === 4 ? 0x9a9e98 : 0x80847c), x, h + .3, z, scene); const s = rand(.7, 2); b.scale.set(s, s * .7, s); b.rotation.set(rand(0, 3), rand(0, 3), 0); addCol(x, z, 1.2 * s); cull.push(b); }, 10);
function addPickup(x, z, obj, lab, act, yo = .6) { const it = { pos: new V3(x, H(x, z) + yo, z), obj, label: lab, act, on: () => obj.visible, r: 3 }; ints.push(it); return it; }
plant(90, [0, 1, 2, 3, 4], (x, z, h) => {
  const r = mesh(gRock, M(0x9aa0a3), x, h + .15, z, scene); r.rotation.set(rand(0, 3), rand(0, 3), 0); addStep(x, z, .45, h + .38, () => r.visible);
  addPickup(x, z, r, () => 'Recoger piedra', () => { r.visible = false; give('stone', 1); sfx.pick(); }, .2);
}, 6);
const gBush = new THREE.IcosahedronGeometry(.75, 0), gBerry = new THREE.SphereGeometry(.09, 5, 4), bushes = [];
plant(30, [0, 1], (x, z, h) => {
  const g = new THREE.Group(); g.position.set(x, h + .5, z); scene.add(g); cull.push(g);
  mesh(gBush, M(0x2f6b32), 0, 0, 0, g).scale.set(1.2, .8, 1.2); addCol(x, z, .85);
  const ber = new THREE.Group(); g.add(ber); for (let k = 0; k < 9; k++) { const a = rand(0, 6.28), e = rand(-.2, .5); mesh(gBerry, B(0xd8324a), Math.cos(a) * .85, e * .7, Math.sin(a) * .85, ber); }
  const b = { ber, regrow: 0 }; bushes.push(b);
  ints.push({ pos: new V3(x, g.position.y, z), r: 3, obj: g, on: () => b.ber.visible, label: () => 'Recoger bayas', act: () => { b.ber.visible = false; b.regrow = 50; give('berries', 2); sfx.pick(); } });
}, 9);
const gStem = new THREE.CylinderGeometry(.05, .07, .25, 5), gCap = new THREE.SphereGeometry(.17, 7, 4, 0, 6.3, 0, 1.6), mushrooms = [];
plant(40, [0, 1, 3], (x, z, h) => {
  const g = new THREE.Group(); g.position.set(x, h, z); scene.add(g);
  mesh(gStem, M(0xeee6d0), 0, .12, 0, g); mesh(gCap, M(0xd8402c), 0, .22, 0, g);
  const m = { g, regrow: 0 }; mushrooms.push(m);
  ints.push({ pos: new V3(x, h + .2, z), r: 3, obj: g, on: () => g.visible, label: () => 'Recoger hongo', act: () => { g.visible = false; m.regrow = 90; give('mush', 1); sfx.pick(); } });
}, 10);
const cacti = [];
{ const gC = new THREE.CylinderGeometry(.35, .4, 3, 7); gC.translate(0, 1.5, 0); const gA = new THREE.CylinderGeometry(.2, .22, 1.2, 6); gA.translate(0, .6, 0); const gF = new THREE.SphereGeometry(.14, 6, 4);
  plant(55, [2], (x, z, h) => {
    const g = new THREE.Group(); g.position.set(x, h - .1, z); g.rotation.y = rand(0, 6); scene.add(g); cull.push(g); const m = M(0x3f7a3a);
    mesh(gC, m, 0, 0, 0, g); const a1 = mesh(gA, m, .45, 1.2, 0, g); a1.rotation.z = -.9; const a2 = mesh(gA, m, -.45, 1.7, 0, g); a2.rotation.z = .9;
    const fr = new THREE.Group(); g.add(fr); for (let i = 0; i < 3; i++) mesh(gF, B(0xd8407a), Math.cos(i * 2) * .38, 2.9 + i * .05, Math.sin(i * 2) * .38, fr);
    const c = { fr, regrow: 0 }; cacti.push(c); addCol(x, z, .5);
    ints.push({ pos: new V3(x, h + 2.2, z), r: 3.4, obj: g, on: () => fr.visible, label: () => 'Recoger tunas', act: () => { fr.visible = false; c.regrow = 60; give('tuna', 2); sfx.pick(); } });
  }, 10, h => h > SEA + 1.2); }

// ---------- Modelos ----------
function makeShuttle() {
  const g = new THREE.Group(), w = M(0xd9dcd6), o = M(0xe0762f), d = M(0x3a3f45);
  mesh(new THREE.CylinderGeometry(1.3, 1.3, 9, 10), w, 0, 0, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.ConeGeometry(1.3, 2.8, 10), w, 0, 0, 5.9, g).rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(9.5, .22, 2.6), w, 0, -.3, -.8, g); mesh(new THREE.BoxGeometry(.22, 2.4, 2.2), o, 0, 1.8, -3.6, g);
  mesh(new THREE.BoxGeometry(2.7, .5, 7), o, 0, .95, 0, g); mesh(new THREE.BoxGeometry(1.6, .5, 1), B(0x4d6b80), 0, .7, 4.6, g);
  for (const s of [-1.4, 1.4]) mesh(new THREE.CylinderGeometry(.6, .7, 1.6, 8), d, s, -.2, -5, g).rotation.x = Math.PI / 2;
  return g;
}
const shuttle = makeShuttle(); scene.add(shuttle);
function makeSaucer() {
  const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(2.2, 2.6, .5, 14), M(0x3b3f4a), 0, 0, 0, g);
  mesh(new THREE.SphereGeometry(1.1, 10, 6, 0, 6.3, 0, 1.6), M(0x5a616b), 0, .2, 0, g); mesh(new THREE.SphereGeometry(.35, 8, 6), B(0xff3b30), 0, .4, 1, g);
  mesh(new THREE.TorusGeometry(2.5, .12, 4, 18), B(0xff4a3a), 0, -.1, 0, g).rotation.x = Math.PI / 2; return g;
}
const fighters = [makeSaucer(), makeSaucer(), makeSaucer()]; fighters.forEach(f => { f.visible = false; scene.add(f); });
const gLaser = new THREE.CylinderGeometry(.09, .09, 1, 4); gLaser.rotateX(Math.PI / 2);
const lasers = [0, 1, 2].map(() => { const l = mesh(gLaser, B(0xff4a3a), 0, 0, 0, scene); l.visible = false; return l; });
function laserBetween(l, a, b) { l.position.copy(a).add(b).multiplyScalar(.5); l.lookAt(b); l.scale.set(1, 1, a.distanceTo(b)); l.visible = true; }

// Personas: proporciones realistas, cara (ojos, cejas, nariz, boca, orejas) y pelo largo/corto según género
const gHead = new THREE.SphereGeometry(.12, 16, 12), gEye = new THREE.SphereGeometry(.021, 8, 6), gPup = new THREE.SphereGeometry(.012, 8, 6);
const gHairCap = new THREE.SphereGeometry(.128, 16, 10, 0, Math.PI * 2, 0, 1.12), gBack = (t) => new THREE.SphereGeometry(.13, 16, 10, Math.PI, Math.PI, 0, t);
function limb(rt, rb, h, mat, x, y, z, p) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, 9), mat, x, y, z, p); return m; }
function makeNPC(name, shirt, pants, hair, o = {}) {
  const f = o.g === 'f', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = M(o.skin || 0xd9a27c), mS = M(shirt), mP = M(pants), mH = M(hair), mShoe = M(o.shoe || 0x2b2622), dark = M(0x1d1a18), white = M(0xf4f1ea);
  const sw = f ? .17 : .2;                                 // ancho de hombros
  // Piernas y calzado
  for (const s of [-1, 1]) {
    const x = s * (f ? .085 : .095);
    mesh(new THREE.BoxGeometry(.11, .08, .26), mShoe, x, .04, .035, body);
    limb(.062, .052, .46, mP, x, .31, 0, body);
    limb(f ? .088 : .085, .066, .44, mP, x, .74, 0, body);
  }
  // Cadera, cinturón, torso
  mesh(new THREE.CylinderGeometry(f ? .19 : .17, f ? .2 : .17, .16, 12), mP, 0, .97, 0, body).scale.z = .65;
  mesh(new THREE.CylinderGeometry(f ? .155 : .17, f ? .175 : .172, .04, 12), M(0x2a2420), 0, 1.06, 0, body).scale.z = .68;
  const torso = new THREE.Group(); torso.position.y = 1.06; body.add(torso);
  if (f) { mesh(new THREE.CylinderGeometry(.165, .145, .26, 12), mS, 0, .13, 0, torso).scale.z = .66;
           mesh(new THREE.CylinderGeometry(.19, .165, .24, 12), mS, 0, .37, 0, torso).scale.z = .7;
           mesh(new THREE.SphereGeometry(.12, 12, 8), mS, 0, .32, .045, torso).scale.set(1.2, .55, .6); }
  else   mesh(new THREE.CylinderGeometry(.215, .17, .5, 12), mS, 0, .25, 0, torso).scale.z = .62;
  mesh(new THREE.CylinderGeometry(.075, .1, .05, 10), mS, 0, .5, 0, torso);             // cuello de la camisa
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.066, 10, 8), mS, s * sw, .45, 0, torso);
  // Brazos (pivotan en el hombro)
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * (sw + .04), .45, 0); a.rotation.z = s * .07; torso.add(a);
    limb(.058, .05, .3, mS, 0, -.16, 0, a);
    limb(.047, .04, .27, o.sleeves ? mS : skin, 0, -.44, .01, a);
    mesh(new THREE.SphereGeometry(.048, 8, 6), skin, 0, -.6, .015, a).scale.set(.8, 1.25, 1);
    arms.push(a);
  }
  // Cabeza
  const head = new THREE.Group(); head.position.y = .52; torso.add(head);
  limb(.048, .055, .12, skin, 0, .03, 0, head);
  const hc = new THREE.Group(); hc.position.y = .19; head.add(hc);                       // centro del cráneo
  mesh(gHead, skin, 0, 0, 0, hc).scale.set(f ? .95 : 1, 1.18, 1.08);
  mesh(new THREE.SphereGeometry(.07, 10, 8), skin, 0, -.075, .03, hc).scale.set(f ? 1.05 : 1.2, .8, 1.1); // mandíbula
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .044, .018, .108); hc.add(e);
    mesh(gEye, white, 0, 0, 0, e).scale.set(1.15, .8, .6);
    mesh(gPup, M(o.eye || 0x4a2f1c), 0, 0, .011, e); mesh(new THREE.SphereGeometry(.006, 6, 4), dark, 0, 0, .021, e);
    eyes.push(e);
    mesh(new THREE.BoxGeometry(.052, f ? .009 : .014, .016), mH, s * .046, .052, .122, hc).rotation.z = -s * .1;  // cejas
    if (!f || o.ears) mesh(new THREE.SphereGeometry(.03, 8, 6), skin, s * .117, .0, -.005, hc).scale.set(.45, 1, .75); // orejas
  }
  const nose = mesh(new THREE.BoxGeometry(.028, .06, .035), skin, 0, -.015, .135, hc); nose.rotation.x = -.25;
  mesh(new THREE.SphereGeometry(.018, 8, 6), skin, 0, -.042, .143, hc);
  mesh(new THREE.BoxGeometry(f ? .046 : .052, f ? .014 : .01, .014), M(f ? 0xb05555 : 0x9a5a4c), 0, -.078, .121, hc);   // boca
  // Pelo
  { const c = mesh(gHairCap, mH, 0, .018, -.006, hc); c.scale.set(f ? .99 : 1.03, 1.15, 1.09); c.rotation.x = f ? .2 : .12; }
  mesh(gBack(f ? 2.3 : 1.9), mH, 0, .01, -.008, hc).scale.set(f ? 1 : 1.02, 1.15, 1.08);
  if (f) {
    const long = mesh(new THREE.CylinderGeometry(.13, .15, .42, 14, 1, true, Math.PI / 2, Math.PI), mH, 0, -.2, -.02, hc); long.scale.z = .75; long.material = M(hair, { side: THREE.DoubleSide });
    mesh(new THREE.BoxGeometry(.25, .42, .05), mH, 0, -.2, -.1, hc);                           // melena por detrás
    for (const s of [-1, 1]) { const l = mesh(new THREE.BoxGeometry(.04, .3, .09), mH, s * .118, -.1, .0, hc); l.rotation.z = s * .05; }  // mechones al costado
    if (o.pony) { mesh(new THREE.SphereGeometry(.05, 8, 6), mH, 0, .04, -.14, hc); }
  } else {
    if (o.beard) {
      mesh(new THREE.SphereGeometry(.123, 14, 8, 0, Math.PI, 2.15, .8), mH, 0, -.008, .0, hc).scale.set(1, 1.18, 1.1);
      mesh(new THREE.BoxGeometry(.075, .016, .02), mH, 0, -.062, .13, hc);                       // bigote
    } else if (o.stubble) mesh(new THREE.SphereGeometry(.122, 14, 8, 0, Math.PI, 1.95, .9), M(o.stubble), 0, 0, .002, hc).scale.set(1, 1.18, 1.08);
  }
  if (f) body.scale.setScalar(.95);
  const tag = label(name, '#ffd7b8'); tag.position.y = 2.25; g.add(tag);
  const ex = label('!', '#7fd8ff', 2); ex.position.y = 2.7; ex.visible = false; g.add(ex);
  g.userData = { ex, name, arms, torso, head, eyes, ph: Math.random() * 6, blink: 2 + Math.random() * 3 }; scene.add(g); return g;
}
function animNPC(n, t, dt) {
  const u = n.userData, b = t * 1.6 + u.ph;
  u.torso.scale.y = 1 + Math.sin(b) * .008;
  u.arms[0].rotation.x = Math.sin(b * .5) * .05; u.arms[1].rotation.x = -Math.sin(b * .5) * .05;
  u.head.rotation.y = Math.sin(t * .4 + u.ph) * .18; u.head.rotation.x = Math.sin(t * .3 + u.ph) * .04;
  u.blink -= dt; const closed = u.blink < 0; for (const e of u.eyes) e.scale.y = closed ? .1 : 1;
  if (u.blink < -.12) u.blink = 2 + Math.random() * 4;
}
function placeNPC(g, x, z) { g.position.set(x, H(x, z), z); }
const lucia = makeNPC('Lucía', 0x2f6f8f, 0x33363c, 0x3a2416, { g: 'f', skin: 0xe2b08e, eye: 0x3c6b3a }); placeNPC(lucia, C.x - 4, C.z + 9);
const tomas = makeNPC('Tomás', 0x9b3b2e, 0x4a4232, 0x1d1d1d, { g: 'm', skin: 0xc68f68, stubble: 0x7d5a44 }); placeNPC(tomas, -14, -62); tomas.visible = false;
const ramon = makeNPC('Ramón', 0x6e6a3a, 0x3a3326, 0xbcbcbc, { g: 'm', skin: 0xd9a27c, beard: true, sleeves: true, eye: 0x5a6a7a }); placeNPC(ramon, -53, -2); ramon.visible = false;
const sofia = makeNPC('Sofía', 0x4f5b38, 0x2f3524, 0x6b3a1e, { g: 'f', skin: 0xf0c7a6, eye: 0x2d4f7a, sleeves: true }); placeNPC(sofia, -26, 28); sofia.visible = false;
const mara = makeNPC('Mara', 0x55663a, 0x3b3424, 0x111111, { g: 'f', skin: 0x8d5a3b, pony: true }); placeNPC(mara, 100, -18); mara.visible = false;
const kai = makeNPC('Kai', 0xd8c49a, 0x8a7350, 0x2a1a10, { g: 'm', skin: 0xa8724c, shoe: 0x6b5236 }); placeNPC(kai, 22, 112); kai.visible = false;
const elena = makeNPC('Elena', 0xe6e6e0, 0x4a5560, 0xb0703a, { g: 'f', skin: 0xe8b996, eye: 0x4a7a5a, sleeves: true }); placeNPC(elena, -62, 24); elena.visible = false;
const npcs = [lucia, tomas, ramon, sofia, mara, kai, elena];
const npcCol = npcs.map(n => addCol(n.position.x, n.position.z, .45));

function placeWreck() {
  shuttle.position.set(C.x, H(C.x, C.z) + .6, C.z); shuttle.rotation.set(-.06, .9, .28);
  addCol(C.x, C.z, 2.2); addCol(C.x + 2.8, C.z - 2, 1.6); addCol(C.x - 2.8, C.z + 2, 1.6);
  for (let i = 0; i < 9; i++) { const a = rand(0, 6.28), d = rand(4, 10), x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; const p = mesh(new THREE.BoxGeometry(rand(.3, 1), .12, rand(.3, .9)), M(i % 3 ? 0xd9dcd6 : 0xe0762f), x, H(x, z) + .08, z, scene); p.rotation.set(rand(-.3, .3), rand(0, 3), rand(-.3, .3)); addStep(x, z, .5, H(x, z) + .2); }
}
const crate = new THREE.Group(); { mesh(new THREE.BoxGeometry(1.1, .7, .75), M(0xe0762f), 0, .35, 0, crate); mesh(new THREE.BoxGeometry(1.12, .12, .77), M(0xf1f1ea), 0, .4, 0, crate); }
crate.position.set(C.x - 15, H(C.x - 15, C.z - 6), C.z - 6); crate.rotation.set(.1, .6, .15); scene.add(crate);
const crateCol = addCol(crate.position.x, crate.position.z, .65);
{ const cab = new THREE.Group(); cab.position.set(-58, H(-58, -6), -6); cab.rotation.y = .4; scene.add(cab);
  mesh(new THREE.BoxGeometry(5, 3, 4), M(0x7a5634), 0, 1.5, 0, cab);
  const roof = mesh(new THREE.CylinderGeometry(3.4, 3.4, 5.4, 3), M(0x4b3a2a), 0, 3.6, 0, cab); roof.rotation.z = Math.PI / 2; roof.scale.z = .55;
  mesh(new THREE.BoxGeometry(1, 1.9, .1), M(0x3a2818), 0, .95, 2.02, cab); addCol(-58, -6, 3.2); }
// Ruinas de la selva
{ const g = new THREE.Group(); g.position.copy(RUINS); scene.add(g); const st = M(0x8b8f7a), moss = M(0x4d6b3a);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = Math.cos(a) * 6, z = Math.sin(a) * 6, hh = rand(2, 5); mesh(new THREE.BoxGeometry(1, hh, 1), i % 3 ? st : moss, x, hh / 2 - .3, z, g); addCol(RUINS.x + x, RUINS.z + z, .8); }
  mesh(new THREE.BoxGeometry(4, 1, 4), st, 0, .2, 0, g); mesh(new THREE.BoxGeometry(2.4, 1.2, 2.4), moss, 0, 1, 0, g); addStep(RUINS.x, RUINS.z, 2.2, RUINS.y + .7); addCol(RUINS.x, RUINS.z, 1.4); }
// Dron caído en las dunas
{ const g = makeSaucer(); g.scale.setScalar(2.4); g.position.set(DRONE.x, DRONE.y + .6, DRONE.z); g.rotation.set(.35, 1, .2); scene.add(g); addCol(DRONE.x, DRONE.z, 4.5); }
// Antena en la cumbre
{ const g = new THREE.Group(); g.position.copy(PEAK); scene.add(g); const m = M(0x50565f);
  mesh(new THREE.CylinderGeometry(.2, .35, 9, 6), m, 0, 4.5, 0, g); mesh(new THREE.TorusGeometry(1.3, .08, 4, 16), m, 0, 7, 0, g).rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(.3, 8, 6), B(0xff3b30), 0, 9.2, 0, g); addCol(PEAK.x, PEAK.z, .6); }
// Laboratorio hundido
const labCrate = new THREE.Group();
{ const g = new THREE.Group(); g.position.set(LAB.x, LAB.y - .8, LAB.z); g.rotation.set(.12, .5, -.08); scene.add(g); const cm = M(0x9a9c94);
  mesh(new THREE.BoxGeometry(8, 3.5, 6), cm, 0, 1.6, 0, g); mesh(new THREE.BoxGeometry(1.2, 2, .2), M(0x2b2f36), 0, 1.2, 3.05, g); mesh(new THREE.BoxGeometry(8.4, .3, 6.4), M(0x6a6c66), 0, 3.4, 0, g);
  addCol(LAB.x, LAB.z, 4.6);
  mesh(new THREE.BoxGeometry(.9, .6, .6), M(0xe6e6e0), 0, .3, 0, labCrate); mesh(new THREE.BoxGeometry(.3, .62, .62), M(0xd04040), 0, .3, 0, labCrate);
  const lx = LAB.x + Math.sin(.5) * 5, lz = LAB.z + Math.cos(.5) * 5; labCrate.position.set(lx, H(lx, lz), lz); scene.add(labCrate); addStep(lx, lz, .6, H(lx, lz) + .6, () => labCrate.visible); }

// Fogata y baliza
const fire = new THREE.Group(); fire.visible = false; scene.add(fire);
function buildFireModel(g, s = 1) {
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; mesh(gRock, M(0x777b74), Math.cos(a) * .7 * s, .1, Math.sin(a) * .7 * s, g); }
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(.08, .1, 1.1 * s, 5), mTrunk, 0, .3, 0, g); l.rotation.set(.9, i * 1.57, 0); }
  const fl = []; for (let i = 0; i < 3; i++) fl.push(mesh(new THREE.ConeGeometry(.28 * s, .9 * s, 6), B(i ? 0xffb347 : 0xff6a1f), rand(-.1, .1), .5 * s, rand(-.1, .1), g)); return fl;
}
const fireFlames = buildFireModel(fire);
const ring = mesh(new THREE.TorusGeometry(2.4, .12, 4, 30), B(0xff8a3c, { transparent: true }), BEACON.x, BEACON.y + .15, BEACON.z, scene); ring.rotation.x = Math.PI / 2; ring.visible = false;
const beacon = new THREE.Group(); beacon.position.copy(BEACON); beacon.visible = false; scene.add(beacon);
let beaconFlames = [];
{ for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(.18, .2, 4.4, 5), mTrunk, 0, 2, 0, beacon).rotation.set(.32, i * 1.05, 0);
  beaconFlames = [0, 1, 2, 3].map(i => mesh(new THREE.ConeGeometry(.9, 2.4, 6), B(i % 2 ? 0xffb347 : 0xff5a1f), rand(-.3, .3), 4.6, rand(-.3, .3), beacon));
  mesh(new THREE.CylinderGeometry(.6, .6, 120, 8, 1, true), B(0xff6a3a, { transparent: true, opacity: .18, depthWrite: false }), 0, 64, 0, beacon); }

// Piezas de radio (una por zona)
const gPart = new THREE.BoxGeometry(.55, .4, .4), gBeam = new THREE.CylinderGeometry(.35, .35, 40, 8, 1, true);
const PARTS = { selva: RUINS.clone().add(new V3(0, 1.6, 0)), desierto: DRONE.clone().add(new V3(3.5, 0, -3)), montanas: PEAK.clone().add(new V3(1.8, 0, 1.8)) };
const partObjs = {};
for (const k in PARTS) {
  const p = PARTS[k]; if (k !== 'selva') p.y = H(p.x, p.z);
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const b = mesh(gPart, B(0x7fd8ff), 0, .7, 0, g); mesh(gBeam, B(0x7fd8ff, { transparent: true, opacity: .16, depthWrite: false }), 0, 20, 0, g); g.userData.b = b; partObjs[k] = g;
  ints.push({ pos: p.clone().setY(p.y + .7), r: 3.2, on: () => g.visible, label: () => 'Recoger pieza de radio', act: () => { g.visible = false; give('part', 1); flags['part_' + k] = true; sfx.done(); } });
}
// Cápsula y fábrica de drones
const capsule = new THREE.Group(); capsule.visible = false; scene.add(capsule);
{ mesh(new THREE.CylinderGeometry(.9, 1.1, 2.4, 10), M(0xdfe3e6), 0, 1.2, 0, capsule); mesh(new THREE.CylinderGeometry(.92, .92, .3, 10), M(0xe0762f), 0, 1.6, 0, capsule); mesh(new THREE.ConeGeometry(.9, 1, 10), M(0xdfe3e6), 0, 2.9, 0, capsule); }
const capsCol = addCol(CAPS.x, CAPS.z, 1.1); capsCol.on = false;
const nest = new THREE.Group(); nest.position.copy(NEST); nest.visible = false; scene.add(nest);
const nestCols = [addCol(NEST.x, NEST.z, 1.3)]; addStep(NEST.x, NEST.z, 4.8, NEST.y + .6, () => nest.visible);
const eggs = [];
{ mesh(new THREE.CylinderGeometry(4.5, 5, .6, 8), M(0x3a3f47), 0, .3, 0, nest); mesh(new THREE.CylinderGeometry(.8, 1.2, 7, 6), M(0x50565f), 0, 3.5, 0, nest); mesh(new THREE.SphereGeometry(.7, 8, 6), B(0xff3b30), 0, 7.3, 0, nest);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28 + .4, x = Math.cos(a) * 2.8, z = Math.sin(a) * 2.8; mesh(new THREE.BoxGeometry(.9, 1.1, .9), M(0x2b2f36), x, .9, z, nest); nestCols.push(addCol(NEST.x + x, NEST.z + z, .6)); const e = mesh(new THREE.OctahedronGeometry(.6, 0), new THREE.MeshLambertMaterial({ color: 0x2a6f9a, emissive: 0x1a6aa0 }), x, 2, z, nest); eggs.push({ m: e, hp: 45, dead: false }); } }

// Vallas de energía y generadores
const unlocked = { bosque: true, selva: false, desierto: false, pantano: false, montanas: false };
const GEN = {};
const mFence = B(0xff3b30, { transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
for (const zi of [1, 2, 3, 4]) {
  const Z = ZONES[zi], fence = new THREE.Group(); scene.add(fence);
  mesh(new THREE.CylinderGeometry(CR, CR, 34, 40, 1, true, Math.PI / 4 - Z.d, Math.PI / 2), mFence, 0, 8, 0, fence);
  for (let i = 0; i <= 12; i++) { const a = Z.d - Math.PI / 4 + i / 12 * Math.PI / 2, x = Math.cos(a) * CR, z = Math.sin(a) * CR, y = H(x, z); mesh(new THREE.BoxGeometry(.4, 7, .4), M(0x2b2f36), x, y + 3.5, z, fence); mesh(new THREE.SphereGeometry(.3, 6, 4), B(0xff3b30), x, y + 7.2, z, fence); }
  const p = GENPOS[Z.id], g = new THREE.Group(); g.position.copy(p); scene.add(g);
  mesh(new THREE.BoxGeometry(3, 1, 3), M(0x2b2f36), 0, .5, 0, g); mesh(new THREE.CylinderGeometry(.5, .8, 4.5, 6), M(0x50565f), 0, 3, 0, g);
  const core = mesh(new THREE.OctahedronGeometry(.8, 0), B(0xff3b30), 0, 5.8, 0, g); const rg = mesh(new THREE.TorusGeometry(1.4, .1, 4, 20), B(0xff6a4a), 0, 5.8, 0, g);
  const lab = label('Generador', '#ff8a7a', 3); lab.position.y = 7.6; g.add(lab); addCol(p.x, p.z, 1.8);
  GEN[Z.id] = { zi, id: Z.id, pos: p, hp: 150, max: 150, dead: false, g, core, rg, fence, guards: false };
}
function destroyGen(G) {
  G.dead = true; G.core.visible = false; G.rg.visible = false; G.fence.visible = false; sfx.boom();
  burst(_a.copy(G.pos).setY(G.pos.y + 5), 0xff9a30, 30, 7, .25); for (let i = 0; i < 10; i++) puff(_a, 0x333333, rand(.6, 1.2), new V3(rand(-1, 1), rand(1, 3), rand(-1, 1)), 3, 3, 0, .6);
  unlockZone(G.id);
}
function unlockZone(id) {
  if (unlocked[id]) return; unlocked[id] = true; const Z = ZONES.find(z => z.id === id);
  sfx.unlock(); toast(`Zona desbloqueada: ${Z.n}`); setTimeout(() => toast(`Clima: ${Z.clima}`, false), 900);
  mapFogDirty = true; hudDirty = true; unlockSides();
}

// Helicóptero de rescate
const heli = new THREE.Group(); heli.visible = false; scene.add(heli);
let rotor;
{ const r = M(0xc0392b), d = M(0x2b2f36);
  mesh(new THREE.SphereGeometry(1.6, 12, 8), r, 0, 0, 0, heli).scale.set(1, .9, 1.6); mesh(new THREE.BoxGeometry(.4, .4, 5), r, 0, .3, -3.8, heli);
  mesh(new THREE.BoxGeometry(.1, 1.2, .7), d, 0, .8, -6.2, heli); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.12, .12, 3.4), d, s, -1.5, 0, heli);
  mesh(new THREE.BoxGeometry(2, .6, .9), B(0x8fc3e0), 0, .3, 1.8, heli);
  rotor = new THREE.Group(); rotor.position.y = 1.6; heli.add(rotor); mesh(new THREE.BoxGeometry(9, .06, .35), d, 0, 0, 0, rotor); mesh(new THREE.BoxGeometry(.35, .06, 9), d, 0, 0, 0, rotor); }

// ---------- Partículas ----------
const gP = new THREE.SphereGeometry(1, 6, 4), pool = [];
for (let i = 0; i < 180; i++) { const m = mesh(gP, B(0xffffff, { transparent: true, depthWrite: false }), 0, -999, 0, scene); m.visible = false; pool.push({ m, life: 0, max: 1, v: new V3(), g: 0, s0: 1, grow: 0 }); }
function puff(pos, color, size, vel, life, grow = 0, g = 0, op = .8) {
  const p = pool.find(p => p.life <= 0); if (!p) return; p.m.position.copy(pos); p.m.material.color.set(color); p.m.material.opacity = op; p.op = op;
  p.v.copy(vel); p.life = p.max = life; p.s0 = size; p.grow = grow; p.g = g; p.m.scale.setScalar(size); p.m.visible = true;
}
function updParticles(dt) {
  for (const p of pool) if (p.life > 0) {
    p.life -= dt; if (p.life <= 0) { p.m.visible = false; continue; }
    p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); const k = 1 - p.life / p.max;
    p.m.scale.setScalar(p.s0 + p.grow * k); p.m.material.opacity = p.op * (1 - k);
  }
}
function burst(pos, color, n, sp = 4, size = .12) { for (let i = 0; i < n; i++) puff(pos, color, size, new V3(rand(-sp, sp), rand(1, sp * 1.3), rand(-sp, sp)), rand(.4, .8), 0, 12, 1); }
const _a = new V3(), _b = new V3(), _v = new V3(), _d = new V3(), _tmp = new V3();

// ---------- Jugador e inventario ----------
const P = { pos: new V3(C.x + 2, 0, C.z + 15), yaw: Math.PI * .1, pitch: 0, vy: 0, ground: true, hp: 100, food: 85, sta: 100, bob: 0, zone: 0 };
const inv = { meat: 0, cooked: 0, wood: 0, stone: 0, berries: 1, mush: 0, tuna: 0, hide: 0, ration: 0, bandage: 0, salve: 0, part: 0, axe: 0, spear: 0, machete: 0, lamp: 0, vest: 0, coat: 0, armor: 0, canteen: 0, boots: 0 };
const eq = { weapon: null, body: null, acc: null };
const stats = { kills: 0, trees: 0, side: 0, t0: 0, day: 1, hunt: 0, boars: 0 };
const flags = {};
let lampOn = false;
const ITEMS = {
  axe: { n: 'Hacha', t: 'weapon', d: 'Tala árboles. Daño 18.' }, spear: { n: 'Lanza', t: 'weapon', d: 'Gran alcance. Daño 32.' },
  machete: { n: 'Hoja de plasma', t: 'weapon', d: 'Arrancada a un robot. Daño 50, también tala.' },
  lamp: { n: 'Linterna', t: 'acc', d: 'Ilumina de noche. Tecla L.' }, canteen: { n: 'Cantimplora', t: 'acc', d: 'Te protege del calor del desierto.' },
  boots: { n: 'Botas de pantano', t: 'acc', d: 'Caminas normal en el barro y el agua.' },
  vest: { n: 'Chaleco de cuero', t: 'body', d: 'Reduce el daño un 40 %.' }, coat: { n: 'Abrigo de piel', t: 'body', d: 'Te protege del frío de las montañas.' },
  armor: { n: 'Armadura de chatarra', t: 'body', d: 'Reduce el daño un 55 % y aísla del frío.' },
  berries: { n: 'Bayas', t: 'food', d: '+18 hambre', food: 18 }, mush: { n: 'Hongos', t: 'food', d: '+12 hambre, +4 salud', food: 12, hp: 4 },
  tuna: { n: 'Tunas', t: 'food', d: '+15 hambre, +5 salud', food: 15, hp: 5 },
  meat: { n: 'Carne cruda', t: 'food', d: '+10 hambre, −6 salud. Mejor asarla.', food: 10, hp: -6 },
  cooked: { n: 'Carne asada', t: 'food', d: '+40 hambre, +8 salud', food: 40, hp: 8 },
  ration: { n: 'Ración enlatada', t: 'food', d: '+45 hambre, +10 salud', food: 45, hp: 10 },
  bandage: { n: 'Venda', t: 'med', d: '+40 salud', hp: 40 }, salve: { n: 'Ungüento de hongos', t: 'med', d: '+30 salud', hp: 30 },
  wood: { n: 'Madera', t: 'mat', d: 'Para fabricar y construir.' }, stone: { n: 'Piedra', t: 'mat', d: 'Para fabricar y construir.' },
  hide: { n: 'Cuero', t: 'mat', d: 'De jabalíes y cabras. Sirve para el abrigo.' },
  part: { n: 'Pieza de radio', t: 'quest', d: 'Para reparar la radio de la nave.' }
};
const WEAP = { hand: { n: 'Manos', dmg: 8, reach: 2.1, cd: .45, chop: 0 }, axe: { n: 'Hacha', dmg: 18, reach: 2.7, cd: .55, chop: 1 }, spear: { n: 'Lanza', dmg: 32, reach: 3.7, cd: .65, chop: 0 }, machete: { n: 'Plasma', dmg: 50, reach: 3, cd: .45, chop: 2 } };
let hudDirty = true;
function give(id, n) { inv[id] = (inv[id] || 0) + n; hudDirty = true; if (n > 0 && ITEMS[id]) toast(`+${n} ${ITEMS[id].n}`, false); }

const held = new THREE.Group(); held.position.set(.38, -.33, -.55); held.scale.setScalar(.7); camera.add(held);
const views = {};
{ const skin = M(0xd9a27c);
  views.hand = new THREE.Group(); mesh(new THREE.BoxGeometry(.09, .09, .26), M(0x2f6f8f), 0, -.02, .08, views.hand); mesh(new THREE.BoxGeometry(.1, .1, .1), skin, 0, 0, -.1, views.hand);
  views.axe = new THREE.Group(); mesh(new THREE.BoxGeometry(.05, .05, .62), mTrunk, 0, 0, -.1, views.axe); mesh(new THREE.BoxGeometry(.04, .2, .16), M(0xb9c2c7), 0, .1, -.36, views.axe);
  views.spear = new THREE.Group(); mesh(new THREE.BoxGeometry(.04, .04, 1.3), mTrunk, 0, 0, -.35, views.spear); mesh(new THREE.ConeGeometry(.06, .22, 5), M(0x8c8c8c), 0, 0, -1.1, views.spear).rotation.x = -Math.PI / 2;
  views.machete = new THREE.Group(); mesh(new THREE.BoxGeometry(.05, .06, .2), M(0x2b2f36), 0, 0, 0, views.machete); mesh(new THREE.BoxGeometry(.02, .1, .6), B(0x8dff6a), 0, .02, -.4, views.machete);
  for (const k in views) { views[k].visible = false; held.add(views[k]); } }
let swingT = 0, swingMax = .5;

// ---------- Robots ----------
const aliens = [];
const gAB = new THREE.BoxGeometry(.75, .95, .5), gAH = new THREE.BoxGeometry(.5, .4, .45), gAV = new THREE.BoxGeometry(.42, .1, .05), gAN = new THREE.CylinderGeometry(.02, .02, .3, 4), gAE = new THREE.SphereGeometry(.06, 5, 4), gAC = new THREE.CircleGeometry(.12, 10), gAL = new THREE.BoxGeometry(.14, .9, .14);
gAL.translate(0, -.45, 0);
function spawnAlien(cx, cz, dmin = 28, dmax = 44, o = {}) {
  let x, z, ok = false;
  for (let i = 0; i < 30 && !ok; i++) { const a = rand(0, 6.28), d = rand(dmin, dmax); x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d; ok = H(x, z) > SEA + .4 && (!fire.visible || Math.hypot(x - fire.position.x, z - fire.position.z) > 9); }
  if (!ok) return null;
  const g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: o.boss ? 0x8a5a3a : 0x6c737d, emissive: 0x000000 });
  mesh(gAB, mat, 0, 1.2, 0, g); mesh(gAH, mat, 0, 1.98, 0, g);
  mesh(gAV, B(0xff3b30), 0, 2, .26, g); mesh(gAN, M(0x2b2f36), .14, 2.35, 0, g); mesh(gAE, B(0xff3b30), .14, 2.55, 0, g); mesh(gAC, B(o.boss ? 0xffb347 : 0x58c8ff), 0, 1.3, .29, g);
  const legs = [], arms = [];
  for (const s of [-.22, .22]) legs.push(mesh(gAL, mat, s, .9, 0, g));
  for (const s of [-.55, .55]) { const a = mesh(gAL, mat, s, 1.6, .1, g); a.scale.y = 1.2; arms.push(a); }
  const sc = o.boss ? 2.3 : 1; g.scale.setScalar(sc);
  if (o.boss) { const t = label('Centinela', '#ffb347', 3); t.position.y = 3; g.add(t); }
  g.position.set(x, H(x, z), z); scene.add(g);
  const a = { g, mat, legs, arms, hp: o.boss ? 420 : 40, max: o.boss ? 420 : 40, cd: 0, flash: 0, dead: 0, flee: 0, sp: o.boss ? 2.8 : rand(3.1, 4.3), t: rand(0, 9), growl: rand(2, 8), stay: !!(o.stay || o.boss), boss: !!o.boss, sc, home: o.boss ? new V3(cx, 0, cz) : null };
  aliens.push(a); return a;
}
function hitAlien(a, d) {
  a.hp -= d; a.flash = .15; sfx.hit(); const p = a.g.position.clone(); p.y += 1.4 * a.sc; burst(p, 0xffd35a, 8, 3, .08);
  const k = a.g.position.clone().sub(P.pos).setY(0).normalize().multiplyScalar(a.boss ? .2 : 1.2); a.g.position.add(k);
  if (a.hp <= 0 && !a.dead) {
    a.dead = 1.2; stats.kills++; burst(p, 0x9aa0a6, 14, 5, .16); burst(p, 0xff9a30, 10, 4, .12); sfx.boomS();
    if (a.boss) { sfx.boom(); give('armor', 1); give('stone', 4); toast('¡Centinela destruido! Su chatarra sirve de armadura'); sideDone('sentinel'); }
  }
}
function hurt(d) { if (eq.body === 'vest') d *= .6; else if (eq.body === 'armor') d *= .45; P.hp -= d; sfx.hurt(); vig = Math.min(1, vig + .6); shake = .25; }

// ---------- Animales ----------
const animals = [];
const gLeg = new THREE.BoxGeometry(.1, .35, .1); gLeg.translate(0, -.17, 0);
function makeAnimal(kind, x, z) {
  const g = new THREE.Group(), legs = []; let a;
  if (kind === 'boar' || kind === 'goat') {
    const goat = kind === 'goat', m = M(goat ? 0xd9d4c8 : 0x5a3d2a);
    mesh(new THREE.BoxGeometry(.6, .55, 1.1), m, 0, .62, 0, g); mesh(new THREE.BoxGeometry(.4, .4, .42), m, 0, goat ? .95 : .7, .7, g);
    if (goat) { for (const s of [-.12, .12]) mesh(new THREE.ConeGeometry(.05, .45, 5), M(0x5a5248), s, 1.3, .62, g).rotation.x = -.5; }
    else { mesh(new THREE.BoxGeometry(.2, .16, .12), M(0xc98a7a), 0, .62, .94, g); for (const s of [-.14, .14]) mesh(new THREE.BoxGeometry(.04, .14, .04), M(0xf0eadc), s, .55, .95, g); mesh(new THREE.BoxGeometry(.12, .2, .8), M(0x2e2018), 0, .95, -.05, g); }
    for (const [lx, lz] of [[-.2, .35], [.2, .35], [-.2, -.35], [.2, -.35]]) { const l = mesh(gLeg, m, lx, .38, lz, g); l.scale.y = goat ? 1.4 : 1.1; legs.push(l); }
    a = goat ? { hp: 26, h: .7, rr: .75, walk: 1.6, run: 7, meat: 2, hide: 1, n: 'Cabra montés' } : { hp: 30, h: .6, rr: .75, walk: 1.4, run: 6.5, meat: 2, hide: 1, n: 'Jabalí' };
  } else if (kind === 'rabbit' || kind === 'lizard') {
    const liz = kind === 'lizard', m = M(liz ? 0x9a8a4a : Math.random() < .5 ? 0xb9ab95 : 0x8c7d6a);
    if (liz) { mesh(new THREE.BoxGeometry(.18, .1, .5), m, 0, .08, 0, g); mesh(new THREE.BoxGeometry(.05, .04, .4), m, 0, .06, -.42, g); mesh(new THREE.BoxGeometry(.12, .08, .14), m, 0, .1, .3, g); }
    else { mesh(new THREE.SphereGeometry(.2, 7, 5), m, 0, .22, 0, g).scale.set(1, .9, 1.3); mesh(new THREE.SphereGeometry(.13, 7, 5), m, 0, .36, .2, g); for (const s of [-.05, .05]) mesh(new THREE.BoxGeometry(.04, .2, .06), m, s, .52, .17, g); mesh(new THREE.SphereGeometry(.07, 5, 4), M(0xf2efe8), 0, .26, -.25, g); }
    a = liz ? { hp: 6, h: .1, rr: .4, walk: 1.2, run: 8, meat: 1, n: 'Lagarto' } : { hp: 8, h: .25, rr: .45, walk: 1, run: 7.5, meat: 1, n: 'Conejo' };
  } else if (kind === 'crab') {
    const m = M(0xd0482c); mesh(new THREE.BoxGeometry(.4, .14, .3), m, 0, .14, 0, g);
    for (const s of [-.26, .26]) mesh(new THREE.BoxGeometry(.12, .08, .12), m, s, .16, .16, g);
    for (let i = 0; i < 4; i++) legs.push(mesh(new THREE.BoxGeometry(.25, .03, .03), m, (i % 2 ? .25 : -.25), .08, -.1 + (i >> 1) * .14, g));
    a = { hp: 5, h: .15, rr: .4, walk: 1.2, run: 3, meat: 1, n: 'Cangrejo' };
  } else {
    mesh(new THREE.BoxGeometry(.18, .16, .55), M(0xf2f2ee), 0, 0, 0, g); mesh(new THREE.BoxGeometry(.08, .04, .14), M(0xe0a020), 0, 0, .33, g);
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.x = s * .08; g.add(w); mesh(new THREE.BoxGeometry(.7, .03, .25), M(0xdedede), s * .35, 0, 0, w); legs.push(w); }
    a = { hp: 999, h: 0, rr: 0, n: 'Gaviota', cx: x, cz: z, rad: rand(12, 30), alt: rand(14, 24), ph: rand(0, 6.28), spd: rand(.25, .45) * (Math.random() < .5 ? -1 : 1) };
  }
  g.position.set(x, H(x, z), z); scene.add(g);
  Object.assign(a, { kind, g, legs, t: rand(0, 9), tx: x, tz: z, wait: rand(0, 3), flee: 0, charge: 0, cd: 0, dead: 0 }); animals.push(a); return a;
}
const FAUNA = { boar: [[0, 1], 12], rabbit: [[0], 8], crab: [[0, 1, 2, 3], 10], goat: [[4], 6], lizard: [[2], 6] };
const crabOK = h => h > SEA + .1 && h < SEA + 1.2;
function populate() {
  for (const k in FAUNA) { const [zs, n] = FAUNA[k]; for (let i = animals.filter(a => a.kind === k).length; i < n; i++) { const s = spot(zs, 14, k === 'crab' ? crabOK : h => h > SEA + 1.2); if (s && (state === 'menu' || Math.hypot(s[0] - P.pos.x, s[1] - P.pos.z) > 25)) makeAnimal(k, s[0], s[1]); } }
}
for (let i = 0; i < 8; i++) { const a = rand(0, 6.28); makeAnimal('gull', Math.cos(a) * 145, Math.sin(a) * 145); }
function hitAnimal(a, d) {
  a.hp -= d; sfx.hit(); _a.copy(a.g.position).setY(a.g.position.y + a.h); burst(_a, 0xb02a2a, 6, 2, .07);
  if (a.hp <= 0 && !a.dead) { a.dead = 1; stats.hunt++; if (a.kind === 'boar') stats.boars++; give('meat', a.meat); if (a.hide) give('hide', a.hide); toast(`Cazaste: ${a.n}`); return; }
  if ((a.kind === 'boar' || a.kind === 'goat') && Math.random() < .55) { a.charge = 2.5; toast(`¡${a.kind === 'boar' ? 'El jabalí' : 'La cabra'} te embiste!`, true); } else a.flee = 4;
}
let faunaT = 20;
function updAnimals(dt, t) {
  faunaT -= dt; if (faunaT <= 0) { faunaT = 30; populate(); }
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i], g = a.g; a.t += dt;
    if (a.kind === 'gull') { a.ph += a.spd * dt; g.position.set(a.cx + Math.cos(a.ph) * a.rad, a.alt + Math.sin(t + a.ph) * 1.5, a.cz + Math.sin(a.ph) * a.rad); g.rotation.y = -a.ph + (a.spd > 0 ? 0 : Math.PI); g.rotation.z = a.spd > 0 ? -.3 : .3; const f = Math.sin(t * 9 + a.ph) * .5; a.legs[0].rotation.z = f; a.legs[1].rotation.z = -f; continue; }
    if (a.dead) { a.dead -= dt; g.rotation.z = Math.min(1.5, g.rotation.z + dt * 4); if (a.dead <= 0) { scene.remove(g); animals.splice(i, 1); } continue; }
    const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz) || 1;
    if (d > 120) continue;
    if ((a.kind === 'rabbit' || a.kind === 'lizard') && d < 7 && state !== 'menu') a.flee = 2;
    if (a.kind === 'crab' && d < 3 && state !== 'menu') a.flee = 1.5;
    let mx = 0, mz = 0, sp = 0; a.cd -= dt;
    if (a.charge > 0) { a.charge -= dt; mx = dx / d; mz = dz / d; sp = 5.5; if (d < 1.4 && a.cd <= 0) { a.cd = 1; hurt(6); a.charge = 0; a.flee = 3; } }
    else if (a.flee > 0) { a.flee -= dt; mx = -dx / d; mz = -dz / d; sp = a.run; }
    else {
      const tx = a.tx - g.position.x, tz = a.tz - g.position.z, td = Math.hypot(tx, tz);
      if (td < .5) { a.wait -= dt; if (a.wait <= 0) { const r = a.kind === 'crab' ? 4 : 10, nx = g.position.x + rand(-r, r), nz = g.position.z + rand(-r, r), h = H(nx, nz); if (a.kind === 'crab' ? h > SEA && h < SEA + 1.4 : h > SEA + 1) { a.tx = nx; a.tz = nz; } a.wait = rand(2, 6); } }
      else { mx = tx / td; mz = tz / td; sp = a.walk; }
    }
    if (sp) {
      const nx = g.position.x + mx * sp * dt, nz = g.position.z + mz * sp * dt;
      if (H(nx, nz) > SEA - .2 && Math.hypot(nx, nz) < 170) { g.position.x = nx; g.position.z = nz; } else { a.tx = g.position.x; a.tz = g.position.z; a.flee = 0; }
      g.rotation.y = a.kind === 'crab' ? Math.atan2(mx, mz) + Math.PI / 2 : Math.atan2(mx, mz);
    }
    g.position.y = H(g.position.x, g.position.z) + (a.kind === 'rabbit' && sp ? Math.abs(Math.sin(a.t * 12)) * .25 : 0);
    const sw = sp ? Math.sin(a.t * (6 + sp * 2)) * .7 : 0; a.legs.forEach((l, k) => l.rotation.x = k % 2 ? sw : -sw);
  }
}

// ---------- Entrada ----------
const keys = {}; let mouseDown = false, locked = false, everLocked = false, noLock = false, uiOpen = null, state = 'menu';
function lock() { if (noLock) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => lockFail()); } catch (e) { lockFail(); } }
function lockFail() { if (!everLocked) { noLock = true; } else if (state === 'play' && !uiOpen && !paused()) pauseGame(); }
document.addEventListener('pointerlockerror', lockFail);
document.addEventListener('pointerlockchange', () => {
  locked = document.pointerLockElement === canvas; if (locked) { everLocked = true; $('pause').classList.remove('on'); }
  else if ((state === 'play' || state === 'ending') && !uiOpen && !noLock && !paused()) pauseGame();
});
const paused = () => $('pause').classList.contains('on');
function pauseGame() { mouseDown = false; for (const k in keys) keys[k] = false; $('pause').classList.add('on'); $('restart').textContent = 'Reiniciar partida'; restartArm = false; if (document.exitPointerLock && locked) document.exitPointerLock(); }
function resumeGame() { $('pause').classList.remove('on'); lock(); }
let restartArm = false;
$('resume').addEventListener('click', resumeGame);
$('restart').addEventListener('click', () => { if (!restartArm) { restartArm = true; $('restart').textContent = '¿Seguro? Se pierde el progreso · clic otra vez'; return; } location.reload(); });
addEventListener('mousemove', e => {
  if ((state !== 'play' && state !== 'ending') || uiOpen) return;
  if (locked || (noLock && e.buttons)) { P.yaw -= e.movementX * .0023; P.pitch = clamp(P.pitch - e.movementY * .0023, -1.45, 1.45); }
});
canvas.addEventListener('mousedown', e => {
  if (state !== 'play' && state !== 'ending') return;
  if (!locked && !noLock) { lock(); return; }
  if (dlg) { dlgNext(); return; }
  if (e.button === 0) { mouseDown = true; attack(); }
});
addEventListener('mouseup', () => mouseDown = false);
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => {
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (state === 'intro') { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') endIntro(); return; }
  if ((state !== 'play' && state !== 'ending') || e.repeat) return;
  if (paused()) { if (e.code === 'KeyP' || e.code === 'Escape') resumeGame(); return; }
  if (!uiOpen && !dlg && (e.code === 'KeyP' || (e.code === 'Escape' && noLock))) { pauseGame(); return; }
  if (uiOpen) {
    if (uiOpen === 'map' && (e.code === 'Equal' || e.code === 'NumpadAdd')) mapZoom(1.25);
    else if (uiOpen === 'map' && (e.code === 'Minus' || e.code === 'NumpadSubtract')) mapZoom(.8);
    else if (e.code === 'Escape' || (e.code === 'KeyM' && uiOpen === 'map') || ((e.code === 'KeyI' || e.code === 'Tab' || e.code === 'KeyC') && uiOpen === 'pack')) closeUI();
    return;
  }
  if (dlg) { if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') dlgNext(); if (e.code === 'KeyQ') dlgNo(); return; }
  switch (e.code) {
    case 'KeyE': { const it = focusInteract(); if (it) it.act(); break; }
    case 'KeyI': case 'Tab': openUI('pack', 'inv'); break;
    case 'KeyC': openUI('pack', 'craft'); break;
    case 'KeyM': openUI('map'); break;
    case 'KeyF': eatBest(); break;
    case 'KeyL': if (eq.acc === 'lamp') { lampOn = !lampOn; tone(1200, .05, 'square', .04); } else toast(inv.lamp ? 'Equipa la linterna en el inventario (I)' : 'No tienes linterna'); break;
    case 'Digit1': equip('hand'); break; case 'Digit2': equip('axe'); break; case 'Digit3': equip('spear'); break; case 'Digit4': equip('machete'); break;
  }
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouseDown = false; });

// ---------- Equipo, comida y fabricación ----------
function equip(id) {
  if (id === 'hand') { eq.weapon = null; hudDirty = true; return; }
  const it = ITEMS[id]; if (!it || !inv[id]) { if (WEAP[id]) toast(`No tienes ${WEAP[id].n.toLowerCase()}`); return; }
  if (it.t === 'weapon') eq.weapon = id; else if (it.t === 'body') eq.body = id; else if (it.t === 'acc') { eq.acc = id; lampOn = id === 'lamp'; }
  hudDirty = true; tone(500, .06, 'triangle', .06);
}
function unequip(slot) { eq[slot] = null; if (slot === 'acc') lampOn = false; hudDirty = true; }
function consume(id) {
  const it = ITEMS[id]; if (!it || !inv[id]) return;
  if (it.t === 'food' && P.food > 98 && !(it.hp > 0 && P.hp < 100)) { toast('No tienes hambre'); return; }
  if (it.t === 'med' && P.hp >= 100) { toast('Tu salud está completa'); return; }
  inv[id]--; if (it.food) P.food = Math.min(100, P.food + it.food); if (it.hp) P.hp = clamp(P.hp + it.hp, 1, 100);
  sfx.eat(); toast(`${it.t === 'med' ? 'Usaste' : 'Comiste'}: ${it.n}`); hudDirty = true;
}
function eatBest() { const f = ['cooked', 'berries', 'tuna', 'mush', 'ration', 'meat'].find(k => inv[k] > 0); if (f) consume(f); else toast('No tienes comida. Busca bayas, hongos o caza.'); }
const nearFire = () => fire.visible && fire.position.distanceTo(P.pos) < 5;
const RECIPES = [
  { id: 'fire', n: 'Fogata', d: 'Calienta, cura y ahuyenta a los robots.', need: { wood: 5, stone: 3 }, unlock: () => reached('fire'), done: () => fire.visible, make: placeFire },
  { id: 'spear', n: 'Lanza', d: 'Arma de gran alcance.', need: { wood: 4, stone: 3 }, unlock: () => reached('spear'), done: () => inv.spear > 0, make: () => { give('spear', 1); flags.spear = true; equip('spear'); } },
  { id: 'coat', n: 'Abrigo de piel', d: 'Ropa para el frío de los Picos Helados.', need: { hide: 3 }, unlock: () => true, done: () => inv.coat > 0, make: () => { give('coat', 1); equip('coat'); } },
  { id: 'cook', n: 'Carne asada', d: 'Asa 1 carne cruda. Hay que estar junto a la fogata.', need: { meat: 1 }, unlock: () => true, near: nearFire, make: () => give('cooked', 1) },
  { id: 'salve', n: 'Ungüento de hongos', d: '+30 salud al usarlo.', need: { mush: 3 }, unlock: () => true, make: () => give('salve', 1) }
];
const canPay = need => Object.keys(need).every(k => (inv[k] || 0) >= need[k]);
function craft(id) {
  const r = RECIPES.find(r => r.id === id); if (!r || !r.unlock() || (r.done && r.done()) || !canPay(r.need)) return;
  if (r.near && !r.near()) { toast('Acércate a la fogata para asar'); return; }
  for (const k in r.need) inv[k] -= r.need[k]; r.make(); sfx.craft(); toast(`Fabricaste: ${r.n}`); hudDirty = true;
}
function placeFire() {
  const fx = P.pos.x - Math.sin(P.yaw) * 2.6, fz = P.pos.z - Math.cos(P.yaw) * 2.6;
  fire.position.set(fx, H(fx, fz), fz); fire.visible = true; addCol(fx, fz, .8); flags.fire = true;
  fireLight.position.set(fx, fire.position.y + 1.5, fz);
}

// ---------- Interacción y ataque ----------
function lookDir() { return _d.set(0, 0, -1).applyQuaternion(camera.quaternion); }
function focusInteract() {
  const dir = lookDir(); let best = null, bd = .82;
  for (const it of ints) {
    if (!it.on()) continue; _v.copy(it.pos).sub(camera.position); const dist = _v.length(); if (dist > it.r) continue;
    const dot = _v.normalize().dot(dir) + (dist < 1.4 ? .2 : 0); if (dot > bd) { bd = dot; best = it; }
  }
  return best;
}
function aimTarget(reach) {
  const dir = lookDir(), eye = camera.position; let best = null, bt = 1e9;
  const test = (c, rr, kind, o) => { _v.copy(c).sub(eye); const t = _v.dot(dir); if (t < 0 || t > reach + rr) return; const perp = _v.addScaledVector(dir, -t).length(); if (perp < rr && t < bt) { bt = t; best = { kind, o }; } };
  for (const a of aliens) if (!a.dead && !a.flee) test(_tmp.copy(a.g.position).setY(a.g.position.y + 1.3 * a.sc), .85 * a.sc, 'alien', a);
  for (const e of eggs) if (!e.dead && nest.visible) { e.m.getWorldPosition(_tmp); test(_tmp, 1, 'egg', e); }
  for (const k in GEN) { const G = GEN[k]; if (!G.dead) { test(_tmp.copy(G.pos).setY(G.pos.y + 1.5), 1.6, 'gen', G); test(_tmp.copy(G.pos).setY(G.pos.y + 4.5), 1.4, 'gen', G); } }
  for (const a of animals) if (!a.dead && a.kind !== 'gull') test(_tmp.copy(a.g.position).setY(a.g.position.y + a.h), a.rr, 'animal', a);
  for (const t of trees) if (t.fall < 0 && Math.abs(t.x - eye.x) < 6 && Math.abs(t.z - eye.z) < 6) test(_tmp.set(t.x, t.g.position.y + 1.3, t.z), .75, 'tree', t);
  return best;
}
function attack() {
  if (swingT > 0 || dlg || uiOpen) return; const w = WEAP[eq.weapon || 'hand']; swingT = swingMax = w.cd; sfx.swing();
  const tg = aimTarget(w.reach); if (!tg) return;
  if (tg.kind === 'alien') hitAlien(tg.o, w.dmg);
  else if (tg.kind === 'animal') hitAnimal(tg.o, w.dmg);
  else if (tg.kind === 'gen') { const G = tg.o; G.hp -= w.dmg; sfx.hit(); burst(_tmp.copy(G.pos).setY(G.pos.y + 3), 0xffd35a, 8, 3, .08); G.core.material.color.set(0xffffff); setTimeout(() => G.core.material.color.set(0xff3b30), 90); if (G.hp <= 0) destroyGen(G); }
  else if (tg.kind === 'egg') { const e = tg.o; e.hp -= w.dmg; sfx.hit(); e.m.getWorldPosition(_tmp); burst(_tmp, 0x8fe0ff, 10, 3, .08); if (e.hp <= 0) { e.dead = true; e.m.visible = false; burst(_tmp, 0x58c8ff, 24, 5, .2); sfx.boom(); } }
  else if (tg.kind === 'tree') {
    const t = tg.o; if (!w.chop) { toast(inv.axe ? 'Equipa el hacha (tecla 2) para talar' : 'Necesitas un hacha para talar'); return; }
    t.hp -= w.chop; sfx.chop(); burst(_tmp.set(t.x, t.g.position.y + 1.2, t.z), 0xa57a4c, 6, 2.5, .09); t.inner.rotation.z = .04;
    if (t.hp <= 0) { t.fall = 0; t.col.on = false; give('wood', t.wood); stats.trees++; mesh(new THREE.CylinderGeometry(.3, .36, .4, 6), mStump, t.x, t.g.position.y + .2, t.z, scene); addStep(t.x, t.z, .4, t.g.position.y + .4); }
  }
}
for (const n of npcs) ints.push({ pos: n.position.clone(), npc: n, r: 3.2, on: () => n.visible, label: () => 'Hablar con ' + n.userData.name, act: () => talk(n) });
ints.push({ pos: crate.position.clone().setY(crate.position.y + .5), r: 3, on: () => crate.visible, label: () => 'Abrir kit de supervivencia', act: () => {
  crate.visible = false; crateCol.on = false; give('axe', 1); give('lamp', 1); give('bandage', 1); equip('axe'); equip('lamp'); lampOn = false; flags.kit = true; sfx.done();
  toast('Hacha equipada (tecla 2). Linterna: L para encender.');
} });
const RADIO = new V3(C.x + 1.5, H(C.x, C.z) + 1, C.z + 2.6);
ints.push({ pos: RADIO, r: 3.6, on: () => reached('radio') && !flags.radio, label: () => inv.part >= 3 ? 'Reparar la radio' : `Radio dañada (faltan ${3 - inv.part} piezas)`, act: () => {
  if (inv.part < 3) { toast('Necesitas las 3 piezas de radio'); return; }
  inv.part -= 3; sfx.radio(); flags.radio = true; hudDirty = true;
  say([['Radio', '…*estática*… Aquí Halcón‑2, patrulla costera. ¿Hay alguien en la isla?'], ['Lucía', '¡Sí! ¡Somos supervivientes de la Esperanza‑7!'], ['Radio', 'Los vemos en el radar, pero no en la espesura. Enciendan una baliza en la colina del centro de la isla.'], ['Tomás', 'La colina del noreste del bosque. Vamos a necesitar mucha madera.']]);
} });
ints.push({ pos: BEACON.clone().setY(BEACON.y + 1), r: 4, on: () => at('beacon') && !flags.beacon, label: () => canPay({ wood: 10, stone: 6 }) ? 'Construir y encender la baliza' : `Baliza: necesitas 10 madera y 6 piedra (${inv.wood}/10, ${inv.stone}/6)`, act: () => {
  if (!canPay({ wood: 10, stone: 6 })) { toast('Te faltan materiales para la baliza'); return; }
  inv.wood -= 10; inv.stone -= 6; addCol(BEACON.x, BEACON.z, 1.3); beacon.visible = true; ring.visible = false; flags.beacon = true; beaconLight.position.set(BEACON.x, BEACON.y + 6, BEACON.z); sfx.craft(); hudDirty = true;
} });
ints.push({ pos: CAPS.clone().setY(CAPS.y + 1.2), r: 3.4, on: () => capsule.visible && !flags.capsOpen, label: () => 'Abrir cápsula de suministros', act: () => { flags.capsOpen = true; give('ration', 3); give('bandage', 2); sfx.done(); sideDone('caps'); } });
ints.push({ pos: labCrate.position.clone().setY(labCrate.position.y + .5), r: 3, on: () => labCrate.visible && sq('cienaga').st === 'active', label: () => 'Recoger muestras del laboratorio', act: () => { labCrate.visible = false; flags.lab = true; sq('cienaga').st = 'ret'; sfx.pick(); toast('Muestras recuperadas. Vuelve con Elena.'); hudDirty = true; } });

// ---------- Diálogos ----------
let dlg = null;
function say(lines, choice, cb) { dlg = { lines, i: 0, choice, cb }; showDlg(); }
function showDlg() {
  const [w, t] = dlg.lines[dlg.i]; $('dW').textContent = w; $('dT').textContent = t; $('dlg').classList.add('on');
  $('dH').innerHTML = dlg.i === dlg.lines.length - 1 && dlg.choice ? '<kbd>E</kbd> aceptar misión · <kbd>Q</kbd> ahora no' : '<kbd>E</kbd> o clic para continuar';
}
function dlgNext() { if (!dlg) return; if (dlg.i < dlg.lines.length - 1) { dlg.i++; showDlg(); return; } const d = dlg; dlg = null; $('dlg').classList.remove('on'); if (d.choice) d.choice.yes(); if (d.cb) d.cb(); }
function dlgNo() { if (!dlg || !dlg.choice || dlg.i < dlg.lines.length - 1) return; dlg = null; $('dlg').classList.remove('on'); toast('Puedes volver cuando quieras.'); }

// ---------- Misiones principales ----------
let mi = 0, killBase = 0, rescueT = 0;
const MQ = [
  { id: 'talk', t: 'Habla con Lucía', d: 'Está junto a los restos de la lanzadera.', tg: () => lucia.position, ok: () => flags.talk0 },
  { id: 'kit', t: 'Recupera el kit de supervivencia', d: 'Una caja naranja salió despedida en el choque.', tg: () => crate.position, ok: () => flags.kit },
  { id: 'wood', t: 'Consigue madera', d: 'Tala árboles con el hacha: mantén pulsado el clic.', p: () => `${Math.min(inv.wood, 8)}/8 madera`, ok: () => inv.wood >= 8 },
  { id: 'gather', t: 'Reúne piedras y bayas', d: 'Las piedras grises y los arbustos rojos se recogen con E.', p: () => `${Math.min(inv.stone, 5)}/5 piedra · ${Math.min(inv.berries, 3)}/3 bayas`, ok: () => inv.stone >= 5 && inv.berries >= 3 },
  { id: 'fire', t: 'Construye una fogata', d: 'Abre Fabricar con C. Hazla cerca de la nave.', tg: () => shuttle.position, ok: () => flags.fire },
  { id: 'spear', t: 'Fabrica una lanza', d: 'Cae la noche. Junta 4 madera y 3 piedra y fabrícala (C).', p: () => `${inv.wood}/4 madera · ${inv.stone}/3 piedra`, ok: () => flags.spear },
  { id: 'night', t: 'Sobrevive a la noche', d: 'Destruye a los robots. No se acercan al fuego.', p: () => `${Math.min(stats.kills - killBase, 6)}/6 robots`, ok: () => stats.kills - killBase >= 6 },
  { id: 'tomas', t: 'Encuentra a Tomás', d: 'Lucía lo vio correr hacia el norte siguiendo un pitido.', tg: () => tomas.position, ok: () => flags.talkT },
  { id: 'genE', t: 'Destruye el generador del este', d: 'Una valla de energía cierra la Selva de las Lluvias. Golpea el generador hasta romperlo.', p: () => genP('selva'), tg: () => GEN.selva.pos, ok: () => GEN.selva.dead },
  { id: 'partE', t: 'Busca la pieza en las ruinas de la selva', d: 'Llueve sin parar. La pieza brilla en azul sobre el altar.', tg: () => PARTS.selva, ok: () => flags.part_selva },
  { id: 'genS', t: 'Destruye el generador del sur', d: 'La valla del sur encierra las Dunas de Ceniza.', p: () => genP('desierto'), tg: () => GEN.desierto.pos, ok: () => GEN.desierto.dead },
  { id: 'partS', t: 'Recupera la pieza del dron caído', d: 'El calor te da hambre rápido: lleva comida. Las tunas de los cactus ayudan.', tg: () => PARTS.desierto, ok: () => flags.part_desierto },
  { id: 'coat', t: 'Fabrica un abrigo de piel', d: 'En los Picos Helados te congelarás. Caza jabalíes o pide cuero a Mara en la selva.', p: () => `${Math.min(inv.hide, 3)}/3 cuero`, ok: () => inv.coat > 0 || inv.armor > 0 },
  { id: 'genN', t: 'Destruye el generador del norte', d: 'La última valla protege los Picos Helados.', p: () => genP('montanas'), tg: () => GEN.montanas.pos, ok: () => GEN.montanas.dead },
  { id: 'partN', t: 'Sube a la cumbre por la última pieza', d: 'Equípate el abrigo (I): sin él, el frío te quita salud.', tg: () => PARTS.montanas, ok: () => flags.part_montanas },
  { id: 'radio', t: 'Repara la radio', d: 'Está en la cabina de la lanzadera.', p: () => `${inv.part}/3 piezas`, tg: () => RADIO, ok: () => flags.radio },
  { id: 'beacon', t: 'Enciende la baliza en la colina', d: 'Necesitas 10 madera y 6 piedra.', p: () => `${Math.min(inv.wood, 10)}/10 madera · ${Math.min(inv.stone, 6)}/6 piedra`, tg: () => BEACON, ok: () => flags.beacon },
  { id: 'rescue', t: 'Resiste hasta el rescate', d: 'Defiende la baliza. El helicóptero está en camino.', p: () => `${Math.ceil(Math.max(rescueT, 0))} s`, tg: () => BEACON, ok: () => rescueT <= 0 && flags.rescueStarted }
];
const MIDX = {}; MQ.forEach((q, i) => MIDX[q.id] = i);
const at = id => mi === MIDX[id], reached = id => mi >= MIDX[id];
const genP = k => GEN[k].dead ? 'Destruido' : `Generador ${Math.max(0, Math.ceil(GEN[k].hp))}/${GEN[k].max}`;
const MSTART = {
  gather: () => toast('Pista: también puedes juntar hongos para el ungüento'),
  fire: () => toast('Nueva receta: Fogata (C)'),
  spear: () => { nightFall = true; toast('Cae la noche… se oyen motores entre los árboles', true); sfx.growl(); },
  night: () => { killBase = stats.kills; },
  tomas: () => { tomas.visible = true; say([['Lucía', '¡Lo lograste! Pero Tomás no ha vuelto. Lo vi correr hacia el norte siguiendo un pitido raro.'], ['Lucía', 'Ten cuidado. Mira el mapa (M) si te pierdes.']]); },
  coat: () => toast('Nueva receta: Abrigo de piel (3 cueros)'),
  beacon: () => { ring.visible = true; },
  rescue: () => { rescueT = 75; flags.rescueStarted = true; sfx.radio(); say([['Radio', 'Halcón‑2: ¡Vemos la baliza! Llegamos en 75 segundos. ¡Aguanten!'], ['Tomás', '¡Vienen por todos lados! ¡Defiendan la colina!']]); }
};
function checkMain() {
  if (mi >= MQ.length || dlg) return;
  if (MQ[mi].ok()) { toast('Completado: ' + MQ[mi].t); sfx.done(); mi++; const q = MQ[mi]; if (q && MSTART[q.id]) MSTART[q.id](); if (mi >= MQ.length) startEnding(); unlockSides(); hudDirty = true; }
}

// ---------- Misiones opcionales ----------
const SQ = [
  { id: 'cabin', n: 'El ermitaño', npc: ramon, st: 'hidden', unlock: () => reached('gather'), reward: 'Chaleco de cuero',
    desc: q => q.st === 'avail' ? 'Un hombre vive en una cabaña al oeste. Habla con él.' : inv.mush >= 5 ? 'Lleva los 5 hongos a Ramón.' : `Junta hongos rojos para Ramón (${inv.mush}/5).`,
    tg: q => q.st === 'active' && inv.mush < 5 ? nearest(mushrooms.filter(m => m.g.visible).map(m => m.g.position)) : ramon.position },
  { id: 'caps', n: 'Cápsula de suministros', st: 'hidden', unlock: () => reached('spear'), reward: 'Raciones y vendas', desc: () => 'Algo cayó del cielo al este del campamento.', tg: () => CAPS },
  { id: 'nest', n: 'La fábrica de drones', npc: sofia, st: 'hidden', unlock: () => reached('tomas'), reward: 'Hoja de plasma',
    desc: q => q.st === 'avail' ? 'Una soldado acampa al oeste de la nave. Habla con ella.' : q.st === 'ret' ? 'Vuelve con Sofía.' : `Destruye los núcleos de la fábrica (${eggs.filter(e => e.dead).length}/3).`,
    tg: q => q.st === 'active' ? NEST : sofia.position },
  { id: 'hunter', n: 'La cazadora', npc: mara, st: 'hidden', unlock: () => unlocked.selva, reward: '3 cueros y carne asada',
    desc: q => q.st === 'avail' ? 'Alguien acampa en la selva. Habla con ella.' : q.st === 'ret' ? 'Vuelve con Mara.' : `Caza jabalíes para Mara (${Math.min(stats.boars - (q.base || 0), 3)}/3).`,
    tg: q => q.st === 'active' ? nearest(animals.filter(a => a.kind === 'boar' && !a.dead).map(a => a.g.position)) : mara.position },
  { id: 'nomad', n: 'El nómada', npc: kai, st: 'hidden', unlock: () => unlocked.desierto, reward: 'Cantimplora',
    desc: q => q.st === 'avail' ? 'Un viajero descansa en las dunas. Habla con él.' : inv.tuna >= 4 ? 'Lleva las tunas a Kai.' : `Junta tunas de los cactus (${inv.tuna}/4).`,
    tg: q => q.st === 'active' && inv.tuna < 4 ? nearest(cacti.filter(c => c.fr.visible).map(c => c.fr.parent.position)) : kai.position },
  { id: 'cienaga', n: 'La ciénaga', npc: elena, st: 'hidden', unlock: () => reached('genE'), reward: 'Botas de pantano y vendas',
    desc: q => q.st === 'avail' ? 'Una científica espera junto a la valla oeste. Habla con ella.' : q.st === 'ret' ? 'Vuelve con Elena.' : !GEN.pantano.dead ? 'Destruye el generador oeste para abrir la Ciénaga Gris.' : 'Recoge las muestras del laboratorio hundido.',
    tg: q => q.st === 'ret' || q.st === 'avail' ? elena.position : !GEN.pantano.dead ? GEN.pantano.pos : labCrate.position },
  { id: 'sentinel', n: 'El Centinela', st: 'hidden', unlock: () => unlocked.montanas, reward: 'Armadura de chatarra',
    desc: () => 'Un robot gigante patrulla las laderas. Es peligroso: ve preparado.', tg: () => boss && !boss.dead ? boss.g.position : SENT }
];
const sq = id => SQ.find(q => q.id === id);
let track = 'main', boss = null, capsFall = -1;
function nearest(list) { let b = null, bd = 1e9; for (const p of list) { const d = p.distanceTo(P.pos); if (d < bd) { bd = d; b = p; } } return b; }
function unlockSides() {
  for (const q of SQ) if (q.st === 'hidden' && q.unlock()) {
    q.st = q.npc ? 'avail' : 'active';
    if (q.npc) { q.npc.visible = true; q.npc.userData.ex.visible = true; }
    if (q.id === 'caps') { capsule.visible = true; capsFall = 0; }
    if (q.id === 'nest') nest.visible = true;
    if (q.id === 'caps') capsCol.on = true;
    if (q.id === 'sentinel') boss = spawnAlien(SENT.x, SENT.z, 0, 3, { boss: true });
    setTimeout(() => { toast(`Misión opcional: ${q.n} (mira el mapa, M)`); tone(880, .2, 'triangle', .08); }, 2500);
  }
}
function sideDone(id) { const q = sq(id); if (q.st === 'done') return; q.st = 'done'; stats.side++; toast(`Opcional completada: ${q.n} — ${q.reward}`); sfx.done(); if (track === id) track = 'main'; hudDirty = true; }
const accept = (q, n) => ({ yes: () => { q.st = 'active'; track = q.id; toast('Misión aceptada: ' + q.n); n.userData.ex.visible = false; hudDirty = true; } });

function talk(n) {
  if (n === lucia) {
    if (at('talk')) return say([['Lucía', '¡Despertaste! Pensé que no lo lograrías… La Esperanza‑7 quedó destrozada.'], ['Lucía', 'Estamos en una isla enorme, lejos de la costa. Tomás se fue a buscar ayuda hace un rato.'], ['Lucía', 'El kit de supervivencia salió volando con el impacto. Debería estar al oeste, entre los árboles. Lo marqué en tu mapa.'], ['Lucía', 'Y esa nave de las máquinas en el cielo… nos vigila. Tenemos que prepararnos antes de que anochezca.']], null, () => { flags.talk0 = true; });
    const tips = { kit: 'La caja naranja del kit está al oeste de la nave.', wood: 'Necesitamos madera. Mantén el clic con el hacha frente a un árbol.', gather: 'Las piedras están por el suelo y las bayas en los arbustos con frutos rojos.', fire: 'Con 5 de madera y 3 de piedra podemos hacer una fogata. Pulsa C.', spear: 'Esos robots evitan el fuego: les recalienta los circuitos. Fabrica una lanza.', night: 'Quédate cerca de la fogata si te hieren. El fuego te cura.', genE: 'Los generadores tienen mucha vida. Lleva la lanza y comida.', partS: 'En el desierto el hambre sube rápido. Llévate carne asada.', coat: 'Los jabalíes dan cuero. Necesitas tres para el abrigo.', partN: 'Arriba hace un frío mortal. No te quites el abrigo.', radio: '¡Trae las piezas a la cabina de la nave!', beacon: 'La colina está al noreste del bosque. Lleva mucha madera.', rescue: '¡Resiste! ¡Ya casi llegan!' };
    return say([['Lucía', tips[MQ[mi] && MQ[mi].id] || 'Aquí estaré, cuidando el campamento.']]);
  }
  if (n === tomas) {
    if (at('tomas')) return say([['Tomás', '¡Gracias a Dios! Esos robots me persiguieron hasta acá… Escucha: ese pitido era la radio de emergencia.'], ['Tomás', 'Se rompió y los robots se llevaron tres piezas. Cada una está en una zona distinta de la isla: la selva, el desierto y las montañas.'], ['Tomás', 'Pero las máquinas cerraron esas zonas con vallas de energía roja. Cada valla tiene un generador del lado del bosque.'], ['Tomás', 'Rompe los generadores y el mapa se irá abriendo. Empieza por el del este. Te espero en el campamento.']], null, () => { flags.talkT = true; placeNPC(tomas, C.x + 5, C.z + 8); });
    return say([['Tomás', reached('beacon') ? 'La baliza va en lo alto de la colina del bosque.' : 'Cada generador que rompas abre una zona nueva. Revisa el mapa con M.']]);
  }
  if (n === ramon) {
    const q = sq('cabin');
    if (q.st === 'avail') return say([['Ramón', 'Vaya… más náufragos. Llevo años en esta isla cazando jabalíes y nunca vi máquinas como esas.'], ['Ramón', 'Si me traes 5 hongos rojos, te daré mi viejo chaleco de cuero. Te protegerá de sus cuchillas.']], accept(q, n));
    if (q.st === 'active' && inv.mush >= 5) return say([['Ramón', '¡Justo lo que necesitaba! Toma, cuídalo bien.']], null, () => { inv.mush -= 5; give('vest', 1); equip('vest'); sideDone('cabin'); });
    if (q.st === 'active') return say([['Ramón', `Todavía me faltan hongos. Llevas ${inv.mush} de 5.`]]);
    return say([['Ramón', 'Al oeste está la ciénaga. Nada bueno sale de esa niebla.']]);
  }
  if (n === sofia) {
    const q = sq('nest');
    if (q.st === 'avail') return say([['Sofía', 'Cabo Sofía Rivas. Mi escuadrón cayó en la playa norte.'], ['Sofía', 'Los robots montaron una fábrica de drones al suroeste del bosque. Si destruyes sus tres núcleos de energía, los frenaremos.'], ['Sofía', 'Te daré una hoja de plasma que le arranqué a uno. ¿Te animas?']], accept(q, n));
    if (q.st === 'ret') return say([['Sofía', 'Lo lograste. Toma esta hoja de plasma: corta metal como si fuera madera.']], null, () => { give('machete', 1); give('ration', 2); equip('machete'); sideDone('nest'); });
    if (q.st === 'active') return say([['Sofía', 'La fábrica está al suroeste. Destruye los tres núcleos azules.']]);
    return say([['Sofía', 'Si llega el rescate, los sigo. Ya no queda nadie de mi escuadrón.']]);
  }
  if (n === mara) {
    const q = sq('hunter');
    if (q.st === 'avail') return say([['Mara', 'Shh… asustas a las presas. Soy Mara, cazo en esta selva desde antes de la invasión.'], ['Mara', 'Los robots espantaron a los jabalíes hacia el bosque. Caza tres y te daré cueros curtidos.']], { yes: () => { q.base = stats.boars; accept(q, n).yes(); } });
    if (q.st === 'active' && stats.boars - q.base >= 3) q.st = 'ret';
    if (q.st === 'ret') return say([['Mara', 'Buen trabajo. Toma estos cueros y algo de carne asada para el camino.']], null, () => { give('hide', 3); give('cooked', 2); sideDone('hunter'); });
    if (q.st === 'active') return say([['Mara', `Llevas ${stats.boars - q.base} de 3 jabalíes. Búscalos entre los árboles.`]]);
    return say([['Mara', 'Con tres cueros puedes coser un abrigo. Lo vas a necesitar en las montañas.']]);
  }
  if (n === kai) {
    const q = sq('nomad');
    if (q.st === 'avail') return say([['Kai', 'El sol de estas dunas te seca por dentro, forastero.'], ['Kai', 'Tráeme 4 tunas de los cactus y te regalo mi cantimplora. Con ella el calor no te afectará.']], accept(q, n));
    if (q.st === 'active' && inv.tuna >= 4) return say([['Kai', 'Dulces y frescas. La cantimplora es tuya. Equípala en el inventario.']], null, () => { inv.tuna -= 4; give('canteen', 1); sideDone('nomad'); });
    if (q.st === 'active') return say([['Kai', `Me faltan tunas. Llevas ${inv.tuna} de 4.`]]);
    return say([['Kai', 'El dron cayó al sur, entre las dunas más altas.']]);
  }
  if (n === elena) {
    const q = sq('cienaga');
    if (q.st === 'avail') return say([['Elena', 'Doctora Elena Paz. Trabajaba en el laboratorio de la ciénaga cuando llegaron las máquinas.'], ['Elena', 'Dejé allí muestras que explican cómo funcionan sus generadores. La valla oeste me impide volver.'], ['Elena', 'Rompe el generador oeste y trae las muestras. Te daré mis botas de pantano.']], accept(q, n));
    if (q.st === 'ret') return say([['Elena', '¡Las muestras! Con esto entenderemos a esas máquinas. Toma mis botas y mi botiquín.']], null, () => { give('boots', 1); give('bandage', 3); sideDone('cienaga'); });
    if (q.st === 'active') return say([['Elena', !GEN.pantano.dead ? 'El generador oeste está junto a la valla. Golpéalo hasta romperlo.' : 'El laboratorio está hundido en el barro, al fondo de la ciénaga.']]);
    return say([['Elena', 'Cuando nos rescaten, el mundo tendrá que saber lo que hay en esas muestras.']]);
  }
}

// ---------- Día, clima y zonas ----------
let hour = 7.5, nightFall = false, fogMul = 1, zoneTip = 0;
const cDay = new THREE.Color(0x9cc3d5), cDusk = new THREE.Color(0xd9865a), cNight = new THREE.Color(0x0a1022), cSky = new THREE.Color();
const ZFX = [{ fog: 1, tint: null }, { fog: .55, tint: 0x7f9a90 }, { fog: 1.05, tint: 0xe3c79a }, { fog: .32, tint: 0x9aa39a }, { fog: .75, tint: 0xdde6ee }];
const _tint = new THREE.Color();
const isNight = () => hour >= 19.5 || hour < 5.5;
function updDay(dt) {
  if (nightFall) { hour += dt * .9; if (hour >= 20) nightFall = false; }
  else if (reached('night')) { hour += dt / 15; if (hour >= 24) { hour -= 24; stats.day++; toast(`Día ${stats.day}`); } }
  const ang = (hour - 6) / 12 * Math.PI, el = Math.sin(ang), day = clamp(el * 3 + .25, 0, 1), dusk = clamp(1 - Math.abs(el) * 3.5, 0, 1) * (el > -.3 ? 1 : 0);
  const z = state === 'play' || state === 'ending' ? ZFX[P.zone] : ZFX[0];
  fogMul = lerp(fogMul, z.fog, Math.min(1, dt * .8));
  cSky.copy(cNight).lerp(cDay, day).lerp(cDusk, dusk * .55); if (z.tint) cSky.lerp(_tint.set(z.tint), .35 * day * clamp((1 - fogMul) * 2 + .3, 0, 1));
  scene.background.copy(cSky); scene.fog.color.copy(cSky);
  scene.fog.far = lerp(110, 240, day) * fogMul; scene.fog.near = lerp(15, 45, day) * fogMul;
  sun.intensity = .12 + .85 * day; sun.color.setHSL(lerp(.6, .1, day), .5, lerp(.7, .85, day));
  hemi.intensity = .22 + .45 * day; sun.position.set(P.pos.x + Math.cos(ang) * 80, Math.max(el, .25) * 100, P.pos.z - 40); sun.target.position.copy(P.pos);
  stars.material.opacity = clamp(1 - day * 2, 0, 1) * (fogMul > .6 ? 1 : .3); stars.position.copy(camera.position);
  sea.material.color.setRGB(lerp(.05, .16, day), lerp(.16, .5, day), lerp(.25, .58, day));
}
function updWeather(dt) {
  const z = P.zone, rain = z === 1, snow = z === 4; weather.visible = (rain || snow) && state !== 'menu';
  if (!weather.visible) return;
  weather.material.color.set(snow ? 0xffffff : 0x9fb3c8); weather.material.size = snow ? .16 : .07;
  const fall = snow ? 2.2 : 26, t = performance.now() / 1000;
  for (let i = 0; i < WN; i++) {
    let y = wPos[i * 3 + 1] - fall * dt; if (snow) wPos[i * 3] += Math.sin(t + i) * dt * .5;
    if (y < -3) { y += 28; wPos[i * 3] = rand(-30, 30); wPos[i * 3 + 2] = rand(-30, 30); } wPos[i * 3 + 1] = y;
  }
  wGeo.attributes.position.needsUpdate = true; weather.position.set(camera.position.x, camera.position.y - 8, camera.position.z);
}
function climate(dt) {
  const z = zoneAt(P.pos.x, P.pos.z);
  if (z !== P.zone) { P.zone = z; if (state === 'play' && performance.now() - zoneTip > 1500) { zoneTip = performance.now(); toast(`${ZONES[z].n} · ${ZONES[z].clima}`); } hudDirty = true; }
  let st = '', bad = false;
  if (z === 4) { const safe = eq.body === 'coat' || eq.body === 'armor' || nearFire(); if (!safe) { P.hp -= dt * 1.1; st = 'Frío: equipa un abrigo'; bad = true; } else st = 'Frío: estás abrigado'; }
  else if (z === 2) { if (eq.acc !== 'canteen') { st = 'Calor: tienes hambre más rápido'; bad = true; } else st = 'Calor: la cantimplora te protege'; }
  else if (z === 3) st = eq.acc === 'boots' ? 'Barro: las botas te ayudan' : 'Barro y niebla: caminas lento';
  else if (z === 1) st = 'Lluvia constante';
  else st = 'Templado';
  const el = $('zone'); const html = `<b>${ZONES[z].n}</b><span class="${bad ? 'bad' : ''}">${st}</span>`; if (el.innerHTML !== html) el.innerHTML = html;
}

// ---------- HUD ----------
const ICON = {
  hand: '<path d="M8 22c0-6 3-12 7-12s7 4 7 8-2 6-6 6H11c-2 0-3-1-3-2z" fill="#e8b48a"/>',
  axe: '<path d="M14 4h3v23h-3z" fill="#9a6a3c"/><path d="M8 5h12v7H11c-2 0-3-2-3-4z" fill="#b9c2c7"/>',
  spear: '<path d="M6 26 22 8l2 2L8 28z" fill="#9a6a3c"/><path d="m20 6 7-3-3 7z" fill="#8c8c8c"/>',
  machete: '<path d="M5 27l4-4 2 2-4 4z" fill="#2b2f36"/><path d="M10 22 24 5c3 2 2 6 0 8L12 24z" fill="#8dff6a"/>',
  lamp: '<rect x="11" y="12" width="8" height="15" rx="2" fill="#555"/><path d="M9 5h12l-2 7h-8z" fill="#ffd36b"/>',
  canteen: '<circle cx="15" cy="17" r="9" fill="#6a7a5a"/><rect x="13" y="3" width="4" height="6" fill="#444"/><circle cx="15" cy="17" r="5" fill="#8fa07a"/>',
  boots: '<path d="M8 5h7v13h8c2 0 3 2 3 4v4H8z" fill="#2f4a3a"/><rect x="8" y="24" width="18" height="2" fill="#1a2a20"/>',
  vest: '<path d="M9 5h4l2 4 2-4h4l4 6-3 3v12H8V14l-3-3z" fill="#8a5a32"/>',
  coat: '<path d="M9 4h12l5 8-3 2v13H7V14l-3-2z" fill="#a8916a"/><path d="M15 4v23" stroke="#6a5638" stroke-width="2"/><path d="M9 4h12v3H9z" fill="#eee6d6"/>',
  armor: '<path d="M8 5h14l3 6-3 3v13H8V14l-3-3z" fill="#7a7f86"/><rect x="11" y="10" width="8" height="6" fill="#ffb347"/><path d="M8 20h14" stroke="#50565f" stroke-width="2"/>',
  berries: '<circle cx="11" cy="17" r="5" fill="#d8324a"/><circle cx="19" cy="19" r="5" fill="#b8243a"/><circle cx="16" cy="11" r="4" fill="#e04058"/><path d="M15 3l2 6" stroke="#3a7a32" stroke-width="2"/>',
  mush: '<path d="M4 16c0-6 5-10 11-10s11 4 11 10z" fill="#d8402c"/><rect x="12" y="16" width="6" height="10" rx="2" fill="#eee6d0"/><circle cx="10" cy="11" r="1.6" fill="#fff"/><circle cx="18" cy="10" r="1.6" fill="#fff"/>',
  tuna: '<ellipse cx="15" cy="17" rx="8" ry="10" fill="#d8407a"/><circle cx="12" cy="13" r="1" fill="#ffd"/><circle cx="17" cy="18" r="1" fill="#ffd"/><circle cx="13" cy="21" r="1" fill="#ffd"/>',
  ration: '<rect x="7" y="8" width="16" height="18" rx="3" fill="#b9c2c7"/><rect x="7" y="13" width="16" height="7" fill="#e0762f"/>',
  bandage: '<rect x="5" y="11" width="20" height="9" rx="4" fill="#f1ece0" transform="rotate(-30 15 15)"/><rect x="12" y="11" width="6" height="9" fill="#e0413a" transform="rotate(-30 15 15)"/>',
  salve: '<rect x="9" y="10" width="12" height="16" rx="3" fill="#7a9e5a"/><rect x="10" y="5" width="10" height="5" fill="#d8402c"/>',
  meat: '<path d="M6 18c0-6 6-11 12-10s8 6 6 10-8 7-12 6-6-2-6-6z" fill="#d46a6a"/><circle cx="9" cy="22" r="3" fill="#f3e6d6"/>',
  cooked: '<path d="M6 18c0-6 6-11 12-10s8 6 6 10-8 7-12 6-6-2-6-6z" fill="#8a4a26"/><circle cx="9" cy="22" r="3" fill="#f3e6d6"/>',
  wood: '<rect x="4" y="10" width="22" height="6" rx="3" fill="#9a6a3c"/><rect x="6" y="18" width="20" height="6" rx="3" fill="#7d532d"/>',
  stone: '<path d="M5 22l4-10 8-4 8 6-2 9z" fill="#9aa0a3"/>',
  hide: '<path d="M6 8c3 2 6-1 9 0s6-2 9 0c-1 4 1 7 0 11s-4 5-9 4-8 1-9-3 1-8 0-12z" fill="#b07a4a"/>',
  part: '<rect x="6" y="9" width="18" height="13" rx="2" fill="#7fd8ff"/><circle cx="12" cy="15" r="3" fill="#0d1714"/>'
};
const ico = id => `<svg viewBox="0 0 30 30" aria-hidden="true">${ICON[id] || ''}</svg>`;
function renderHud() {
  hudDirty = false;
  $('rW').textContent = inv.wood; $('rS').textContent = inv.stone; $('rB').textContent = inv.berries;
  $('slots').innerHTML = ['hand', 'axe', 'spear', 'machete'].map((k, i) => (k === 'hand' || inv[k] > 0) ? `<div class="slot panel has${(eq.weapon || 'hand') === k ? ' sel' : ''}"><span class="n">${i + 1}</span>${ico(k)}${WEAP[k].n}</div>` : '').join('');
  for (const k in views) views[k].visible = (eq.weapon || 'hand') === k;
  if (uiOpen === 'pack') renderPack();
}
let packTab = 'inv';
function renderPack() {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === packTab));
  const slotNames = { weapon: 'Arma', body: 'Cuerpo', acc: 'Accesorio' };
  $('eqrow').innerHTML = Object.keys(slotNames).map(s => `<div class="eq"><div><small>${slotNames[s]}</small><b>${eq[s] ? ITEMS[eq[s]].n : s === 'weapon' ? 'Manos' : 'Vacío'}</b></div>${eq[s] ? `<button class="sm" data-a="uneq:${s}">Desequipar</button>` : ''}</div>`).join('');
  if (packTab === 'inv') {
    const groups = [['Armas y equipo', ['weapon', 'body', 'acc']], ['Comida y medicina', ['food', 'med']], ['Materiales', ['mat', 'quest']]];
    $('packbody').innerHTML = groups.map(([gn, ts]) => {
      const items = Object.keys(ITEMS).filter(k => ts.includes(ITEMS[k].t) && inv[k] > 0);
      return `<h3 class="cond" style="margin:10px 0 8px;font-size:18px;color:var(--dim)">${gn}</h3>` + (items.length ? `<div class="grid">${items.map(k => {
        const it = ITEMS[k], isEq = Object.values(eq).includes(k); let act = '';
        if (['weapon', 'body', 'acc'].includes(it.t)) act = isEq ? `<button class="sm" data-a="uneq:${it.t === 'weapon' ? 'weapon' : it.t}">Desequipar</button>` : `<button class="sm pri" data-a="eq:${k}">Equipar</button>`;
        else if (it.t === 'food') act = `<button class="sm pri" data-a="use:${k}">Comer</button>`;
        else if (it.t === 'med') act = `<button class="sm pri" data-a="use:${k}">Usar</button>`;
        return `<div class="it${isEq ? ' equipped' : ''}">${ico(k)}<b>${it.n}${inv[k] > 1 ? `<i>×${inv[k]}</i>` : ''}</b><span>${it.d}${isEq ? ' · Equipado' : ''}</span>${act ? `<div class="acts">${act}</div>` : ''}</div>`;
      }).join('')}</div>` : '<p style="color:var(--dim);margin:0">Nada todavía.</p>');
    }).join('');
  } else {
    $('packbody').innerHTML = RECIPES.map(r => {
      const un = r.unlock(), dn = r.done && r.done(), ok = canPay(r.need) && (!r.near || r.near());
      const need = Object.keys(r.need).map(k => `<span style="color:${(inv[k] || 0) >= r.need[k] ? 'var(--alien)' : '#e08a8a'}">${inv[k] || 0}/${r.need[k]} ${ITEMS[k].n.toLowerCase()}</span>`).join(' · ');
      return `<div class="it" style="grid-template-columns:40px 1fr auto;margin-bottom:8px">${ico({ fire: 'wood', cook: 'cooked' }[r.id] || r.id)}<b>${r.n}</b><button class="sm pri" style="grid-row:span 2" data-a="craft:${r.id}" ${!un || dn || !ok ? 'disabled' : ''}>${dn ? 'Hecho' : un ? 'Fabricar' : 'Bloqueado'}</button><span>${un ? r.d + '<br>' + need : 'Se desbloquea al avanzar en la historia.'}</span></div>`;
    }).join('');
  }
}
$('pack').addEventListener('click', e => {
  const t = e.target.closest('[data-t]'); if (t) { packTab = t.dataset.t; renderPack(); return; }
  if (e.target.closest('[data-close]')) { closeUI(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const [a, id] = b.dataset.a.split(':');
  if (a === 'eq') equip(id); else if (a === 'uneq') unequip(id); else if (a === 'use') consume(id); else if (a === 'craft') { craft(id); if (id === 'fire' && fire.visible) { closeUI(); return; } }
  renderHud(); renderPack();
});
$('map').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeUI(); });
function openUI(name, tab) {
  if (dlg) return; uiOpen = name; mouseDown = false; for (const k in keys) keys[k] = false; if (document.exitPointerLock) document.exitPointerLock();
  $('pause').classList.remove('on');
  if (name === 'pack') { packTab = tab || 'inv'; $('pack').classList.add('on'); renderPack(); }
  else { $('map').classList.add('on'); mapCenter(); renderQlog(); requestAnimationFrame(drawMap); }
}
function closeUI() { $('pack').classList.remove('on'); $('map').classList.remove('on'); uiOpen = null; lock(); }

// ---------- Mapa con zoom ----------
const MB = 512, mapBase = document.createElement('canvas'), mapFog = document.createElement('canvas'); mapBase.width = mapBase.height = mapFog.width = mapFog.height = MB;
const zoneGrid = new Uint8Array(MB * MB);
let mapFogDirty = true;
function buildMapBase() {
  const x = mapBase.getContext('2d'), img = x.createImageData(MB, MB), c = new THREE.Color();
  for (let j = 0; j < MB; j++) for (let i = 0; i < MB; i++) {
    const wx = i / MB * MAPW * 2 - MAPW, wz = j / MB * MAPW * 2 - MAPW, h = H(wx, wz);
    zoneGrid[j * MB + i] = h < SEA ? 255 : zoneAt(wx, wz);
    if (h < SEA) c.setRGB(.1, .3 + h * .008, .42 + h * .008); else { groundColor(wx, wz, h, c); c.multiplyScalar(clamp(1 + (H(wx + 1, wz + 1) - h) * -.22, .6, 1.3)); }
    const k = (j * MB + i) * 4; img.data[k] = c.r * 255; img.data[k + 1] = c.g * 255; img.data[k + 2] = c.b * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); x.fillStyle = 'rgba(15,40,18,.8)';
  for (const t of trees) { x.beginPath(); x.arc((t.x + MAPW) / (MAPW * 2) * MB, (t.z + MAPW) / (MAPW * 2) * MB, 1.2, 0, 7); x.fill(); }
}
function buildMapFog() {
  mapFogDirty = false; const x = mapFog.getContext('2d'), img = x.createImageData(MB, MB);
  for (let j = 0; j < MB; j++) for (let i = 0; i < MB; i++) {
    const z = zoneGrid[j * MB + i], k = (j * MB + i) * 4;
    if (z !== 255 && !unlocked[ZONES[z].id]) { const n = ((i * 7 + j * 13) % 9) * 2; img.data[k] = 14 + n; img.data[k + 1] = 18 + n; img.data[k + 2] = 22 + n; img.data[k + 3] = 236; }
  }
  x.putImageData(img, 0, 0);
}
const MV = { x: 0, z: 0, zoom: 1 };
const mapc = $('mapc');
function mapScale() { return mapc.width / (MAPW * 2) * MV.zoom; }
function clampView() { const lim = MAPW - MAPW / MV.zoom; MV.x = clamp(MV.x, -lim, lim); MV.z = clamp(MV.z, -lim, lim); }
function s2w(px, py) { const s = mapScale(), S = mapc.width; return [(px - S / 2) / s + MV.x, (py - S / 2) / s + MV.z]; }
function evPx(e) { const r = mapc.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * mapc.width, (e.clientY - r.top) / r.height * mapc.height]; }
function mapZoom(f, px, py) {
  const S = mapc.width; if (px === undefined) { px = S / 2; py = S / 2; }
  const [wx, wz] = s2w(px, py); MV.zoom = clamp(MV.zoom * f, 1, 7); const s = mapScale(); MV.x = wx - (px - S / 2) / s; MV.z = wz - (py - S / 2) / s; clampView(); drawMap();
}
function mapCenter() { MV.x = P.pos.x; MV.z = P.pos.z; if (MV.zoom < 1.6) MV.zoom = 1.6; clampView(); }
mapc.addEventListener('wheel', e => { e.preventDefault(); const [px, py] = evPx(e); mapZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, px, py); }, { passive: false });
let drag = null;
mapc.addEventListener('pointerdown', e => { if (e.button !== 0) return; drag = { x: e.clientX, y: e.clientY, vx: MV.x, vz: MV.z, moved: false }; mapc.setPointerCapture(e.pointerId); });
mapc.addEventListener('pointermove', e => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 5) drag.moved = true;
  if (drag.moved) { const r = mapc.getBoundingClientRect(), s = mapScale() * r.width / mapc.width; MV.x = drag.vx - dx / s; MV.z = drag.vz - dy / s; clampView(); drawMap(); mapc.style.cursor = 'grabbing'; }
});
mapc.addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; drag = null; mapc.style.cursor = '';
  if (d.moved) return; if (route.length >= 15) { toast('Máximo 15 puntos de ruta'); return; }
  const [x, z] = s2w(...evPx(e)); if (Math.abs(x) > MAPW || Math.abs(z) > MAPW) return; route.push({ x, z }); syncRoute(); drawMap(); renderQlog(); tone(700, .05, 'sine', .05);
});
mapc.addEventListener('contextmenu', e => { e.preventDefault(); route.pop(); syncRoute(); drawMap(); renderQlog(); });
$('clr').addEventListener('click', () => { route.length = 0; syncRoute(); drawMap(); renderQlog(); });
$('zin').addEventListener('click', () => mapZoom(1.35)); $('zout').addEventListener('click', () => mapZoom(1 / 1.35));
$('zme').addEventListener('click', () => { mapCenter(); drawMap(); }); $('zall').addEventListener('click', () => { MV.zoom = 1; MV.x = MV.z = 0; drawMap(); });
const route = [], routeMarks = [];
const gPill = new THREE.CylinderGeometry(.25, .25, 14, 6, 1, true), mPill = B(0x7fd8ff, { transparent: true, opacity: .35, depthWrite: false });
function syncRoute() { routeMarks.forEach(m => scene.remove(m)); routeMarks.length = 0; for (const p of route) routeMarks.push(mesh(gPill, mPill, p.x, H(p.x, p.z) + 7, p.z, scene)); }
function trackedTarget() {
  if (track !== 'main') { const q = sq(track); if (q && ['active', 'avail', 'ret'].includes(q.st)) return { p: q.tg(q), side: true, n: q.n }; track = 'main'; }
  const q = MQ[mi]; return q && q.tg ? { p: q.tg(), side: false, n: q.t } : null;
}
function drawMap() {
  if (uiOpen !== 'map') return;
  const r = mapc.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), S = Math.max(100, Math.round(r.width * dpr));
  if (mapc.width !== S) { mapc.width = mapc.height = S; }
  if (mapFogDirty) buildMapFog();
  const x = mapc.getContext('2d'), s = mapScale(), f = S / 760, W = (wx, wz) => [(wx - MV.x) * s + S / 2, (wz - MV.z) * s + S / 2];
  x.fillStyle = '#123a48'; x.fillRect(0, 0, S, S);
  const [l, t] = W(-MAPW, -MAPW), sz = MAPW * 2 * s; x.imageSmoothingEnabled = MV.zoom < 3; x.drawImage(mapBase, l, t, sz, sz); x.imageSmoothingEnabled = true; x.drawImage(mapFog, l, t, sz, sz);
  const txt = (tx, px, py, col = '#fff', size = 15) => { x.font = `700 ${size * f}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; x.lineWidth = 4 * f; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(tx, px, py); x.fillStyle = col; x.fillText(tx, px, py); };
  const diamond = (px, py, col, sd = 9) => { x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.fillStyle = col; x.strokeStyle = '#000'; x.lineWidth = 2 * f; x.fillRect(-sd * f, -sd * f, sd * 2 * f, sd * 2 * f); x.strokeRect(-sd * f, -sd * f, sd * 2 * f, sd * 2 * f); x.restore(); };
  // cuadrícula
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 1; for (let g = -175; g <= 175; g += 25) { const [a] = W(g, 0), [, b] = W(0, g); x.beginPath(); x.moveTo(a, 0); x.lineTo(a, S); x.moveTo(0, b); x.lineTo(S, b); x.stroke(); }
  // vallas
  for (const k in GEN) { const G = GEN[k]; if (G.dead) continue; const d = ZONES[G.zi].d; x.strokeStyle = '#ff3b30'; x.lineWidth = 3 * f; x.setLineDash([8 * f, 5 * f]); x.beginPath(); x.arc(...W(0, 0), CR * s, d - Math.PI / 4, d + Math.PI / 4); x.stroke(); x.setLineDash([]); }
  // nombres de zona
  for (let i = 0; i < 5; i++) { const Z = ZONES[i], open = unlocked[Z.id], [a, b] = i ? W(Math.cos(Z.d) * 122, Math.sin(Z.d) * 122) : W(-20, 50); txt(open ? Z.n : `${Z.n} · bloqueada`, a, b, open ? 'rgba(255,255,255,.85)' : '#c9a0a0', open ? 17 : 16); if (!open) txt('Destruye su generador para explorarla', a, b + 18 * f, '#9aa', 12); }
  // ruta
  if (route.length) {
    x.strokeStyle = '#7fd8ff'; x.lineWidth = 3 * f; x.setLineDash([10 * f, 7 * f]); x.beginPath(); x.moveTo(...W(P.pos.x, P.pos.z)); route.forEach(p => x.lineTo(...W(p.x, p.z))); x.stroke(); x.setLineDash([]);
    route.forEach((p, i) => { const [a, b] = W(p.x, p.z); x.fillStyle = '#0d1714'; x.strokeStyle = '#7fd8ff'; x.lineWidth = 3 * f; x.beginPath(); x.arc(a, b, 10 * f, 0, 7); x.fill(); x.stroke(); txt(String(i + 1), a, b + 5 * f, '#7fd8ff', 14); });
  }
  // lugares
  const [sx, sz2] = W(shuttle.position.x, shuttle.position.z); x.fillStyle = '#e0762f'; x.fillRect(sx - 7 * f, sz2 - 4 * f, 14 * f, 8 * f); txt('Nave', sx, sz2 - 10 * f);
  if (fire.visible) { const [a, b] = W(fire.position.x, fire.position.z); x.fillStyle = '#ffb347'; x.beginPath(); x.arc(a, b, 6 * f, 0, 7); x.fill(); txt('Fogata', a, b + 20 * f, '#ffb347', 13); }
  for (const k in GEN) { const G = GEN[k]; if (G.dead || !reached('tomas')) continue; const [a, b] = W(G.pos.x, G.pos.z); x.fillStyle = '#ff3b30'; x.strokeStyle = '#000'; x.lineWidth = 2 * f; x.fillRect(a - 6 * f, b - 6 * f, 12 * f, 12 * f); x.strokeRect(a - 6 * f, b - 6 * f, 12 * f, 12 * f); txt('Generador', a, b + 20 * f, '#ff8a7a', 12); }
  const places = [[ramon.visible, -58, -6, 'Cabaña'], [unlocked.selva, RUINS.x, RUINS.z, 'Ruinas'], [unlocked.desierto, DRONE.x, DRONE.z, 'Dron caído'], [unlocked.montanas, PEAK.x, PEAK.z, 'Cumbre'], [unlocked.pantano, LAB.x, LAB.z, 'Laboratorio'], [reached('beacon'), BEACON.x, BEACON.z, 'Colina']];
  for (const [ok, px, pz, n] of places) if (ok) { const [a, b] = W(px, pz); x.fillStyle = '#ddd'; x.beginPath(); x.arc(a, b, 3.5 * f, 0, 7); x.fill(); txt(n, a, b + 18 * f, '#ddd', 13); }
  for (const q of SQ) if (['avail', 'active', 'ret'].includes(q.st)) { const p = q.tg(q); if (!p) continue; const [a, b] = W(p.x, p.z); diamond(a, b, '#7fd8ff', 7); txt(q.n, a, b - 14 * f, '#7fd8ff', 14); }
  const mq = MQ[mi]; if (mq && mq.tg) { const p = mq.tg(); if (p) { const [a, b] = W(p.x, p.z); diamond(a, b, '#ff8a3c', 9); txt(mq.t, a, b - 16 * f, '#ff8a3c', 16); } }
  const [px, pz] = W(P.pos.x, P.pos.z); x.save(); x.translate(px, pz); x.rotate(-P.yaw); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 2 * f;
  x.beginPath(); x.moveTo(0, -13 * f); x.lineTo(9 * f, 10 * f); x.lineTo(0, 4 * f); x.lineTo(-9 * f, 10 * f); x.closePath(); x.fill(); x.stroke(); x.restore();
  txt('N', S / 2, 24 * f, '#fff', 20); txt(`Zoom ×${MV.zoom.toFixed(1)}`, S - 50 * f, S - 14 * f, '#ccc', 13);
}
function renderQlog() {
  let h = `<h3>Historia (${mi}/${MQ.length})</h3>`;
  if (MQ[mi]) h += `<div class="q${track === 'main' ? ' tr' : ''}"><b>${MQ[mi].t}</b><span>${MQ[mi].d}</span><br>${track === 'main' ? '<small style="color:var(--ember)">Siguiendo</small>' : '<button class="sm" data-tr="main">Seguir</button>'}</div>`;
  h += `<h3>Zonas (${Object.values(unlocked).filter(Boolean).length}/5)</h3>` + ZONES.map(Z => `<div class="zr${unlocked[Z.id] ? '' : ' lk'}"><i style="background:#${Z.col.toString(16).padStart(6, '0')}"></i><span><b>${Z.n}</b>${unlocked[Z.id] ? Z.clima : 'Bloqueada por una valla robot'}</span></div>`).join('');
  h += `<h3>Opcionales (${stats.side}/${SQ.length})</h3>`;
  const vis = SQ.filter(q => q.st !== 'hidden');
  h += vis.length ? vis.map(q => {
    const can = q.st !== 'done', tr = track === q.id;
    return `<div class="q${q.st === 'done' ? ' done' : ''}${tr ? ' tr' : ''}"><b>${q.n}</b><span>${q.st === 'done' ? 'Completada · ' + q.reward : q.desc(q)}</span>${can ? `<br><span style="font-size:13px">Recompensa: ${q.reward}</span><br>` + (tr ? '<small style="color:#7fd8ff">Siguiendo</small>' : `<button class="sm" data-tr="${q.id}">Seguir</button>`) : ''}</div>`;
  }).join('') : '<p style="color:var(--dim);font-size:14px">Aparecerán a medida que avances. Son voluntarias.</p>';
  h += `<h3>Ruta</h3><p style="color:var(--dim);font-size:14px;margin:0">${route.length ? `${route.length} puntos marcados. Los verás como columnas azules.` : 'Haz clic en el mapa para trazar tu propia ruta.'}</p>`;
  $('qlog').innerHTML = h;
}
$('qlog').addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (b) { track = b.dataset.tr; renderQlog(); drawMap(); hudDirty = true; } });

// ---------- Avisos y marcadores ----------
function toast(msg, alien = false) { const d = document.createElement('div'); d.className = 'toast' + (alien ? ' al' : ''); d.textContent = msg; $('toasts').appendChild(d); setTimeout(() => d.remove(), 4000); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }
function placeMarker(el, p, txt) {
  if (!p) { el.style.display = 'none'; return; }
  _v.set(p.x, p.y + 2, p.z).project(camera); let sx = _v.x, sy = _v.y;
  if (_v.z > 1) { sx = -sx; sy = -sy; const m = Math.max(Math.abs(sx), Math.abs(sy)) || 1; sx /= m; sy = -1; }
  sx = clamp(sx, -.92, .92); sy = clamp(sy, -.85, .8);
  el.style.display = 'block'; el.style.left = (sx + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - sy) / 2 * innerHeight + 'px'; el.textContent = txt;
}

// ---------- Cinemática inicial ----------
let introT = 0, lastLaser = 0, impacted = false;
const SUBS = [[0, 'Año 2031. Las máquinas llegaron sin aviso.'], [4.5, 'En una semana, sus robots tomaron las ciudades.'], [9, 'Escapamos en la lanzadera Esperanza‑7, rumbo al refugio del sur.'], [14, 'Pero sus drones nos encontraron sobre el océano.'], [18.5, 'Lucía: —¡Perdimos un motor! ¡Hay una isla adelante, agárrense!'], [23, '']];
const S0 = new V3(-80, 130, 380);
function shuttlePath(u, out) { const E = _b.set(C.x, H(C.x, C.z) + 1.2, C.z); const ey = E.y; out.lerpVectors(S0, E, u); out.y = ey + (S0.y - ey) * Math.pow(1 - u, 1.5) + Math.sin(u * 18) * 1.5 * (1 - u); return out; }
function startIntro() { state = 'intro'; introT = 0; impacted = false; $('start').classList.remove('on'); $('cine').classList.add('on'); shuttle.visible = false; hour = 6.3; }
function updIntro(dt) {
  introT += dt; const t = introT;
  let s = ''; for (const [ts, tx] of SUBS) if (t >= ts) s = tx; $('subs').textContent = s;
  hour = Math.min(7.2, 6.3 + t * .03);
  if (t < 8) { const k = t / 8; camera.position.set(lerp(40, 10, k), lerp(35, 45, k), lerp(270, 235, k)); camera.lookAt(-40, lerp(60, 150, k), -400); }
  if (t >= 8 && t < 23) {
    const u = (t - 8) / 15; shuttle.visible = true; shuttlePath(u, shuttle.position); shuttlePath(Math.min(u + .01, 1), _a); shuttle.lookAt(_a);
    if (t > 15) { shuttle.rotation.z += Math.sin(t * 9) * .08; if (Math.random() < .7) puff(shuttle.position, Math.random() < .5 ? 0xff7a2a : 0x555555, rand(.5, 1), new V3(rand(-1, 1), rand(0, 2), rand(-1, 1)), 1.6, 2.5); }
    fighters.forEach((f, i) => { f.visible = t < 21; shuttlePath(Math.max(u - .06 - i * .02, 0), f.position); f.position.x += (i - 1) * 7; f.position.y += 4 + i * 2; f.rotation.y += dt * 3; });
    if (t > 12 && t < 18.5 && t - lastLaser > .35) { lastLaser = t; const l = lasers[Math.random() * 3 | 0], f = fighters[Math.random() * 3 | 0]; _tmp.copy(shuttle.position).add(new V3(rand(-3, 3), rand(-1, 2), rand(-3, 3))); laserBetween(l, f.position, _tmp); sfx.laser(); setTimeout(() => l.visible = false, 120); }
    if (t > 15 && t < 15.2) { burst(shuttle.position, 0xffa040, 25, 8, .35); sfx.boom(); }
    if (t < 15) { camera.position.copy(shuttle.position).add(_tmp.set(14, 5, 22)); camera.lookAt(shuttle.position); }
    else { camera.position.set(C.x + 26, H(C.x + 26, C.z - 24) + 2.5, C.z - 24); camera.lookAt(shuttle.position); }
  }
  if (t >= 23 && !impacted) { impacted = true; placeWreck(); sfx.boom(); $('flash').style.transition = 'none'; $('flash').style.opacity = 1; requestAnimationFrame(() => { $('flash').style.transition = 'opacity 1.6s'; $('flash').style.opacity = 0; }); burst(shuttle.position, 0xff8030, 40, 9, .4); for (let i = 0; i < 20; i++) puff(shuttle.position, 0x333333, rand(1, 2), new V3(rand(-2, 2), rand(1, 4), rand(-2, 2)), 3, 4, 0, .7); }
  if (t >= 23) { const sh = Math.max(0, 1 - (t - 23)) * .4; camera.position.set(C.x + 26 + rand(-sh, sh), H(C.x + 26, C.z - 24) + 2.5 + rand(-sh, sh), C.z - 24); camera.lookAt(C.x, 2, C.z); fighters.forEach(f => f.visible = false); }
  if (t >= 26 && t < 26.1) { $('fade').style.transition = 'opacity 1s'; $('fade').style.opacity = 1; }
  if (t >= 27) $('fadetxt').textContent = 'Horas después…';
  if (t >= 30) endIntro();
}
function endIntro() {
  if (state !== 'intro') return;
  if (!impacted) { impacted = true; placeWreck(); }
  shuttle.visible = true; fighters.forEach(f => f.visible = false); lasers.forEach(l => l.visible = false);
  $('cine').classList.remove('on'); $('fadetxt').textContent = ''; $('fade').style.transition = 'none'; $('fade').style.opacity = 1;
  state = 'play'; hour = 7.5; P.pos.y = H(P.pos.x, P.pos.z); P.yaw = Math.atan2(-(lucia.position.x - P.pos.x), -(lucia.position.z - P.pos.z)); stats.t0 = performance.now();
  $('hud').classList.add('on'); canvas.style.filter = 'blur(8px)';
  requestAnimationFrame(() => { $('fade').style.transition = 'opacity 2.5s'; $('fade').style.opacity = 0; canvas.style.transition = 'filter 3s'; canvas.style.filter = 'blur(0px)'; });
  setTimeout(() => { canvas.style.transition = ''; canvas.style.filter = ''; toast('WASD para moverte · E para interactuar'); }, 3000);
  hudDirty = true; if (!locked && !noLock) pauseGame();
}

// ---------- Final y muerte ----------
let heliT = -1;
function startEnding() { state = 'ending'; heliT = 0; heli.visible = true; aliens.forEach(a => a.flee = .01); toast('¡El helicóptero llegó!'); }
function updEnding(dt) {
  heliT += dt; rotor.rotation.y += dt * 25; const top = BEACON.clone().add(_tmp.set(9, 14, 4)), land2 = new V3(BEACON.x + 9, H(BEACON.x + 9, BEACON.z + 4) + 1.6, BEACON.z + 4), from = new V3(BEACON.x - 160, 60, BEACON.z + 140);
  if (heliT < 10) { heli.position.lerpVectors(from, top, heliT / 10); heli.lookAt(top); }
  else if (heliT < 14) heli.position.lerpVectors(top, land2, (heliT - 10) / 4);
  if (heliT > 10 && Math.random() < .5) puff(_a.set(heli.position.x + rand(-4, 4), H(heli.position.x, heli.position.z) + .3, heli.position.z + rand(-4, 4)), 0xd8cfb0, .6, new V3(rand(-3, 3), .5, rand(-3, 3)), 1, 2);
  if (heliT > 15 && state === 'ending') win();
}
function win() {
  state = 'win'; if (document.exitPointerLock) document.exitPointerLock(); $('pause').classList.remove('on');
  const min = Math.round((performance.now() - stats.t0) / 60000);
  $('wstats').innerHTML = [['Días sobrevividos', stats.day], ['Zonas exploradas', `${Object.values(unlocked).filter(Boolean).length}/5`], ['Robots destruidos', stats.kills], ['Animales cazados', stats.hunt], ['Árboles talados', stats.trees], ['Misiones opcionales', `${stats.side}/${SQ.length}`], ['Tiempo de juego', `${min} min`]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  $('win').classList.add('on');
}
$('again').addEventListener('click', () => location.reload());
function die() { state = 'dead'; if (document.exitPointerLock) document.exitPointerLock(); $('pause').classList.remove('on'); $('dead').classList.add('on'); }
$('revive').addEventListener('click', () => {
  $('dead').classList.remove('on'); const s = fire.visible ? fire.position : lucia.position; P.pos.set(s.x + 2, 0, s.z + 2); P.pos.y = H(P.pos.x, P.pos.z);
  P.hp = 60; P.food = Math.max(P.food, 45); for (const a of aliens) if (!a.boss && a.g.position.distanceTo(P.pos) < 25) a.flee = .01;
  state = mi >= MQ.length ? 'ending' : 'play'; lock();
});

// ---------- Bucle principal ----------
let vig = 0, shake = 0, spawnT = 3, smokeT = 0, cullT = 0, lastT = performance.now(), fenceTip = 0, deepTip = 0;
function pushOut(x, z, r) { const dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz), m = r + .35; if (d < m && d > 1e-4) { P.pos.x = x + dx / d * m; P.pos.z = z + dz / d * m; } }
function fenceBlocks(x, z) { if (Math.hypot(x, z) < CR - .8) return false; const zi = zoneAt(x, z); return zi > 0 && !unlocked[ZONES[zi].id]; }
function updPlayer(dt) {
  const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  const moving = (fwd || str) && !dlg, gy = H(P.pos.x, P.pos.z), inWater = gy < SEA + .15;
  const sprint = moving && (keys.ShiftLeft || keys.ShiftRight) && P.sta > 2 && fwd > 0;
  let sp = sprint ? 8.6 : 4.8; if (eq.acc !== 'boots') { if (inWater) sp *= .55; if (P.zone === 3) sp *= .75; }
  if (moving) {
    const l = Math.hypot(fwd, str), sx = Math.sin(P.yaw), cz = Math.cos(P.yaw);
    const nx = P.pos.x + (-sx * fwd + cz * str) / l * sp * dt, nz = P.pos.z + (-cz * fwd - sx * str) / l * sp * dt;
    if (H(nx, nz) < SEA - 1.3) { if (performance.now() - deepTip > 4000) { deepTip = performance.now(); toast('El agua es demasiado profunda. No puedes dejar la isla.'); } }
    else if (fenceBlocks(nx, nz)) { if (performance.now() - fenceTip > 3500) { fenceTip = performance.now(); toast('Valla de energía robot. Destruye su generador para pasar (mira el mapa).', true); tone(120, .2, 'sawtooth', .05); } }
    else { P.pos.x = nx; P.pos.z = nz; }
    P.bob += dt * (sprint ? 14 : 9);
  }
  if (sprint) P.sta = Math.max(0, P.sta - dt * 22); else P.sta = Math.min(100, P.sta + dt * (moving ? 10 : 18) * (P.zone === 2 && eq.acc !== 'canteen' ? .5 : 1));
  for (const c of colliders) { if (!c.on) continue; const ddx = P.pos.x - c.x, ddz = P.pos.z - c.z; if (Math.abs(ddx) > 6 || Math.abs(ddz) > 6) continue; const d = Math.hypot(ddx, ddz), m = c.r + .35; if (d < m && d > 1e-4) { P.pos.x = c.x + ddx / d * m; P.pos.z = c.z + ddz / d * m; } }
  // robots y animales grandes también son sólidos
  for (const a of aliens) if (!a.dead) pushOut(a.g.position.x, a.g.position.z, .45 * a.sc);
  for (const a of animals) if (!a.dead && (a.kind === 'boar' || a.kind === 'goat')) pushOut(a.g.position.x, a.g.position.z, .5);
  const g2 = Math.max(groundAt(P.pos.x, P.pos.z), SEA - 1.1);
  if (keys.Space && P.ground && !dlg && P.sta > 5) { P.vy = 7.2; P.ground = false; P.sta -= 6; }
  P.vy -= 20 * dt; P.pos.y += P.vy * dt;
  if (P.pos.y <= g2) { P.pos.y = g2; P.vy = 0; P.ground = true; }
  else if (P.ground && P.vy <= 0 && P.pos.y - g2 < .6) P.pos.y = g2;
  else P.ground = false;
  const heat = P.zone === 2 && eq.acc !== 'canteen' ? 2.4 : 1;
  P.food = Math.max(0, P.food - dt * (sprint ? .55 : .32) * heat);
  if (P.food <= 0) P.hp -= dt * 1.5; else if (P.food > 40 && P.hp < 100 && P.zone !== 4) P.hp = Math.min(100, P.hp + dt * .5);
  if (nearFire() && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 3);
  climate(dt);
  if (P.hp <= 0) { P.hp = 0; die(); }
  const bob = moving && P.ground ? Math.sin(P.bob) * .05 : 0;
  camera.position.set(P.pos.x + (shake ? rand(-shake, shake) * .3 : 0), P.pos.y + 1.65 + bob, P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
  held.position.set(.38 + Math.cos(P.bob * .5) * (moving ? .015 : 0), -.33 + Math.abs(Math.sin(P.bob * .5)) * (moving ? .02 : 0), -.55);
  const k = swingT > 0 ? Math.sin((1 - swingT / swingMax) * Math.PI) : 0; held.rotation.set(-k * 1.1, k * .3, 0);
  if ((eq.weapon || 'hand') === 'spear') held.position.z = -.55 - k * .4;
}
function guards(key, pos, n, radius = 32) { if (flags['g_' + key] || pos.distanceTo(P.pos) > radius) return; flags['g_' + key] = true; for (let i = 0; i < n; i++) spawnAlien(pos.x, pos.z, 4, 9, { stay: true }); toast('¡Hay robots custodiando la zona!', true); }
function updAliens(dt) {
  const want = at('rescue') ? 8 : at('night') ? 4 : isNight() && reached('spear') ? 4 : 0;
  spawnT -= dt; const alive = aliens.filter(a => !a.dead && !a.flee && !a.stay).length;
  if (state === 'play' && alive < want && spawnT <= 0) { const c = at('rescue') ? BEACON : P.pos; spawnAlien(c.x, c.z, at('rescue') ? 22 : 28, at('rescue') ? 34 : 44); spawnT = at('rescue') ? 2 : 4.5; }
  const day = !isNight() && !at('night') && !at('rescue');
  for (const k in GEN) if (!GEN[k].dead && reached('tomas')) guards('gen' + k, GEN[k].pos, 3);
  for (const k in PARTS) if (partObjs[k].visible && unlocked[k]) guards('part' + k, PARTS[k], 3);
  const nq = sq('nest'); if (nq.st === 'active') guards('nest', NEST, 3, 35);
  if (nq.st === 'active' && eggs.every(e => e.dead)) { nq.st = 'ret'; toast('Fábrica destruida. Vuelve con Sofía.'); hudDirty = true; }
  const hq = sq('hunter'); if (hq.st === 'active' && stats.boars - hq.base >= 3) { hq.st = 'ret'; toast('Tienes los jabalíes. Vuelve con Mara.'); hudDirty = true; }
  if (sq('cienaga').st === 'active' && GEN.pantano.dead && unlocked.pantano) guards('lab', LAB, 2, 30);
  for (let i = aliens.length - 1; i >= 0; i--) {
    const a = aliens[i], g = a.g; a.t += dt;
    if (a.dead) { a.dead -= dt; g.position.y -= dt * 1.2; g.rotation.z += dt * 1.5; if (a.dead <= 0) { scene.remove(g); aliens.splice(i, 1); } continue; }
    if (day && !a.flee && !a.stay) a.flee = .01;
    const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz) || 1;
    let mx = 0, mz = 0;
    if (a.flee) { a.flee += dt; mx = -dx / d; mz = -dz / d; if (a.flee > 9 || d > 70) { scene.remove(g); aliens.splice(i, 1); continue; } }
    else if (a.boss && d > 26) { const hx = a.home.x - g.position.x, hz = a.home.z - g.position.z, hd = Math.hypot(hx, hz); if (hd > 2) { mx = hx / hd * .5; mz = hz / hd * .5; } }
    else if (a.stay && !a.boss && d > 40) { mx = 0; mz = 0; }
    else if (d > 1.5 * a.sc) { mx = dx / d; mz = dz / d; }
    if (fire.visible && !a.flee && !a.boss) { const fx = g.position.x - fire.position.x, fz = g.position.z - fire.position.z, fd = Math.hypot(fx, fz); if (fd < 7.5) { mx = fx / fd; mz = fz / fd; } }
    for (const o of aliens) if (o !== a && !o.dead) { const ox = g.position.x - o.g.position.x, oz = g.position.z - o.g.position.z, od = Math.hypot(ox, oz); if (od < 1.2 && od > 0) { mx += ox / od * .6; mz += oz / od * .6; } }
    const sp = a.sp * (a.flee ? 1.4 : 1) * (at('rescue') ? 1.15 : 1), nx = g.position.x + mx * sp * dt, nz = g.position.z + mz * sp * dt;
    if (H(nx, nz) > SEA - .8) { g.position.x = nx; g.position.z = nz; }
    g.position.y = Math.max(H(g.position.x, g.position.z), SEA - .8);
    g.rotation.y = Math.atan2(mx || dx, mz || dz);
    const sw = (mx || mz) ? Math.sin(a.t * 11) * .6 : 0; a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; a.arms[0].rotation.x = -1 - sw * .5; a.arms[1].rotation.x = -1 + sw * .5;
    a.cd -= dt; a.growl -= dt; if (a.growl < 0 && d < 25) { a.growl = rand(4, 9); sfx.growl(); }
    if (!a.flee && d < (a.boss ? 3.4 : 1.9) && a.cd <= 0 && Math.abs(P.pos.y - g.position.y) < 2 * a.sc && !dlg) { a.cd = a.boss ? 1.6 : 1.1; hurt(a.boss ? 20 : 9); a.arms[0].rotation.x = -2; }
    a.flash = Math.max(0, a.flash - dt); a.mat.emissive.setRGB(a.flash > 0 ? .8 : 0, 0, 0);
  }
}
function updWorld(dt, t) {
  for (const tr of trees) if (tr.fall >= 0) { tr.fall += dt; tr.inner.rotation.x = Math.min(Math.PI / 2, tr.fall * tr.fall * 2.2); if (tr.fall > 1.6) { const s = Math.max(0, 1 - (tr.fall - 1.6) * 2); tr.g.scale.setScalar(s); if (s === 0) { scene.remove(tr.g); tr.fall = -2; } } }
    else if (tr.fall === -1 && tr.inner.rotation.z) tr.inner.rotation.z *= .8;
  for (const b of bushes) if (!b.ber.visible && (b.regrow -= dt) <= 0) b.ber.visible = true;
  for (const m of mushrooms) if (!m.g.visible && (m.regrow -= dt) <= 0) m.g.visible = true;
  for (const c of cacti) if (!c.fr.visible && (c.regrow -= dt) <= 0) c.fr.visible = true;
  cullT -= dt; if (cullT < 0) { cullT = .3; const cx = camera.position.x, cz = camera.position.z, R2 = (state === 'menu' || state === 'intro' ? 400 : 190) ** 2; for (const o of cull) o.visible = (o.position.x - cx) ** 2 + (o.position.z - cz) ** 2 < R2; }
  smokeT -= dt; if (smokeT < 0 && state !== 'menu') { smokeT = .18; puff(_a.set(C.x + rand(-1, 1), H(C.x, C.z) + 2, C.z + rand(-1, 1)), 0x4a4a4a, rand(.25, .5), new V3(rand(-.3, .3) + .4, rand(1.5, 2.5), rand(-.3, .3)), 4, 1.8, 0, .3); }
  if (fire.visible) { fireFlames.forEach((f, i) => f.scale.set(1, .8 + Math.sin(t * 13 + i * 2) * .25, 1)); fireLight.intensity = 1.6 + Math.sin(t * 17) * .25 + Math.sin(t * 7) * .2; if (Math.random() < .1) puff(_a.copy(fire.position).setY(fire.position.y + 1), 0xffa040, .06, new V3(rand(-.3, .3), 2, rand(-.3, .3)), .8); }
  if (beacon.visible) { beaconFlames.forEach((f, i) => f.scale.set(1, .8 + Math.sin(t * 11 + i * 2) * .3, 1)); beaconLight.intensity = 3 + Math.sin(t * 13) * .5; }
  ring.material.opacity = .5 + Math.sin(t * 4) * .4;
  for (const k in partObjs) { const g = partObjs[k]; if (g.visible) { g.userData.b.rotation.y += dt * 2; g.userData.b.position.y = .7 + Math.sin(t * 3) * .15; } }
  for (const k in GEN) { const G = GEN[k]; if (!G.dead) { G.core.rotation.y += dt * 2; G.rg.rotation.x = Math.PI / 2 + Math.sin(t * 2) * .3; G.rg.rotation.y += dt; } }
  mFence.opacity = .13 + Math.sin(t * 3) * .05;
  for (const e of eggs) if (!e.dead) { e.m.material.emissive.setRGB(.05, .3 + Math.sin(t * 3) * .15, .6 + Math.sin(t * 3) * .2); e.m.rotation.y += dt * 1.5; }
  for (const n of npcs) if (n.visible) { if (n.position.distanceTo(P.pos) < 8) n.rotation.y = Math.atan2(P.pos.x - n.position.x, P.pos.z - n.position.z); n.userData.ex.position.y = 2.7 + Math.sin(t * 3) * .08; if (n.position.distanceTo(P.pos) < 40) animNPC(n, t, dt); }
  if (capsFall >= 0) { capsFall += dt; const u = Math.min(1, capsFall / 3); capsule.position.set(CAPS.x + (1 - u) * 40, CAPS.y + (1 - u) * 120, CAPS.z - (1 - u) * 30); if (Math.random() < .8 && u < 1) puff(capsule.position, 0xff9a40, .7, new V3(0, 1, 0), 1, 1.5); if (u >= 1) { capsFall = -1; sfx.boom(); burst(capsule.position, 0xffa040, 20, 6, .3); capsule.rotation.z = .15; } }
  if (capsule.visible && capsFall < 0 && !flags.capsOpen && Math.random() < .05) puff(_a.copy(CAPS).setY(CAPS.y + 2.5), 0x777777, .5, new V3(.3, 1.5, 0), 3, 2, 0, .5);
  mother.rotation.y += dt * .02; mother.getObjectByName('beam').material.opacity = .08 + Math.sin(t * .7) * .04;
  sea.position.y = SEA + Math.sin(t * .6) * .06;
  lamp.intensity = lampOn && eq.acc === 'lamp' ? 1.6 : 0;
}
function updHud(dt) {
  if (hudDirty) renderHud();
  $('mHp').style.width = P.hp + '%'; $('mFood').style.width = P.food + '%'; $('mSta').style.width = P.sta + '%';
  $('day').textContent = 'Día ' + stats.day; const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 6) * 10; $('hour').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${isNight() ? ' · noche' : ''}`;
  const q = MQ[mi];
  if (q) { $('oN').textContent = `Historia ${mi + 1} de ${MQ.length}`; $('oT').textContent = q.t; $('oD').textContent = q.d; $('oP').textContent = q.p ? q.p() : ''; }
  else { $('oN').textContent = 'Final'; $('oT').textContent = '¡Sube al helicóptero!'; $('oD').textContent = ''; $('oP').textContent = ''; }
  const sideHtml = SQ.filter(s => s.st === 'active' || s.st === 'ret').map(s => `<div><b>${s.n}${track === s.id ? ' · siguiendo' : ''}</b><br>${s.desc(s)}</div>`).join('');
  if ($('side').innerHTML !== sideHtml) $('side').innerHTML = sideHtml;
  const tt = trackedTarget(), wp = $('wp');
  if (tt && tt.p) { wp.className = tt.side ? 'side' : ''; placeMarker(wp, tt.p, Math.round(Math.hypot(tt.p.x - P.pos.x, tt.p.z - P.pos.z)) + ' m'); } else wp.style.display = 'none';
  if (route.length) { const r = route[0], d = Math.hypot(r.x - P.pos.x, r.z - P.pos.z); if (d < 4) { route.shift(); syncRoute(); toast(route.length ? 'Punto de ruta alcanzado' : 'Ruta completada'); tone(880, .1); } placeMarker($('wpr'), route[0] ? _tmp.set(route[0].x, H(route[0].x, route[0].z), route[0].z) : null, route[0] ? `Ruta ${Math.round(Math.hypot(route[0].x - P.pos.x, route[0].z - P.pos.z))} m` : ''); } else $('wpr').style.display = 'none';
  let pr = '';
  if (!dlg) {
    const it = focusInteract(); if (it) pr = `[E] ${it.label()}`;
    else { const w = WEAP[eq.weapon || 'hand'], tg = aimTarget(w.reach); if (tg && tg.kind === 'tree') pr = w.chop ? 'Clic: talar' : inv.axe ? 'Equipa el hacha (2)' : 'Necesitas un hacha'; else if (tg && tg.kind === 'gen') pr = `Generador ${Math.ceil(tg.o.hp)}/${tg.o.max} · clic para golpear`; else if (tg && tg.kind === 'alien' && tg.o.boss) pr = `Centinela ${Math.ceil(tg.o.hp)}/${tg.o.max}`; }
  }
  if (P.food < 20 && !pr) pr = 'Tienes hambre: pulsa F para comer';
  $('prompt').textContent = pr;
  vig = Math.max(0, vig - dt * 1.2); $('vig').style.opacity = Math.max(vig, P.hp < 30 ? .35 + Math.sin(performance.now() / 300) * .15 : 0);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
  for (const it of ints) if (it.npc) it.pos.copy(it.npc.position).setY(it.npc.position.y + 1.5);
  npcCol.forEach((c, i) => { c.on = npcs[i].visible; c.x = npcs[i].position.x; c.z = npcs[i].position.z; });
  if (state === 'menu') { updAnimals(dt, t); const a = t * .04; camera.position.set(Math.sin(a) * 210, 70, Math.cos(a) * 210); camera.lookAt(0, 10, 0); hour = 18.6; updDay(0); updWorld(dt, t); updParticles(dt); }
  else if (state === 'intro') { updIntro(dt); updDay(0); updWorld(dt, t); updParticles(dt); }
  else if ((state === 'play' || state === 'ending') && !uiOpen && !$('pause').classList.contains('on')) {
    swingT = Math.max(0, swingT - dt); if (mouseDown && swingT <= 0 && !dlg) attack();
    shake = Math.max(0, shake - dt);
    if (state === 'play' && at('rescue') && !dlg) rescueT -= dt;
    updPlayer(dt); updDay(dt); updWeather(dt); updAliens(dt); updAnimals(dt, t); updWorld(dt, t); updParticles(dt); checkMain(); unlockSides();
    if (state === 'ending') updEnding(dt);
    updHud(dt);
  } else if (uiOpen === 'map') drawMap();
  renderer.render(scene, camera);
}
populate(); buildMapBase();
$('go').addEventListener('click', () => { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } lock(); startIntro(); });
requestAnimationFrame(frame);
if (location.hash === '#debug') window.dbg = { P, inv, flags, aliens, animals, GEN, npcs, unlocked, unlockZone, SQ, H, zoneAt, PARTS, setMi: id => { mi = MIDX[id]; if (MSTART[id]) MSTART[id](); unlockSides(); hudDirty = true; }, setHour: h => hour = h, give, equip };
}
