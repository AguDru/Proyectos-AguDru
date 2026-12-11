// Última Señal — supervivencia en primera persona en una isla invadida por robots.
{
'use strict';
const V3 = THREE.Vector3, $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const SEA = -2.5, C = { x: 6, z: 6 }, CR = 78, MAPW = 185;
// Puerto Alba, la ciudad del capítulo 3, está lejos de la isla (al sur)
const CITY = { x: 0, z: 1000, hw: 104, sea: 96 };
function cityH(x, z) { const dx = x - CITY.x, dz = z - CITY.z; if (Math.abs(dx) < 130 && dz > -130 && dz < CITY.sea) return 1; if (dz >= CITY.sea && dz < 128 && Math.abs(dx) < 5) return 1; return -12; }

// ---------- Zonas y relieve ----------
const ZONES = [
  { id: 'bosque', n: 'Bosque del Naufragio', clima: 'Templado', d: null, col: 0x4f7d3b },
  { id: 'selva', n: 'Selva de las Lluvias', clima: 'Lluvia constante', d: 0, col: 0x2f6b2a },
  { id: 'desierto', n: 'Dunas de Ceniza', clima: 'Calor: el hambre sube rápido', d: Math.PI / 2, col: 0xd5b06a },
  { id: 'pantano', n: 'Ciénaga Gris', clima: 'Niebla y barro: caminas lento', d: Math.PI, col: 0x56603f },
  { id: 'montanas', n: 'Picos Helados', clima: 'Frío: pierdes salud sin abrigo', d: -Math.PI / 2, col: 0x8a9086 },
  { id: 'ciudad', n: 'Puerto Alba', clima: 'Ciudad en ruinas', d: null, col: 0x77746d }
];
function zoneAt(x, z) {
  if (z > 800) return 5;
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
  if (z > 800) return cityH(x, z);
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
// ---------- Gráficos: texturas procedurales, cielo, agua y sombras ----------
const GFX = (() => {
  const mk = (w, h, draw, rep) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (rep) t.repeat.set(rep, rep); return t; };
  const rnd = Math.random;
  const speck = (x, w, h, n, a, b, s0, s1) => { for (let i = 0; i < n; i++) { const v = (a + rnd() * (b - a)) | 0; x.fillStyle = `rgb(${v},${v},${v})`; const s = s0 + rnd() * (s1 - s0); x.fillRect(rnd() * w, rnd() * h, s, s); } };
  const grain = mk(128, 128, (x, w, h) => { x.fillStyle = '#ececec'; x.fillRect(0, 0, w, h); speck(x, w, h, 1400, 200, 255, 1, 3); speck(x, w, h, 160, 170, 215, 2, 5); });
  const bark = mk(64, 128, (x, w, h) => {
    x.fillStyle = '#d8d8d8'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const v = 120 + rnd() * 90 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1 + rnd() * 3; x.beginPath(); let px = rnd() * w; x.moveTo(px, 0); for (let y = 0; y <= h; y += 16) { px += (rnd() - .5) * 6; x.lineTo(px, y); } x.stroke(); }
    speck(x, w, h, 200, 150, 240, 1, 3);
  });
  const leaf = mk(128, 128, (x, w, h) => {
    x.fillStyle = '#d4d4d4'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const v = 150 + rnd() * 105 | 0; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 5, 1 + rnd() * 2.5, rnd() * 3, 0, 7); x.fill(); }
  });
  const rock = mk(128, 128, (x, w, h) => {
    x.fillStyle = '#dcdcdc'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const v = 170 + rnd() * 80 | 0; x.fillStyle = `rgba(${v},${v},${v},.6)`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 4 + rnd() * 14, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(90,90,90,.55)'; for (let i = 0; i < 9; i++) { x.lineWidth = .8 + rnd(); x.beginPath(); let px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (rnd() - .5) * 30; py += (rnd() - .5) * 30; x.lineTo(px, py); } x.stroke(); }
    speck(x, w, h, 500, 150, 255, 1, 2);
  });
  const ground = mk(256, 256, (x, w, h) => {
    x.fillStyle = '#e6e6e6'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const v = 200 + rnd() * 55 | 0; x.fillStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 8 + rnd() * 26, 0, 7); x.fill(); }
    for (let i = 0; i < 1800; i++) { const v = 150 + rnd() * 105 | 0; x.strokeStyle = `rgb(${v},${v},${v})`; x.lineWidth = 1; const px = rnd() * w, py = rnd() * h, l = 2 + rnd() * 5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (rnd() - .5) * 3, py - l); x.stroke(); }
    speck(x, w, h, 500, 130, 200, 1, 2.5);
  }, 90);
  const asph = mk(256, 256, (x, w, h) => {
    x.fillStyle = '#e0e0e0'; x.fillRect(0, 0, w, h); speck(x, w, h, 4000, 150, 255, 1, 2);
    x.strokeStyle = 'rgba(70,70,70,.6)'; for (let i = 0; i < 14; i++) { x.lineWidth = .7 + rnd() * 1.3; x.beginPath(); let px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (rnd() - .5) * 40; py += (rnd() - .5) * 40; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 10; i++) { const v = 150 + rnd() * 50 | 0; x.fillStyle = `rgba(${v},${v},${v},.45)`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 30, 6 + rnd() * 16, rnd() * 3, 0, 7); x.fill(); }
  }, 40);
  const water = mk(256, 256, (x, w, h) => {
    x.fillStyle = '#c8d8dc'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) { const v = 215 + rnd() * 40 | 0; x.strokeStyle = `rgba(${v},${v + 5},${v + 8},.8)`; x.lineWidth = 1 + rnd() * 2; const px = rnd() * w, py = rnd() * h, l = 8 + rnd() * 26; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l / 2, py - 3, px + l, py); x.stroke(); }
    for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(150,175,185,.35)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 20, 3 + rnd() * 6, 0, 0, 7); x.fill(); }
  }, 220);
  return { grain, bark, leaf, rock, ground, asph, water };
})();
// el cielo: degradado desde el horizonte (color de la niebla) hasta un cenit más profundo
const skyU = { top: { value: new THREE.Color(0x4f86b8) }, hor: { value: new THREE.Color(0x9cc3d5) } };
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(950, 24, 12), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vP; void main(){ float h = normalize(vP).y; float k = smoothstep(-.02, .55, h); gl_FragColor = vec4(mix(hor, top, k), 1.0); }'
}));
skyDome.renderOrder = -10; skyDome.frustumCulled = false; skyDome.userData.noShadow = true; scene.add(skyDome);
const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,252,235,1)'); g.addColorStop(.18, 'rgba(255,245,210,.95)'); g.addColorStop(.35, 'rgba(255,225,160,.35)'); g.addColorStop(1, 'rgba(255,210,140,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(cv); })(), fog: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
sunDisc.scale.setScalar(150); sunDisc.renderOrder = -9; scene.add(sunDisc);
const _sd = new THREE.Vector3(), _top = new THREE.Color();
function updSky(t) {
  skyDome.position.copy(camera.position); const bg = scene.background; skyU.hor.value.copy(bg);
  _top.copy(bg).offsetHSL(0, .22, -.12); skyU.top.value.copy(_top);
  _sd.copy(sun.position).sub(sun.target.position).normalize();
  sunDisc.visible = !P.cave && sun.intensity > .25 && _sd.y > .05; sunDisc.position.copy(camera.position).addScaledVector(_sd, 800); sunDisc.material.opacity = clamp((sun.intensity - .25) * 2, 0, 1);
  GFX.water.offset.set(t * .006, t * .004);
}
// sombras (opción "Gráficos: alto")
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 5, far: 260 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04;
let shadowT = 0;
function shadowFlags() { scene.traverse(o => { if (!o.isMesh || o.userData.noShadow) return; const m = o.material; if (!m || m.transparent || m.isMeshBasicMaterial || m.isShaderMaterial) return; if (!o.userData.flat) o.castShadow = true; o.receiveShadow = true; }); }
function setQuality(hq) {
  renderer.shadowMap.enabled = hq; sun.castShadow = hq; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, hq ? 1.75 : 1) * resK); resize();
  scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) m.needsUpdate = true; });
  const gr = scene.getObjectByName('grass'), fl = scene.getObjectByName('flowers'); if (gr) gr.visible = hq; if (fl) fl.visible = hq;
  if (hq) shadowFlags();
  warmShaders();
}
// compila de antemano los sombreadores de todo lo oculto (ciudad, cuevas, robots…) para evitar tirones la primera vez que aparecen
let warmed = false;
function warmShaders() {
  if (typeof buildRobot !== 'function') return;
  const hid = [], tmp = new THREE.Group(); scene.add(tmp);
  try { for (const ty of ['soldier', 'brute', 'drone']) { const g = new THREE.Group(); tmp.add(g); buildRobot(g, ty, new THREE.MeshLambertMaterial({ color: 0x6c737d, emissive: 0 }), false); } } catch (e) {}
  scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } });
  try { renderer.compile(scene, camera); } catch (e) {}
  for (const o of hid) o.visible = false; scene.remove(tmp); warmed = true;
}
// resolución adaptativa: si los cuadros por segundo bajan, renderiza un poco menos nítido para mantener la fluidez
let resK = 1, resT = 0, resN = 0, resAcc = 0, resLast = performance.now();
function dynRes() {
  const now = performance.now(), raw = now - resLast; resLast = now; if (document.hidden || raw > 500) return;
  resAcc += raw; resN++; resT += raw; if (resT < 2000) return;
  const fps = 1000 * resN / resAcc; resT = resAcc = resN = 0; const old = resK;
  if (fps < 42 && resK > .6) resK = Math.max(.6, resK - .1); else if (fps > 57 && resK < 1) resK = Math.min(1, resK + .05);
  if (resK !== old) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, OPT.hq ? 1.75 : 1) * resK); resize(); }
}
// sombras también para lo que aparece después (robots, construcciones)
const shadeNew = g => { if (!OPT.hq) return; g.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!m || m.transparent || m.isMeshBasicMaterial) return; o.castShadow = true; o.receiveShadow = true; }); };
// si la compu no da, pasa sola a gráficos bajos (una vez, salvo que el jugador lo haya elegido)
let perfT = 0, perfN = 0, perfDone = false;
function autoQuality(dt) {
  const now = performance.now() / 1000;
  if (perfDone || !OPT.hq || OPT.hqUser || state !== 'play' || paused() || dlg) { perfT = 0; perfN = 0; return; }
  if (!perfT) { perfT = now; perfN = 0; return; } perfN++; if (now - perfT < 6) return; perfDone = true;
  if (perfN / (now - perfT) < 28) { OPT.hq = false; setQuality(false); saveOpt(); toast('Gráficos en "bajo" para que el juego vaya más fluido. Puedes cambiarlo en la pausa (P).'); }
}
function updShadows(dt) { if (!renderer.shadowMap.enabled) return; shadowT -= dt; if (shadowT < 0) { shadowT = 2; shadowFlags(); } }
const matCache = {};
const M = (c, o) => { const k = c + JSON.stringify(o || {}, (n, v) => v && v.isTexture ? v.uuid : v); if (matCache[k]) return matCache[k]; const op = Object.assign({ color: c }, o); if (op.noTex) delete op.noTex; else if (!('map' in op)) op.map = GFX.grain; return (matCache[k] = new THREE.MeshLambertMaterial(op)); };
const B = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o));
function mesh(geo, mat, x = 0, y = 0, z = 0, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }

// ---------- Sonido ----------
let ac = null, _aOut = null;
// salida común con compresor: evita saturación y cortes cuando suenan muchos efectos juntos
function aOut() { if (!_aOut && ac) { _aOut = ac.createDynamicsCompressor(); _aOut.threshold.value = -14; _aOut.knee.value = 12; _aOut.ratio.value = 4; _aOut.attack.value = .004; _aOut.release.value = .2; _aOut.connect(ac.destination); } return _aOut || ac.destination; }
const _nb = {};
function noiseBuf(d, pw) { const k = d.toFixed(2) + '_' + pw; if (_nb[k]) return _nb[k]; const n = Math.max(1, ac.sampleRate * d | 0), buf = ac.createBuffer(1, n, ac.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, pw); return _nb[k] = buf; }
function tone(f, d, type = 'sine', v = .15, f2) {
  if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(aOut()); o.start(t); o.stop(t + d);
}
function noise(d, v = .2, fq = 1000) {
  if (!ac) return; const t = ac.currentTime, buf = noiseBuf(d, 1);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = 'lowpass'; f.frequency.value = fq; g.gain.value = v;
  s.connect(f).connect(g).connect(aOut()); s.start(t);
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
  const tm = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: GFX.ground })); tm.userData.flat = true; scene.add(tm);
}
const sea = mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshPhongMaterial({ color: 0x2a7f95, specular: 0x8fb4c4, shininess: 70, map: GFX.water, transparent: true, opacity: .86 }), 0, SEA, 0, scene); sea.rotation.x = -Math.PI / 2;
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
function groundAt(x, z) { let g = baseH(x, z); for (const s of steps) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < s.r * s.r && s.top > g && s.on()) g = s.top; } return g; }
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
const VILLAGE = land(100, 50, SEA + 1.5), ALPHA = land(-58, -40), TARO = land(-70, 118, SEA + 1), TOWER = land(-22, 50);
const CAVEDEF = [
  { id: 'bosque', n: 'Cueva del Bosque', at: [-32, -26], zone: 0, ores: { coal: 5, iron: 6, copper: 3 }, col: 0x6b5d4f, light: 0xffc890 },
  { id: 'selva', n: 'Gruta de la Selva', at: [112, -40], zone: 1, ores: { iron: 4, copper: 4, gold: 2, coal: 2 }, col: 0x4f5a45, light: 0x9affc0 },
  { id: 'desierto', n: 'Mina del Desierto', at: [-36, 112], zone: 2, ores: { copper: 5, gold: 4, coal: 3 }, col: 0x8a6a48, light: 0xffb070 },
  { id: 'montanas', n: 'Mina Helada', at: [-26, -98], zone: 4, ores: { crystal: 5, iron: 4, coal: 2 }, col: 0x9fb4c4, light: 0x8fd8ff, ice: true }
];
CAVEDEF.forEach(d => d.ent = land(d.at[0], d.at[1], SEA + 1.2));
const keep = [[TOWER.x, TOWER.z, 26], [46, -40, 9], [-58, -6, 8], [-14, -62, 6], [NEST.x, NEST.z, 10], [-26, 28, 5], [CAPS.x, CAPS.z, 6], [RUINS.x, RUINS.z, 12], [DRONE.x, DRONE.z, 10], [PEAK.x, PEAK.z, 8], [LAB.x, LAB.z, 10], [SENT.x, SENT.z, 10], [100, -18, 5], [22, 112, 5], [-62, 24, 5], [VILLAGE.x, VILLAGE.z, 18], [ALPHA.x, ALPHA.z, 6], [TARO.x, TARO.z, 5]].concat(Object.values(GENPOS).map(p => [p.x, p.z, 8]), CAVEDEF.map(d => [d.ent.x, d.ent.z, 9]));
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
const mTrunk = M(0x6b4a2e, { map: GFX.bark }), mPalm = M(0x8a6b45, { map: GFX.bark }), mStump = M(0x8d6a44, { map: GFX.bark }), mDead = M(0x6e6a62, { map: GFX.bark });
const leafCols = [0x2f5d32, 0x3b6e35, 0x4a7d39].map(c => M(c, { map: GFX.leaf })), jungleCols = [0x1f5a26, 0x2a6a2a, 0x1c4d22].map(c => M(c, { map: GFX.leaf }));
function makeTree(x, z, type) {
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner); g.position.set(x, H(x, z) - .1, z); g.rotation.y = Math.random() * 6.28;
  const s = rand(.8, 1.35); inner.scale.setScalar(s); let wood = 3;
  if (type === 'palm') {
    let px = 0, py = 0; const lean = rand(.1, .25);
    for (let i = 0; i < 5; i++) { const seg = mesh(gPalmSeg, mPalm, px, py + .65, 0, inner); seg.rotation.z = -lean * i * .5; px += Math.sin(lean * i * .5) * 1.25; py += 1.25; }
    for (let i = 0; i < 7; i++) { const l = mesh(gLeaf, M(0x3f8a3a, { map: GFX.leaf }), px, py + .2, 0, inner); l.rotation.y = i / 7 * 6.28; l.rotation.x = .35; }
  } else if (type === 'jungle') {
    mesh(gTall, M(0x55402a, { map: GFX.bark }), 0, 0, 0, inner); mesh(gCanopy, jungleCols[Math.random() * 3 | 0], 0, 0, 0, inner);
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

// Pasto y flores (instanciados: miles de matas con un solo dibujo)
{
  const gG = new THREE.BufferGeometry(), pos = [], col = [];
  for (let b = 0; b < 4; b++) { const a = b / 4 * Math.PI + rand(-.3, .3), w = .07, hgt = rand(.35, .6), lx = Math.cos(a) * rand(-.12, .12), lz = Math.sin(a) * rand(-.12, .12), cx = Math.cos(a + 1.57) * w, cz = Math.sin(a + 1.57) * w, tx = rand(-.12, .12), tz = rand(-.12, .12);
    pos.push(lx - cx, 0, lz - cz, lx + cx, 0, lz + cz, lx + tx, hgt, lz + tz); col.push(.45, .5, .4, .45, .5, .4, 1.15, 1.2, 1); }
  gG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gG.computeVertexNormals();
  const mG = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const N = 14000, grass = new THREE.InstancedMesh(gG, mG, N), dm = new THREE.Object3D(), cc = new THREE.Color(); let n = 0;
  const gF = new THREE.IcosahedronGeometry(.07, 0), FN = 1600, flowers = new THREE.InstancedMesh(gF, new THREE.MeshLambertMaterial({ color: 0xffffff }), FN); let fn = 0;
  const FC = [0xf4e04d, 0xffffff, 0xe0607e, 0x9b7fe0, 0xff9a3c];
  for (let i = 0; i < N * 4 && n < N; i++) {
    const x = rand(-180, 180), z = rand(-180, 180), zi = zoneAt(x, z); if (zi === 2 || zi === 5) continue; const h = H(x, z);
    if (h < SEA + 1.1 || nearKeep(x, z) || !freeSpot(x, z, 5)) continue;
    if (zi === 4 && (h > 11 || Math.random() < .6)) continue; if (zi === 3 && Math.random() < .5) continue;
    const s = rand(.7, 1.5); dm.position.set(x, h - .05, z); dm.rotation.set(0, rand(0, 6.28), 0); dm.scale.set(s, s * (zi === 1 ? 1.4 : 1), s); dm.updateMatrix(); grass.setMatrixAt(n, dm.matrix);
    cc.set(zi === 1 ? 0x2f7a2c : zi === 3 ? 0x6f7a45 : zi === 4 ? 0x7a8a66 : 0x5c9440).offsetHSL(rand(-.02, .02), 0, rand(-.06, .06)); grass.setColorAt(n, cc); n++;
    if (zi === 0 && fn < FN && Math.random() < .14) { dm.position.set(x + rand(-.3, .3), h + rand(.25, .45), z + rand(-.3, .3)); dm.scale.setScalar(rand(.7, 1.2)); dm.updateMatrix(); flowers.setMatrixAt(fn, dm.matrix); flowers.setColorAt(fn, cc.set(FC[Math.random() * FC.length | 0])); fn++; }
  }
  grass.count = n; flowers.count = fn; grass.userData.noShadow = flowers.userData.noShadow = true;
  grass.instanceMatrix.needsUpdate = true; if (grass.instanceColor) grass.instanceColor.needsUpdate = true; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  grass.name = 'grass'; flowers.name = 'flowers'; scene.add(grass, flowers);
}

// ---------- Piedras, arbustos, hongos, cactus ----------
const gRock = new THREE.DodecahedronGeometry(.32, 0), gBoulder = new THREE.DodecahedronGeometry(1.4, 0);
plant(70, [0, 1, 2, 3, 4], (x, z, h) => { const z0 = zoneAt(x, z); const b = mesh(gBoulder, M(z0 === 2 ? 0xb08a5a : z0 === 4 ? 0x9a9e98 : 0x80847c, { map: GFX.rock }), x, h + .3, z, scene); const s = rand(.7, 2); b.scale.set(s, s * .7, s); b.rotation.set(rand(0, 3), rand(0, 3), 0); addCol(x, z, 1.2 * s); cull.push(b); }, 10);
function addPickup(x, z, obj, lab, act, yo = .6) { const it = { pos: new V3(x, H(x, z) + yo, z), obj, label: lab, act, on: () => obj.visible, r: 3 }; ints.push(it); return it; }
plant(90, [0, 1, 2, 3, 4], (x, z, h) => {
  const r = mesh(gRock, M(0x9aa0a3, { map: GFX.rock }), x, h + .15, z, scene); r.rotation.set(rand(0, 3), rand(0, 3), 0); addStep(x, z, .45, h + .38, () => r.visible);
  addPickup(x, z, r, () => 'Recoger piedra', () => { r.visible = false; give('stone', 1); sfx.pick(); }, .2);
}, 6);
const gBush = new THREE.IcosahedronGeometry(.75, 0), gBerry = new THREE.SphereGeometry(.09, 5, 4), bushes = [];
plant(30, [0, 1], (x, z, h) => {
  const g = new THREE.Group(); g.position.set(x, h + .5, z); scene.add(g); cull.push(g);
  mesh(gBush, M(0x2f6b32), 0, 0, 0, g).scale.set(1.2, .8, 1.2); addCol(x, z, .85);
  const ber = new THREE.Group(); g.add(ber); for (let k = 0; k < 9; k++) { const a = rand(0, 6.28), e = rand(-.2, .5); mesh(gBerry, B(0xd8324a), Math.cos(a) * .85, e * .7, Math.sin(a) * .85, ber); }
  const b = { ber, regrow: 0 }; bushes.push(b);
  ints.push({ pos: new V3(x, g.position.y, z), r: 3, obj: g, on: () => b.ber.visible, label: () => 'Recoger bayas', act: () => { b.ber.visible = false; b.regrow = 50; give('berries', 2); if (Math.random() < .6) give(Math.random() < .5 ? 'seedcorn' : 'seedcarrot', 1); sfx.pick(); } });
}, 9);
const gStem = new THREE.CylinderGeometry(.05, .07, .25, 5), gCap = new THREE.SphereGeometry(.17, 7, 4, 0, 6.3, 0, 1.6), mushrooms = [];
plant(40, [0, 1, 3], (x, z, h) => {
  const g = new THREE.Group(); g.position.set(x, h, z); scene.add(g);
  mesh(gStem, M(0xeee6d0), 0, .12, 0, g); mesh(gCap, M(0xd8402c), 0, .22, 0, g);
  const m = { g, regrow: 0 }; mushrooms.push(m);
  ints.push({ pos: new V3(x, h + .2, z), r: 3, obj: g, on: () => g.visible, label: () => 'Recoger hongo', act: () => { g.visible = false; m.regrow = 90; give('mush', 1); sfx.pick(); } });
}, 10);
// Plantas de fibra (pasto alto) y plumas en las playas
const fibers = [], feathers = [];
{ const gBl = new THREE.ConeGeometry(.06, 1.1, 3); gBl.translate(0, .55, 0); const mF = M(0xc8bf5a), mF2 = M(0x9aa045);
  plant(70, [0, 1, 3], (x, z, h) => {
    const g = new THREE.Group(); g.position.set(x, h, z); scene.add(g); cull.push(g); const b = new THREE.Group(); g.add(b);
    for (let i = 0; i < 10; i++) { const m = mesh(gBl, i % 2 ? mF : mF2, rand(-.25, .25), 0, rand(-.25, .25), b); m.rotation.set(rand(-.35, .35), 0, rand(-.35, .35)); m.scale.y = rand(.7, 1.3); }
    const f = { b, regrow: 0 }; fibers.push(f);
    ints.push({ pos: new V3(x, h + .6, z), r: 3, on: () => b.visible, label: () => 'Recoger fibra', act: () => { b.visible = false; f.regrow = 70; give('fiber', 2); sfx.pick(); } });
  }, 9);
  const gFe = new THREE.BoxGeometry(.06, .02, .36), gQ = new THREE.BoxGeometry(.012, .03, .42);
  plant(30, [0, 1, 2], (x, z, h) => {
    const g = new THREE.Group(); g.position.set(x, h + .03, z); g.rotation.y = rand(0, 6); scene.add(g); mesh(gFe, B(0xf4f4f0), 0, 0, 0, g); mesh(gQ, M(0x9a9a90), 0, .01, 0, g);
    const f = { g, regrow: 0 }; feathers.push(f);
    ints.push({ pos: new V3(x, h + .2, z), r: 2.6, on: () => g.visible, label: () => 'Recoger pluma', act: () => { g.visible = false; f.regrow = 120; give('feather', 1); sfx.pick(); } });
  }, 8, h => h > SEA + .1 && h < SEA + 1.5); }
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
// Une las piezas quietas que comparten material en una sola malla: se ve igual y la GPU dibuja mucho menos.
// Las piezas que se animan (patas, brazos, cabeza…) son grupos propios y se unen por separado dentro de cada grupo.
function mergeStatic(root, keep = []) {
  const K = new Set(keep), nodes = []; root.traverse(o => { if (!o.isMesh && !o.isSprite) nodes.push(o); });
  const cat = arrs => { let L = 0; for (const a of arrs) L += a.length; const out = new Float32Array(L); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
  for (const n of nodes) {
    const by = new Map();
    for (const c of n.children) if (c.isMesh && !c.isInstancedMesh && !c.children.length && !K.has(c) && c.visible && c.material && !Array.isArray(c.material) && !c.material.transparent) { const k = c.material.uuid; if (!by.has(k)) by.set(k, []); by.get(k).push(c); }
    for (const list of by.values()) {
      if (list.length < 2) continue;
      const uvOk = list.every(c => c.geometry.attributes.uv), pos = [], nor = [], uv = [];
      for (const c of list) { c.updateMatrix(); const q = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); q.applyMatrix4(c.matrix); pos.push(q.attributes.position.array); nor.push(q.attributes.normal.array); if (uvOk) uv.push(q.attributes.uv.array); q.dispose(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(cat(pos), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(cat(nor), 3)); if (uvOk) geo.setAttribute('uv', new THREE.BufferAttribute(cat(uv), 2));
      geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; n.add(m);
      for (const c of list) n.remove(c);
    }
  }
}
const gNB = new THREE.SphereGeometry(1, 10, 7);
function makeNPC(name, shirt, pants, hair, o = {}) {
  const E = (m, x, y, z, sx, sy, sz, p, rx = 0, rz = 0) => { const e = mesh(gNB, m, x, y, z, p); e.scale.set(sx, sy, sz); e.rotation.set(rx, 0, rz); return e; };
  const f = o.g === 'f', g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const skin = M(o.skin || 0xd9a27c), mS = M(shirt), mP = M(pants), mH = M(hair), mShoe = M(o.shoe || 0x2b2622), dark = M(0x1d1a18), white = M(0xf4f1ea);
  const sw = f ? .17 : .2;                                 // ancho de hombros
  // Piernas y calzado
  const legs = [];
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(s * (f ? .085 : .095), .96, 0); body.add(L); legs.push(L);
    E(o.bareLegs ? skin : mShoe, 0, -.925, .05, .058, .045, .13, L); E(o.bareLegs ? skin : mShoe, 0, -.9, -.02, .05, .05, .06, L);
    E(mP, 0, -.43, .012, .07, .075, .07, L);  // rodilla
    E(mP, 0, -.04, -.01, .095, .1, .1, L);   // muslo/cadera
    limb(.062, .052, .46, o.bareLegs ? skin : mP, 0, -.65, 0, L);
    limb(f ? .088 : .085, .066, .44, mP, 0, -.22, 0, L);
  }
  // Cadera, cinturón, torso
  mesh(new THREE.CylinderGeometry(f ? .19 : .17, f ? .2 : .17, .16, 12), mP, 0, .97, 0, body).scale.z = .65;
  mesh(new THREE.CylinderGeometry(f ? .155 : .17, f ? .175 : .172, .04, 12), M(0x2a2420), 0, 1.06, 0, body).scale.z = .68;
  const torso = new THREE.Group(); torso.position.y = 1.06; body.add(torso);
  if (f) { mesh(new THREE.CylinderGeometry(.165, .145, .26, 12), mS, 0, .13, 0, torso).scale.z = .66;
           mesh(new THREE.CylinderGeometry(.19, .165, .24, 12), mS, 0, .37, 0, torso).scale.z = .7;
           mesh(new THREE.SphereGeometry(.12, 12, 8), mS, 0, .32, .045, torso).scale.set(1.2, .55, .6); }
  else { mesh(new THREE.CylinderGeometry(.215, .17, .5, 12), mS, 0, .25, 0, torso).scale.z = .62; E(mS, 0, .33, .035, .19, .14, .11, torso); E(mS, 0, .08, .02, .16, .12, .1, torso); }
  mesh(new THREE.CylinderGeometry(.075, .1, .05, 10), mS, 0, .5, 0, torso);             // cuello de la camisa
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.066, 10, 8), mS, s * sw, .45, 0, torso);
  // Brazos (pivotan en el hombro)
  const arms = [];
  for (const s of [-1, 1]) {
    const a = new THREE.Group(); a.position.set(s * (sw + .04), .45, 0); a.rotation.z = s * .07; torso.add(a);
    limb(.058, .05, .3, mS, 0, -.16, 0, a);
    E(o.sleeves ? mS : skin, 0, -.305, .005, .05, .05, .05, a);  // codo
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
    E(mH, s * .046, .052, .121, .028, f ? .005 : .008, .008, hc, 0, -s * .12);  // cejas
    if (!f || o.ears) mesh(new THREE.SphereGeometry(.03, 8, 6), skin, s * .117, .0, -.005, hc).scale.set(.45, 1, .75); // orejas
  }
  E(skin, 0, -.012, .128, .016, .036, .02, hc, -.3);
  mesh(new THREE.SphereGeometry(.018, 8, 6), skin, 0, -.042, .143, hc);
  E(M(f ? 0xb05555 : 0x9a5a4c), 0, -.078, .118, f ? .024 : .026, f ? .008 : .006, .009, hc);   // boca
  // Pelo
  { const c = mesh(gHairCap, mH, 0, .018, -.006, hc); c.scale.set(f ? .99 : 1.03, 1.15, 1.09); c.rotation.x = f ? .2 : .12; }
  mesh(gBack(f ? 2.3 : 1.9), mH, 0, .01, -.008, hc).scale.set(f ? 1 : 1.02, 1.15, 1.08);
  if (f) {
    const long = mesh(new THREE.CylinderGeometry(.13, .15, .42, 14, 1, true, Math.PI / 2, Math.PI), mH, 0, -.2, -.02, hc); long.scale.z = .75; long.material = M(hair, { side: THREE.DoubleSide });
    E(mH, 0, -.17, -.075, .135, .24, .055, hc, .12);                           // melena por detrás
    for (const s of [-1, 1]) { E(mH, s * .115, -.1, .0, .025, .16, .05, hc, 0, s * .06); }  // mechones al costado
    if (o.pony) { mesh(new THREE.SphereGeometry(.05, 8, 6), mH, 0, .04, -.14, hc); }
  } else {
    if (o.beard) {
      mesh(new THREE.SphereGeometry(.123, 14, 8, 0, Math.PI, 2.15, .8), mH, 0, -.008, .0, hc).scale.set(1, 1.18, 1.1);
      E(mH, 0, -.06, .124, .04, .01, .012, hc);                       // bigote
    } else if (o.stubble) mesh(new THREE.SphereGeometry(.122, 14, 8, 0, Math.PI, 1.95, .9), M(o.stubble), 0, 0, .002, hc).scale.set(1, 1.18, 1.08);
  }
  if (o.tribe) {   // vincha con plumas, pintura en la cara, collar de caracoles
    const band = mesh(new THREE.TorusGeometry(.126, .018, 5, 18), M(o.band || 0xb8432a), 0, .07, -.005, hc); band.rotation.x = Math.PI / 2; band.scale.set(1.02, 1.1, 1);
    for (let i = 0; i < 3; i++) { const fe = mesh(new THREE.BoxGeometry(.035, .24, .012), M(i === 1 ? 0xf2efe6 : 0x2a2a2a), (i - 1) * .045, .21, -.12, hc); fe.rotation.set(-.35, 0, (i - 1) * .3); }
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) mesh(new THREE.BoxGeometry(.045, .009, .01), M(o.paint || 0xf2efe6), s * .05, -.022 - k * .018, .119, hc);
    const nk = mesh(new THREE.TorusGeometry(.085, .016, 5, 14), M(0xe8dcc0), 0, .47, .02, torso); nk.rotation.x = Math.PI / 2 - .25;
  }
  let staff = null;
  if (o.staff) { staff = new THREE.Group(); arms[1].add(staff); limb(.022, .022, 1.7, M(0x6b4a2e), 0, -.6, .08, staff); mesh(new THREE.ConeGeometry(.04, .16, 5), M(0xcfc7b4), 0, .33, .08, staff); }
  if (o.helmet) { mesh(new THREE.SphereGeometry(.135, 12, 8, 0, Math.PI * 2, 0, 1.5), M(0xe0b030), 0, .03, -.005, hc).scale.set(1.05, 1.2, 1.12); mesh(new THREE.CylinderGeometry(.035, .035, .04, 8), B(0xfff6c0), 0, .1, .14, hc).rotation.x = Math.PI / 2; }
  const sc = (o.sc || 1) * (f ? .95 : 1); body.scale.setScalar(sc);
  const tag = label(name, '#ffd7b8'); tag.position.y = 2.25 * (o.sc || 1); g.add(tag);
  const ex = label('!', '#7fd8ff', 2); ex.position.y = 2.7 * (o.sc || 1); ex.visible = false; g.add(ex);
  mergeStatic(g);
  g.userData = { ex, tag, name, arms, legs, body, torso, head, eyes, staff, sc, ph: Math.random() * 6, blink: 2 + Math.random() * 3 }; scene.add(g); return g;
}
// Poses: sentado (cautivo/herido) o rendido con los brazos en alto
function sitNPC(n, pose) {
  const u = n.userData; u.sit = pose;
  u.body.position.y = pose ? -.86 * u.sc : 0; u.legs.forEach(l => l.rotation.x = pose ? -1.5 : 0);
  u.arms.forEach(a => { a.rotation.x = pose === 'yield' ? -2.7 : pose ? -.35 : 0; a.rotation.z = pose === 'yield' ? 0 : a.position.x > 0 ? .07 : -.07; });
}
function walkNPC(n, t, k) { const u = n.userData, s = Math.sin(t * 9) * .65 * k; u.legs[0].rotation.x = s; u.legs[1].rotation.x = -s; u.arms[0].rotation.x = -s * .7; u.arms[1].rotation.x = s * .7; }
function animNPC(n, t, dt) {
  const u = n.userData, b = t * 1.6 + u.ph;
  if (u.sit) { u.head.rotation.y = Math.sin(t * .5 + u.ph) * .25; return; }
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
const yara = makeNPC('Yara', 0x7a4a2a, 0x5a3a22, 0xd8d6cc, { g: 'f', skin: 0x8d5a3b, tribe: true, band: 0xd8a030, paint: 0xf2efe6, eye: 0x2a1a10 }); placeNPC(yara, VILLAGE.x, VILLAGE.z - 3.5);
const tukan = makeNPC('Tukan', 0x6a5a3a, 0x4a3a28, 0x111111, { g: 'm', skin: 0x9a6440, tribe: true, band: 0x2a6a8a, paint: 0xd87a3a, staff: true, bareLegs: true }); placeNPC(tukan, VILLAGE.x - 5, VILLAGE.z + 4); tukan.visible = false;
const taro = makeNPC('Taro', 0x7a6a3a, 0x4a3a28, 0x1a120c, { g: 'm', skin: 0xa06a44, tribe: true, band: 0xb8432a, bareLegs: true }); placeNPC(taro, TARO.x, TARO.z); taro.visible = false;
const nico = makeNPC('Nico', 0x3a6ea5, 0x2a2f38, 0x5a3a1e, { g: 'm', skin: 0xe8b996, sc: .8, eye: 0x3c6b3a }); placeNPC(nico, VILLAGE.x + 3, VILLAGE.z - 6); nico.visible = false;
const bruno = makeNPC('Bruno', 0x8a6a3a, 0x3a3a40, 0x2a2a2a, { g: 'm', skin: 0xd09a74, beard: true, sleeves: true, helmet: true }); bruno.visible = false;
const npcs = [lucia, tomas, ramon, sofia, mara, kai, elena, yara, tukan, taro, nico, bruno];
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

// ---------- Aldea de los Hijos de la Marea ----------
let villageFlames = [];
{ const v = VILLAGE, thatch = M(0xb59a5a), wall = M(0x8a6a44), dark = M(0x2a1e14);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * 6.283 + .3, x = v.x + Math.cos(a) * 12, z = v.z + Math.sin(a) * 12, g = new THREE.Group(); g.position.set(x, H(x, z) - .1, z); g.rotation.y = Math.atan2(v.x - x, v.z - z); scene.add(g); cull.push(g);
    mesh(new THREE.CylinderGeometry(1.9, 2, 2.2, 10), wall, 0, 1.1, 0, g); mesh(new THREE.ConeGeometry(2.8, 2.4, 10), thatch, 0, 3.3, 0, g); mesh(new THREE.BoxGeometry(.9, 1.5, .2), dark, 0, .75, 1.92, g); addCol(x, z, 2.1);
  }
  const fg = new THREE.Group(); fg.position.set(v.x, H(v.x, v.z), v.z); scene.add(fg); villageFlames = buildFireModel(fg, 1.3); addCol(v.x, v.z, 1);
  const tg = new THREE.Group(), tx = v.x + 4, tz = v.z + 2; tg.position.set(tx, H(tx, tz), tz); scene.add(tg); addCol(tx, tz, .55);
  [[0x8a5a2a, .9], [0xb8432a, 2.1], [0x2a6a8a, 3.3]].forEach(([c, y]) => { mesh(new THREE.BoxGeometry(.8, 1.2, .8), M(c), 0, y, 0, tg); mesh(new THREE.BoxGeometry(.5, .12, .05), M(0xf2efe6), 0, y + .2, .41, tg); mesh(new THREE.BoxGeometry(.3, .1, .05), dark, 0, y - .2, .41, tg); });
  mesh(new THREE.BoxGeometry(2.4, .14, .4), M(0xd8a030), 0, 3.9, 0, tg);
  for (const [dx, dz] of [[-5, 4], [6, -4]]) { const rx = v.x + dx, rz = v.z + dz, rg = new THREE.Group(); rg.position.set(rx, H(rx, rz), rz); rg.rotation.y = dx; scene.add(rg); for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.06, .07, 1.8, 5), mTrunk, s, .9, 0, rg); mesh(new THREE.CylinderGeometry(.04, .04, 2.2, 5), mTrunk, 0, 1.7, 0, rg).rotation.z = Math.PI / 2; for (let k = 0; k < 3; k++) mesh(new THREE.BoxGeometry(.3, .5, .05), M(0xb07a4a), -.6 + k * .6, 1.4, 0, rg); addCol(rx, rz, .5); }
}
const tribals = [];
[['Guerrero', 'm', 0x7a5a32, 0x1a120c], ['Guerrera', 'f', 0x8a4a2a, 0x2a1a10], ['Guerrero', 'm', 0x6a6a3a, 0x0d0d0d], ['Guerrera', 'f', 0x5a6a4a, 0x3a2416], ['Guerrero', 'm', 0x8a6a3a, 0x2a1a10], ['Guerrera', 'f', 0x6a4a2a, 0x111111]].forEach(([nm, gd, shirt, hair], i) => {
  const n = makeNPC(nm, shirt, 0x4a3a28, hair, { g: gd, skin: [0x8d5a3b, 0xa06a44, 0x7a4a30][i % 3], tribe: true, staff: true, band: [0xb8432a, 0x2a6a8a, 0xd8a030][i % 3], paint: i % 2 ? 0xf2efe6 : 0xd87a3a, bareLegs: true });
  const a = i / 6 * 6.283 + .8, hx = VILLAGE.x + Math.cos(a) * 7, hz = VILLAGE.z + Math.sin(a) * 7; placeNPC(n, hx, hz);
  tribals.push({ g: n, st: 'idle', hp: 90, max: 90, cd: 0, atk: 0, home: new V3(hx, 0, hz), foe: null });
});
const prints = new THREE.Group(); prints.visible = false; scene.add(prints);
{ const a = GENPOS.selva, b = VILLAGE, gF = new THREE.CircleGeometry(.12, 6), mF = B(0x2a1a10, { transparent: true, opacity: .7 });
  for (let i = 1; i < 18; i++) { const k = i / 18, x = lerp(a.x, b.x, k) + Math.sin(i * 1.3) * 2, z = lerp(a.z, b.z, k) + Math.cos(i * .9) * 2; for (const s of [-1, 1]) { const m = mesh(gF, mF, x + s * .2, H(x, z) + .05, z + s * .3, prints); m.rotation.x = -Math.PI / 2; m.scale.y = 1.8; } } }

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

// ---------- Cuevas con minerales ----------
// Cada cueva es una sala subterránea aparte: se entra por una boca en la superficie.
const ORE = { coal: { n: 'carbón', c: 0x1c1c1e, lvl: 1 }, iron: { n: 'hierro', c: 0xc0683a, lvl: 1 }, copper: { n: 'cobre', c: 0x3fbf96, lvl: 1 }, gold: { n: 'oro', c: 0xf2c230, lvl: 1 }, crystal: { n: 'cristal', c: 0x6fe0ff, lvl: 2 } };
const caves = {}, caveList = [], ores = [], blocks = [];
const caveLight = new THREE.PointLight(0xffd0a0, 0, 70, 1.1); scene.add(caveLight);
function caveAt(x, z) { for (const cv of caveList) if (Math.abs(x - cv.c.x) < 45 && Math.abs(z - cv.c.z) < 45) return cv; return null; }
function caveInside(cv, x, z, m = .6) { const dx = x - cv.c.x, dz = z - cv.c.z; return Math.hypot(dx, dz) < cv.rf(Math.atan2(dz, dx)) * .96 - m; }
function baseH(x, z) { const cv = caveAt(x, z); return cv ? cv.c.y : H(x, z); }
const gOreR = new THREE.DodecahedronGeometry(.75, 0), gOreC = new THREE.OctahedronGeometry(.22, 0), gIce = new THREE.BoxGeometry(1.25, 1.4, 1), gRub = new THREE.DodecahedronGeometry(.85, 0);
function makeOre(cv, kind, x, z) {
  // veta incrustada en la pared: una mancha de roca con trozos brillantes que asoman
  const a0 = Math.atan2(z - cv.c.z, x - cv.c.x), wr = cv.rf(a0) * .93, hy = rand(1, 1.9), wx = cv.c.x + Math.cos(a0) * wr, wz = cv.c.z + Math.sin(a0) * wr;
  const O = ORE[kind], g = new THREE.Group(); g.position.set(wx, cv.c.y + hy, wz); g.rotation.y = Math.atan2(-Math.cos(a0), -Math.sin(a0)); g.visible = false; scene.add(g); cv.objs.push(g);
  const oc = new THREE.Color(O.c), base = mesh(gOreR, M(new THREE.Color(cv.def.col).lerp(oc, kind === 'coal' ? 0 : .25).multiplyScalar(kind === 'coal' ? .85 : .7).getHex()), 0, 0, -.25, g); base.scale.set(1.5, 1.1, .45); base.rotation.z = rand(0, 3);
  const chunks = new THREE.Group(); g.add(chunks);
  const cm = kind === 'crystal' ? B(O.c) : (kind === 'coal' ? new THREE.MeshPhongMaterial({ color: 0x232326, emissive: 0x1c1c24, specular: 0x9090a0, shininess: 60, flatShading: true }) : M(O.c, { emissive: oc.clone().multiplyScalar(.55).getHex(), noTex: true }));
  for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + rand(-.3, .3), r = rand(.1, .85), m = mesh(gOreC, cm, Math.cos(a) * r, Math.sin(a) * r * .75, rand(.02, .14), chunks); m.rotation.set(rand(-.5, .5) + Math.PI / 2, rand(0, 3), rand(-.4, .4)); m.scale.set(1.1, kind === 'crystal' ? 2.4 : 1.5, 1.1); }
  const o = { cv, kind, g, chunks, hp: 3, regrow: 0, pos: new V3(cv.c.x + Math.cos(a0) * (wr - .35), cv.c.y + hy, cv.c.z + Math.sin(a0) * (wr - .35)) };
  ores.push(o); return o;
}
// Pared (hielo o derrumbe) que cierra una parte de la cueva, de pared a pared
function makeBlock(cv, a, span, kind) {
  const c = cv.c, P1 = [Math.cos(a - span) * cv.rf(a - span), Math.sin(a - span) * cv.rf(a - span)], P2 = [Math.cos(a + span) * cv.rf(a + span), Math.sin(a + span) * cv.rf(a + span)];
  const g = new THREE.Group(); g.position.copy(c); g.visible = false; scene.add(g); cv.objs.push(g);
  const n = Math.ceil(Math.hypot(P2[0] - P1[0], P2[1] - P1[1]) / 1.05), b = { cv, kind, g, cols: [], pts: [], hp: kind === 'ice' ? 6 : 4, max: kind === 'ice' ? 6 : 4, on: kind === 'ice' };
  const mat = kind === 'ice' ? new THREE.MeshLambertMaterial({ color: 0xbfefff, emissive: 0x1a4a60, transparent: true, opacity: .88 }) : M(0x6a5f52);
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = lerp(P1[0], P2[0], k), z = lerp(P1[1], P2[1], k);
    for (let y = 0; y < 3; y++) { const m = mesh(kind === 'ice' ? gIce : gRub, mat, x + rand(-.15, .15), .7 + y * 1.25, z + rand(-.15, .15), g); m.rotation.set(rand(-.2, .2), rand(0, 3), rand(-.2, .2)); }
    const col = addCol(c.x + x, c.z + z, i === 0 || i === n ? 1.4 : .8); col.on = b.on; b.cols.push(col);
    if (i % 3 === 1) b.pts.push(new V3(c.x + x, c.y + 1.3, c.z + z));
  }
  g.userData.block = b; blocks.push(b); return b;
}
CAVEDEF.forEach((def, i) => {
  const ent = def.ent, c = new V3(700 + i * 150, -60, 700), R = 15, sd = i * 1.7 + .4;
  const rf = a => R * (1 + .15 * Math.sin(3 * a + sd) + .08 * Math.sin(5 * a + 2 * sd) + .04 * Math.sin(9 * a + sd));
  const cv = { def, id: def.id, n: def.n, ent, c, rf, a0: Math.PI / 2, objs: [] }; caves[def.id] = cv; caveList.push(cv);
  // Boca de la cueva en la superficie (mira hacia el centro de la isla)
  const yaw = Math.atan2(-ent.x, -ent.z), sn = Math.sin(yaw), cs = Math.cos(yaw), w2 = (lx, lz) => [ent.x + lx * cs + lz * sn, ent.z - lx * sn + lz * cs];
  const eg = new THREE.Group(); eg.position.set(ent.x, ent.y - .2, ent.z); eg.rotation.y = yaw; scene.add(eg);
  const rm = M(def.ice ? 0xa9b4bd : def.id === 'desierto' ? 0xa07a52 : 0x7a7166);
  mesh(new THREE.DodecahedronGeometry(4.6, 0), rm, 0, 1.6, -2.8, eg).scale.set(1.25, .85, 1); addCol(...w2(0, -2.8), 4.3);
  for (const sx of [-1, 1]) { mesh(new THREE.DodecahedronGeometry(1.1, 0), rm, sx * 1.7, 1, 1.9, eg).scale.set(.8, 1.4, .8); addCol(...w2(sx * 1.7, 1.9), .9); mesh(new THREE.DodecahedronGeometry(2.2, 0), rm, sx * 3.6, .8, -.8, eg); addCol(...w2(sx * 3.6, -.8), 1.9); }
  mesh(new THREE.DodecahedronGeometry(1.2, 0), rm, 0, 3.1, 1.8, eg).scale.set(2.1, .7, 1);
  mesh(new THREE.BoxGeometry(2.3, 2.5, 2), B(0x070605), 0, 1.25, 1.3, eg);
  if (def.ice) for (let k = 0; k < 5; k++) mesh(new THREE.ConeGeometry(.12, .7, 4), M(0xdff6ff), -1 + k * .5, 2.4, 2.3, eg).rotation.x = Math.PI;
  const lb = label(def.n, '#ffe0b0', 3.6); lb.position.set(0, 5.6, 1); eg.add(lb);
  const [ix, iz] = w2(0, 2.8), [ox, oz] = w2(0, 4.6); cv.outP = new V3(ox, H(ox, oz), oz);
  ints.push({ pos: new V3(ix, H(ix, iz) + 1.3, iz), r: 3.6, on: () => !P.cave, label: () => `Entrar: ${def.n}`, act: () => enterCave(cv) });
  // Interior: paredes irregulares, techo en cúpula, estalagmitas
  const N = 44, rows = [0, 2.6, 5.2, 7.4], pos = [], col = [], bc = new THREE.Color(def.col), tc = new THREE.Color();
  const vt = (k, j) => { const jj = j % N, a = jj / N * 6.2832, sh = 1 - .24 * (rows[k] / 7.4) ** 2, rr = rf(a) * sh + (k > 0 ? Math.sin(jj * 1.7 + k * 2.3) * .45 : 0); return [Math.cos(a) * rr, rows[k] + (k === 1 || k === 2 ? Math.sin(jj * 2.1 + k) * .3 : 0), Math.sin(a) * rr]; };
  const tri = (...vs) => { tc.copy(bc).multiplyScalar(.75 + Math.random() * .4); for (const v of vs) { pos.push(...v); col.push(tc.r, tc.g, tc.b); } };
  for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < N; j++) { const A = vt(k, j), Bv = vt(k, j + 1), D = vt(k + 1, j + 1), E = vt(k + 1, j); tri(A, Bv, D); tri(A, D, E); }
  for (let j = 0; j < N; j++) tri(vt(3, j), vt(3, j + 1), [0, 9.6, 0]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ig = new THREE.Group(); ig.position.copy(c); ig.visible = false; scene.add(ig); cv.objs.push(ig);
  mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 0, 0, 0, ig);
  mesh(new THREE.CircleGeometry(R * 1.4, 28), M(bc.clone().multiplyScalar(.6).getHex()), 0, 0, 0, ig).rotation.x = -Math.PI / 2;
  const rk = M(bc.clone().multiplyScalar(.85).getHex());
  for (let k = 0; k < 10; k++) {
    const a = rand(0, 6.28), d = rand(3, 9.5); if (Math.abs(Math.atan2(Math.sin(a - cv.a0), Math.cos(a - cv.a0))) < .6) continue;
    const x = Math.cos(a) * d, z = Math.sin(a) * d, hh = rand(1.2, 3); mesh(new THREE.ConeGeometry(rand(.4, .7), hh, 6), def.ice ? M(0xcfeefa) : rk, x, hh / 2, z, ig); addCol(c.x + x, c.z + z, .55);
    mesh(new THREE.ConeGeometry(rand(.3, .6), rand(1, 2.5), 6), def.ice ? M(0xdff6ff) : rk, x + rand(-2, 2), 8, z + rand(-2, 2), ig).rotation.x = Math.PI;
  }
  // Salida con luz de día
  const ea = cv.a0, er = rf(ea);
  cv.spawn = new V3(c.x + Math.cos(ea) * (er - 4.5), c.y, c.z + Math.sin(ea) * (er - 4.5));
  cv.exitP = new V3(c.x + Math.cos(ea) * (er - 1.6), c.y + 1.3, c.z + Math.sin(ea) * (er - 1.6));
  const glow = mesh(new THREE.PlaneGeometry(2.6, 3.2), B(0xdfeeff, { transparent: true, opacity: .6, side: THREE.DoubleSide }), Math.cos(ea) * (er - .6), 1.6, Math.sin(ea) * (er - .6), ig); glow.lookAt(c.x, c.y + 1.6, c.z);
  mesh(new THREE.CylinderGeometry(1.1, 1.8, 9, 8, 1, true), B(0xfff1d6, { transparent: true, opacity: .07, depthWrite: false }), Math.cos(ea) * (er - 2), 4.5, Math.sin(ea) * (er - 2), ig);
  ints.push({ pos: cv.exitP, r: 3.4, on: () => P.cave === cv && !(cv.rubble && cv.rubble.on), label: () => 'Salir de la cueva', act: () => exitCave(cv) });
  // Vetas de minerales repartidas junto a las paredes
  const list = []; for (const k in def.ores) for (let n = 0; n < def.ores[k]; n++) list.push(k); list.sort(() => Math.random() - .5);
  list.forEach((kind, n) => { const a = ea + .6 + (n + rand(.2, .8)) / list.length * (6.283 - 1.2), r = rf(a) * .96 - 1.8; makeOre(cv, kind, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r); });
  if (def.ice) { cv.wall = makeBlock(cv, ea + Math.PI, .75, 'ice'); const ap = ea + Math.PI, ar = rf(ap) * .96 - 1.6; cv.partP = new V3(c.x + Math.cos(ap) * ar, c.y, c.z + Math.sin(ap) * ar); }
  if (def.id === 'bosque') cv.rubble = makeBlock(cv, ea, .5, 'rubble');
});
let caveBusy = false;
function setCaveVis(cv) { for (const k of caveList) k.objs.forEach(o => o.visible = k === cv && !(o.userData.block && !o.userData.block.on)); }
function fadeJump(fn) { const f = $('fade'); f.style.transition = 'opacity .35s'; f.style.opacity = 1; setTimeout(() => { fn(); f.style.transition = 'opacity .7s'; f.style.opacity = 0; }, 380); }
function enterCave(cv) {
  if (caveBusy) return; dismount(true); caveBusy = true;
  fadeJump(() => {
    caveBusy = false; P.cave = cv; setCaveVis(cv); caveMobs(cv); P.pos.copy(cv.spawn); P.vy = 0; P.yaw = Math.atan2(-(cv.c.x - cv.spawn.x), -(cv.c.z - cv.spawn.z)); P.pitch = 0;
    caveLight.position.set(cv.c.x, cv.c.y + 7, cv.c.z); caveLight.color.set(cv.def.light); hudDirty = true; tone(200, .5, 'sine', .08, 110);
    if (!flags['cv_' + cv.id]) { flags['cv_' + cv.id] = true; toast(`${cv.n}: busca las vetas brillantes en las paredes y pícalas con un pico. ¡Cuidado con lo que vive aquí!`); if (eq.acc !== 'lamp' && eq.acc !== 'helmet') setTimeout(() => toast('Está oscuro: equipa la linterna (I) y enciéndela con L'), 1500); }
  });
}
function exitCave(cv) {
  if (caveBusy) return; caveBusy = true;
  fadeJump(() => { caveBusy = false; P.cave = null; setCaveVis(null); P.pos.copy(cv.outP); P.vy = 0; P.yaw = Math.atan2(-(cv.outP.x - cv.ent.x), -(cv.outP.z - cv.ent.z)); hudDirty = true; });
}
function caveIn(cv) {
  const b = cv.rubble; b.on = true; b.g.visible = true; b.hp = b.max; b.cols.forEach(c => c.on = true); flags.caveIn = true;
  shake = 1.4; sfx.boom(); for (let i = 0; i < 26; i++) puff(_a.set(cv.exitP.x + rand(-5, 5), cv.c.y + rand(1, 6), cv.exitP.z + rand(-5, 3)), 0x6a5f52, rand(.4, .9), new V3(rand(-1, 1), rand(-1, 0), rand(-1, 1)), 2.5, 2, 0, .6);
  toast('¡Derrumbe! Las rocas taparon la salida', true); setTimeout(() => toast('Rómpelas con el pico (clic)'), 1600);
}
function breakBlock(b) {
  b.on = false; b.g.visible = false; b.cols.forEach(c => c.on = false); sfx.boomS();
  for (const p of b.pts) burst(p, b.kind === 'ice' ? 0xbfefff : 0x8a7a6a, 12, 4, .16);
  toast(b.kind === 'ice' ? 'La pared de hielo se rompió' : 'Despejaste la salida');
}

// Piezas de radio (una por zona)
const gPart = new THREE.BoxGeometry(.55, .4, .4), gBeam = new THREE.CylinderGeometry(.35, .35, 40, 8, 1, true);
const PARTS = { selva: RUINS.clone().add(new V3(0, 1.6, 0)), desierto: DRONE.clone().add(new V3(3.5, 0, -3)), montanas: caves.montanas.partP.clone() };
const partObjs = {};
for (const k in PARTS) {
  const p = PARTS[k]; if (k !== 'selva') p.y = baseH(p.x, p.z);
  const g = new THREE.Group(); g.position.copy(p); scene.add(g);
  const b = mesh(gPart, B(0x7fd8ff), 0, .7, 0, g); mesh(gBeam, B(0x7fd8ff, { transparent: true, opacity: .16, depthWrite: false }), 0, 20, 0, g); g.userData.b = b; partObjs[k] = g;
  ints.push({ pos: p.clone().setY(p.y + .7), r: 3.2, on: () => g.visible, label: () => 'Recoger pieza de radio', act: () => { g.visible = false; give('part', 1); flags['part_' + k] = true; sfx.done(); if (k === 'desierto') cineAmbush(); } });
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
const inv = { meat: 0, cooked: 0, stew: 0, wood: 0, stone: 0, fiber: 0, rope: 0, feather: 0, coal: 0, iron: 0, ingot: 0, copper: 0, gold: 0, crystal: 0, scrap: 0, berries: 1, mush: 0, tuna: 0, hide: 0, ration: 0, bandage: 0, salve: 0, part: 0, arrow: 0, emp: 0, axe: 0, spear: 0, machete: 0, pick: 0, ironpick: 0, bow: 0, sword: 0, lamp: 0, vest: 0, coat: 0, armor: 0, copperarmor: 0, canteen: 0, boots: 0, helmet: 0, amulet: 0, fang: 0, medkit: 0, fuel: 0, battery: 0, seedcorn: 0, seedcarrot: 0, sapling: 0, corn: 0, carrot: 0, roastcorn: 0, soup: 0, saddle: 0 };
const eq = { weapon: null, body: null, acc: null };
const stats = { kills: 0, trees: 0, side: 0, t0: 0, day: 1, hunt: 0, boars: 0, ores: 0, ingots: 0, yield: 0, raidK: 0, ambK: 0 };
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
  part: { n: 'Pieza de radio', t: 'quest', d: 'Para reparar la radio de la nave.' },
  fiber: { n: 'Fibra', t: 'mat', d: 'Del pasto alto amarillo. Para cuerdas y vendas.' }, rope: { n: 'Cuerda', t: 'mat', d: 'Fibra trenzada. Para herramientas, arcos y refugios.' },
  feather: { n: 'Pluma', t: 'mat', d: 'Para flechas. De patos, garzas y las playas.' }, coal: { n: 'Carbón', t: 'mat', d: 'De las cuevas. Sirve para fundir metal.' },
  iron: { n: 'Mineral de hierro', t: 'mat', d: 'Se funde junto a la fogata con carbón.' }, ingot: { n: 'Lingote de hierro', t: 'mat', d: 'Metal para herramientas y armas.' },
  copper: { n: 'Cobre', t: 'mat', d: 'Metal blando: armaduras y circuitos.' }, gold: { n: 'Oro', t: 'mat', d: 'Raro y valioso. A Bruno el minero le interesa.' },
  crystal: { n: 'Cristal azul', t: 'mat', d: 'Brilla con energía. Solo sale con pico de hierro.' }, scrap: { n: 'Chatarra', t: 'mat', d: 'Restos de robots destruidos.' },
  arrow: { n: 'Flechas', t: 'ammo', d: 'Munición para el arco.' }, emp: { n: 'Pulso EMP', t: 'tool', d: 'Tecla G: destruye a los robots en 14 m.' },
  pick: { n: 'Pico de piedra', t: 'weapon', d: 'Pica carbón, hierro, cobre y oro. Daño 12.' }, ironpick: { n: 'Pico de hierro', t: 'weapon', d: 'Pica todo, también cristal y hielo. Daño 16.' },
  bow: { n: 'Arco', t: 'weapon', d: 'Dispara flechas a distancia. Daño 30.' }, sword: { n: 'Espada de hierro', t: 'weapon', d: 'Rápida y fuerte. Daño 40.' },
  copperarmor: { n: 'Armadura de cobre', t: 'body', d: 'Reduce el daño un 50 %.' }, helmet: { n: 'Casco de minero', t: 'acc', d: 'Se enciende solo en cuevas y de noche.' },
  amulet: { n: 'Amuleto de la Marea', t: 'acc', d: 'Regalo de Yara. Te curas el doble de rápido.' }, fang: { n: 'Colmillo del alfa', t: 'acc', d: 'Tus golpes hacen un 25 % más de daño.' },
  stew: { n: 'Guiso de hongos', t: 'food', d: '+55 hambre, +15 salud', food: 55, hp: 15 },
  medkit: { n: 'Botiquín', t: 'quest', d: 'De la farmacia. Para la capitana Vega.' }, fuel: { n: 'Bidón de combustible', t: 'quest', d: 'Para el motor del barco Gaviota.' },
  battery: { n: 'Batería de auto', t: 'quest', d: 'Para arrancar el barco de Leo.' },
  seedcorn: { n: 'Semillas de maíz', t: 'mat', d: 'Siémbralas en un huerto (E).' }, seedcarrot: { n: 'Semillas de zanahoria', t: 'mat', d: 'Siémbralas en un huerto (E).' },
  sapling: { n: 'Brote de árbol', t: 'mat', d: 'Sale al talar árboles. Plántalo desde Fabricar (C).' },
  corn: { n: 'Maíz', t: 'food', d: '+14 hambre. Asado es mejor.', food: 14 }, carrot: { n: 'Zanahoria', t: 'food', d: '+16 hambre, +3 salud. A los caballos les encanta.', food: 16, hp: 3 },
  roastcorn: { n: 'Maíz asado', t: 'food', d: '+30 hambre, +6 salud', food: 30, hp: 6 }, soup: { n: 'Sopa de verduras', t: 'food', d: '+50 hambre, +14 salud', food: 50, hp: 14 },
  saddle: { n: 'Montura', t: 'tool', d: 'Para montar tu caballo (H).' },
  laser: { n: 'Rifle láser', t: 'weapon', d: 'Robado a un robot. Dispara rayos a distancia (clic). Usa celdas de energía. Daño 28.' },
  hammer: { n: 'Martillo de bruto', t: 'weapon', d: 'Arrancado a un robot Bruto. Lento pero devastador. Daño 75.' },
  cell: { n: 'Celdas de energía', t: 'ammo', d: 'Munición del rifle láser. La sueltan los robots y hay en los cofres robot.' }
};
const WEAP = { hand: { n: 'Manos', dmg: 8, reach: 2.1, cd: .45, chop: 0 }, axe: { n: 'Hacha', dmg: 18, reach: 2.7, cd: .55, chop: 1 }, spear: { n: 'Lanza', dmg: 32, reach: 3.7, cd: .65, chop: 0 }, machete: { n: 'Plasma', dmg: 50, reach: 3, cd: .45, chop: 2 },
  pick: { n: 'Pico', dmg: 12, reach: 2.7, cd: .5, chop: 0, mine: 1 }, ironpick: { n: 'Pico', dmg: 16, reach: 2.7, cd: .45, chop: 0, mine: 2 }, bow: { n: 'Arco', dmg: 30, reach: 2, cd: .7, chop: 0, bow: true }, sword: { n: 'Espada', dmg: 40, reach: 2.9, cd: .4, chop: 0 },
  laser: { n: 'Láser', dmg: 28, reach: 2, cd: .3, chop: 0, laser: true }, hammer: { n: 'Martillo', dmg: 75, reach: 3, cd: 1.05, chop: 0 } };
const HOT = () => ['hand', 'axe', 'spear', 'machete', inv.ironpick ? 'ironpick' : 'pick', 'bow', 'sword', 'laser', 'hammer'];
let hudDirty = true;
function give(id, n) { inv[id] = (inv[id] || 0) + n; hudDirty = true; if (n > 0 && ITEMS[id]) toast(`+${n} ${ITEMS[id].n}`, false); }

const held = new THREE.Group(); held.position.set(.38, -.33, -.55); held.scale.setScalar(.7); camera.add(held);
const views = {};
{ const skin = M(0xd9a27c);
  views.hand = new THREE.Group(); mesh(new THREE.BoxGeometry(.09, .09, .26), M(0x2f6f8f), 0, -.02, .08, views.hand); mesh(new THREE.BoxGeometry(.1, .1, .1), skin, 0, 0, -.1, views.hand);
  views.axe = new THREE.Group(); mesh(new THREE.BoxGeometry(.05, .05, .62), mTrunk, 0, 0, -.1, views.axe); mesh(new THREE.BoxGeometry(.04, .2, .16), M(0xb9c2c7), 0, .1, -.36, views.axe);
  views.spear = new THREE.Group(); mesh(new THREE.BoxGeometry(.04, .04, 1.3), mTrunk, 0, 0, -.35, views.spear); mesh(new THREE.ConeGeometry(.06, .22, 5), M(0x8c8c8c), 0, 0, -1.1, views.spear).rotation.x = -Math.PI / 2;
  views.machete = new THREE.Group(); mesh(new THREE.BoxGeometry(.05, .06, .2), M(0x2b2f36), 0, 0, 0, views.machete); mesh(new THREE.BoxGeometry(.02, .1, .6), B(0x8dff6a), 0, .02, -.4, views.machete);
  for (const [k, c] of [['pick', 0x8c8c8c], ['ironpick', 0xc9d2d8]]) { views[k] = new THREE.Group(); mesh(new THREE.BoxGeometry(.05, .05, .62), mTrunk, 0, 0, -.1, views[k]); const hd = mesh(new THREE.BoxGeometry(.5, .06, .07), M(c), 0, .02, -.38, views[k]); hd.rotation.z = 0; }
  views.bow = new THREE.Group(); { const arc = mesh(new THREE.TorusGeometry(.38, .02, 4, 14, Math.PI), mTrunk, 0, 0, -.3, views.bow); arc.rotation.z = Math.PI / 2; mesh(new THREE.BoxGeometry(.006, .76, .006), M(0xe8e0c8), -.04, 0, -.3, views.bow); }
  views.sword = new THREE.Group(); mesh(new THREE.BoxGeometry(.05, .05, .18), M(0x5a3a22), 0, 0, 0, views.sword); mesh(new THREE.BoxGeometry(.22, .04, .04), M(0x8a6a3c), 0, 0, -.1, views.sword); mesh(new THREE.BoxGeometry(.05, .015, .7), M(0xd0d8de), 0, 0, -.46, views.sword);
  views.laser = new THREE.Group(); mesh(new THREE.BoxGeometry(.08, .1, .55), M(0x2b2f36), 0, 0, -.2, views.laser); mesh(new THREE.CylinderGeometry(.03, .035, .35, 8), M(0x50565f), 0, .02, -.6, views.laser).rotation.x = Math.PI / 2; mesh(new THREE.BoxGeometry(.04, .04, .3), B(0x6fe0ff), 0, .07, -.25, views.laser); mesh(new THREE.BoxGeometry(.05, .16, .06), M(0x2b2f36), 0, -.1, -.05, views.laser);
  views.hammer = new THREE.Group(); mesh(new THREE.CylinderGeometry(.03, .03, .8, 6), M(0x2b2f36), 0, 0, -.25, views.hammer).rotation.x = Math.PI / 2; const hh = mesh(new THREE.SphereGeometry(.16, 10, 7), M(0x4e5a48), 0, 0, -.68, views.hammer); hh.scale.set(1.4, 1, 1); mesh(new THREE.BoxGeometry(.46, .05, .05), B(0xff8a20), 0, 0, -.68, views.hammer);
  views.bow.rotation.y = .2;
  for (const k in views) { views[k].visible = false; held.add(views[k]); } }
let swingT = 0, swingMax = .5;

// ---------- Robots ----------
const aliens = [];
const gAB = new THREE.BoxGeometry(.75, .95, .5), gAH = new THREE.BoxGeometry(.5, .4, .45), gAV = new THREE.BoxGeometry(.42, .1, .05), gAN = new THREE.CylinderGeometry(.02, .02, .3, 4), gAE = new THREE.SphereGeometry(.06, 5, 4), gAC = new THREE.CircleGeometry(.12, 10), gAL = new THREE.BoxGeometry(.14, .9, .14);
gAL.translate(0, -.45, 0);
// Tipos de robot: soldado, explorador (rápido), bruto (tanque) y dron volador
const gRB = new THREE.SphereGeometry(1, 12, 8), _gRT = {};
const RE = (m, x, y, z, sx, sy, sz, p) => { const e = mesh(gRB, m, x, y, z, p); e.scale.set(sx, sy, sz); return e; };
const RT = (m, rt, rb, h, x, y, z, p, rx = 0, rz = 0) => { const k = rt + '_' + rb + '_' + h, gg = _gRT[k] || (_gRT[k] = new THREE.CylinderGeometry(rt, rb, h, 10)); const c = mesh(gg, m, x, y, z, p); c.rotation.set(rx, 0, rz); return c; };
const RTYPE = {
  soldier: { n: 'Soldado', hp: 40, sp: [3.1, 4.3], dmg: 9, sc: 1, col: 0x6c737d, eye: 0xff3b30, core: 0x58c8ff },
  scout: { n: 'Explorador', hp: 22, sp: [5.2, 6], dmg: 6, sc: .82, col: 0x9aa6b0, eye: 0x40e0ff, core: 0x40e0ff },
  brute: { n: 'Bruto', hp: 115, sp: [2.2, 2.6], dmg: 17, sc: 1.32, col: 0x4e5a48, eye: 0xff8a20, core: 0xff8a20 },
  drone: { n: 'Dron', hp: 18, sp: [4.6, 5.4], dmg: 5, sc: 1, col: 0x3a4250, eye: 0xff2050, core: 0xff2050 },
};
function pickRType(o) {
  if (o.boss) return 'soldier'; if (o.type) return o.type;
  const late = reached('spear') || inCity(), r = Math.random();
  return r < .2 ? 'scout' : r < .34 ? 'drone' : late && r < .5 ? 'brute' : 'soldier';
}
function buildRobot(g, type, mat, boss) {
  const T = RTYPE[type], dk = M(0x23272e, { noTex: true }), lt = M(new THREE.Color(T.col).multiplyScalar(1.35).getHex(), { noTex: true }), eye = B(boss ? 0xffb347 : T.eye), legs = [], arms = [];
  let body = g;
  if (type === 'drone') {
    body = new THREE.Group(); body.position.y = 1.5; g.add(body);
    RE(mat, 0, 0, 0, .34, .26, .34, body); RE(dk, 0, -.16, 0, .22, .12, .22, body); RE(eye, 0, 0, .3, .1, .1, .06, body);
    const ring = mesh(new THREE.TorusGeometry(.42, .035, 6, 20), dk, 0, .02, 0, body); ring.rotation.x = Math.PI / 2;
    const rot = [];
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + .785, x = Math.cos(a) * .55, z = Math.sin(a) * .55; RT(dk, .025, .025, .3, Math.cos(a) * .4, .06, Math.sin(a) * .4, body, Math.PI / 2, 0).rotation.y = -a; RT(dk, .03, .03, .1, x, .1, z, body);
      const r = mesh(new THREE.CylinderGeometry(.2, .2, .012, 12), B(0x8a95a5, { transparent: true, opacity: .45 }), x, .16, z, body); rot.push(r); }
    for (let k = 0; k < 2; k++) { const l = new THREE.Group(); l.position.set(k ? .12 : -.12, -.2, .1); body.add(l); RT(dk, .02, .015, .28, 0, -.14, 0, l); legs.push(l); }
    for (let k = 0; k < 2; k++) { const l = new THREE.Group(); body.add(l); arms.push(l); }
    return { legs, arms, body, rot };
  }
  const W = type === 'brute' ? 1.4 : type === 'scout' ? .75 : 1, hip = type === 'brute' ? .86 : .95;
  // piernas
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(s * .17 * W, hip, 0); g.add(L); legs.push(L);
    RT(mat, .1 * W, .08 * W, .44, 0, -.22, 0, L); RE(dk, 0, -.46, .02, .09 * W, .09, .09 * W, L);
    RT(mat, .08 * W, .065 * W, .42, 0, -.68, 0, L); RE(dk, 0, -hip + .05, .06, .11 * W, .06, .18 * W, L);
  }
  RE(dk, 0, hip + .06, 0, .27 * W, .13, .18 * W, g);                                   // cadera
  const ty = hip + .5;
  RE(mat, 0, ty, 0, .34 * W, .42, .25 * W, g); RE(dk, 0, ty - .32, 0, .2 * W, .14, .16 * W, g); // torso y abdomen
  if (type !== 'scout') RE(lt, 0, ty + .08, .16 * W, .27 * W, .24, .1, g);                // pechera
  mesh(gAC, B(boss ? 0xffb347 : T.core), 0, ty - .04, .26 * W + .02, g);                   // núcleo
  RT(dk, .07, .09, .16, 0, ty + .48, 0, g);                                               // cuello
  const hy = ty + .66;
  if (type === 'scout') { RE(mat, 0, hy, 0, .17, .17, .17, g); RE(eye, 0, hy, .14, .09, .09, .05, g); RE(dk, 0, hy, .12, .12, .12, .04, g).position.z = .1; }
  else if (type === 'brute') { RE(mat, 0, hy - .08, .04, .2, .15, .19, g); RE(eye, 0, hy - .06, .2, .15, .035, .04, g); }
  else { RE(mat, 0, hy, 0, .21, .2, .21, g); RE(eye, 0, hy + .02, .16, .16, .045, .06, g); RT(dk, .015, .015, .3, .12, hy + .3, 0, g); RE(eye, .12, hy + .47, 0, .05, .05, .05, g); }
  // brazos (pivotan en el hombro)
  const sx = (type === 'brute' ? .55 : .42) * (type === 'scout' ? .8 : 1), sy = ty + .3;
  for (const s of [-1, 1]) {
    RE(type === 'brute' ? lt : mat, s * sx, sy, 0, .14 * W, .13 * W, .14 * W, g);       // hombrera
    const A = new THREE.Group(); A.position.set(s * (sx + .04), sy, 0); g.add(A); arms.push(A);
    RT(mat, .075 * W, .065 * W, .4, 0, -.2, 0, A); RE(dk, 0, -.42, 0, .07 * W, .07 * W, .07 * W, A);
    RT(mat, .065 * W, .055 * W, .38, 0, -.62, 0, A);
    if (type === 'brute') RE(dk, 0, -.88, 0, .14, .13, .14, A); else { RE(dk, 0, -.85, 0, .07, .08, .06, A); for (const f of [-1, 1]) RT(dk, .015, .01, .14, f * .04, -.95, .03, A, 0, f * .2); }
  }
  if (type === 'scout') for (const s of [-1, 1]) RT(dk, .015, .015, .45, s * .1, ty + .2, -.25, g, .5);   // antenas traseras
  return { legs, arms, body, rot: null };
}
function spawnAlien(cx, cz, dmin = 28, dmax = 44, o = {}) {
  let x, z, ok = false;
  for (let i = 0; i < 30 && !ok; i++) { const a = rand(0, 6.28), d = rand(dmin, dmax); x = cx + Math.cos(a) * d; z = cz + Math.sin(a) * d; const cv = caveAt(x, z); ok = cv ? caveInside(cv, x, z, 1) : H(x, z) > SEA + .4 && !boxHit(x, z, 1.2) && !(cityG.visible && Math.hypot(x - METRO.x, z - METRO.z) < 16) && (!fire.visible || Math.hypot(x - fire.position.x, z - fire.position.z) > 9); }
  if (!ok) return null;
  const type = pickRType(o), T = RTYPE[type], g = new THREE.Group(), mat = new THREE.MeshLambertMaterial({ color: o.boss ? 0x8a5a3a : T.col, emissive: 0x000000 });
  const { legs, arms, body, rot } = buildRobot(g, type, mat, o.boss);
  const sc = o.boss ? 2.3 : T.sc; g.scale.setScalar(sc);
  if (o.boss) { const t = label(o.name || 'Centinela', '#ffb347', 3); t.position.y = 3; g.add(t); }
  g.position.set(x, baseH(x, z), z); scene.add(g); shadeNew(g);
  const RTIP = { scout: 'Explorador: un robot pequeño y muy rápido. Ataca seguido pero aguanta poco.', brute: 'Bruto: lento, enorme y muy resistente. Golpea fuerte: mantén distancia.', drone: 'Dron: vuela bajo y da descargas eléctricas. Se rompe fácil.' };
  if (!o.boss && RTIP[type] && !flags['rt_' + type]) { flags['rt_' + type] = true; setTimeout(() => toast('Nuevo robot · ' + RTIP[type], true), 400); }
  const a = { type, dmg: T.dmg, body, rot, raid: !!o.raid, amb: !!o.amb, rise: o.rise || 0, g, mat, legs, arms, hp: o.boss ? 420 : T.hp, max: o.boss ? 420 : T.hp, cd: 0, flash: 0, dead: 0, flee: 0, sp: o.boss ? 2.8 : rand(T.sp[0], T.sp[1]), t: rand(0, 9), growl: rand(2, 8), stay: !!(o.stay || o.boss), pat: !!o.pat, boss: !!o.boss, sc, home: o.boss ? new V3(cx, 0, cz) : null };
  mergeStatic(g, [...legs, ...arms, ...(rot || [])]); aliens.push(a); return a;
}
function hitAlien(a, d, from) {
  if (a.dead) return; a.hp -= d; a.flash = .15; sfx.hit(); const p = a.g.position.clone(); p.y += 1.4 * a.sc; burst(p, 0xffd35a, 8, 3, .08);
  const k = a.g.position.clone().sub(from || P.pos).setY(0).normalize().multiplyScalar(a.boss ? .2 : 1.2); if (!P.cave || caveInside(P.cave, a.g.position.x + k.x, a.g.position.z + k.z)) a.g.position.add(k);
  if (a.hp <= 0 && !a.dead) {
    a.dead = 1.2; stats.kills++; robotDrop(a, a.g.position.clone()); burst(p, 0x9aa0a6, 14, 5, .16); burst(p, 0xff9a30, 10, 4, .12); sfx.boomS();
    if (a.raid) stats.raidK++; if (a.amb) stats.ambK++; if (a.pat) stats.patK = (stats.patK || 0) + 1; if (!from && Math.random() < .7) give('scrap', 1);
    if (a.boss && a.jam) { sfx.boom(); give('scrap', 5); toast('¡Centinela urbano destruido!'); }
    else if (a.boss) { sfx.boom(); give('armor', 1); give('stone', 4); toast('¡Centinela destruido! Su chatarra sirve de armadura'); sideDone('sentinel'); }
  }
}
function hurt(d) { if (eq.body === 'vest') d *= .6; else if (eq.body === 'armor') d *= .45; else if (eq.body === 'copperarmor') d *= .5; P.hp -= d; sfx.hurt(); vig = Math.min(1, vig + .6); shake = .25; }

// ---------- Estructuras robot que se rompen a golpes ----------
const structs = [];
function makeStruct(o) { const s = Object.assign({ dead: false, on: () => true, r: 1.5 }, o); s.hp = s.max; structs.push(s); return s; }
function hitStruct(s, dmg, w) {
  if (s.dead || !s.on()) return;
  s.hp -= dmg; sfx.hit(); const p = s.pts[(Math.random() * s.pts.length) | 0]; burst(_tmp.copy(p), s.fx || 0xffd35a, 9, 3, .09); shake = Math.max(shake, .08);
  if (s.flash) { s.flash.material.color.set(0xffffff); setTimeout(() => s.flash.material.color.set(s.flashC), 90); }
  if (s.hp <= 0) { s.dead = true; s.hp = 0; s.die(false); hudDirty = true; }
}
const structP = s => s.dead ? 'Destruida' : `${s.n} ${Math.max(0, Math.ceil(s.hp))}/${s.max}`;

// Torre antiaérea de la isla (capítulo 2)
const towerG = new THREE.Group(); towerG.position.copy(TOWER); towerG.visible = false; scene.add(towerG);
let towerTop, towerCore;
{ const d = M(0x2b2f36), m2 = M(0x50565f);
  mesh(new THREE.BoxGeometry(5, .8, 5), d, 0, .4, 0, towerG);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = mesh(new THREE.BoxGeometry(.35, 16.4, .35), m2, x * 1.05, 8.4, z * 1.05, towerG); l.rotation.set(z * .045, 0, -x * .045); }
  for (let i = 1; i < 5; i++) mesh(new THREE.BoxGeometry(2.7 - i * .28, .22, 2.7 - i * .28), d, 0, i * 3.3, 0, towerG);
  mesh(new THREE.CylinderGeometry(1.2, 1.5, 1.6, 8), d, 0, 1.6, 0, towerG);
  towerCore = mesh(new THREE.OctahedronGeometry(.9, 0), B(0xff3b30), 0, 3, 0, towerG);
  towerTop = new THREE.Group(); towerTop.position.y = 16.8; towerG.add(towerTop);
  mesh(new THREE.BoxGeometry(2.4, 1.2, 2.4), d, 0, 0, 0, towerTop);
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.18, .18, 3.4, 6), m2, s * .6, .9, 1.2, towerTop).rotation.x = 1.1;
  mesh(new THREE.SphereGeometry(.3, 6, 4), B(0xff3b30), 0, .8, 0, towerTop);
  const lab = label('Torre antiaérea', '#ff8a7a', 3.4); lab.position.y = 20; towerG.add(lab); }
const towerBeam = mesh(gLaser, B(0xff3b30), 0, -99, 0, scene); towerBeam.visible = false; towerBeam.scale.x = towerBeam.scale.y = 2;
const towerCol = addCol(TOWER.x, TOWER.z, 2.7); towerCol.on = false;
let towerFall = -1, towerShot = 0;
const towerS = makeStruct({ n: 'Núcleo de la torre', max: 320, pts: [TOWER.clone().setY(TOWER.y + 3), TOWER.clone().setY(TOWER.y + 1.6)], r: 1.7, flash: towerCore, flashC: 0xff3b30, on: () => towerG.visible,
  die: silent => { towerCore.visible = false; towerBeam.visible = false; flags.towerDown = true; towerFall = silent ? 3 : 0; if (silent) { towerG.rotation.z = 1.45; towerCol.on = false; return; }
    sfx.boom(); shake = 1; burst(_a.copy(TOWER).setY(TOWER.y + 3), 0xff9a30, 40, 8, .3); for (let i = 0; i < 16; i++) puff(_a.copy(TOWER).setY(TOWER.y + rand(1, 14)), 0x333333, rand(.8, 1.6), new V3(rand(-1, 1), rand(1, 3), rand(-1, 1)), 4, 3, 0, .6); toast('¡La torre antiaérea se derrumba!'); } });

// ---------- Puerto Alba: la ciudad en ruinas (capítulo 3) ----------
let cseed = 12345; const sr = (a = 0, b = 1) => { cseed = (cseed * 16807) % 2147483647; return a + (cseed / 2147483647) * (b - a); };
const CL = (dx, dz, y = 1) => new V3(CITY.x + dx, y, CITY.z + dz);
const cityG = new THREE.Group(); cityG.visible = false; scene.add(cityG);
const boxes = [];
function addBox(x, z, hw, hd) { const b = { x, z, hw, hd, on: true }; boxes.push(b); return b; }
function boxHit(x, z, m = 0) { for (const b of boxes) if (b.on && Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m) return b; return null; }
const inCity = () => cityG.visible && !P.cave;
const CRX = [-60, 0, 60], CRZ = [-60, 0, 52];
function cityCell(dx, dz) {
  if (dz >= CITY.sea) return Math.abs(dx) < 5 && dz < 128 ? 'pier' : 'sea';
  if (Math.abs(dx) > CITY.hw || dz < -CITY.hw) return 'out';
  if (dz > 58) return 'port';
  for (const r of CRX) if (Math.abs(dx - r) < 6) return 'road';
  for (const r of CRZ) if (Math.abs(dz - r) < 6) return 'road';
  if (dx > 6 && dx < 54 && dz > -54 && dz < -6) return 'plaza';
  return 'walk';
}
const PHARM = CL(-30, -24), SUPER = CL(-88, 26), METRO = CL(30, 24), GAS = CL(-80, 76), DOCK = CL(0, 90), BOAT = CL(13, 116, SEA + .2), JAM = CL(34, -34), POLICE = CL(30, -84), MIA = CL(86, -19), CRASH = CL(-30, 2), CATP = CL(-63, -84);
// Suelo: asfalto, veredas, plaza y muelle
{
  const S = 280, N = 140, g0 = new THREE.PlaneGeometry(S, S, N, N); g0.rotateX(-Math.PI / 2); g0.translate(CITY.x, 0, CITY.z);
  const p0 = g0.attributes.position; for (let i = 0; i < p0.count; i++) p0.setY(i, H(p0.getX(i), p0.getZ(i)));
  const g = g0.toNonIndexed(), p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const dx = x - CITY.x, dz = z - CITY.z, cell = cityCell(dx, dz), n = Math.sin(x * .7) * Math.cos(z * .6) + Math.sin(x * .13 + z * .21);
    if (y < .5) c.set(0x45484a);
    else if (cell === 'road') { c.set(n > 1.2 ? 0x4a4a48 : 0x38393b); if ((CRX.some(r => Math.abs(dx - r) < 1) && ((dz % 8) + 8) % 8 < 4) || (CRZ.some(r => Math.abs(dz - r) < 1) && ((dx % 8) + 8) % 8 < 4)) c.set(0xb8b088); }
    else if (cell === 'walk') c.set(n > .9 ? 0x8a8780 : 0x7a7872);
    else if (cell === 'plaza') c.set(n > .5 ? 0x5e6248 : n < -.8 ? 0x55553e : 0x6e6c5c);
    else if (cell === 'port') c.set(n > 1 ? 0x6e6a62 : 0x77746d);
    else if (cell === 'pier') c.set(0x6b5a44);
    else c.set(0x5e5a54);
    if (n < -1.55) c.multiplyScalar(.5);
    const j = 1 + (Math.random() - .5) * .06;
    for (let k = 0; k < 3; k++) { col[(i + k) * 3] = c.r * j; col[(i + k) * 3 + 1] = c.g * j; col[(i + k) * 3 + 2] = c.b * j; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); g0.dispose();
  const cm = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: GFX.asph })); cm.userData.flat = true; cityG.add(cm);
}
// Edificios con ventanas
function winTex(wall) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
  x.fillStyle = '#' + wall.toString(16).padStart(6, '0'); x.fillRect(0, 0, 128, 128);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
    const br = sr(); x.fillStyle = br < .35 ? '#0c0d10' : br < .8 ? '#26303a' : br < .95 ? '#46566a' : '#8a7a40'; x.fillRect(k * 32 + 7, r * 32 + 8, 18, 17);
    if (br < .35) { x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(k * 32 + 4, r * 32 + 1, 24, 7); }
  }
  for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(30,25,20,.18)'; x.fillRect(sr(0, 128), 0, sr(2, 6), 128); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const mBld = [0x8c8a84, 0x9c8c7a, 0x707882, 0xa79c8a, 0x7d6f63].map(c => new THREE.MeshLambertMaterial({ map: winTex(c) }));
const mConc = M(0x7a7770), mRub = M(0x6f6a63), mRub2 = M(0x8a847a), mSoot = M(0x262422), mRust = M(0x7a4a2e), mMetal = M(0x5a5e62);
const gRubC = new THREE.DodecahedronGeometry(1, 0);
function bUV(geo, w, h, d) { const uv = geo.attributes.uv; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f === 2 || f === 3) uv.setXY(i, 0, 0); else uv.setXY(i, uv.getX(i) * (f < 2 ? d : w) / 14, uv.getY(i) * h / 12.8); } }
function rubble(x, z, s) {
  for (let i = 0; i < 5; i++) { const r = mesh(gRubC, i % 2 ? mRub : mRub2, x + sr(-s, s) * .6, 1 + s * .2, z + sr(-s, s) * .6, cityG); r.scale.set(s * sr(.4, .8), s * sr(.25, .55), s * sr(.4, .8)); r.rotation.set(sr(0, 3), sr(0, 3), 0); }
  if (s < 1) addStep(x, z, s, 1 + s * .45); else addCol(x, z, s * .85);
}
function bldg(x, z, w, d, h, o = {}) {
  const geo = new THREE.BoxGeometry(w, h, d); bUV(geo, w, h, d);
  const m = mesh(geo, mBld[o.m !== undefined ? o.m : (sr(0, mBld.length) | 0)], x, 1 + h / 2, z, cityG);
  if (o.broken) {
    for (let i = 0; i < 4; i++) { const cw = sr(w * .2, w * .5), ch = sr(1, 4), cd = sr(d * .2, d * .5), c = mesh(new THREE.BoxGeometry(cw, ch, cd), m.material, x + sr(-w, w) * .3, 1 + h + ch / 2 - .4, z + sr(-d, d) * .3, cityG); c.rotation.set(sr(-.3, .3), sr(-.3, .3), sr(-.3, .3)); }
    for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(.12, sr(1.5, 3), .12), mRust, x + sr(-w, w) * .4, 1 + h + 1, z + sr(-d, d) * .4, cityG).rotation.z = sr(-.5, .5);
    const s = mesh(new THREE.BoxGeometry(w * sr(.3, .7), sr(3, 7), .1), mSoot, x + sr(-w, w) * .15, 1 + h * sr(.45, .8), z + d / 2 + .06, cityG); s.material = mSoot;
  }
  if (o.rubble !== false && sr() < .7) rubble(x + sr(-w, w) * .3, z + (sr() < .5 ? -1 : 1) * (d / 2 + 1.1), sr(.6, 1.3));
  addBox(x, z, w / 2, d / 2); return m;
}
function ruin(x, z, w, d, h) {
  const m = mBld[sr(0, mBld.length) | 0];
  for (const [ox, oz, ww, dd] of [[0, -d / 2, w, .6], [-w / 2, 0, .6, d], [w / 2, -d / 4, .6, d / 2]]) { const hh = sr(h * .3, h), geo = new THREE.BoxGeometry(ww, hh, dd); bUV(geo, ww, hh, dd); mesh(geo, m, x + ox, 1 + hh / 2, z + oz, cityG); addBox(x + ox, z + oz, ww / 2, dd / 2); }
  const slab = mesh(new THREE.BoxGeometry(w * .8, .5, d * .6), mConc, x + w * .1, 1 + h * .2, z + d * .1, cityG); slab.rotation.set(sr(-.4, .4), 0, sr(.3, .55));
  const mound = mesh(gRubC, mRub, x, 1, z + d * .05, cityG); mound.scale.set(w * .45, h * .22, d * .42); mound.rotation.y = sr(0, 3);
  for (let i = 0; i < 6; i++) { const r = mesh(gRubC, i % 2 ? mRub2 : mConc, x + sr(-w, w) * .4, 1 + sr(.5, h * .2), z + sr(-d, d) * .4, cityG); r.scale.setScalar(sr(.6, 1.6)); r.rotation.set(sr(0, 3), sr(0, 3), 0); }
  addBox(x, z + d * .05, w * .38, d * .36);
}
function fillBlock(x0, x1, z0, z1) {
  const nx = x1 - x0 > 30 ? 2 : 1, nz = z1 - z0 > 30 ? 2 : 1, lw = (x1 - x0 - 6) / nx, ld = (z1 - z0 - 6) / nz;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const cx = x0 + 3 + lw * (i + .5), cz = z0 + 3 + ld * (k + .5), w = lw * sr(.7, .9), d = ld * sr(.7, .9), r = sr();
    if (r < .55) bldg(CITY.x + cx, CITY.z + cz, w, d, sr(8, 30), { broken: sr() < .6 });
    else if (r < .85) ruin(CITY.x + cx, CITY.z + cz, w, d, sr(6, 16));
    else { rubble(CITY.x + cx, CITY.z + cz, sr(1.4, 2.4)); rubble(CITY.x + cx + sr(-4, 4), CITY.z + cz + sr(-4, 4), sr(.6, 1)); }
  }
}
// Tiendas con el frente abierto (la abertura mira a +z antes de rotar)
function shop(x, z, w, d, h, rot, sign, signC) {
  const g = new THREE.Group(); g.position.set(x, 1, z); g.rotation.y = rot; cityG.add(g);
  const mw = mBld[3], t = .4, c = Math.cos(rot), s = Math.sin(rot), sw = Math.abs(s) > .5;
  const wall = (lx, lz, ww, dd, hh) => { const geo = new THREE.BoxGeometry(ww, hh, dd); bUV(geo, ww, hh, dd); mesh(geo, mw, lx, hh / 2, lz, g); addBox(x + lx * c + lz * s, z - lx * s + lz * c, (sw ? dd : ww) / 2, (sw ? ww : dd) / 2); };
  wall(0, -d / 2, w, t, h); wall(-w / 2, 0, t, d, h); wall(w / 2, 0, t, d, h); wall(-w / 2 + 1.6, d / 2, 3.2, t, h); wall(w / 2 - 1.6, d / 2, 3.2, t, h);
  mesh(new THREE.BoxGeometry(w - 6.4, h - 3.4, t), mw, 0, 3.4 + (h - 3.4) / 2, d / 2, g);
  mesh(new THREE.BoxGeometry(w + .4, .35, d + .4), mConc, 0, h, 0, g); mesh(new THREE.BoxGeometry(w - .8, .04, d - .8), M(0x5c5852), 0, .03, 0, g);
  for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(w * .5, 1.8, .5), M(0x6a5a4a), sr(-w, w) * .15, .9, -d / 2 + 1.2 + i * 2.6, g).rotation.y = sr(-.2, .2);
  for (let i = 0; i < 8; i++) mesh(new THREE.BoxGeometry(sr(.2, .5), .02, sr(.2, .5)), M(0x9ab0b8), sr(-w, w) * .3, .06, d / 2 + sr(-1, 1.5), g).rotation.y = sr(0, 3);
  if (sign) { const tx = label(sign, signC, w * .55); tx.position.set(0, h + 1.1, d / 2); g.add(tx); }
  return g;
}
shop(PHARM.x, PHARM.z, 14, 10, 5, 0, 'Farmacia', '#7fe08a');
mesh(new THREE.BoxGeometry(.5, 1.6, .2), B(0x3ad06a), PHARM.x - 4.5, 5.4, PHARM.z + 5.4, cityG); mesh(new THREE.BoxGeometry(1.6, .5, .2), B(0x3ad06a), PHARM.x - 4.5, 5.4, PHARM.z + 5.4, cityG);
shop(SUPER.x, SUPER.z, 22, 16, 6, Math.PI / 2, 'Supermercado', '#ffd060');
shop(POLICE.x, POLICE.z, 20, 12, 7, 0, 'Comisaría', '#8fc3ff');
// Bloques de la ciudad
fillBlock(-104, -66, -104, -66); fillBlock(-54, -6, -104, -66); fillBlock(66, 104, -104, -66); fillBlock(-104, -66, -54, -6);
fillBlock(-54, -6, 6, 46); fillBlock(66, 104, 6, 46);
bldg(CITY.x + 14, CITY.z - 90, 10, 20, 12, { broken: true }); ruin(CITY.x + 47, CITY.z - 88, 12, 22, 10);
bldg(CITY.x - 46, CITY.z - 30, 12, 40, 16, { broken: true }); ruin(CITY.x - 14, CITY.z - 32, 12, 34, 12);
bldg(CITY.x - 98, CITY.z + 40, 8, 10, 9); ruin(CITY.x - 74, CITY.z + 40, 10, 8, 5);
ruin(CITY.x + 86, CITY.z - 36, 30, 24, 20); bldg(CITY.x + 72, CITY.z - 28, 6, 30, 14, { broken: true, rubble: false });
// Bolsillo de escombros donde quedó atrapada Mía
addBox(MIA.x - 5, MIA.z, .5, 3.2); addBox(MIA.x + 5, MIA.z, .5, 3.2);
mesh(new THREE.BoxGeometry(1, 4, 6.4), mBld[0], MIA.x - 5, 3, MIA.z, cityG); mesh(new THREE.BoxGeometry(1, 3, 6.4), mBld[0], MIA.x + 5, 2.5, MIA.z, cityG);
const miaRub = new THREE.Group(); cityG.add(miaRub);
for (let i = 0; i < 9; i++) { const r = mesh(gRubC, i % 2 ? mRub : mRub2, MIA.x + sr(-4, 4), 1 + sr(.3, 2), MIA.z + 4 + sr(-.6, .6), miaRub); r.scale.set(sr(.8, 1.6), sr(.6, 1.2), sr(.6, 1)); r.rotation.set(sr(0, 3), sr(0, 3), 0); }
const miaBox = addBox(MIA.x, MIA.z + 4, 4.6, 1);
const miaS = makeStruct({ n: 'Escombros', max: 70, pts: [MIA.clone().setY(1.6).setZ(MIA.z + 4), MIA.clone().setY(2.6).setZ(MIA.z + 4).setX(MIA.x - 2), MIA.clone().setY(2).setZ(MIA.z + 4).setX(MIA.x + 2)], r: 1.6, fx: 0x8a847a, on: () => cityG.visible && reached('c3mia'),
  die: silent => { miaRub.visible = false; miaBox.on = false; if (!silent) { sfx.boomS(); for (let i = 0; i < 14; i++) puff(_a.set(MIA.x + rand(-4, 4), 1.5, MIA.z + 4), 0x8a847a, rand(.5, 1), new V3(rand(-1, 1), rand(0, 2), rand(-1, 1)), 2, 2, 0, .6); toast('¡Apartaste los escombros!'); } } });
// Plaza central con fuente, bancos y árboles muertos
{ mesh(new THREE.CylinderGeometry(4, 4.4, .8, 16), mConc, CITY.x + 16, 1.4, CITY.z - 16, cityG); mesh(new THREE.CylinderGeometry(3.5, 3.5, .1, 16), M(0x3a4a48), CITY.x + 16, 1.8, CITY.z - 16, cityG); addCol(CITY.x + 16, CITY.z - 16, 4.3);
  const st = mesh(new THREE.BoxGeometry(.8, 3, .8), M(0x6a7a6a), CITY.x + 19, 1.6, CITY.z - 14, cityG); st.rotation.z = 1.4;
  for (let i = 0; i < 7; i++) { const x = CITY.x + sr(10, 50), z = CITY.z + sr(-50, -10); if (Math.hypot(x - JAM.x, z - JAM.z) < 8 || Math.hypot(x - CITY.x - 16, z - CITY.z + 16) < 6) continue; const t = mesh(new THREE.CylinderGeometry(.15, .25, 4, 5), mDead, x, 3, z, cityG); t.rotation.z = sr(-.2, .2); for (let k = 0; k < 3; k++) { const b = mesh(new THREE.CylinderGeometry(.05, .09, 1.8, 4), mDead, x, 4 + k * .4, z, cityG); b.rotation.set(sr(-1, 1), 0, sr(-1.1, 1.1)); } addCol(x, z, .3); }
  for (let i = 0; i < 4; i++) { const b = new THREE.Group(); b.position.set(CITY.x + 10 + i * 10, 1, CITY.z - 8); cityG.add(b); mesh(new THREE.BoxGeometry(2, .1, .6), M(0x6a4a2e), 0, .5, 0, b); mesh(new THREE.BoxGeometry(2, .5, .1), M(0x6a4a2e), 0, .8, -.3, b); addStep(b.position.x, b.position.z, .8, 1.55); } }
// Refugio en la estación de metro: barricada, carpas y fogata
const campFire = new THREE.Group(); campFire.position.copy(METRO); cityG.add(campFire);
const campFlames = buildFireModel(campFire); addCol(METRO.x, METRO.z, .8);
{ for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + .55 + i / 34 * (Math.PI * 2 - 1.1), x = METRO.x + Math.cos(a) * 13, z = METRO.z + Math.sin(a) * 13; const b = mesh(new THREE.BoxGeometry(1.4, .9, .7), M(i % 2 ? 0x8a7a5a : 0x7a6a4a), x, 1.45, z, cityG); b.rotation.y = -a; mesh(new THREE.BoxGeometry(1.3, .5, .65), M(0x9a8a6a), x, 2.1, z, cityG).rotation.y = -a + .2; addCol(x, z, .75); }
  for (const [dx, dz, c] of [[-6, 6, 0x3a6a8a], [6, 6, 0x8a5a3a], [-7, -3, 0x5a7a4a]]) { const t = mesh(new THREE.ConeGeometry(1.8, 2.2, 4), M(c), METRO.x + dx, 2.1, METRO.z + dz, cityG); t.rotation.y = Math.PI / 4; addCol(METRO.x + dx, METRO.z + dz, 1.5); }
  const ent = new THREE.Group(); ent.position.set(METRO.x + 4, 1, METRO.z + 16); cityG.add(ent);
  mesh(new THREE.BoxGeometry(7, 3, 5), mConc, 0, 1.5, 0, ent); mesh(new THREE.BoxGeometry(4, 2.4, .1), M(0x0a0a0c), 0, 1.2, -2.52, ent);
  mesh(new THREE.CylinderGeometry(.08, .08, 4, 5), mMetal, -3.2, 2, -2.6, ent); const ms = label('M  Metro', '#ffd060', 2.6); ms.position.set(-3.2, 4.4, -2.6); ent.add(ms);
  addBox(METRO.x + 4, METRO.z + 16, 3.5, 2.5);
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(.6, .4, .4), M([0xb8925a, 0x5a6a4a][i % 2]), METRO.x - 3 + i * .7, 1.2, METRO.z + 9, cityG); }
const cityLights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xff7a30, 0, 30, 1.4); scene.add(l); return l; });
const cityFires = [CL(80, -42, 3), CL(-46, -82, 2), CL(72, 80, 2)];
const cityFlames = [];
cityFires.forEach(p => { const g = new THREE.Group(); g.position.copy(p); cityG.add(g); for (let i = 0; i < 4; i++) cityFlames.push(mesh(new THREE.ConeGeometry(sr(.5, .9), sr(1.4, 2.4), 6), B(i % 2 ? 0xffb347 : 0xff5a1f), sr(-1, 1), .8, sr(-1, 1), g)); });
// Gasolinera, depósitos y contenedores del puerto
{ const g = new THREE.Group(); g.position.copy(GAS); cityG.add(g);
  for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) { mesh(new THREE.BoxGeometry(.4, 5, .4), mConc, x, 2.5, z, g); addCol(GAS.x + x, GAS.z + z, .3); }
  const roof = mesh(new THREE.BoxGeometry(15, .5, 11), M(0xe8e4dc), 0, 5.2, 0, g); roof.rotation.z = .08; mesh(new THREE.BoxGeometry(15.2, .4, 11.2), M(0xc0392b), 0, 4.8, 0, g).rotation.z = .08;
  for (const x of [-2.5, 2.5]) { mesh(new THREE.BoxGeometry(.9, 1.6, .6), M(0xc0392b), x, .8, 0, g); mesh(new THREE.BoxGeometry(.7, .4, .62), M(0x222222), x, 1.3, 0, g); addCol(GAS.x + x, GAS.z, .6); }
  const lb = label('Gasolinera', '#ff8a7a', 4); lb.position.set(0, 7, 0); g.add(lb);
  bldg(GAS.x, GAS.z + 13, 10, 5, 4, { m: 3, rubble: false }); }
bldg(CITY.x + 64, CITY.z + 78, 26, 16, 9, { m: 2, broken: true }); ruin(CITY.x + 94, CITY.z + 78, 14, 14, 8);
for (let i = 0; i < 9; i++) { const x = CITY.x + 22 + (i % 3) * 7, z = CITY.z + 70 + ((i / 3) | 0) * 4.6, h = (i % 2) ? 2.6 : 5.2; mesh(new THREE.BoxGeometry(6, h, 2.5), M([0x2a6a8a, 0xb8432a, 0x3a7a4a, 0xc8a040][i % 4]), x, 1 + h / 2, z, cityG); addBox(x, z, 3, 1.25); }
// Muelle, barco y bordes
{ mesh(new THREE.BoxGeometry(10, .5, 32), M(0x6b5a44), DOCK.x, .76, CITY.z + 112, cityG);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.2, .2, 14, 5), M(0x4a3a2a), DOCK.x + s * 4.8, -5.5, CITY.z + 98 + i * 4.2, cityG);
  for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(.25, .3, .7, 6), mMetal, DOCK.x + (i % 2 ? 4.4 : -4.4), 1.35, CITY.z + 100 + i * 5, cityG); }
const boat = new THREE.Group(); boat.position.copy(BOAT); cityG.add(boat);
{ const hull = M(0xe8e4dc), red = M(0xc0392b);
  mesh(new THREE.BoxGeometry(5, 2.4, 13), hull, 0, 0, 0, boat); const bow = mesh(new THREE.CylinderGeometry(0, 2.5, 4, 4, 1), hull, 0, 0, 8.4, boat); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, .48);
  mesh(new THREE.BoxGeometry(5.1, .5, 13.1), red, 0, -.9, 0, boat); mesh(new THREE.BoxGeometry(4.6, .2, 12.4), M(0x8a6a4a), 0, 1.25, 0, boat);
  mesh(new THREE.BoxGeometry(3.4, 2.2, 4), hull, 0, 2.4, -2, boat); mesh(new THREE.BoxGeometry(3.5, .7, 4.1), M(0x2a3a4a), 0, 2.9, -2, boat);
  mesh(new THREE.CylinderGeometry(.1, .1, 6, 5), mMetal, 0, 5, -2.5, boat); const nm = label('Gaviota', '#ffffff', 3); nm.position.set(0, 7.6, 0); boat.add(nm); }
for (const [x0, x1, z0, z1, alongX] of [[-130, 130, -130, -106, true], [-130, -106, -106, 96, false], [106, 130, -106, 96, false]]) {
  for (let s = alongX ? x0 : z0; s < (alongX ? x1 : z1); s += sr(10, 16)) { const w = sr(9, 15), d = sr(9, 15), h = sr(18, 46), x = alongX ? s : sr(x0 + 5, x1 - 5), z = alongX ? sr(z0 + 5, z1 - 5) : s; const geo = new THREE.BoxGeometry(w, h, d); bUV(geo, w, h, d); mesh(geo, mBld[sr(0, 5) | 0], CITY.x + x, 1 + h / 2, CITY.z + z, cityG); }
}
const mWall = B(0xff3b30, { transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
for (const [dx, dz, rot] of [[-60, -100, 0], [0, -100, 0], [60, -100, 0], [-100, -60, 1], [-100, 0, 1], [-100, 52, 1], [100, -60, 1], [100, 0, 1], [100, 52, 1], [-100, 77, 1], [100, 77, 1]]) {
  const x = CITY.x + dx, z = CITY.z + dz; rubble(x + (rot ? 0 : sr(-3, 3)), z + (rot ? sr(-3, 3) : 0), 2.4);
  const f = mesh(new THREE.PlaneGeometry(14, 6), mWall, x + (rot ? (dx > 0 ? 2 : -2) : 0), 4, z + (rot ? 0 : -2), cityG); f.rotation.y = rot ? Math.PI / 2 : 0;
}
// Autos abandonados, colectivo quemado, faroles y cráteres
const cars = [];
const gCarS = new THREE.BoxGeometry(1.74, .44, 3.0), gCarB = new THREE.SphereGeometry(1, 12, 8), gCarW = new THREE.CylinderGeometry(.36, .36, .26, 12), gCarH = new THREE.CylinderGeometry(.17, .17, .04, 10);
function car(x, z, rot, o = {}) {
  const g = new THREE.Group(); g.position.set(x, 1, z); g.rotation.y = rot; cityG.add(g);
  const mb = o.burnt ? mSoot : M(o.c || [0x8a2a24, 0x2a4a7a, 0xc8c2b8, 0x3a5a3a, 0xd8b03a][sr(0, 5) | 0], { noTex: true });
  const E = (m, x, y, z, sx, sy, sz, p = g) => { const e = mesh(gCarB, m, x, y, z, p); e.scale.set(sx, sy, sz); return e; }, glass = o.burnt ? mSoot : M(0x1e2834, { noTex: true }), dk = M(0x161616, { noTex: true });
  E(mb, 0, .66, 0, .9, .3, 2.08); mesh(gCarS, mb, 0, .64, 0, g); E(mb, 0, .5, 0, .9, .2, 1.98);   // carrocería: laterales rectos y puntas redondeadas
  E(glass, 0, .98, -.3, .78, .38, 1.25); E(mb, 0, 1.2, -.36, .72, .16, 1.0);              // cabina con vidrios y techo
  E(dk, 0, .5, 2.0, .8, .13, .14); E(dk, 0, .5, -2.0, .8, .13, .14);                          // paragolpes
  for (const [wx, wz] of [[-.82, 1.3], [.82, 1.3], [-.82, -1.3], [.82, -1.3]]) { mesh(gCarW, dk, wx, .36, wz, g).rotation.z = Math.PI / 2; mesh(gCarH, M(0x9a9ea2, { noTex: true }), wx * 1.17, .36, wz, g).rotation.z = Math.PI / 2; }
  const hood = new THREE.Group(); hood.position.set(0, .98, .95); g.add(hood); E(mb, 0, 0, .5, .78, .05, .62, hood);
  const mark = mesh(new THREE.OctahedronGeometry(.25, 0), B(0xffd060), 0, 2.4, 1.4, g); mark.visible = false;
  const along = Math.abs(Math.sin(rot)) > .7, box = addBox(x, z, along ? 2.05 : .95, along ? .95 : 2.05);
  const c = { g, hood, mark, box, burnt: !!o.burnt, bat: !!o.bat, taken: false, pos: new V3(x + Math.sin(rot) * 2.7, 1.5, z + Math.cos(rot) * 2.7) }; cars.push(c);
  mergeStatic(g, [mark]);
  if (c.bat) ints.push({ pos: c.pos, r: 2.6, on: () => at('c3bat') && !c.taken, label: () => 'Sacar la batería', act: () => { c.taken = true; c.hood.rotation.x = 0; c.mark.visible = false; give('battery', 1); sfx.pick(); noise(.2, .2, 3000); } });
  return c;
}
for (const [dx, dz, r] of [[-57, 30, 0], [3, -40, Math.PI], [57, 20, 0], [-20, 3, Math.PI / 2], [40, 55, -Math.PI / 2], [-40, -57, Math.PI / 2]]) car(CITY.x + dx, CITY.z + dz, r, { bat: true });
for (let i = 0; i < 26; i++) {
  const onX = sr() < .5, r = (onX ? CRX : CRZ)[sr(0, 3) | 0], s = sr(-96, onX ? 50 : 96), lane = (sr() < .5 ? -3 : 3) + sr(-.5, .5);
  const dx = onX ? r + lane : s, dz = onX ? s : r + lane;
  if (CRX.some(q => Math.abs(dx - q) < 7) && CRZ.some(q => Math.abs(dz - q) < 7)) continue;
  if (Math.hypot(dx + 30, dz - 2) < 9 || Math.hypot(dx - 30, dz - 10) < 9 || boxHit(CITY.x + dx, CITY.z + dz, 2.2)) continue;
  car(CITY.x + dx, CITY.z + dz, (onX ? 0 : Math.PI / 2) + (sr() < .5 ? Math.PI : 0) + sr(-.25, .25), { burnt: sr() < .45 });
}
{ const g = new THREE.Group(); g.position.set(CITY.x + 78, 1, CITY.z + 3); g.rotation.y = Math.PI / 2 + .1; cityG.add(g);
  mesh(new THREE.BoxGeometry(2.6, 3, 11), mSoot, 0, 1.9, 0, g); mesh(new THREE.BoxGeometry(2.62, .9, 10.6), M(0x0a0a0a), 0, 2.4, 0, g); addBox(CITY.x + 78, CITY.z + 3, 5.6, 1.4); }
for (const r of CRX) for (let dz = -90; dz < 56; dz += 22) { const x = CITY.x + r + 6.5, z = CITY.z + dz; if (boxHit(x, z, .3)) continue; const p = mesh(new THREE.CylinderGeometry(.08, .1, 6, 5), mMetal, x, 4, z, cityG); if (sr() < .35) p.rotation.z = sr(-.6, .6); else mesh(new THREE.BoxGeometry(1.2, .15, .3), mMetal, x - .5, 6.9, z, cityG); addCol(x, z, .2); }
for (let i = 0; i < 7; i++) { const x = CITY.x + sr(-90, 90), z = CITY.z + sr(-90, 45); if (boxHit(x, z, 3)) continue; const c = mesh(new THREE.CircleGeometry(sr(2, 3.4), 10), M(0x1a1918), x, 1.04, z, cityG); c.rotation.x = -Math.PI / 2; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; mesh(gRubC, mRub, x + Math.cos(a) * 3, 1.1, z + Math.sin(a) * 3, cityG).scale.set(.6, .3, .6); } }
// Robots destruidos tirados en la calle
for (let i = 0; i < 6; i++) { const x = CITY.x + sr(-80, 80), z = CITY.z + sr(-80, 50); if (boxHit(x, z, 2)) continue; const g = new THREE.Group(); g.position.set(x, 1.2, z); g.rotation.set(1.5, sr(0, 6), 0); cityG.add(g); mesh(gAB, mMetal, 0, 0, 0, g); mesh(gAH, mMetal, 0, .8, 0, g); mesh(gAL, mMetal, .3, -.4, 0, g).rotation.z = .6; addStep(x, z, .7, 1.6); }
// Antena robot de la plaza (bloquea motores y radios)
const jamG = new THREE.Group(); jamG.position.copy(JAM); cityG.add(jamG);
let jamCore, jamRings = [];
{ const d = M(0x2b2f36), m2 = M(0x50565f);
  mesh(new THREE.BoxGeometry(5, 1, 5), d, 0, .5, 0, jamG); mesh(new THREE.CylinderGeometry(1.3, 1.7, 2, 8), d, 0, 2, 0, jamG);
  jamCore = mesh(new THREE.OctahedronGeometry(1, 0), B(0xff3b30), 0, 3.6, 0, jamG);
  mesh(new THREE.CylinderGeometry(.25, .6, 22, 6), m2, 0, 14, 0, jamG);
  for (let i = 0; i < 3; i++) { const r = mesh(new THREE.TorusGeometry(2.2 - i * .4, .12, 5, 24), B(0xff4a3a), 0, 9 + i * 5, 0, jamG); r.rotation.x = Math.PI / 2; jamRings.push(r); }
  const dish = mesh(new THREE.SphereGeometry(2, 12, 6, 0, Math.PI * 2, 0, 1), d, 0, 25, 0, jamG); dish.rotation.x = Math.PI;
  mesh(new THREE.SphereGeometry(.4, 8, 6), B(0xff3b30), 0, 26, 0, jamG);
  const lab = label('Antena robot', '#ff8a7a', 3.4); lab.position.y = 28.5; jamG.add(lab); }
const jamCol = addCol(JAM.x, JAM.z, 2.7);
let jamFall = -1;
const jammer = makeStruct({ n: 'Núcleo de la antena', max: 420, pts: [JAM.clone().setY(4.6), JAM.clone().setY(3)], r: 1.8, flash: jamCore, flashC: 0xff3b30, on: () => cityG.visible,
  die: silent => { jamCore.visible = false; jamRings.forEach(r => r.visible = false); jamFall = silent ? 3 : 0; if (silent) { jamG.rotation.x = 1.45; return; }
    sfx.boom(); shake = 1.2; burst(_a.copy(JAM).setY(5), 0xff9a30, 50, 9, .3); for (let i = 0; i < 18; i++) puff(_a.copy(JAM).setY(rand(2, 20)), 0x333333, rand(.8, 1.8), new V3(rand(-1, 1), rand(1, 3), rand(-1, 1)), 4, 3, 0, .6); toast('¡La antena robot se derrumba!'); } });
// Drones vigilando la ciudad
const cityDrones = [0, 1].map(i => { const s = makeSaucer(); s.scale.setScalar(.6); s.visible = true; cityG.add(s); return { s, ph: i * 3, r: 50 + i * 25 }; });
// Gata de la abuela Rosa
const cat = new THREE.Group(); cat.position.copy(CATP); cityG.add(cat);
{ const m = M(0xd8823a); mesh(new THREE.BoxGeometry(.25, .25, .5), m, 0, .3, 0, cat); mesh(new THREE.BoxGeometry(.22, .2, .2), m, 0, .45, .3, cat); for (const s of [-1, 1]) { mesh(new THREE.ConeGeometry(.05, .1, 4), m, s * .07, .6, .3, cat); mesh(new THREE.SphereGeometry(.025, 5, 4), B(0x9aff6a), s * .05, .48, .41, cat); }
  for (const [x, z] of [[-.08, .15], [.08, .15], [-.08, -.15], [.08, -.15]]) mesh(new THREE.BoxGeometry(.06, .2, .06), m, x, .1, z, cat); mesh(new THREE.BoxGeometry(.05, .05, .4), m, 0, .45, -.38, cat).rotation.x = -.8;
  const t = label('Michi', '#ffd7b8', 1.6); t.position.y = 1.1; cat.add(t); }
// Gente de la ciudad: quedan pocos
const vega = makeNPC('Capitana Vega', 0x55603a, 0x3a3f2a, 0x2a1a10, { g: 'f', skin: 0xc68f68, pony: true, sleeves: true });
const ruiz = makeNPC('Sargento Ruiz', 0x2a3a5a, 0x1e2634, 0x1a1a1a, { g: 'm', skin: 0xb07a54, stubble: 0x4a3a30, sleeves: true });
const rosa = makeNPC('Abuela Rosa', 0x8a5a7a, 0x3a3440, 0xe8e6e0, { g: 'f', skin: 0xe2b08e, sleeves: true, eye: 0x5a6a7a });
const leo = makeNPC('Leo', 0x3a5a7a, 0x2a3a4a, 0x6a4a2a, { g: 'm', skin: 0xd9a27c, beard: true });
const mia = makeNPC('Mía', 0xd86a8a, 0x3a3a5a, 0x3a2416, { g: 'f', skin: 0xe8b996, sc: .75 });
const CITY_NPCS = [vega, ruiz, rosa, leo, mia];
CITY_NPCS.forEach(n => { n.visible = false; npcs.push(n); npcCol.push(addCol(0, 0, .45)); });
const heliCol = addCol(CRASH.x, CRASH.z, 2.6); heliCol.on = false;
ints.push({ pos: METRO.clone().setY(2).setX(METRO.x - 6).setZ(METRO.z + 6), r: 3.4, on: () => cityG.visible && reached('c3ruiz') && isNight() && !at('c3dock'), label: () => 'Dormir en el refugio hasta el amanecer', act: sleep });
ints.push({ pos: BOAT.clone().setY(2).setX(DOCK.x + 4.5), r: 7, on: () => at('c3sail'), label: () => 'Subir al Gaviota', act: () => { flags.sailed = true; } });
ints.push({ pos: CATP.clone().setY(1.5), r: 2.6, on: () => cat.visible && cityG.visible && sq('michi').st === 'active', label: () => 'Rescatar a Michi', act: () => { cat.visible = false; flags.cat = true; sq('michi').st = 'ret'; sfx.pick(); tone(900, .15, 'triangle', .08, 1400); toast('¡Miau! Michi está a salvo. Llévasela a la abuela Rosa.'); hudDirty = true; } });
// Cajas para saquear
const loots = [];
const LOOTN = { super: 'Abrir caja de víveres', fuel: 'Cargar bidón de combustible', med: 'Tomar el botiquín', box: 'Revisar caja', armory: 'Abrir la armería' };
function lootBox(x, z, kind, on) {
  const g = new THREE.Group(); g.position.set(x, 1, z); g.rotation.y = sr(0, 3); cityG.add(g);
  if (kind === 'fuel') { mesh(new THREE.BoxGeometry(.5, .7, .35), M(0xc0392b), 0, .35, 0, g); mesh(new THREE.CylinderGeometry(.06, .06, .15, 6), M(0x222222), .12, .75, 0, g); }
  else if (kind === 'med') { mesh(new THREE.BoxGeometry(1.6, 1, .8), M(0x6a5a4a), 0, .5, 0, g); mesh(new THREE.BoxGeometry(.7, .45, .45), M(0xf2f2ee), 0, 1.23, 0, g); mesh(new THREE.BoxGeometry(.4, .12, .46), B(0x2ad06a), 0, 1.25, 0, g); mesh(new THREE.BoxGeometry(.12, .4, .46), B(0x2ad06a), 0, 1.25, 0, g); }
  else if (kind === 'armory') { mesh(new THREE.BoxGeometry(1.4, 2.2, .7), M(0x3a4a5a), 0, 1.1, 0, g); mesh(new THREE.BoxGeometry(.2, .2, .1), B(0xffd060), .4, 1.2, .36, g); }
  else { mesh(new THREE.BoxGeometry(.9, .6, .7), M(kind === 'super' ? 0xb8925a : 0x5a6a4a), 0, .3, 0, g); mesh(new THREE.BoxGeometry(.92, .08, .72), M(0x8a6a3a), 0, .56, 0, g); }
  const L = { g, kind, taken: false, pos: new V3(x, 1.6, z), on: on || (() => true) }; loots.push(L);
  ints.push({ pos: L.pos, r: 2.8, on: () => !L.taken && cityG.visible && L.on(), label: () => LOOTN[kind], act: () => openLoot(L) });
  return L;
}
function openLoot(L) {
  L.taken = true; L.g.visible = false; sfx.pick();
  if (L.kind === 'super') { stats.cans = (stats.cans || 0) + 1; give('ration', 1); if (Math.random() < .5) give('berries', 2); toast(`Caja de víveres (${Math.min(stats.cans, 4)}/4)`); }
  else if (L.kind === 'fuel') give('fuel', 1);
  else if (L.kind === 'med') give('medkit', 1);
  else if (L.kind === 'armory') { give('emp', 2); give('arrow', 20); sideDone('armory'); }
  else { const r = Math.random(); if (r < .3) give('bandage', 1); else if (r < .55) give('ration', 1); else if (r < .75) give('scrap', 2); else if (r < .9) give('arrow', 6); else give('cooked', 1); }
  hudDirty = true;
}
lootBox(PHARM.x, PHARM.z - 2.6, 'med', () => reached('c3med') && !inv.medkit && !flags.vegaOk);
for (const [dx, dz] of [[-6, -6], [-6, 6], [3, -5], [4, 6], [10, 0]]) lootBox(SUPER.x + dx, SUPER.z + dz, 'super');
for (const [dx, dz] of [[-4, -2], [5, 2], [-2, 6]]) lootBox(GAS.x + dx, GAS.z + dz, 'fuel', () => reached('c3leo'));
lootBox(POLICE.x + 4, POLICE.z - 3.5, 'armory', () => sq('armory').st === 'active');
for (let i = 0; i < 12; i++) { const x = CITY.x + sr(-95, 95), z = CITY.z + sr(-95, 90); if (boxHit(x, z, 1.5) || Math.hypot(x - METRO.x, z - METRO.z) < 15) continue; lootBox(x, z, 'box'); }

const campLight = new THREE.PointLight(0xff8a3c, 0, 22, 1.4); campLight.position.copy(METRO).setY(3.5); scene.add(campLight);

// ---------- Animales ----------
const animals = [];
const gLeg = new THREE.CylinderGeometry(.06, .038, .35, 8); gLeg.translate(0, -.17, 0);
const gBall = new THREE.SphereGeometry(1, 10, 7), gEyeA = new THREE.SphereGeometry(.022, 5, 4), _gc2 = {};
const ell = (m, x, y, z, sx, sy, sz, p, rx = 0) => { const e = mesh(gBall, m, x, y, z, p); e.scale.set(sx, sy, sz); e.rotation.x = rx; return e; };
const tube = (m, rt, rb, h, x, y, z, p, rx = 0, rz = 0) => { const k = 't' + rt + '_' + rb + '_' + h, gg = _gc2[k] || (_gc2[k] = new THREE.CylinderGeometry(rt, rb, h, 8)); const c = mesh(gg, m, x, y, z, p); c.rotation.set(rx, 0, rz); return c; };
const cone = (m, r, h, x, y, z, p, rx = 0, rz = 0) => { const k = 'c' + r + '_' + h, gg = _gc2[k] || (_gc2[k] = new THREE.ConeGeometry(r, h, 8)); const c = mesh(gg, m, x, y, z, p); c.rotation.set(rx, 0, rz); return c; };
function quadLegs(g, m, w, l, L, legs, th = 1) { for (const [lx, lz] of [[-w, l], [w, l], [-w, -l], [w, -l]]) { const lg = mesh(gLeg, m, lx, L, lz, g); lg.scale.set(th, L / .35, th); legs.push(lg); ell(m, lx * .85, L + .04, lz * .95, .085 * th, .13 * Math.max(1, th * .8), .12 * th, g); } }
function makeAnimal(kind, x, z) {
  const g = new THREE.Group(), legs = []; let a;
  if (kind === 'boar' || kind === 'goat') {
    const goat = kind === 'goat', m = M(goat ? 0xd9d4c8 : 0x5a3d2a), dk = M(goat ? 0xb8b2a4 : 0x3a281c);
    for (const [lx, lz] of [[-.17, .33], [.17, .33], [-.17, -.33], [.17, -.33]]) { const l = mesh(gLeg, m, lx, .4, lz, g); l.scale.set(1.15, goat ? 1.4 : 1.1, 1.15); legs.push(l); ell(m, lx * .9, .48, lz, .12, .16, .15, g); }
    ell(m, 0, goat ? .7 : .64, 0, goat ? .25 : .3, goat ? .26 : .29, goat ? .5 : .55, g);
    ell(m, 0, goat ? .72 : .66, .3, goat ? .23 : .28, goat ? .25 : .28, .25, g);
    if (goat) {
      tube(m, .07, .1, .36, 0, .9, .45, g, .55); const hd = ell(m, 0, 1.06, .58, .11, .12, .19, g, .55);
      ell(dk, 0, .99, .72, .07, .07, .08, g, .5);
      for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(.11, .025, 5, 10, Math.PI * 1.1), M(0x5a5248), s * .06, 1.17, .52, g); h.rotation.set(0, Math.PI / 2, -.4); ell(m, s * .12, 1.1, .54, .03, .08, .05, g).rotation.z = s * 1.1; mesh(gEyeA, B(0x111111), s * .085, 1.1, .64, g); }
      cone(M(0xe8e2d6), .04, .16, 0, .9, .73, g, Math.PI);
    } else {
      ell(m, 0, .62, .62, .19, .18, .22, g); tube(m, .08, .1, .14, 0, .57, .83, g, Math.PI / 2);
      ell(M(0xc98a7a), 0, .57, .91, .075, .065, .02, g);
      for (const s of [-1, 1]) { cone(M(0xf0eadc), .022, .12, s * .1, .58, .86, g, .6); cone(dk, .06, .15, s * .12, .8, .55, g, -.3, s * .4); mesh(gEyeA, B(0x111111), s * .11, .67, .74, g); }
      ell(dk, 0, .9, -.05, .05, .06, .42, g);
    }
    tube(dk, .02, .03, .2, 0, goat ? .82 : .74, -.55, g, -.8);
    a = goat ? { hp: 26, h: .7, rr: .75, walk: 1.6, run: 7, meat: 2, hide: 1, n: 'Cabra montés' } : { hp: 30, h: .6, rr: .75, walk: 1.4, run: 6.5, meat: 2, hide: 1, n: 'Jabalí' };
  } else if (kind === 'rabbit' || kind === 'lizard') {
    const liz = kind === 'lizard', m = M(liz ? 0x9a8a4a : Math.random() < .5 ? 0xb9ab95 : 0x8c7d6a);
    if (liz) {
      ell(m, 0, .08, 0, .09, .05, .24, g); ell(m, 0, .09, .29, .065, .045, .1, g); cone(m, .05, .45, 0, .07, -.44, g, -Math.PI / 2);
      for (const s of [-1, 1]) mesh(gEyeA, B(0x111111), s * .045, .11, .33, g);
      for (const [lx, lz] of [[-.1, .14], [.1, .14], [-.1, -.12], [.1, -.12]]) { const l = new THREE.Group(); l.position.set(lx, .07, lz); g.add(l); tube(m, .02, .015, .12, lx > 0 ? .05 : -.05, -.03, 0, l, 0, lx > 0 ? -1 : 1); legs.push(l); }
    } else {
      ell(m, 0, .23, 0, .2, .18, .26, g); ell(m, 0, .36, .19, .12, .12, .13, g);
      for (const s of [-1, 1]) { const e = ell(m, s * .05, .54, .14, .035, .13, .05, g); e.rotation.set(-.2, 0, s * .15); mesh(gEyeA, B(0x111111), s * .07, .39, .27, g); }
      ell(M(0xf2efe8), 0, .26, -.25, .07, .07, .07, g); ell(M(0xd89a9a), 0, .35, .31, .02, .015, .01, g);
      for (const [lx, lz] of [[-.1, .12], [.1, .12]]) { const l = new THREE.Group(); l.position.set(lx, .14, lz); g.add(l); ell(m, 0, -.06, 0, .04, .08, .05, l); legs.push(l); }
      for (const s of [-1, 1]) ell(m, s * .13, .12, -.1, .07, .1, .14, g);
    }
    a = liz ? { hp: 6, h: .1, rr: .4, walk: 1.2, run: 8, meat: 1, n: 'Lagarto', shy: 7 } : { hp: 8, h: .25, rr: .45, walk: 1, run: 7.5, meat: 1, n: 'Conejo', shy: 7 };
  } else if (kind === 'crab') {
    const m = M(0xd0482c); ell(m, 0, .14, 0, .22, .08, .17, g);
    for (const s of [-1, 1]) { tube(m, .025, .025, .16, s * .2, .15, .14, g, 0, s * 1.1); ell(m, s * .28, .17, .22, .08, .05, .07, g); tube(m, .012, .012, .08, s * .05, .24, .12, g); mesh(gEyeA, B(0x111111), s * .05, .28, .12, g); }
    for (let i = 0; i < 4; i++) { const l = new THREE.Group(); l.position.set(i % 2 ? .17 : -.17, .12, -.1 + (i >> 1) * .14); g.add(l); tube(m, .016, .01, .24, i % 2 ? .1 : -.1, -.04, 0, l, 0, i % 2 ? -1.2 : 1.2); legs.push(l); }
    a = { hp: 5, h: .15, rr: .4, walk: 1.2, run: 3, meat: 1, n: 'Cangrejo', shy: 3 };
  } else if (kind === 'deer') {
    const m = M(0xa9794a), lt = M(0xe8d8b8), L = .78; quadLegs(g, m, .14, .36, L, legs, .8);
    ell(m, 0, L + .22, -.05, .21, .23, .5, g); ell(m, 0, L + .2, .32, .2, .24, .2, g); ell(lt, 0, L + .08, 0, .14, .08, .38, g);
    tube(m, .07, .11, .5, 0, L + .52, .5, g, .45); ell(m, 0, L + .8, .64, .1, .11, .17, g, .35); ell(m, 0, L + .74, .79, .065, .065, .09, g, .35);
    ell(M(0x2a1c12), 0, L + .73, .87, .03, .025, .02, g);
    for (const s of [-1, 1]) { const e = ell(m, s * .1, L + .94, .58, .03, .08, .05, g); e.rotation.z = -s * .7; mesh(gEyeA, B(0x111111), s * .075, L + .85, .7, g); }
    ell(lt, 0, L + .33, -.53, .05, .08, .04, g);
    if (Math.random() < .5) for (const s of [-1, 1]) { const an = new THREE.Group(), am = M(0xd8c8a0); an.position.set(s * .06, L + .93, .6); an.rotation.z = -s * .35; g.add(an); tube(am, .015, .025, .38, 0, .19, 0, an); tube(am, .012, .018, .18, 0, .28, .08, an, .7); tube(am, .012, .018, .16, 0, .14, .07, an, 1.0); }
    a = { hp: 34, h: .95, rr: .8, walk: 1.5, run: 9.5, meat: 3, hide: 1, n: 'Ciervo', shy: 16 };
  } else if (kind === 'wolf') {
    const m = M(Math.random() < .5 ? 0x6e6e72 : 0x5a5450), lt = M(0xb8b4ac), L = .52; quadLegs(g, m, .12, .32, L, legs, .85);
    ell(m, 0, L + .15, -.05, .17, .19, .42, g); ell(m, 0, L + .2, .28, .19, .22, .2, g); ell(lt, 0, L + .1, .3, .12, .14, .14, g);
    ell(m, 0, L + .34, .55, .13, .13, .15, g); cone(m, .075, .24, 0, L + .29, .74, g, Math.PI / 2); ell(M(0x1a1818), 0, L + .29, .86, .025, .022, .02, g);
    for (const s of [-1, 1]) { cone(m, .055, .15, s * .08, L + .5, .52, g, -.15); mesh(gEyeA, B(0xffd060), s * .07, L + .38, .67, g); }
    const tl = cone(m, .08, .45, 0, L + .1, -.58, g, -2.3); tl.scale.x = .9;
    a = { hp: 38, h: .7, rr: .7, walk: 1.7, run: 8, meat: 1, hide: 1, n: 'Lobo', agg: 15, dmg: 8, night: true };
  } else if (kind === 'bear') {
    const m = M(0x4a3222), L = .62; quadLegs(g, m, .28, .5, L, legs, 2.1);
    ell(m, 0, L + .32, -.05, .42, .42, .72, g); ell(m, 0, L + .6, .28, .32, .24, .32, g); ell(m, 0, L + .3, -.5, .38, .38, .3, g);
    ell(m, 0, L + .5, .86, .24, .22, .24, g); ell(M(0x7a5a3a), 0, L + .42, 1.06, .11, .1, .12, g); ell(M(0x1a1210), 0, L + .45, 1.17, .04, .03, .03, g);
    for (const s of [-1, 1]) { ell(m, s * .17, L + .7, .82, .07, .07, .04, g); mesh(gEyeA, B(0x111111), s * .1, L + .56, 1.04, g); }
    a = { hp: 130, h: 1.1, rr: 1.1, walk: 1.2, run: 6.4, meat: 5, hide: 3, n: 'Oso', agg: 11, dmg: 16 };
  } else if (kind === 'monkey') {
    const m = M(0x6a4a2a), fc = M(0xd8b088), L = .32; quadLegs(g, m, .1, .15, L, legs, .7);
    ell(m, 0, L + .12, 0, .14, .15, .22, g); ell(m, 0, L + .33, .24, .14, .14, .13, g); ell(fc, 0, L + .3, .34, .09, .09, .05, g);
    for (const s of [-1, 1]) { ell(fc, s * .14, L + .36, .22, .05, .06, .02, g); mesh(gEyeA, B(0x111111), s * .035, L + .35, .38, g); }
    const tl = mesh(new THREE.TorusGeometry(.2, .025, 5, 12, Math.PI * 1.3), m, 0, L + .32, -.34, g); tl.rotation.y = Math.PI / 2;
    a = { hp: 12, h: .45, rr: .45, walk: 1.6, run: 7.5, meat: 1, n: 'Mono', shy: 8 };
  } else if (kind === 'snake') {
    const segs = []; for (let i = 0; i < 9; i++) { const s = ell(M(i % 2 ? 0x4a6a2a : 0xc8b03a), 0, .06, .3 - i * .17, .065 - i * .004, .05, .12, g); segs.push(s); }
    ell(M(0x3a5a22), 0, .07, .46, .08, .05, .1, g); for (const s of [-1, 1]) mesh(gEyeA, B(0xd0c030), s * .05, .1, .5, g);
    tube(B(0xd03030), .006, .006, .08, 0, .06, .58, g, Math.PI / 2);
    a = { hp: 14, h: .1, rr: .45, walk: .9, run: 3.2, meat: 1, n: 'Serpiente', agg: 5, dmg: 6, segs };
  } else if (kind === 'scorpion') {
    const m = M(0x3a2a1a); ell(m, 0, .12, 0, .14, .06, .22, g); ell(m, 0, .13, .2, .09, .05, .08, g);
    for (const s of [-1, 1]) { tube(m, .02, .02, .18, s * .13, .12, .28, g, Math.PI / 2 - .3, s * .5); ell(m, s * .19, .12, .42, .07, .035, .07, g); for (let k = 0; k < 3; k++) { const l = new THREE.Group(); l.position.set(s * .12, .1, -.08 + k * .1); g.add(l); tube(m, .012, .008, .2, s * .08, -.04, 0, l, 0, -s * 1.2); legs.push(l); } }
    let ty = .16, tz = -.22; for (let k = 0; k < 5; k++) { ell(m, 0, ty, tz, .045, .045, .05, g); ty += .08; tz += k * .035 - .03; }
    cone(M(0xb03030), .03, .12, 0, ty, tz + .06, g, 2);
    a = { hp: 12, h: .15, rr: .45, walk: 1, run: 3.6, meat: 1, n: 'Escorpión', agg: 5, dmg: 7 };
  } else if (kind === 'turtle') {
    const m = M(0x4a6a3a); mesh(new THREE.SphereGeometry(.42, 12, 7, 0, 6.3, 0, 1.6), M(0x5a5a2a), 0, .08, 0, g).scale.set(1, .7, 1.25);
    ell(m, 0, .14, .55, .09, .08, .12, g); for (const s of [-1, 1]) mesh(gEyeA, B(0x111111), s * .05, .17, .62, g);
    for (const [lx, lz] of [[-.32, .3], [.32, .3], [-.3, -.3], [.3, -.3]]) { const l = new THREE.Group(); l.position.set(lx, .07, lz); g.add(l); ell(m, 0, 0, 0, .1, .04, .07, l); legs.push(l); }
    a = { hp: 26, h: .2, rr: .55, walk: .35, run: .6, meat: 2, n: 'Tortuga' };
  } else if (kind === 'duck' || kind === 'heron') {
    const her = kind === 'heron', L = her ? .7 : .14, bm = M(her ? 0xd8dcd8 : 0x8a6a4a), lc = M(her ? 0x8a8a6a : 0xe08a2a);
    for (const s of [-1, 1]) { const l = new THREE.Group(); l.position.set(s * .06, L, 0); g.add(l); tube(lc, .015, .012, L, 0, -L / 2, 0, l); legs.push(l); }
    ell(bm, 0, L + .12, 0, her ? .17 : .16, her ? .15 : .14, her ? .3 : .26, g); cone(bm, .08, .18, 0, L + .16, -.3, g, -Math.PI / 2 + .4);
    if (her) { tube(bm, .03, .045, .5, 0, L + .4, .18, g, .25); ell(bm, 0, L + .66, .25, .06, .06, .08, g); cone(M(0xd8a020), .025, .3, 0, L + .64, .42, g, Math.PI / 2); for (const s of [-1, 1]) mesh(gEyeA, B(0x111111), s * .04, L + .68, .28, g); }
    else { ell(M(0x2a6a3a), 0, L + .3, .18, .09, .09, .1, g); ell(M(0xe0a020), 0, L + .28, .3, .045, .02, .06, g); for (const s of [-1, 1]) mesh(gEyeA, B(0x111111), s * .06, L + .33, .24, g); }
    a = her ? { hp: 10, h: .9, rr: .45, walk: .8, run: 7, meat: 1, feather: 2, n: 'Garza', shy: 10 } : { hp: 6, h: .3, rr: .4, walk: .9, run: 6, meat: 1, feather: 2, n: 'Pato', shy: 7 };
  } else if (kind === 'spider') {     // araña gigante de las cuevas
    const m = M(0x2a2220), dk = M(0x141010), red = B(0xff3030);
    ell(m, 0, .42, -.32, .34, .27, .4, g); ell(M(0x6a1a14), 0, .55, -.38, .14, .06, .2, g); ell(m, 0, .38, .14, .2, .16, .2, g);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) mesh(gEyeA, red, s * (.05 + k * .03), .45 + (k === 1 ? .03 : 0), .32, g).scale.setScalar(1.6); cone(dk, .03, .14, s * .06, .3, .36, g, 2.4); }
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const L = new THREE.Group(); L.position.set(s * .15, .42, .22 - k * .14); L.rotation.y = s * (.3 - k * .25); g.add(L);
      tube(m, .035, .03, .45, s * .2, .1, 0, L, 0, s * -1.1); tube(m, .03, .015, .5, s * .42, -.15, 0, L, 0, s * .45); legs.push(L); }
    a = { hp: 34, h: .45, rr: .7, walk: 1.2, run: 6.2, meat: 0, n: 'Araña gigante', dmg: 8, agg: 11, atk: 1.1 };
  } else if (kind === 'vbat') {      // murciélago vampiro: baja en picada y muerde
    const m = M(0x3a2a2e), wm = M(0x2a1c20, { side: THREE.DoubleSide });
    ell(m, 0, 0, 0, .16, .15, .2, g); ell(m, 0, .1, .17, .11, .1, .1, g); for (const s of [-1, 1]) { cone(m, .04, .13, s * .06, .22, .15, g); mesh(gEyeA, B(0xff4040), s * .04, .12, .26, g); cone(M(0xf2efe6), .012, .05, s * .025, .03, .25, g, Math.PI); }
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.x = s * .1; g.add(w); ell(wm, s * .32, 0, -.02, .34, .02, .17, w); cone(m, .02, .5, s * .3, .02, .1, w, 0, s * Math.PI / 2); legs.push(w); }
    a = { hp: 14, h: 0, rr: .5, walk: 2, run: 7.5, meat: 0, n: 'Murciélago vampiro', dmg: 5, agg: 13, atk: 1.4, vbat: true };
  } else if (kind === 'beetle') {    // escarabajo de cristal: lento y blindado
    const m = M(0x2a4a5a, { emissive: 0x08202a }), cr = B(0x8fe8ff), L = .3; quadLegs(g, M(0x1a2228), .28, .25, L, legs, .7);
    ell(m, 0, L + .25, -.05, .42, .3, .55, g); ell(M(0x1a2228), 0, L + .18, .48, .2, .15, .17, g);
    for (let k = 0; k < 5; k++) { const c = cone(cr, .07, .35, rand(-.25, .25), L + .5, rand(-.4, .3), g); c.rotation.set(rand(-.4, .4), 0, rand(-.4, .4)); }
    for (const s of [-1, 1]) { cone(M(0x111111), .04, .25, s * .1, L + .15, .68, g, Math.PI / 2, s * .4); mesh(gEyeA, B(0x8fe8ff), s * .1, L + .25, .6, g).scale.setScalar(1.5); }
    a = { hp: 85, h: .55, rr: .85, walk: .9, run: 3.6, meat: 0, n: 'Escarabajo de cristal', dmg: 13, agg: 9, atk: 1.6 };
  } else if (kind === 'horse') {
    const ci = horseCi >= 0 ? horseCi : Math.random() * HORSE_COL.length | 0; horseCi = -1; const hb = buildHorse(g, legs, ci);
    a = { hp: 60, h: 1.3, rr: .9, walk: 1.5, run: 10, meat: 4, hide: 2, n: 'Caballo', ci, saddleG: hb.saddle };
  } else {
    const bat = kind === 'bat', par = kind === 'parrot';
    const bc = bat ? 0x1a1a1e : par ? [0xd8322a, 0x2a7ad8, 0x2aa84a][Math.random() * 3 | 0] : 0xf2f2ee, wc = bat ? 0x2a2a30 : par ? 0xe8c030 : 0xdedede;
    ell(M(bc), 0, 0, 0, .1, .09, bat ? .15 : .27, g); ell(M(bc), 0, .04, bat ? .12 : .24, .075, .07, .08, g); cone(M(bat ? 0x1a1a1e : 0xe0a020), .03, .12, 0, .03, bat ? .2 : .36, g, Math.PI / 2);
    if (!bat) cone(M(bc), .06, .18, 0, 0, -.32, g, -Math.PI / 2); else for (const s of [-1, 1]) cone(M(bc), .03, .07, s * .04, .12, .12, g);
    for (const s of [-1, 1]) { const w = new THREE.Group(); w.position.x = s * .07; g.add(w); ell(M(wc), s * (bat ? .22 : .35), 0, 0, bat ? .23 : .36, .018, bat ? .13 : .12, w); legs.push(w); }
    a = { hp: 999, h: 0, rr: 0, fly: true, n: bat ? 'Murciélago' : par ? 'Loro' : 'Gaviota', cx: x, cz: z, rad: rand(12, 30), alt: rand(14, 24), ph: rand(0, 6.28), spd: rand(.25, .45) * (Math.random() < .5 ? -1 : 1), flap: bat ? 22 : 9 };
  }
  g.position.set(x, H(x, z), z); scene.add(g);
  mergeStatic(g, [...legs, ...(a.segs || [])]);
  Object.assign(a, { kind, g, legs, t: rand(0, 9), tx: x, tz: z, wait: rand(0, 3), flee: 0, charge: 0, cd: 0, dead: 0 }); animals.push(a); if (kind === 'horse') addHorseInt(a); return a;
}
let horseCi = -1;
const shore = h => h > SEA + .1 && h < SEA + 1.2;
const FAUNA = [['boar', [0, 1], 12], ['rabbit', [0], 10], ['deer', [0], 9], ['wolf', [0], 3], ['wolf', [4], 6], ['bear', [4], 3], ['crab', [0, 1, 2, 3], 12, shore], ['turtle', [0, 1, 2], 6, shore],
  ['goat', [4], 8], ['lizard', [2], 8], ['scorpion', [2], 7], ['monkey', [1], 10], ['snake', [1, 3], 9], ['duck', [0, 1], 8, h => h > SEA + .2 && h < SEA + 2.6], ['heron', [3], 7, h => h > SEA - .5], ['horse', [0], 5], ['horse', [2], 3]];
function populate() {
  FAUNA.forEach(([k, zs, n, cond], fi) => { for (let i = animals.filter(a => a.fi === fi && !a.dead).length; i < n; i++) { const s = spot(zs, 14, cond || (h => h > SEA + 1.2)); if (s && (state === 'menu' || Math.hypot(s[0] - P.pos.x, s[1] - P.pos.z) > 25)) makeAnimal(k, s[0], s[1]).fi = fi; } });
}
for (let i = 0; i < 8; i++) { const a = rand(0, 6.28); makeAnimal('gull', Math.cos(a) * 145, Math.sin(a) * 145); }
for (let i = 0; i < 8; i++) { const p = makeAnimal('parrot', 100 + rand(-25, 25), rand(-40, 50)); p.alt = rand(11, 18); p.rad = rand(6, 18); }
for (const cv of caveList) for (let i = 0; i < 4; i++) { const b = makeAnimal('bat', cv.c.x + rand(-4, 4), cv.c.z + rand(-4, 4)); b.alt = cv.c.y + rand(4, 6.5); b.rad = rand(3, 8); b.spd = rand(.8, 1.4) * (Math.random() < .5 ? -1 : 1); }
let alphaWolf = null;
function hitAnimal(a, d) {
  if (a.tame) return;
  a.hp -= d; sfx.hit(); _a.copy(a.g.position).setY(a.g.position.y + a.h); burst(_a, 0xb02a2a, 6, 2, .07);
  if (a.hp <= 0 && !a.dead) {
    a.dead = 1; stats.hunt++; if (a.kind === 'boar') stats.boars++; if (a.meat) give('meat', a.meat); if (a.cave) { stats.caveK = (stats.caveK || 0) + 1; if (a.kind === 'beetle') give('crystal', 1); else if (a.kind === 'spider') give('fiber', 2); } if (a.hide) give('hide', a.hide); if (a.feather) give('feather', a.feather); toast(`Cazaste: ${a.n}`);
    if (a.alpha) { const q = sq('alpha'); if (q.st === 'active') { q.st = 'ret'; toast('El lobo alfa cayó. Vuelve con Tukan.'); hudDirty = true; } }
    return;
  }
  if (a.agg) a.charge = 4;
  else if ((a.kind === 'boar' || a.kind === 'goat') && Math.random() < .55) { a.charge = 2.5; toast(`¡${a.kind === 'boar' ? 'El jabalí' : 'La cabra'} te embiste!`, true); } else a.flee = 4;
}
let faunaT = 20;
// Criaturas de las cuevas: aparecen al entrar y atacan si te acercas
const CAVE_MOBS = { bosque: ['spider', 'vbat', 'spider'], desierto: ['spider', 'vbat', 'vbat', 'spider'], montanas: ['beetle', 'vbat', 'spider'] };
function caveMob(cv, near) {
  if (animals.filter(a => a.cave === cv && !a.dead).length >= (CAVE_MOBS[cv.id] || ['spider', 'vbat']).length + 1) return;
  const list = CAVE_MOBS[cv.id] || ['spider', 'vbat'], kind = list[Math.random() * list.length | 0];
  for (let i = 0; i < 20; i++) { const an = rand(0, 6.28), r = rand(3, 11), x = cv.c.x + Math.cos(an) * r, z = cv.c.z + Math.sin(an) * r;
    const dp = Math.hypot(x - P.pos.x, z - P.pos.z); if (!caveInside(cv, x, z, 1) || dp < (near ? 6 : 8) || (near && dp > 13) || Math.hypot(x - cv.spawn.x, z - cv.spawn.z) < 6) continue;
    const a = makeAnimal(kind, x, z); a.cave = cv; a.g.position.y = cv.c.y; a.tx = x; a.tz = z; if (near) { a.warned = false; toast(near === true ? 'Algo se mueve en la oscuridad…' : '', true); } return a; }
}
function caveMobs(cv) { const n = (CAVE_MOBS[cv.id] || ['spider', 'vbat']).length; for (let i = animals.filter(a => a.cave === cv && !a.dead).length; i < n; i++) caveMob(cv); }
function caveAI(a, dt) {
  const g = a.g, cv = a.cave; g.visible = P.cave === cv; if (!g.visible) return;
  const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz) || 1; a.cd -= dt;
  let mx = 0, mz = 0, sp = 0;
  if (a.back > 0) { a.back -= dt; mx = -dx / d; mz = -dz / d; sp = a.run * .8; }
  else if (state === 'play' && !dlg && (d < a.agg || a.charge > 0)) {
    a.charge = Math.max(0, a.charge - dt); mx = dx / d; mz = dz / d; sp = d > a.rr + .5 ? a.run : 0;
    if (!a.warned) { a.warned = true; toast(`¡Cuidado! ${a.n}`, true); sfx.growl(); }
    if (d < a.rr + .9 && a.cd <= 0) { a.cd = a.atk; hurt(a.dmg); if (a.vbat) a.back = rand(.8, 1.4); if (a.kind === 'spider' && Math.random() < .3) { P.sta = Math.max(0, P.sta - 25); toast('La araña te envenenó: pierdes energía'); } }
  } else {
    const tx = a.tx - g.position.x, tz = a.tz - g.position.z, td = Math.hypot(tx, tz);
    if (td < .5) { a.wait -= dt; if (a.wait <= 0) { const an = rand(0, 6.28), r = rand(2, 11), nx = cv.c.x + Math.cos(an) * r, nz = cv.c.z + Math.sin(an) * r; if (caveInside(cv, nx, nz, 1)) { a.tx = nx; a.tz = nz; } a.wait = rand(1.5, 5); } }
    else { mx = tx / td; mz = tz / td; sp = a.walk; }
  }
  if (sp) { const nx = g.position.x + mx * sp * dt, nz = g.position.z + mz * sp * dt; if (caveInside(cv, nx, nz, .5)) { g.position.x = nx; g.position.z = nz; } else { a.tx = g.position.x; a.tz = g.position.z; } g.rotation.y = Math.atan2(mx, mz); }
  if (a.vbat) { g.position.y = cv.c.y + (a.back > 0 || d > a.agg ? 3.2 : 1.55) + Math.sin(a.t * 4) * .25; const f = Math.sin(a.t * 18) * .7; a.legs[0].rotation.z = f; a.legs[1].rotation.z = -f; a.h = 0; }
  else { g.position.y = cv.c.y; const sw = sp ? Math.sin(a.t * (8 + sp * 2)) * .5 : 0; a.legs.forEach((l, k) => l.rotation.x = k % 2 ? sw : -sw); }
}
function updAnimals(dt, t) {
  faunaT -= dt; if (faunaT <= 0) { faunaT = 30; populate(); }
  for (let i = animals.length - 1; i >= 0; i--) {
    const a = animals[i], g = a.g; a.t += dt;
    if (a.fly) { if (state !== 'menu') { g.visible = Math.hypot(P.pos.x - g.position.x, P.pos.z - g.position.z) < 160; if (!g.visible) continue; } a.ph += a.spd * dt; g.position.set(a.cx + Math.cos(a.ph) * a.rad, a.alt + Math.sin(t + a.ph) * (a.kind === 'bat' ? .6 : 1.5), a.cz + Math.sin(a.ph) * a.rad); g.rotation.y = -a.ph + (a.spd > 0 ? 0 : Math.PI); g.rotation.z = a.spd > 0 ? -.3 : .3; const f = Math.sin(t * a.flap + a.ph) * .5; a.legs[0].rotation.z = f; a.legs[1].rotation.z = -f; continue; }
    if (a.dead) { a.dead -= dt; g.rotation.z = Math.min(1.5, g.rotation.z + dt * 4); if (a.dead <= 0) { scene.remove(g); animals.splice(i, 1); } continue; }
    if (a.cave) { caveAI(a, dt); continue; }
    if (!a.tame && state !== 'menu' && state !== 'intro') { const vis = (g.position.x - camera.position.x) ** 2 + (g.position.z - camera.position.z) ** 2 < 130 * 130; g.visible = vis; if (!vis) continue; }
    if (a.tame && horseAI(a, dt)) continue;
    const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz) || 1;
    g.visible = state === 'menu' || d < 120; if (d > 120) continue;
    if (a.shy && d < a.shy && state !== 'menu') a.flee = Math.max(a.flee, 2);
    if (a.agg && state === 'play' && !P.cave && a.charge <= 0 && d < a.agg && (!a.night || isNight() || P.zone === 4)) { a.charge = 3; if (!a.warned) { a.warned = true; toast(`¡${a.n} al ataque!`, true); } }
    let mx = 0, mz = 0, sp = 0; a.cd -= dt;
    if (a.charge > 0) { a.charge -= dt; mx = dx / d; mz = dz / d; sp = a.agg ? a.run * .85 : 5.5; if (d < a.rr + .9 && a.cd <= 0) { a.cd = a.agg ? 1.2 : 1; if (state === 'play' && !dlg) hurt(a.dmg || 6); if (!a.agg) { a.charge = 0; a.flee = 3; } } if (a.agg && d < 1 + a.rr) sp = 0; }
    else if (a.flee > 0) { a.flee -= dt; mx = -dx / d; mz = -dz / d; sp = a.run; }
    else {
      const tx = a.tx - g.position.x, tz = a.tz - g.position.z, td = Math.hypot(tx, tz);
      if (td < .5) { a.wait -= dt; if (a.wait <= 0) { const sh = a.kind === 'crab' || a.kind === 'turtle', r = sh ? 4 : 10, nx = g.position.x + rand(-r, r), nz = g.position.z + rand(-r, r), h = H(nx, nz); if (sh ? h > SEA && h < SEA + 1.4 : a.kind === 'heron' ? h > SEA - .5 : h > SEA + 1) { a.tx = nx; a.tz = nz; } a.wait = rand(2, 6); } }
      else { mx = tx / td; mz = tz / td; sp = a.walk; }
    }
    if (sp) {
      const nx = g.position.x + mx * sp * dt, nz = g.position.z + mz * sp * dt;
      if (H(nx, nz) > (a.kind === 'heron' ? SEA - .6 : SEA - .2) && Math.hypot(nx, nz) < 170) { g.position.x = nx; g.position.z = nz; } else { a.tx = g.position.x; a.tz = g.position.z; a.flee = 0; }
      g.rotation.y = a.kind === 'crab' ? Math.atan2(mx, mz) + Math.PI / 2 : Math.atan2(mx, mz);
    }
    g.position.y = H(g.position.x, g.position.z) + (a.kind === 'rabbit' && sp ? Math.abs(Math.sin(a.t * 12)) * .25 : 0);
    const sw = sp ? Math.sin(a.t * (6 + sp * 2)) * .7 : 0; a.legs.forEach((l, k) => l.rotation.x = k % 2 ? sw : -sw);
    if (a.segs) a.segs.forEach((sg, k) => sg.position.x = Math.sin(a.t * 8 - k * .9) * .07 * (sp ? 1.6 : .4));
  }
}

// ---------- Granja: huertos, árboles plantados y caballos ----------
const plots = [], saplings = [], planted = [];
const gSoil = new THREE.BoxGeometry(2.4, .2, 2.4), mSoil = M(0x4a3020), mWet = M(0x3a2418), gPlank = new THREE.BoxGeometry(2.6, .18, .12);
const gStalk = new THREE.CylinderGeometry(.03, .045, 1, 5); gStalk.translate(0, .5, 0);
const gCob = new THREE.CylinderGeometry(.06, .05, .26, 6), gTuft = new THREE.ConeGeometry(.13, .45, 5); gTuft.translate(0, .22, 0);
const gCarrot = new THREE.ConeGeometry(.07, .22, 6); gCarrot.rotateX(Math.PI);
const CROP = { corn: { n: 'maíz', seed: 'seedcorn', t: 150, give: 'corn' }, carrot: { n: 'zanahorias', seed: 'seedcarrot', t: 120, give: 'carrot' } };
function makePlot(x, z, rot) {
  const g = new THREE.Group(); g.position.set(x, baseH(x, z), z); g.rotation.y = rot; scene.add(g);
  const soil = mesh(gSoil, mSoil, 0, .1, 0, g);
  for (const [px, pz, ry] of [[0, -1.25, 0], [0, 1.25, 0], [-1.25, 0, Math.PI / 2], [1.25, 0, Math.PI / 2]]) mesh(gPlank, mStump, px, .14, pz, g).rotation.y = ry;
  for (let i = -1; i <= 1; i++) mesh(new THREE.BoxGeometry(2.2, .06, .16), mWet, 0, .22, i * .7, g);
  const crops = new THREE.Group(); crops.position.y = .2; g.add(crops);
  const p = { g, soil, crops, x, z, rot, crop: null, grow: 0, parts: [] }; plots.push(p); addStep(x, z, 1.3, g.position.y + .25);
  ints.push({ pos: new V3(x, g.position.y + .4, z), r: 4.5, on: () => !P.ride && !p.dead, label: () => plotLabel(p), act: () => plotAct(p) });
  return p;
}
function plotLabel(p) {
  if (!p.crop) return inv.seedcorn || inv.seedcarrot ? `Sembrar ${inv.seedcorn >= inv.seedcarrot ? 'maíz' : 'zanahorias'}` : 'Huerto vacío (necesitas semillas)';
  return p.grow >= 1 ? `Cosechar ${CROP[p.crop].n}` : `${CROP[p.crop].n[0].toUpperCase() + CROP[p.crop].n.slice(1)} creciendo · ${Math.floor(p.grow * 100)} %`;
}
function plotAct(p) {
  if (!p.crop) {
    const k = inv.seedcorn >= inv.seedcarrot ? 'corn' : 'carrot'; if (!inv[CROP[k].seed]) { toast('Consigue semillas: salen de los arbustos de bayas'); return; }
    inv[CROP[k].seed]--; plantCrop(p, k, 0); sfx.pick(); toast(`Sembraste ${CROP[k].n}. Vuelve cuando crezcan.`); hudDirty = true; return;
  }
  if (p.grow < 1) { toast('Todavía no está listo. Con lluvia crece más rápido.'); return; }
  const k = p.crop; give(CROP[k].give, 3); give(CROP[k].seed, Math.random() < .5 ? 2 : 1); stats.harvest = (stats.harvest || 0) + 1; sfx.pick();
  p.crop = null; p.grow = 0; p.crops.clear(); p.parts = []; hudDirty = true;
}
function plantCrop(p, k, grow) {
  p.crop = k; p.grow = grow; p.crops.clear(); p.parts = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const c = new THREE.Group(); c.position.set(j * .7 + rand(-.08, .08), 0, i * .7 + rand(-.08, .08)); c.rotation.y = rand(0, 6.28); p.crops.add(c);
    if (k === 'corn') { mesh(gStalk, leafCols[1], 0, 0, 0, c).scale.y = 1.5; for (const s of [-1, 1]) { const l = mesh(gLeaf, leafCols[2], 0, .5 + s * .2, 0, c); l.scale.set(.35, 1, .35); l.rotation.set(.9, s > 0 ? 0 : Math.PI, 0); } c.userData.fruit = mesh(gCob, M(0xf2c230), .08, 1.1, 0, c); c.userData.fruit.rotation.z = .3; }
    else { for (let k2 = 0; k2 < 3; k2++) mesh(gTuft, leafCols[k2], rand(-.05, .05), 0, rand(-.05, .05), c).rotation.z = rand(-.3, .3); c.userData.fruit = mesh(gCarrot, M(0xe8742a), 0, .02, 0, c); }
    p.parts.push(c);
  }
  growVis(p);
}
function growVis(p) { const s = .15 + .85 * Math.min(1, p.grow); for (const c of p.parts) { c.scale.setScalar(s); c.userData.fruit.visible = p.grow >= 1; } }
function placePlot() {
  if (P.cave || cityG.visible) { toast('Aquí no se puede cultivar'); return false; }
  const [x, z] = frontSpot(3); if (H(x, z) < SEA + .6) { toast('No se puede cultivar en el agua'); return false; }
  makePlot(x, z, P.yaw); toast('Huerto listo. Mírala y pulsa E para sembrar.'); return true;
}
// Árboles plantados
const gSap = new THREE.CylinderGeometry(.03, .05, .7, 5); gSap.translate(0, .35, 0);
function treeType(x, z, h) { const zi = zoneAt(x, z); return zi === 1 ? (h < SEA + 2.4 ? 'palm' : 'jungle') : zi === 2 ? 'palm' : zi === 3 ? 'dead' : zi === 4 ? 'snowpine' : Math.random() < .6 ? 'pine' : 'round'; }
function makeSapling(x, z, grow, type) {
  const h = H(x, z), g = new THREE.Group(); g.position.set(x, h, z); scene.add(g);
  mesh(gSap, mTrunk, 0, 0, 0, g); mesh(gRound, leafCols[1], 0, -.25, 0, g).scale.setScalar(.25);
  const s = { g, x, z, grow, type: type || treeType(x, z, h) }; saplings.push(s); return s;
}
function placeSapling() {
  if (P.cave || cityG.visible) { toast('Aquí no se puede plantar'); return false; }
  const [x, z] = frontSpot(2.5), h = H(x, z); if (h < SEA + .4) { toast('No se puede plantar en el agua'); return false; }
  makeSapling(x, z, 0); stats.planted = (stats.planted || 0) + 1; toast('Plantaste un árbol. Crecerá en unos minutos.'); return true;
}
function growTree(s) {
  scene.remove(s.g); const t = makeTree(s.x, s.z, s.type); t.planted = true; planted.push([Math.round(s.x * 10) / 10, Math.round(s.z * 10) / 10, s.type]);
  const full = t.inner.scale.x; t.inner.scale.setScalar(full * .3); t.growK = 0; t.growFull = full; growing.push(t);
}
const growing = [];
function updFarm(dt) {
  if (state !== 'play') return;
  const wet = (P.zone === 1 || storm.on) ? 1.6 : 1;
  for (const p of plots) if (p.crop && p.grow < 1) { const was = p.grow; p.grow = Math.min(1, p.grow + dt / CROP[p.crop].t * wet); if (Math.floor(was * 20) !== Math.floor(p.grow * 20) || p.grow >= 1) growVis(p); if (p.grow >= 1 && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 60) toast(`¡El ${CROP[p.crop].n === 'maíz' ? 'maíz' : 'huerto de zanahorias'} está listo para cosechar!`); }
  for (let i = saplings.length - 1; i >= 0; i--) { const s = saplings[i]; s.grow += dt / 140 * wet; s.g.scale.setScalar(1 + s.grow * 1.6); if (s.grow >= 1) { saplings.splice(i, 1); growTree(s); } }
  for (let i = growing.length - 1; i >= 0; i--) { const t = growing[i]; t.growK = Math.min(1, t.growK + dt / 3); t.inner.scale.setScalar(t.growFull * (.3 + .7 * t.growK)); if (t.growK >= 1) growing.splice(i, 1); }
}
// Caballos: se doman dándoles de comer y se montan con una montura
const HORSE_COL = [[0x7a4a28, 0x2a1a10], [0x2a2420, 0x111111], [0xe8e2d6, 0xb8b0a0], [0xa0602a, 0xe8d8b0], [0x5a3a22, 0xe8e2d6]];
const HNAMES = ['Trueno', 'Canela', 'Lucero', 'Tormenta', 'Bruma', 'Ceniza'];
let horse = null;
function buildHorse(g, legs, ci) {
  const [bc, mc] = HORSE_COL[ci], m = M(bc, { noTex: true }), mm = M(mc, { noTex: true }), dk = M(new THREE.Color(bc).multiplyScalar(.6).getHex(), { noTex: true }), hoof = M(0x2a2420, { noTex: true }), L = .95;
  quadLegs(g, m, .17, .56, L, legs, 2);
  for (const l of legs) { const hf = ell(hoof, 0, -.33, .005, .042, .045, .048, l); hf.scale.y = .05 / (l.scale.y || 1); }
  ell(m, 0, L + .3, 0, .3, .34, .64, g); ell(m, 0, L + .3, .5, .29, .36, .33, g); ell(m, 0, L + .33, -.5, .3, .35, .34, g); ell(m, 0, L + .1, 0, .22, .15, .48, g);
  const nk = new THREE.Group(); nk.position.set(0, L + .42, .66); nk.rotation.x = .7; g.add(nk);
  tube(m, .12, .19, .78, 0, .36, 0, nk);
  for (let i = 0; i < 6; i++) ell(mm, 0, .1 + i * .12, -.13, .05, .09, .06, nk);
  const hd = new THREE.Group(); hd.position.set(0, L + .98, 1.24); hd.rotation.x = -1.0; g.add(hd);
  tube(m, .1, .14, .52, 0, -.08, 0, hd); ell(m, 0, .16, -.02, .14, .13, .15, hd); ell(dk, 0, -.34, .01, .1, .09, .11, hd);
  for (const s of [-1, 1]) { cone(m, .045, .16, s * .07, .3, -.06, hd, 0, -s * .2); mesh(gEyeA, B(0x111111), s * .125, .1, .05, hd).scale.setScalar(1.4); mesh(gEyeA, B(0x111111), s * .04, -.4, .08, hd); }
  const tail = cone(mm, .09, .85, 0, L + .15, -.88, g, -2.6); tail.scale.z = .7;
  const saddle = new THREE.Group(); saddle.visible = false; g.add(saddle);
  ell(M(0x5a2e1a), 0, L + .56, -.06, .3, .07, .34, saddle); ell(M(0x4a2414), 0, L + .64, .2, .12, .08, .06, saddle);
  for (const s of [-1, 1]) tube(M(0x3a2010), .02, .02, .42, s * .3, L + .33, -.08, saddle);
  return { saddle };
}
function addHorseInt(a) {
  ints.push({ pos: new V3(), r: 3.4, horse: a, on: () => !a.dead && !P.ride && a.g.visible, label: () => horseLabel(a), act: () => horseAct(a) });
}
const feedVal = () => inv.carrot ? ['carrot', 2] : inv.corn ? ['corn', 1.5] : inv.berries ? ['berries', 1] : null;
function horseLabel(a) {
  if (a.tame) return inv.saddle ? `Montar a ${a.name} (H)` : `${a.name}: fabrica una montura para montarlo`;
  if (horse && !horse.dead) return 'Ya tienes un caballo';
  const f = feedVal(); return f ? `Darle ${ITEMS[f[0]].n.toLowerCase()} (domar ${Math.min(99, Math.floor((a.trust || 0) / 4 * 100))} %)` : 'Caballo salvaje: dale bayas, maíz o zanahorias';
}
function horseAct(a) {
  if (a.tame) { mountHorse(a); return; }
  if (horse && !horse.dead) { toast('Ya tienes un caballo'); return; }
  const f = feedVal(); if (!f) { toast('Los caballos comen bayas, maíz y zanahorias'); return; }
  inv[f[0]]--; hudDirty = true; a.trust = (a.trust || 0) + f[1]; a.flee = 0; a.wait = 3; a.tx = a.g.position.x; a.tz = a.g.position.z; sfx.eat();
  burst(_tmp.copy(a.g.position).setY(a.g.position.y + 1.6), 0xff7fa0, 5, 1.2, .08);
  if (a.trust >= 4) tameHorse(a, HNAMES[Math.random() * HNAMES.length | 0]);
  else toast(`El caballo come de tu mano… (${Math.floor(a.trust / 4 * 100)} %)`);
}
function tameHorse(a, name, quiet) {
  a.tame = true; a.name = name; a.n = name; a.shy = 0; horse = a; flags.horse = true;
  const t = label(name, '#ffd08a', 2.2); t.position.y = 2.6; a.g.add(t); a.nameTag = t;
  if (a.saddleG) a.saddleG.visible = !!inv.saddle;
  if (!quiet) { toast(`¡${name} confía en ti! Ahora es tu caballo. Con una montura puedes montarlo (H).`); sfx.done(); } hudDirty = true;
}
function mountHorse(a) {
  if (!inv.saddle) { toast('Necesitas una montura: fabrícala con C (cuero y cuerda)'); return; }
  if (P.cave || cityG.visible) return;
  P.ride = a; a.saddleG.visible = true; a.call = false; P.pos.x = a.g.position.x; P.pos.z = a.g.position.z; P.yaw = a.g.rotation.y + Math.PI; toast(`Montaste a ${a.name}. Shift: galopar · H: bajar`);
}
function dismount(quiet) {
  if (P.drive) exitCar(quiet);
  const a = P.ride; if (!a) return; P.ride = null; const sx = Math.cos(P.yaw), sz = -Math.sin(P.yaw);
  for (const d of [1.4, -1.4]) { const nx = P.pos.x + sx * d, nz = P.pos.z + sz * d; if (H(nx, nz) > SEA - .5) { P.pos.x = nx; P.pos.z = nz; break; } }
  a.tx = a.g.position.x; a.tz = a.g.position.z; a.home = a.g.position.clone(); if (!quiet) toast(`Bajaste de ${a.name}`);
}
function horseKey() {
  if (P.ride) { dismount(); return; }
  if (!horse || horse.dead) { toast('No tienes caballo. Doma uno salvaje dándole de comer.'); return; }
  if (P.cave || cityG.visible) { toast(`${horse.name} se quedó en la isla`); return; }
  const d = horse.g.position.distanceTo(P.pos);
  if (d < 4.5) { mountHorse(horse); return; }
  horse.call = true; horse.g.visible = true; toast(`Silbaste… ${horse.name} viene galopando`); tone(1400, .12, 'sine', .05, 1900); setTimeout(() => tone(1700, .15, 'sine', .05, 2300), 140);
}
// devuelve true si el caballo domado ya fue movido este cuadro
function horseAI(a, dt) {
  if (!a.tame) return false;
  if (a.saddleG) a.saddleG.visible = !!inv.saddle || P.ride === a;
  if (P.ride === a) {
    const g = a.g; g.position.set(P.pos.x, P.pos.y, P.pos.z); g.rotation.y = P.yaw + Math.PI; g.visible = true;
    a.t += dt; const sp = a.rideSp || 0, sw = sp ? Math.sin(a.t * (5 + sp * .9)) * .8 : 0; a.legs.forEach((l, k) => l.rotation.x = (k === 0 || k === 3) ? sw : -sw);
    return true;
  }
  if (a.call) {
    const g = a.g, dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz);
    if (d > 150) { const k = (d - 140) / d; g.position.x += dx * k; g.position.z += dz * k; }
    if (d < 3) { a.call = false; a.tx = g.position.x; a.tz = g.position.z; a.wait = 5; return false; }
    const sp = 12, nx = g.position.x + dx / d * sp * dt, nz = g.position.z + dz / d * sp * dt;
    if (H(nx, nz) > SEA - .4) { g.position.x = nx; g.position.z = nz; } else { g.position.x += dx / d * sp * dt * .5; g.position.z += dz / d * sp * dt * .5; }
    g.position.y = H(g.position.x, g.position.z); g.rotation.y = Math.atan2(dx, dz); g.visible = true; a.t += dt;
    const sw = Math.sin(a.t * 15) * .8; a.legs.forEach((l, k) => l.rotation.x = (k === 0 || k === 3) ? sw : -sw);
    return true;
  }
  a.flee = 0; a.charge = 0; const h = a.home || a.g.position;
  if (Math.hypot(a.tx - h.x, a.tz - h.z) > 8) { a.tx = h.x; a.tz = h.z; }
  return false;
}

// ---------- Vehículos: autos y motos que se pueden manejar en la ciudad ----------
const carEng = { o: null, g: null, f: null };
function carEngOn(on) {
  if (!ac) return;
  if (on && !carEng.o) { carEng.o = ac.createOscillator(); carEng.o.type = 'sawtooth'; carEng.f = ac.createBiquadFilter(); carEng.f.type = 'lowpass'; carEng.f.frequency.value = 500; carEng.g = ac.createGain(); carEng.g.gain.value = 0; carEng.o.connect(carEng.f).connect(carEng.g).connect(aOut()); carEng.o.start(); }
  if (carEng.g) carEng.g.gain.setTargetAtTime(on ? .05 : 0, ac.currentTime, .15);
}
function carEngSet(v, moto) { if (!carEng.o) return; const t = ac.currentTime, r = Math.min(1, Math.abs(v) / 25); carEng.o.frequency.setTargetAtTime((moto ? 70 : 42) + r * (moto ? 170 : 110), t, .1); carEng.f.frequency.setTargetAtTime(380 + r * 1000, t, .1); }
const vehBox = (c) => { const r = c.g.rotation.y, ca = Math.abs(Math.cos(r)), sa = Math.abs(Math.sin(r)), w = c.moto ? .4 : .95, l = c.moto ? 1.05 : 2.05; Object.assign(c.box, { x: c.g.position.x, z: c.g.position.z, hw: ca * w + sa * l, hd: sa * w + ca * l }); };
function addDriveInt(c) {
  c.home = [c.g.position.x, c.g.position.z, c.g.rotation.y];
  if (!c.moto) { const lm = M(0xfff4c8, { emissive: 0xb09040, noTex: true }); for (const s of [-1, 1]) ell(lm, s * .55, .72, 1.9, .15, .08, .06, c.g); for (const s of [-1, 1]) ell(M(0x8a1010, { emissive: 0x400000, noTex: true }), s * .6, .74, -1.9, .14, .07, .05, c.g); }
  ints.push({ pos: c.g.position, r: c.moto ? 3.2 : 3.6, on: () => cityG.visible && !P.drive && !(c.bat && (c.taken || at('c3bat'))), label: () => c.moto ? 'Subir a la moto' : 'Manejar el auto', act: () => enterCar(c) });
}
function enterCar(c) {
  if (P.ride) dismount(true);
  P.drive = c; c.v = 0; c.box.on = false; P.pos.set(c.g.position.x, groundAt(c.g.position.x, c.g.position.z), c.g.position.z); P.yaw = c.g.rotation.y + Math.PI; P.pitch = -.08; held.visible = false;
  carEngOn(true); carEngSet(0, c.moto); tone(70, .5, 'sawtooth', .06, 150); stats.drives = (stats.drives || 0) + 1;
  toast(`${c.moto ? 'Subiste a la moto' : 'Arrancaste el auto'}. W/S: acelerar y frenar · A/D: girar · Shift: turbo · Espacio: freno · E: bajar`);
}
function exitCar(quiet) {
  const c = P.drive; if (!c) return; P.drive = null; c.v = 0; c.g.rotation.z = 0; carEngOn(false); if (state === 'play') held.visible = true;
  vehBox(c); c.box.on = true; const r = c.g.rotation.y, gx = c.g.position.x, gz = c.g.position.z;
  if (c.bat) c.pos.set(gx + Math.sin(r) * 2.7, 1.5, gz + Math.cos(r) * 2.7);
  const w = c.moto ? .4 : .95, l = c.moto ? 1.05 : 2.05;
  for (const [ax, az, d] of [[Math.cos(r), -Math.sin(r), w + 1], [Math.cos(r), -Math.sin(r), -(w + 1)], [Math.sin(r), Math.cos(r), l + 1], [Math.sin(r), Math.cos(r), -(l + 1)]]) { const nx = gx + ax * d, nz = gz + az * d; if (!boxHit(nx, nz, .4)) { P.pos.x = nx; P.pos.z = nz; break; } }
  if (!quiet) toast(c.moto ? 'Te bajaste de la moto' : 'Te bajaste del auto');
}
const vehBlocked = (x, z, R) => bboxHit(x, z, R) || Math.abs(x - CITY.x) > 100 || z - CITY.z < -100 || H(x, z) < SEA - 1.3 || boxHit(x, z, R) || colliders.some(k => k.on && Math.abs(x - k.x) < 4 && Math.abs(z - k.z) < 4 && Math.hypot(x - k.x, z - k.z) < k.r + R);
function driveCar(dt, fwd, str, boost) {
  const c = P.drive, max = (c.moto ? 24 : 20) * (boost ? 1.45 : 1), acc = (c.moto ? 14 : 11) * (boost ? 1.4 : 1);
  if (dlg) fwd = 0;
  if (fwd > 0) c.v = c.v < 0 ? c.v + 26 * dt : Math.min(Math.max(max, c.v - 20 * dt), c.v + acc * dt);
  else if (fwd < 0) c.v = c.v > 0 ? c.v - 26 * dt : Math.max(-7, c.v - 8 * dt);
  else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 5 * dt);
  if (c.v > max) c.v = Math.max(max, c.v - 20 * dt);
  if (keys.Space) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 30 * dt);
  const turn = Math.max(-1, Math.min(1, c.v / 5));
  P.yaw -= str * dt * (c.moto ? 2.3 : 1.8) * turn;
  const sx = Math.sin(P.yaw), cz = Math.cos(P.yaw), nx = P.pos.x - sx * c.v * dt, nz = P.pos.z - cz * c.v * dt, sg = c.v >= 0 ? 1 : -1, L = c.moto ? .9 : 1.7, R = c.moto ? .35 : .85;
  if (Math.abs(c.v) > .01) {
    if (vehBlocked(nx, nz, R) || vehBlocked(nx - sx * L * sg, nz - cz * L * sg, R)) {
      const s = Math.abs(c.v); if (s > 8) { shake = Math.min(1, s / 25); noise(.35, .3, 900); tone(90, .2, 'square', .08, 50); if (s > 13) { P.hp -= (s - 13) * 1.5; hudDirty = true; } }
      c.v = -c.v * .25;
    } else { P.pos.x = nx; P.pos.z = nz; }
  }
  // atropellar robots
  if (Math.abs(c.v) > 5) for (const a of aliens) { if (a.dead || !a.g.visible) continue; const dx = a.g.position.x - P.pos.x, dz = a.g.position.z - P.pos.z; if (dx * dx + dz * dz < (R + .9 * a.sc) ** 2 && performance.now() - (a.carHit || 0) > 700) { a.carHit = performance.now(); hitAlien(a, Math.abs(c.v) * (a.boss ? 1 : 3), P.pos); c.v *= a.boss ? -.2 : .7; shake = .4; } }
  P.pos.y = groundAt(P.pos.x, P.pos.z); P.vy = 0; P.ground = true;
  c.g.position.set(P.pos.x, P.pos.y, P.pos.z); c.g.rotation.y = P.yaw + Math.PI; if (c.moto) c.g.rotation.z += ((-str * .3 * turn) - c.g.rotation.z) * Math.min(1, dt * 6);
  carEngSet(c.v, c.moto);
}
function driveCam() {
  const c = P.drive, h = c.moto ? 2.3 : 2.9; let b = c.moto ? 4.6 : 6.6; const sx = Math.sin(P.yaw), cz = Math.cos(P.yaw);
  while (b > 1.2 && boxHit(P.pos.x + sx * b, P.pos.z + cz * b, .3)) b -= .5;
  camera.position.set(P.pos.x + sx * b + (shake ? rand(-shake, shake) * .3 : 0), P.pos.y + h, P.pos.z + cz * b); camera.rotation.set(P.pitch - .18, P.yaw, 0);
}
function moto(x, z, rot, col) {
  const g = new THREE.Group(); g.position.set(x, 1, z); g.rotation.y = rot; cityG.add(g);
  const mb = M(col, { noTex: true }), blk = M(0x1a1a1a, { noTex: true }), chr = M(0xb8bcc0, { noTex: true });
  for (const wz of [.72, -.68]) { const w = mesh(new THREE.TorusGeometry(.29, .09, 8, 18), blk, 0, .38, wz, g); w.rotation.y = Math.PI / 2; tube(chr, .12, .12, .1, 0, .38, wz, g, 0, Math.PI / 2); }
  ell(mb, 0, .8, .22, .17, .15, .36, g); ell(blk, 0, .82, -.3, .15, .07, .34, g); ell(chr, 0, .52, 0, .13, .15, .3, g); ell(mb, 0, .6, -.74, .1, .05, .26, g); ell(mb, 0, .66, .78, .1, .05, .2, g);
  tube(chr, .03, .03, .72, 0, .7, .6, g, .32); tube(blk, .025, .025, .78, 0, 1.02, .5, g, 0, Math.PI / 2);
  ell(M(0xfff4c8, { emissive: 0xb09040, noTex: true }), 0, .92, .74, .08, .08, .05, g); tube(chr, .045, .055, .6, .15, .42, -.4, g, Math.PI / 2 + .12);
  mergeStatic(g); const box = addBox(x, z, .4, 1);
  const c = { g, moto: true, bat: false, taken: false, hood: new THREE.Group(), mark: new THREE.Object3D(), pos: new V3(x, 1.5, z), box }; vehBox(c); cars.push(c); addDriveInt(c); return c;
}
for (const c of cars.slice()) if (!c.burnt) addDriveInt(c);
{ // vehículos garantizados cerca del helicóptero caído, la plaza y el muelle
  const spot = (cands) => cands.find(([dx, dz]) => !boxHit(CITY.x + dx, CITY.z + dz, 2.4));
  let s = spot([[-16, -3], [-12, 3], [-8, -3], [-42, 3]]); if (s) { const c = car(CITY.x + s[0], CITY.z + s[1], Math.PI / 2, { c: 0x2a6ac0 }); addDriveInt(c); }
  s = spot([[-36, 9], [-40, -6], [-24, 8], [-20, -8]]); if (s) moto(CITY.x + s[0], CITY.z + s[1], 0, 0xc0392b);
  s = spot([[3, 30], [-3, 36], [3, 44], [-3, 20]]); if (s) moto(CITY.x + s[0], CITY.z + s[1], Math.PI, 0x2a2a2a);
  s = spot([[-3, 74], [3, 70], [8, 78], [-8, 78]]); if (s) { const c = car(CITY.x + s[0], CITY.z + s[1], 0, { c: 0xe0e0d8 }); addDriveInt(c); }
  s = spot([[60, -20], [57, -30], [63, -10], [57, 10]]); if (s) moto(CITY.x + s[0], CITY.z + s[1], 0, 0xd8a020);
}

// ---------- Armas robadas a los robots: botín en el suelo y cofres robot ----------
const drops = [], gCell = new THREE.CylinderGeometry(.07, .07, .22, 8);
function dropModel(id, g) {
  if (id === 'laser') { tube(M(0x2b2f36, { noTex: true }), .05, .06, .7, 0, 0, 0, g, Math.PI / 2); ell(M(0x50565f, { noTex: true }), 0, .02, .15, .09, .08, .2, g); ell(B(0x6fe0ff), 0, .08, -.05, .05, .05, .12, g); tube(M(0x2b2f36), .025, .025, .2, 0, -.1, .2, g, .3); }
  else if (id === 'hammer') { tube(M(0x2b2f36, { noTex: true }), .04, .04, .9, 0, 0, 0, g, Math.PI / 2); ell(M(0x4e5a48, { noTex: true }), 0, 0, -.45, .2, .17, .17, g); ell(B(0xff8a20), 0, 0, -.45, .21, .05, .05, g); }
  else for (let k = 0; k < 3; k++) { mesh(gCell, B(0x6fe0ff), (k - 1) * .16, 0, 0, g); }
}
function dropItem(pos, id, n) {
  const g = new THREE.Group(); g.position.set(pos.x + rand(-.5, .5), baseH(pos.x, pos.z) + .45, pos.z + rand(-.5, .5)); scene.add(g); dropModel(id, g);
  const ring = mesh(new THREE.TorusGeometry(.45, .03, 4, 20), B(id === 'hammer' ? 0xff8a20 : 0x6fe0ff, { transparent: true, opacity: .7 }), 0, -.38, 0, g); ring.rotation.x = Math.PI / 2;
  const d = { g, id, n, life: 120, base: g.position.y };
  d.int = { pos: g.position, r: 3.2, on: () => !d.taken && !P.drive, label: () => `Tomar: ${ITEMS[id].n}${n > 1 ? ' ×' + n : ''}`, act: () => takeDrop(d) };
  ints.push(d.int); drops.push(d); return d;
}
function takeDrop(d) {
  d.taken = true; scene.remove(d.g); ints.splice(ints.indexOf(d.int), 1); drops.splice(drops.indexOf(d), 1);
  const had = inv[d.id] > 0; give(d.id, d.n); sfx.pick(); stats.stolen = (stats.stolen || 0) + 1;
  if (d.id === 'laser' && !had) { equip('laser'); toast('¡Le robaste el rifle láser a un robot! Clic para disparar. Usa celdas de energía.', true); if (!inv.cell) give('cell', 6); }
  if (d.id === 'hammer' && !had) { equip('hammer'); toast('¡Le arrancaste el martillo a un Bruto! Lento pero devastador.', true); }
}
function robotDrop(a, p) {
  const r = Math.random();
  if (a.boss) { dropItem(p, inv.laser ? 'cell' : 'laser', inv.laser ? 10 : 1); return; }
  if (a.type === 'scout') { if (!inv.laser && r < .35) dropItem(p, 'laser', 1); else if (r < .5) dropItem(p, 'cell', 3); }
  else if (a.type === 'brute') { if (!inv.hammer && r < .6) dropItem(p, 'hammer', 1); else if (r < .7) dropItem(p, 'cell', 5); }
  else if (a.type === 'drone') { if (r < .5) dropItem(p, 'cell', 2); }
  else { if (!inv.laser && r < .08) dropItem(p, 'laser', 1); else if (r < .3) dropItem(p, 'cell', 3); }
  if (!flags.dropTip && drops.length) { flags.dropTip = true; setTimeout(() => toast('¡El robot soltó algo! Acércate y tómalo con E', true), 500); }
}
function updDrops(dt, t) {
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.life -= dt; d.g.rotation.y += dt * 1.6; d.g.position.y = d.base + Math.sin(t * 3 + i) * .08;
    if (d.life <= 0) { scene.remove(d.g); ints.splice(ints.indexOf(d.int), 1); drops.splice(i, 1); } }
  if (pBeamT > 0) { pBeamT -= dt; if (pBeamT <= 0) pBeam.visible = false; }
}
// Disparo del rifle láser
const pBeam = mesh(gLaser, B(0x6fe0ff), 0, -99, 0, scene); pBeam.visible = false; pBeam.scale.x = pBeam.scale.y = .35; let pBeamT = 0;
const tgPos = (kind, o) => kind === 'alien' ? _b.copy(o.g.position).setY(o.g.position.y + 1.3 * o.sc) : kind === 'animal' ? _b.copy(o.g.position).setY(o.g.position.y + o.h) : kind === 'tribal' ? _b.copy(o.g.position).setY(o.g.position.y + 1.1) : kind === 'struct' ? _b.copy(o.pts[0]) : kind === 'gen' ? _b.copy(o.pos).setY(o.pos.y + 3) : kind === 'tree' ? _b.set(o.x, o.g.position.y + 1.3, o.z) : o.pos ? _b.copy(o.pos) : null;
function fireLaser(w) {
  if (!inv.cell) { toast('Sin celdas de energía: las sueltan los robots y hay en los cofres robot', true); return; }
  inv.cell--; hudDirty = true; const dir = lookDir(), from = _a.copy(camera.position).addScaledVector(dir, .8).add(_d.set(0, -.15, 0));
  let tg = aimTarget(55); if (tg && (tg.kind === 'ore' || tg.kind === 'block' || tg.kind === 'tree')) tg = null;
  const to = tg ? tgPos(tg.kind, tg.o) : _b.copy(camera.position).addScaledVector(dir, 55);
  laserBetween(pBeam, from, to); pBeamT = .07; tone(1700, .14, 'sawtooth', .06, 400);
  if (tg) { burst(to, 0x6fe0ff, 6, 2, .06); applyHit(tg.kind, tg.o, w.dmg * (eq.acc === 'fang' ? 1.25 : 1), w); }
}
// Cofres robot: guardan armas y celdas. Los vigilan los generadores y la ciudad.
const caches = [];
function makeCache(x, z, parent, city) {
  const g = new THREE.Group(); g.position.set(x, city ? 1 : H(x, z), z); g.rotation.y = rand(0, 6); parent.add(g);
  const mb = M(0x3a4250, { noTex: true }), dk = M(0x23272e, { noTex: true });
  mesh(new THREE.BoxGeometry(1.3, .6, .8), mb, 0, .3, 0, g); const lid = new THREE.Group(); lid.position.set(0, .6, -.4); g.add(lid);
  const lm = mesh(new THREE.CylinderGeometry(.4, .4, 1.3, 12, 1, false, 0, Math.PI), mb, 0, 0, .4, lid); lm.rotation.z = Math.PI / 2;
  const glow = mesh(new THREE.BoxGeometry(1.32, .05, .05), B(0xff3b30), 0, .45, .41, g); mesh(new THREE.BoxGeometry(.2, .2, .05), dk, 0, .35, .42, g);
  const c = { g, lid, glow, x, z, city, i: caches.length, open: false }; addCol(city ? x : x, z, .8); caches.push(c);
  ints.push({ pos: new V3(x, g.position.y + .6, z), r: 3, on: () => !c.open && !flags['cache' + c.i] && (city ? cityG.visible : !cityG.visible && !P.cave) && !P.drive, label: () => 'Forzar el cofre robot', act: () => openCache(c) });
  return c;
}
function openCache(c) {
  c.open = true; flags['cache' + c.i] = true; c.lid.rotation.x = -1.6; c.glow.material = B(0x40ff80); noise(.3, .3, 1200); tone(300, .2, 'square', .06, 600);
  const p = new V3(c.x, 0, c.z); if (!inv.laser) dropItem(p, 'laser', 1); dropItem(p, 'cell', 8); if (Math.random() < .5) dropItem(p, 'scrap', 3);
  toast('Abriste el cofre robot');
}
for (const k of ['selva', 'desierto', 'pantano', 'montanas']) { const p = GENPOS[k], a = rand(0, 6.28); makeCache(p.x + Math.cos(a) * 4.5, p.z + Math.sin(a) * 4.5, scene, false); }
for (const [P0, dx, dz] of [[JAM, 9, 7], [POLICE, -7, 9], [GAS, 8, -6]]) { let x = P0.x + dx, z = P0.z + dz; for (let k = 0; k < 12 && boxHit(x, z, 1.4); k++) { x += rand(-3, 3); z += rand(-3, 3); } makeCache(x, z, cityG, true); }
function setCaches() { for (const c of caches) { c.open = !!flags['cache' + c.i]; c.lid.rotation.x = c.open ? -1.6 : 0; c.glow.material = B(c.open ? 0x40ff80 : 0xff3b30); } }

// ---------- Construcción: muros, trampas, torres y torretas ----------
const builds = [], bboxes = [];
const BUILD = {
  wall: { n: 'Muro de madera', max: 40, refund: { wood: 2 } }, spikes: { n: 'Trampa de pinchos', max: 12, refund: { wood: 1, stone: 1 } },
  tower: { n: 'Torre de vigilancia', max: 3, refund: { wood: 6, rope: 1 } }, turret: { n: 'Torreta de chatarra', max: 4, refund: { scrap: 3, copper: 1 } },
};
function bboxHit(x, z, m = 0) { for (const b of bboxes) if (b.on && Math.abs(x - b.x) < b.hw + m && Math.abs(z - b.z) < b.hd + m) return b; return null; }
function makeBuild(type, x, z, rot, uses) {
  const g = new THREE.Group(), y = baseH(x, z); g.position.set(x, y, z); g.rotation.y = rot; scene.add(g);
  const b = { type, x, z, rot, g, cols: [], uses: uses == null ? 3 : uses, cd: 0 }, wood = M(0x7a5434, { map: GFX.bark }), dk = M(0x2b2f36, { noTex: true });
  if (type === 'wall') {
    for (let i = 0; i < 8; i++) { const lx = -1.4 + i * .4, h = 2.1 + (i % 3) * .15; tube(wood, .17, .19, h, lx, h / 2, 0, g); cone(wood, .17, .35, lx, h + .17, 0, g); }
    for (const yy of [.6, 1.5]) tube(M(0x5a3e26, { map: GFX.bark }), .07, .07, 3.3, 0, yy, .2, g, 0, Math.PI / 2);
    const along = Math.abs(Math.cos(rot)) > .5; b.box = { x, z, hw: along ? 1.6 : .3, hd: along ? .3 : 1.6, on: true }; bboxes.push(b.box);
  } else if (type === 'spikes') {
    mesh(new THREE.BoxGeometry(1.8, .1, 1.8), wood, 0, .05, 0, g);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const c = cone(M(0x8a8a86, { noTex: true }), .07, .45, -.6 + i * .4, .3, -.6 + j * .4, g); c.rotation.set(rand(-.2, .2), 0, rand(-.2, .2)); }
  } else if (type === 'tower') {
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { tube(wood, .12, .14, 3.4, lx, 1.7, lz, g); b.cols.push(addCol(x + Math.cos(rot) * lx + Math.sin(rot) * lz, z - Math.sin(rot) * lx + Math.cos(rot) * lz, .18)); }
    mesh(new THREE.BoxGeometry(2.5, .16, 2.5), wood, 0, 3.1, 0, g);
    for (const [lx, lz, w, d] of [[0, -1.2, 2.5, .08], [0, 1.2, 2.5, .08], [-1.2, 0, .08, 2.5]]) mesh(new THREE.BoxGeometry(w, .08, d), wood, lx, 3.9, lz, g);
    for (let k = 0; k < 7; k++) tube(wood, .04, .04, .7, 1.25, .35 + k * .45, 0, g, Math.PI / 2);
    cone(M(0x8a6a3a), 2, 1, 0, 4.9, 0, g).rotation.y = Math.PI / 4; for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tube(wood, .05, .05, 1.2, lx, 3.8, lz, g);
    b.step = addStep(x, z, 1.15, y + 3.18);
  } else if (type === 'turret') {
    tube(dk, .45, .55, .5, 0, .25, 0, g); tube(M(0x50565f, { noTex: true }), .12, .16, .7, 0, .85, 0, g);
    const head = new THREE.Group(); head.position.y = 1.35; g.add(head); ell(M(0x6c737d, { noTex: true }), 0, 0, 0, .32, .26, .32, head); ell(B(0x8fe8ff), 0, .1, .2, .08, .08, .08, head);
    tube(dk, .05, .06, .7, 0, 0, .45, head, Math.PI / 2); b.head = head; b.cols.push(addCol(x, z, .55));
  }
  b.int = { pos: new V3(x, y + .8, z), r: type === 'tower' ? 3.4 : 2.6, on: () => !P.drive && !b.dead, label: () => `Desarmar: ${BUILD[type].n}`, act: () => removeBuild(b, true) };
  mergeStatic(g); shadeNew(g); ints.push(b.int); builds.push(b); return b;
}
function removeBuild(b, refund) {
  b.dead = true; scene.remove(b.g); ints.splice(ints.indexOf(b.int), 1); builds.splice(builds.indexOf(b), 1);
  if (b.box) { b.box.on = false; bboxes.splice(bboxes.indexOf(b.box), 1); } b.cols.forEach(c => c.on = false); if (b.step) b.step.on = () => false;
  if (refund) { for (const k in BUILD[b.type].refund) give(k, BUILD[b.type].refund[k]); toast(`Desarmaste: ${BUILD[b.type].n}`); noise(.2, .2, 1500); }
}
function placeBuild(type) {
  if (P.cave || P.drive) { toast('Aquí no se puede construir'); return false; }
  if (builds.filter(b => b.type === type).length >= BUILD[type].max) { toast(`Ya tienes el máximo de ${BUILD[type].n.toLowerCase()} (${BUILD[type].max})`); return false; }
  const rot = Math.round(P.yaw / (Math.PI / 2)) * (Math.PI / 2), [x, z] = frontSpot(type === 'tower' ? 3.6 : 2.6);
  if ((!cityG.visible && H(x, z) < SEA + .2) || boxHit(x, z, type === 'wall' ? .2 : 1) || bboxHit(x, z, .3) || colliders.some(c => c.on && Math.hypot(c.x - x, c.z - z) < c.r + (type === 'wall' ? .4 : 1))) { toast('No hay espacio libre aquí: mira hacia un lugar despejado'); return false; }
  makeBuild(type, x, z, rot); stats.built = (stats.built || 0) + 1;
  if (!flags['bt_' + type]) { flags['bt_' + type] = true; toast({ wall: 'Muro listo: los robots no pueden atravesarlo. Gira para construir en otra dirección.', spikes: 'Trampa lista: daña a los robots que la pisan (3 usos).', tower: 'Torre lista: camina debajo para subir. Desde arriba los robots de tierra no te alcanzan.', turret: 'Torreta lista: dispara sola a los robots cercanos.' }[type], true); }
}
const turBeam = mesh(gLaser, B(0x8fe8ff), 0, -99, 0, scene); turBeam.visible = false; turBeam.scale.x = turBeam.scale.y = .3; let turBeamT = 0;
function updBuilds(dt) {
  if (turBeamT > 0) { turBeamT -= dt; if (turBeamT <= 0) turBeam.visible = false; }
  for (let i = builds.length - 1; i >= 0; i--) { const b = builds[i]; b.cd -= dt;
    if (b.type === 'spikes' && b.cd <= 0) for (const a of aliens) { if (a.dead || a.type === 'drone' || a.boss) continue; if (Math.abs(a.g.position.x - b.x) < 1 && Math.abs(a.g.position.z - b.z) < 1) { hitAlien(a, 35, _a.set(b.x, 0, b.z)); b.cd = 1; b.uses--; burst(_tmp.set(b.x, b.g.position.y + .5, b.z), 0xffd35a, 8, 3, .08); if (b.uses <= 0) { removeBuild(b, false); toast('Una trampa de pinchos se rompió'); } break; } }
    else if (b.type === 'turret') { let best = null, bd = 20 * 20; for (const a of aliens) { if (a.dead || a.flee) continue; const d2 = (a.g.position.x - b.x) ** 2 + (a.g.position.z - b.z) ** 2; if (d2 < bd) { bd = d2; best = a; } }
      if (best) { const ang = Math.atan2(best.g.position.x - b.x, best.g.position.z - b.z) - b.rot; b.head.rotation.y = ang; if (b.cd <= 0) { b.cd = 1.1; const from = b.head.getWorldPosition(_a), to = _b.copy(best.g.position).setY(best.g.position.y + 1.2 * best.sc); laserBetween(turBeam, from, to); turBeamT = .08; hitAlien(best, best.boss ? 6 : 14, from); if (b.g.position.distanceTo(P.pos) < 40) tone(1500, .08, 'sawtooth', .03, 700); } } }
  }
}
function clearBuilds() { while (builds.length) removeBuild(builds[0], false); for (const d of drops.slice()) { d.life = 0; } }
function loadBuilds(list) { (list || []).forEach(q => makeBuild(q[0], q[1], q[2], q[3], q[4])); setCaches(); }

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
function pauseGame() { const sb = $('saveBtn'); if (sb) sb.textContent = 'Guardar partida'; const sm = $('saveMenu'); if (sm) sm.textContent = 'Guardar y salir al menú'; mouseDown = false; for (const k in keys) keys[k] = false; $('pause').classList.add('on'); $('restart').textContent = 'Salir sin guardar'; restartArm = false; if (document.exitPointerLock && locked) document.exitPointerLock(); }
function resumeGame() { $('pause').classList.remove('on'); lock(); }
let restartArm = false;
$('resume').addEventListener('click', resumeGame);
$('restart').addEventListener('click', () => { if (!restartArm) { restartArm = true; $('restart').textContent = '¿Seguro? Lo no guardado se pierde · clic otra vez'; return; } location.reload(); });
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
  if (state === 'cine') { if (!e.repeat && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) endCine(true); return; }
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
    case 'KeyE': { if (P.drive) { exitCar(); break; } const it = focusInteract(); if (it) it.act(); break; }
    case 'KeyI': case 'Tab': openUI('pack', 'inv'); break;
    case 'KeyC': openUI('pack', 'craft'); break;
    case 'KeyM': openUI('map'); break;
    case 'KeyF': eatBest(); break;
    case 'KeyL': if (eq.acc === 'lamp') { lampOn = !lampOn; tone(1200, .05, 'square', .04); } else toast(inv.lamp ? 'Equipa la linterna en el inventario (I)' : 'No tienes linterna'); break;
    case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4': case 'Digit5': case 'Digit6': case 'Digit7': case 'Digit8': case 'Digit9': equip(HOT()[+e.code.slice(5) - 1]); break;
    case 'KeyG': useEMP(); break;
    case 'KeyH': if (P.drive) exitCar(); else horseKey(); break;
  }
});
addEventListener('keyup', e => keys[e.code] = false);
// ---------- Controles táctiles (solo celulares y tabletas) ----------
const TOUCH = matchMedia('(hover: none) and (pointer: coarse)').matches;
const TM = { on: false, x: 0, y: 0, run: false };
const pressKey = code => dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
const releaseKey = code => dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
function goFull() { if (!TOUCH) return; try { const d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen; if (f && !document.fullscreenElement) { const r = f.call(d); if (r && r.catch) r.catch(() => {}); } if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }
if (TOUCH) {
  noLock = true; document.body.classList.add('touch');
  if (!OPT_HQ_SET()) { try { const o = JSON.parse(localStorage.getItem('us_opt') || '{}'); if (o.hqUser === undefined) { o.hq = false; localStorage.setItem('us_opt', JSON.stringify(o)); } } catch (e) {} }
  const tc = document.createElement('div'); tc.id = 'tc';
  tc.innerHTML = `<div id="joy"><div id="joyK"></div></div>
  <div id="tbtns">
    <button data-k="attack" class="tb xl" aria-label="Atacar">⚔</button>
    <button data-k="Space" class="tb mid" aria-label="Saltar">⤒</button>
    <button data-k="KeyE" class="tb mid" aria-label="Usar">E</button>
    <button data-k="weapon" class="tb sm" aria-label="Cambiar arma">⇄</button>
    <button data-k="KeyF" class="tb sm" aria-label="Comer">🍖</button>
    <button data-k="KeyH" class="tb sm" aria-label="Caballo">🐎</button>
    <button data-k="KeyG" class="tb sm" aria-label="Pulso EMP">⚡</button>
    <button data-k="KeyL" class="tb sm" aria-label="Linterna">🔦</button>
  </div>
  <div id="ttop"><button data-k="KeyI" class="tb sm" aria-label="Mochila">🎒</button><button data-k="KeyC" class="tb sm" aria-label="Fabricar">🔨</button><button data-k="KeyM" class="tb sm" aria-label="Mapa">🗺</button><button data-k="KeyP" class="tb sm" aria-label="Pausa">⏸</button></div>
  <button id="tno" class="tb">Ahora no</button>`;
  document.body.appendChild(tc);
  const joy = $('joy'), knob = $('joyK'); let joyId = null, jx = 0, jy = 0;
  const joyMove = (cx, cy) => { const R = joy.clientWidth / 2, dx = cx - jx, dy = cy - jy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / R); const nx = dx / d * k, ny = dy / d * k; knob.style.transform = `translate(${nx * R}px, ${ny * R}px)`; TM.on = k > .18; TM.x = nx; TM.y = -ny; TM.run = k > .93 && -ny > .6; };
  joy.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; joyId = t.identifier; const r = joy.getBoundingClientRect(); jx = r.left + r.width / 2; jy = r.top + r.height / 2; joyMove(t.clientX, t.clientY); }, { passive: false });
  joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === joyId) joyMove(t.clientX, t.clientY); }, { passive: false });
  const joyEnd = e => { for (const t of e.changedTouches) if (t.identifier === joyId) { joyId = null; TM.on = TM.run = false; TM.x = TM.y = 0; knob.style.transform = ''; } };
  joy.addEventListener('touchend', joyEnd); joy.addEventListener('touchcancel', joyEnd);
  // mirar: arrastrar sobre la pantalla
  const looks = {};
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    if (state === 'intro' || state === 'cine') { pressKey('Enter'); return; }
    if (dlg) { dlgNext(); return; }
    for (const t of e.changedTouches) looks[t.identifier] = [t.clientX, t.clientY];
  }, { passive: false });
  canvas.addEventListener('touchmove', e => {
    e.preventDefault(); if ((state !== 'play' && state !== 'ending') || uiOpen || paused()) return;
    for (const t of e.changedTouches) { const l = looks[t.identifier]; if (!l) continue; P.yaw -= (t.clientX - l[0]) * .0052; P.pitch = clamp(P.pitch - (t.clientY - l[1]) * .0052, -1.45, 1.45); l[0] = t.clientX; l[1] = t.clientY; }
  }, { passive: false });
  const lookEnd = e => { for (const t of e.changedTouches) delete looks[t.identifier]; };
  canvas.addEventListener('touchend', lookEnd); canvas.addEventListener('touchcancel', lookEnd);
  // botones
  const nextWeapon = () => { const h = HOT().filter(k => k === 'hand' || inv[k] > 0), i = h.indexOf(eq.weapon || 'hand'); equip(h[(i + 1) % h.length]); };
  tc.querySelectorAll('[data-k]').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation(); b.classList.add('on');
      if (dlg && (k === 'KeyE' || k === 'attack' || k === 'Space')) { dlgNext(); return; }
      if (k === 'attack') { mouseDown = true; if (state === 'play' || state === 'ending') attack(); }
      else if (k === 'Space') keys.Space = true;
      else if (k === 'weapon') nextWeapon();
      else pressKey(k);
    }, { passive: false });
    const up = e => { e.preventDefault(); b.classList.remove('on'); if (k === 'attack') mouseDown = false; else if (k === 'Space') keys.Space = false; };
    b.addEventListener('touchend', up); b.addEventListener('touchcancel', up);
  });
  $('tno').addEventListener('touchstart', e => { e.preventDefault(); dlgNo(); }, { passive: false });
  $('dlg').addEventListener('touchstart', e => { e.preventDefault(); if (dlg && !(dlg.choice && dlg.i === dlg.lines.length - 1 && e.target.id === 'tno')) dlgNext(); }, { passive: false });
  $('cine').addEventListener('touchstart', e => { e.preventDefault(); pressKey('Enter'); }, { passive: false });
  $('slots').addEventListener('touchstart', e => { const s = e.target.closest('[data-i]'); if (!s) return; e.preventDefault(); equip(HOT()[+s.dataset.i]); }, { passive: false });
}
function OPT_HQ_SET() { try { return JSON.parse(localStorage.getItem('us_opt') || '{}').hqUser !== undefined; } catch (e) { return false; } }
// muestra u oculta los controles según el momento del juego
function updTouchUI() {
  if (!TOUCH) return;
  const play = (state === 'play' || state === 'ending') && !uiOpen && !paused() && !$('dead').classList.contains('on');
  document.body.classList.toggle('tplay', play);
  document.body.classList.toggle('tchoice', !!(dlg && dlg.choice && dlg.i === dlg.lines.length - 1));
  document.body.classList.toggle('portrait', innerHeight > innerWidth);
}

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
  if (id === 'emp') { useEMP(); return; }
  const it = ITEMS[id]; if (!it || !inv[id]) return;
  if (it.t === 'food' && P.food > 98 && !(it.hp > 0 && P.hp < 100)) { toast('No tienes hambre'); return; }
  if (it.t === 'med' && P.hp >= 100) { toast('Tu salud está completa'); return; }
  inv[id]--; if (it.food) P.food = Math.min(100, P.food + it.food); if (it.hp) P.hp = clamp(P.hp + it.hp, 1, 100);
  sfx.eat(); toast(`${it.t === 'med' ? 'Usaste' : 'Comiste'}: ${it.n}`); hudDirty = true;
}
function eatBest() { const f = ['stew', 'soup', 'cooked', 'roastcorn', 'carrot', 'corn', 'berries', 'tuna', 'mush', 'ration', 'meat'].find(k => inv[k] > 0); if (f) consume(f); else toast('No tienes comida. Busca bayas, hongos o caza.'); }
const nearFire = () => (fire.visible && fire.position.distanceTo(P.pos) < 5) || (cityG.visible && campFire.position.distanceTo(P.pos) < 5);
const RECIPES = [
  { id: 'fire', c: 'Campamento', n: 'Fogata', d: 'Calienta, cura, funde metal y ahuyenta a los robots.', need: { wood: 5, stone: 3 }, unlock: () => reached('fire'), done: () => fire.visible, make: placeFire },
  { id: 'shelter', c: 'Campamento', n: 'Refugio', d: 'Te protege de la tormenta. De noche puedes dormir en él hasta el amanecer.', need: { wood: 8, rope: 3 }, unlock: () => reached('night'), done: () => shelter.visible, make: placeShelter },
  { id: 'rope', c: 'Materiales', n: 'Cuerda', d: 'Trenza 2 fibras.', need: { fiber: 2 }, unlock: () => true, make: () => give('rope', 1) },
  { id: 'ingot', c: 'Materiales', n: 'Lingote de hierro', d: 'Funde mineral de hierro con carbón. Junto a la fogata.', need: { iron: 2, coal: 1 }, unlock: () => reached('mine'), near: nearFire, make: () => { give('ingot', 1); stats.ingots++; } },
  { id: 'spear', c: 'Armas y herramientas', n: 'Lanza', d: 'Arma de gran alcance. Daño 32.', need: { wood: 4, stone: 3 }, unlock: () => reached('spear'), done: () => inv.spear > 0, make: () => { give('spear', 1); flags.spear = true; equip('spear'); } },
  { id: 'pick', c: 'Armas y herramientas', n: 'Pico de piedra', d: 'Para picar vetas de minerales en las cuevas.', need: { wood: 3, stone: 3, rope: 1 }, unlock: () => reached('tomas'), done: () => inv.pick > 0 || inv.ironpick > 0, make: () => { give('pick', 1); equip('pick'); } },
  { id: 'ironpick', c: 'Armas y herramientas', n: 'Pico de hierro', d: 'Rompe cristal y hielo.', need: { ingot: 2, wood: 2, rope: 1 }, unlock: () => reached('ingot'), done: () => inv.ironpick > 0, make: () => { give('ironpick', 1); equip('ironpick'); } },
  { id: 'bow', c: 'Armas y herramientas', n: 'Arco', d: 'Dispara flechas a distancia (clic). Daño 30.', need: { wood: 4, rope: 2 }, unlock: () => reached('spear'), done: () => inv.bow > 0, make: () => { give('bow', 1); equip('bow'); } },
  { id: 'arrow', c: 'Armas y herramientas', n: '4 flechas', d: 'Munición para el arco.', need: { wood: 1, stone: 1, feather: 1 }, unlock: () => reached('spear'), make: () => give('arrow', 4) },
  { id: 'sword', c: 'Armas y herramientas', n: 'Espada de hierro', d: 'Rápida y fuerte. Daño 40.', need: { ingot: 3, wood: 1, hide: 1 }, unlock: () => reached('ingot'), done: () => inv.sword > 0, make: () => { give('sword', 1); equip('sword'); } },
  { id: 'emp', c: 'Armas y herramientas', n: 'Pulso EMP', d: 'Tecla G: destruye a todos los robots a 14 m.', need: { crystal: 1, copper: 2, scrap: 2 }, unlock: () => reached('radio'), make: () => { give('emp', 1); flags.empMade = true; } },
  { id: 'coat', c: 'Ropa', n: 'Abrigo de piel', d: 'Ropa para el frío de los Picos Helados.', need: { hide: 3 }, unlock: () => true, done: () => inv.coat > 0, make: () => { give('coat', 1); equip('coat'); } },
  { id: 'copperarmor', c: 'Ropa', n: 'Armadura de cobre', d: 'Reduce el daño un 50 %.', need: { copper: 5, hide: 2, rope: 1 }, unlock: () => reached('ingot'), done: () => inv.copperarmor > 0, make: () => { give('copperarmor', 1); equip('copperarmor'); } },
  { id: 'cook', c: 'Comida y medicina', n: 'Carne asada', d: 'Asa 1 carne cruda junto a la fogata.', need: { meat: 1 }, unlock: () => true, near: nearFire, make: () => give('cooked', 1) },
  { id: 'stew', c: 'Comida y medicina', n: 'Guiso de hongos', d: 'Carne y hongos junto a la fogata. +55 hambre, +15 salud.', need: { meat: 1, mush: 2 }, unlock: () => true, near: nearFire, make: () => give('stew', 1) },
  { id: 'bandage', c: 'Comida y medicina', n: 'Venda', d: '+40 salud. Hecha con 3 fibras.', need: { fiber: 3 }, unlock: () => true, make: () => give('bandage', 1) },
  { id: 'roastcorn', c: 'Comida y medicina', n: 'Maíz asado', d: 'Asa 1 maíz junto a la fogata. +30 hambre, +6 salud.', need: { corn: 1 }, unlock: () => true, near: nearFire, make: () => give('roastcorn', 1) },
  { id: 'soup', c: 'Comida y medicina', n: 'Sopa de verduras', d: 'Zanahorias y maíz junto a la fogata. +50 hambre, +14 salud.', need: { carrot: 2, corn: 1 }, unlock: () => true, near: nearFire, make: () => give('soup', 1) },
  { id: 'plot', c: 'Granja y caballos', n: 'Huerto', d: 'Un cantero para sembrar maíz o zanahorias (las semillas salen de los arbustos de bayas). Hasta 8.', need: { wood: 4, stone: 2 }, unlock: () => true, done: () => plots.filter(p => !p.dead).length >= 8, make: placePlot },
  { id: 'tree', c: 'Granja y caballos', n: 'Plantar árbol', d: 'Planta un brote frente a ti. Crece en unos minutos y luego se puede talar.', need: { sapling: 1 }, unlock: () => true, make: placeSapling },
  { id: 'saddle', c: 'Granja y caballos', n: 'Montura', d: 'Para montar un caballo domado (dale de comer a uno salvaje). Tecla H: montar, bajar o silbar.', need: { hide: 2, rope: 2, wood: 1 }, unlock: () => true, done: () => inv.saddle > 0, make: () => give('saddle', 1) },
  { id: 'b_wall', c: 'Construcción', n: 'Muro de madera', d: 'Un tramo de empalizada de 3 m frente a ti. Los robots no lo atraviesan. Gira para orientarlo.', need: { wood: 4 }, unlock: () => true, make: () => placeBuild('wall') },
  { id: 'b_spikes', c: 'Construcción', n: 'Trampa de pinchos', d: 'Daña a los robots que la pisan. Aguanta 3 golpes.', need: { wood: 3, stone: 2 }, unlock: () => true, make: () => placeBuild('spikes') },
  { id: 'b_tower', c: 'Construcción', n: 'Torre de vigilancia', d: 'Camina debajo para subir. Desde arriba ves lejos y los robots de tierra no te alcanzan.', need: { wood: 12, rope: 3 }, unlock: () => true, make: () => placeBuild('tower') },
  { id: 'b_turret', c: 'Construcción', n: 'Torreta de chatarra', d: 'Dispara sola a los robots a 20 m. Se arma con chatarra de robots.', need: { scrap: 6, copper: 2, crystal: 1 }, unlock: () => true, make: () => placeBuild('turret') },
  { id: 'cells', c: 'Armas y herramientas', n: '6 celdas de energía', d: 'Munición para el rifle láser robado.', need: { scrap: 2, copper: 1 }, unlock: () => inv.laser > 0, make: () => give('cell', 6) },
  { id: 'salve', c: 'Comida y medicina', n: 'Ungüento de hongos', d: '+30 salud al usarlo.', need: { mush: 3 }, unlock: () => true, make: () => give('salve', 1) }
];
const canPay = need => Object.keys(need).every(k => (inv[k] || 0) >= need[k]);
function craft(id) {
  const r = RECIPES.find(r => r.id === id); if (!r || !r.unlock() || (r.done && r.done()) || !canPay(r.need)) return;
  if (r.near && !r.near()) { toast('Acércate a una fogata encendida'); return; }
  for (const k in r.need) inv[k] -= r.need[k]; if (r.make() === false) { for (const k in r.need) inv[k] += r.need[k]; return; } sfx.craft(); toast(`Fabricaste: ${r.n}`); hudDirty = true;
}
function frontSpot(d) { let fx = P.pos.x - Math.sin(P.yaw) * d, fz = P.pos.z - Math.cos(P.yaw) * d; if (P.cave && !caveInside(P.cave, fx, fz, 1)) { fx = P.pos.x; fz = P.pos.z; } return [fx, fz]; }
function placeFire() { const [fx, fz] = frontSpot(2.6); placeFireAt(fx, fz); flags.fire = true; }
const fireCol = addCol(0, 0, .8); fireCol.on = false;
// Refugio: techo de hojas para la tormenta y para dormir
const shelter = new THREE.Group(); shelter.visible = false; scene.add(shelter);
const shelterCols = [0, 1, 2, 3].map(() => { const c = addCol(0, 0, .2); c.on = false; return c; });
{ const th = M(0x6b8a3a), th2 = M(0x8a7a3a);
  for (const [x, z, h] of [[-1.4, -1.1, 2.4], [1.4, -1.1, 2.4], [-1.4, 1.1, 1.4], [1.4, 1.1, 1.4]]) mesh(new THREE.CylinderGeometry(.08, .1, h, 5), mTrunk, x, h / 2, z, shelter);
  mesh(new THREE.BoxGeometry(3.3, .14, 2.9), th, 0, 1.92, 0, shelter).rotation.x = .45;
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(.12, .1, 3), th2, -1.4 + i * .7, 2, 0, shelter).rotation.x = .45;
  mesh(new THREE.BoxGeometry(1.6, .12, 1), M(0x7a8a4a), 0, .1, -.2, shelter); }
function placeShelter() {
  const [x, z] = frontSpot(3.5); shelter.position.set(x, baseH(x, z), z); shelter.rotation.y = P.yaw; shelter.visible = true; shelter.updateMatrixWorld(true);
  [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]].forEach(([lx, lz], i) => { const w = shelter.localToWorld(new V3(lx, 0, lz)); Object.assign(shelterCols[i], { x: w.x, z: w.z, on: true }); });
  shelterInt.pos.set(x, shelter.position.y + 1, z); toast('Refugio listo: protege de la tormenta. De noche, E para dormir');
}
const sheltered = () => shelter.visible && Math.hypot(P.pos.x - shelter.position.x, P.pos.z - shelter.position.z) < 3.2;
// Pulso EMP
const empRing = mesh(new THREE.TorusGeometry(1, .15, 6, 40), B(0x6fe0ff, { transparent: true, opacity: .8, depthWrite: false }), 0, -99, 0, scene); empRing.rotation.x = Math.PI / 2; let empT = -1;
function useEMP() {
  if (!inv.emp) { toast(reached('radio') ? 'No tienes pulsos EMP (fabrícalos con C)' : 'No tienes pulsos EMP'); return; }
  inv.emp--; hudDirty = true; empT = 0; empRing.position.set(P.pos.x, P.pos.y + 1, P.pos.z); sfx.boom(); tone(1800, .6, 'sawtooth', .06, 200); flags.empUsed = true;
  let n = 0; for (const a of aliens) if (!a.dead && a.g.position.distanceTo(P.pos) < 14) { hitAlien(a, a.boss ? 160 : 999); n++; }
  for (const st of structs) if (!st.dead && st.on() && st.pts[0].distanceTo(P.pos) < 16) { hitStruct(st, 90, WEAP.hand); n++; }
  toast(n ? `¡Pulso EMP! ${n} robots fritos` : 'Pulso EMP… no había robots cerca');
}
// Flechas
const arrows = [], gArrow = new THREE.CylinderGeometry(.018, .018, .75, 4); gArrow.rotateX(Math.PI / 2);
function shoot() {
  if (!inv.arrow) { toast('No tienes flechas: madera, piedra y una pluma (C)'); return; }
  inv.arrow--; hudDirty = true; const dir = lookDir().clone(), m = mesh(gArrow, M(0x8a6a3a), 0, 0, 0, scene);
  m.position.copy(camera.position).addScaledVector(dir, .7); arrows.push({ m, v: dir.multiplyScalar(52), life: 3, stuck: 0 }); tone(320, .12, 'triangle', .09, 120);
}
function arrowHit(p) {
  const near = (c, r) => p.distanceToSquared(c) < r * r;
  for (const a of aliens) if (!a.dead && near(_tmp.copy(a.g.position).setY(a.g.position.y + 1.3 * a.sc), .95 * a.sc)) return ['alien', a];
  for (const a of animals) if (!a.dead && !a.fly && !a.tame && near(_tmp.copy(a.g.position).setY(a.g.position.y + a.h), a.rr + .25)) return ['animal', a];
  for (const w of tribals) if (w.st === 'hostile' && near(_tmp.copy(w.g.position).setY(w.g.position.y + 1.1), .6)) return ['tribal', w];
  for (const st of structs) if (!st.dead && st.on()) for (const q of st.pts) if (near(q, st.r + .2)) return ['struct', st];
  for (const e of eggs) if (!e.dead && nest.visible) { e.m.getWorldPosition(_tmp); if (near(_tmp, 1)) return ['egg', e]; }
  for (const k in GEN) { const G = GEN[k]; if (!G.dead && (near(_tmp.copy(G.pos).setY(G.pos.y + 1.5), 1.7) || near(_tmp.copy(G.pos).setY(G.pos.y + 4.5), 1.5))) return ['gen', G]; }
  return null;
}
function updArrows(dt) {
  for (let i = arrows.length - 1; i >= 0; i--) {
    const ar = arrows[i];
    if (ar.stuck) { ar.stuck -= dt; if (ar.stuck <= 0) { scene.remove(ar.m); arrows.splice(i, 1); } continue; }
    ar.life -= dt; let done = false;
    for (let k = 0; k < 3 && !done; k++) {
      ar.v.y -= 9 * dt / 3; ar.m.position.addScaledVector(ar.v, dt / 3);
      const h = arrowHit(ar.m.position); const dmg = WEAP.bow.dmg * (eq.acc === 'fang' ? 1.25 : 1);
      if (h) { done = true; scene.remove(ar.m); arrows.splice(i, 1); applyHit(h[0], h[1], dmg); }
      else if (ar.m.position.y < baseH(ar.m.position.x, ar.m.position.z) + .05 || ar.life <= 0) { done = true; ar.stuck = 6; }
    }
    if (!done) ar.m.lookAt(_a.copy(ar.m.position).add(ar.v));
  }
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
  for (const a of animals) if (!a.dead && !a.fly && !a.tame && a.g.visible) test(_tmp.copy(a.g.position).setY(a.g.position.y + a.h), a.rr, 'animal', a);
  for (const t of trees) if (t.fall < 0 && Math.abs(t.x - eye.x) < 6 && Math.abs(t.z - eye.z) < 6) test(_tmp.set(t.x, t.g.position.y + 1.3, t.z), .75, 'tree', t);
  for (const w of tribals) if (w.st === 'hostile' && w.g.visible) test(_tmp.copy(w.g.position).setY(w.g.position.y + 1.1), .6, 'tribal', w);
  for (const st of structs) if (!st.dead && st.on()) for (const p of st.pts) test(p, st.r, 'struct', st);
  if (P.cave) { for (const o of ores) if (o.cv === P.cave && o.chunks.visible) test(o.pos, 1.15, 'ore', o); for (const b of blocks) if (b.on && b.cv === P.cave) for (const p of b.pts) test(p, 1.5, 'block', b); }
  return best;
}
function attack() {
  if (swingT > 0 || dlg || uiOpen || P.drive) return; const w = WEAP[eq.weapon || 'hand']; swingT = swingMax = w.cd;
  if (w.bow) { shoot(); return; }
  if (w.laser) { fireLaser(w); return; }
  sfx.swing();
  const tg = aimTarget(w.reach); if (!tg) return;
  applyHit(tg.kind, tg.o, w.dmg * (eq.acc === 'fang' ? 1.25 : 1), w);
}
function applyHit(kind, o, dmg, w = WEAP.bow) {
  const tg = { kind, o };
  if (tg.kind === 'alien') hitAlien(tg.o, dmg);
  else if (tg.kind === 'animal') hitAnimal(tg.o, dmg);
  else if (tg.kind === 'tribal') hitTribal(tg.o, dmg);
  else if (tg.kind === 'struct') hitStruct(tg.o, dmg, w);
  else if (tg.kind === 'ore') {
    const o = tg.o, O = ORE[o.kind]; if (!w.mine) { toast('Necesitas un pico para picar minerales (C)'); return; } if (w.mine < O.lvl) { toast('El cristal solo se rompe con un pico de hierro'); return; } if (Math.random() < .12 && P.cave) caveMob(P.cave, true);
    o.hp--; tone(900, .06, 'square', .05, 500); noise(.1, .2, 2500); burst(_tmp.copy(o.pos), O.c === 0x1c1c1e ? 0x555555 : O.c, 7, 2.5, .08); shake = .08;
    if (o.hp <= 0) { o.chunks.visible = false; o.hp = 3; o.regrow = 180; give(o.kind, o.kind === 'crystal' || o.kind === 'gold' ? 1 : (rand(1, 2.99) | 0)); stats.ores++; }
  }
  else if (tg.kind === 'block') {
    const b = tg.o; if ((w.mine || 0) < (b.kind === 'ice' ? 2 : 1)) { toast(b.kind === 'ice' ? 'Este hielo es durísimo: necesitas un pico de hierro' : 'Necesitas un pico para apartar las rocas'); return; }
    b.hp--; noise(.15, .3, 1800); burst(_tmp.copy(b.pts[(Math.random() * b.pts.length) | 0]), b.kind === 'ice' ? 0xbfefff : 0x8a7a6a, 10, 3, .12); shake = .15; if (b.hp <= 0) breakBlock(b);
  }
  else if (tg.kind === 'gen') { const G = tg.o; G.hp -= dmg; sfx.hit(); burst(_tmp.copy(G.pos).setY(G.pos.y + 3), 0xffd35a, 8, 3, .08); G.core.material.color.set(0xffffff); setTimeout(() => G.core.material.color.set(0xff3b30), 90); if (G.hp <= 0) destroyGen(G); }
  else if (tg.kind === 'egg') { const e = tg.o; e.hp -= dmg; sfx.hit(); e.m.getWorldPosition(_tmp); burst(_tmp, 0x8fe0ff, 10, 3, .08); if (e.hp <= 0) { e.dead = true; e.m.visible = false; burst(_tmp, 0x58c8ff, 24, 5, .2); sfx.boom(); } }
  else if (tg.kind === 'tree') {
    const t = tg.o; if (!w.chop) { toast(inv.axe ? 'Equipa el hacha (tecla 2) para talar' : 'Necesitas un hacha para talar'); return; }
    t.hp -= w.chop; sfx.chop(); burst(_tmp.set(t.x, t.g.position.y + 1.2, t.z), 0xa57a4c, 6, 2.5, .09); t.inner.rotation.z = .04;
    if (t.hp <= 0) { t.fall = 0; t.col.on = false; give('wood', t.wood); if (Math.random() < .5) give('sapling', 1); stats.trees++; mesh(new THREE.CylinderGeometry(.3, .36, .4, 6), mStump, t.x, t.g.position.y + .2, t.z, scene); addStep(t.x, t.z, .4, t.g.position.y + .4); }
  }
}
for (const n of npcs) ints.push({ pos: n.position.clone(), npc: n, r: 3.2, on: () => n.visible, label: () => 'Hablar con ' + n.userData.name, act: () => talk(n) });
ints.push({ pos: crate.position.clone().setY(crate.position.y + .5), r: 3, on: () => crate.visible, label: () => 'Abrir kit de supervivencia', act: () => {
  crate.visible = false; crateCol.on = false; give('axe', 1); give('lamp', 1); give('bandage', 1); equip('axe'); equip('lamp'); lampOn = false; flags.kit = true; sfx.done();
  toast('Hacha equipada (tecla 2). Linterna: L para encender.');
} });
const RADIO = new V3(C.x + 1.5, H(C.x, C.z) + 1, C.z + 2.6);
ints.push({ pos: RADIO, r: 3.6, on: () => reached('radio') && !flags.radio, label: () => inv.part >= 3 && inv.crystal >= 1 ? 'Reparar la radio' : inv.part < 3 ? `Radio dañada (faltan ${3 - inv.part} piezas)` : 'Radio: falta 1 cristal azul para la energía', act: () => {
  if (inv.part < 3 || inv.crystal < 1) { toast('Necesitas las 3 piezas de radio y 1 cristal azul'); return; }
  inv.part -= 3; inv.crystal--; sfx.radio(); flags.radio = true; hudDirty = true;
  say([['Radio', '…*estática*… Aquí Halcón‑2, patrulla costera. ¿Hay alguien en la isla?'], ['Lucía', '¡Sí! ¡Somos supervivientes de la Esperanza‑7! Somos cuatro, con un niño.'], ['Radio', 'Los vemos en el radar. Pero cuidado: hay un ejército de robots en la isla. Cuando enciendan la señal, irán todos por ustedes.'], ['Radio', 'Si tienen cristal azul, armen un pulso EMP. Lo van a necesitar.'], ['Radio', 'Después enciendan una baliza en la colina del bosque y los iremos a buscar.'], ['Tomás', 'Cristal, cobre y chatarra de robot para el EMP. Y mucha madera para la baliza. Manos a la obra.']]);
} });
const shelterInt = { pos: new V3(0, -99, 0), r: 3.6, on: () => shelter.visible && isNight() && !at('night') && !at('rescue') && !at('storm') && !storm.on, label: () => 'Dormir hasta el amanecer', act: sleep };
ints.push(shelterInt);
function sleep() {
  if (aliens.some(a => !a.dead && !a.flee && a.g.position.distanceTo(P.pos) < 30)) { toast('No puedes dormir con robots cerca', true); return; }
  fadeJump(() => { if (hour > 6.5) stats.day++; hour = 6.5; P.hp = Math.min(100, P.hp + 35); P.food = Math.max(5, P.food - 15); for (const a of aliens) if (!a.stay) a.flee = .01; toast(`Día ${stats.day}: dormiste bajo el refugio`); });
}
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
  const [w, t] = dlg.lines[dlg.i]; $('dW').textContent = w; $('dT').textContent = t; $('dlg').classList.add('on'); voice.say(w, t);
  $('dH').innerHTML = dlg.i === dlg.lines.length - 1 && dlg.choice ? (TOUCH ? 'Toca para aceptar · botón «Ahora no» para rechazar' : '<kbd>E</kbd> aceptar misión · <kbd>Q</kbd> ahora no') : (TOUCH ? 'Toca para continuar' : '<kbd>E</kbd> o clic para continuar');
}
function dlgNext() { if (!dlg) return; if (dlg.i < dlg.lines.length - 1) { dlg.i++; showDlg(); return; } const d = dlg; dlg = null; voice.stop(); $('dlg').classList.remove('on'); if (d.choice) d.choice.yes(); if (d.cb) d.cb(); }
function dlgNo() { if (!dlg || !dlg.choice || dlg.i < dlg.lines.length - 1) return; dlg = null; voice.stop(); $('dlg').classList.remove('on'); toast('Puedes volver cuando quieras.'); }

// ---------- Misiones principales ----------
let mi = 0, killBase = 0, rescueT = 0, stormT = 0;
const cvT = (cv, p) => P.cave === cv ? p : cv.ent;
const oreTg = (cv, kinds) => nearest(ores.filter(o => o.cv === cv && o.chunks.visible && kinds.includes(o.kind)).map(o => o.pos));
const MQ = [
  { id: 'talk', t: 'Habla con Lucía', d: 'Está junto a los restos de la lanzadera.', tg: () => lucia.position, ok: () => flags.talk0 },
  { id: 'kit', t: 'Recupera el kit de supervivencia', d: 'Una caja naranja salió despedida en el choque.', tg: () => crate.position, ok: () => flags.kit },
  { id: 'wood', t: 'Consigue madera', d: 'Tala árboles con el hacha: mantén pulsado el clic.', p: () => `${Math.min(inv.wood, 8)}/8 madera`, ok: () => inv.wood >= 8 },
  { id: 'gather', t: 'Reúne piedras, bayas y fibra', d: 'Piedras grises, arbustos con frutos rojos y pasto alto amarillo (fibra). Todo con E.', p: () => `${Math.min(inv.stone, 5)}/5 piedra · ${Math.min(inv.berries, 3)}/3 bayas · ${Math.min(inv.fiber, 4)}/4 fibra`, ok: () => inv.stone >= 5 && inv.berries >= 3 && inv.fiber >= 4 },
  { id: 'fire', t: 'Construye una fogata', d: 'Abre Fabricar con C. Hazla cerca de la nave.', tg: () => shuttle.position, ok: () => flags.fire },
  { id: 'spear', t: 'Fabrica una lanza', d: 'Cae la noche. Junta 4 madera y 3 piedra y fabrícala (C).', p: () => `${inv.wood}/4 madera · ${inv.stone}/3 piedra`, ok: () => flags.spear },
  { id: 'night', t: 'Sobrevive a la noche', d: 'Destruye a los robots. No se acercan al fuego. Cuidado con los lobos.', p: () => `${Math.min(stats.kills - killBase, 6)}/6 robots`, ok: () => stats.kills - killBase >= 6 },
  { id: 'tomas', t: 'Encuentra a Tomás', d: 'Lucía lo vio correr hacia el norte siguiendo un pitido.', tg: () => tomas.position, ok: () => flags.talkT },
  { id: 'pick', t: 'Fabrica un pico de piedra', d: 'Trenza cuerda con 2 fibras y fabrica el pico (C): 3 madera, 3 piedra y 1 cuerda.', p: () => `${Math.min(inv.rope, 1)}/1 cuerda · ${Math.min(inv.wood, 3)}/3 madera · ${Math.min(inv.stone, 3)}/3 piedra`, ok: () => inv.pick > 0 || inv.ironpick > 0 },
  { id: 'mine', t: 'Explora la Cueva del Bosque', d: 'Entra (E), enciende la linterna (L) y pica las vetas: rojizas = hierro, negras = carbón. Después sal.', p: () => `${Math.min(inv.iron, 4)}/4 hierro · ${Math.min(inv.coal, 2)}/2 carbón`,
    tg: () => { const cv = caves.bosque; if (P.cave !== cv) return inv.iron >= 4 && inv.coal >= 2 ? null : cv.ent; if (cv.rubble.on) return cv.rubble.pts[1]; if (inv.iron >= 4 && inv.coal >= 2) return cv.exitP; return oreTg(cv, inv.iron < 4 ? ['iron'] : ['coal']) || cv.exitP; }, ok: () => inv.iron >= 4 && inv.coal >= 2 && !P.cave },
  { id: 'ingot', t: 'Funde dos lingotes de hierro', d: 'Junto a la fogata, abre Fabricar (C): cada lingote usa 2 hierro y 1 carbón.', p: () => `${Math.min(stats.ingots, 2)}/2 lingotes`, tg: () => fire.visible ? fire.position : null, ok: () => stats.ingots >= 2 },
  { id: 'genE', t: 'Destruye el generador del este', d: 'Una valla de energía cierra la Selva de las Lluvias. Golpea el generador hasta romperlo.', p: () => genP('selva'), tg: () => GEN.selva.pos, ok: () => GEN.selva.dead },
  { id: 'nico', t: 'Encuentra a Nico en la selva', d: 'El hermanito de Lucía desapareció. Sigue las huellas hacia el este.', tg: () => VILLAGE, ok: () => flags.villageSeen },
  { id: 'trial', t: 'La prueba de los guerreros', d: 'Vence a los tres guerreros. Al caer se rinden: nadie muere hoy.', p: () => `${Math.min(stats.yield, 3)}/3 guerreros`, tg: () => { const w = tribals.find(w => w.st === 'hostile'); return w ? w.g.position : VILLAGE; }, ok: () => stats.yield >= 3 },
  { id: 'chief', t: 'Habla con Yara, la jefa', d: 'Los guerreros te respetan. Ahora te escucharán.', tg: () => yara.position, ok: () => flags.talkY },
  { id: 'raid', t: '¡Defiende la aldea!', d: 'Los robots atacan. Pelea junto a los guerreros de la Marea.', p: () => `${Math.min(stats.raidK, 6)}/6 robots`, tg: () => { const a = aliens.find(a => a.raid && !a.dead); return a ? a.g.position : VILLAGE; }, ok: () => stats.raidK >= 6 },
  { id: 'shelter', t: 'Construye un refugio', d: 'La tormenta apagó los fuegos. Fabrica un refugio (C): 8 madera y 3 cuerda.', p: () => `${Math.min(inv.wood, 8)}/8 madera · ${Math.min(inv.rope, 3)}/3 cuerda`, ok: () => shelter.visible },
  { id: 'storm', t: 'Resiste la tormenta', d: 'Quédate bajo el refugio o junto al fuego. Los robots aprovechan la oscuridad.', p: () => `${Math.ceil(Math.max(stormT, 0))} s`, tg: () => shelter.position, ok: () => flags.stormStarted && stormT <= 0 },
  { id: 'partE', t: 'Busca la pieza en las ruinas de la selva', d: 'Yara dice que los robots guardan algo brillante en las ruinas, al este.', tg: () => PARTS.selva, ok: () => flags.part_selva },
  { id: 'genS', t: 'Destruye el generador del sur', d: 'La valla del sur encierra las Dunas de Ceniza.', p: () => genP('desierto'), tg: () => GEN.desierto.pos, ok: () => GEN.desierto.dead },
  { id: 'partS', t: 'Recupera la pieza del dron caído', d: 'El calor te da hambre rápido: lleva comida. Las tunas de los cactus ayudan.', tg: () => PARTS.desierto, ok: () => flags.part_desierto },
  { id: 'ambush', t: '¡Emboscada en las dunas!', d: 'Los robots salieron de la arena. Destrúyelos.', p: () => `${Math.min(stats.ambK, 5)}/5 robots`, tg: () => { const a = aliens.find(a => a.amb && !a.dead); return a ? a.g.position : null; }, ok: () => stats.ambK >= 5 },
  { id: 'coat', t: 'Fabrica un abrigo de piel', d: 'En los Picos Helados te congelarás. Jabalíes, ciervos y osos dan cuero; Mara también tiene.', p: () => `${Math.min(inv.hide, 3)}/3 cuero`, ok: () => inv.coat > 0 || inv.armor > 0 },
  { id: 'ironpick', t: 'Fabrica un pico de hierro', d: 'La última pieza está tras una pared de hielo. Funde 2 lingotes más (hay hierro en las cuevas).', p: () => `${Math.min(inv.ingot, 2)}/2 lingotes`, ok: () => inv.ironpick > 0 },
  { id: 'genN', t: 'Destruye el generador del norte', d: 'La última valla protege los Picos Helados.', p: () => genP('montanas'), tg: () => GEN.montanas.pos, ok: () => GEN.montanas.dead },
  { id: 'partN', t: 'Entra a la Mina Helada', d: 'Rompe la pared de hielo con el pico de hierro y recupera la última pieza. Pica también cristal azul.', tg: () => { const cv = caves.montanas; return P.cave !== cv ? cv.ent : cv.wall.on ? cv.wall.pts[1] : PARTS.montanas; }, ok: () => flags.part_montanas },
  { id: 'radio', t: 'Repara la radio', d: 'Está en la cabina de la lanzadera. Necesita las 3 piezas y 1 cristal azul para la energía.', p: () => `${inv.part}/3 piezas · ${Math.min(inv.crystal, 1)}/1 cristal`, tg: () => P.cave ? P.cave.exitP : RADIO, ok: () => flags.radio },
  { id: 'emp', t: 'Fabrica un pulso EMP', d: 'Un arma contra el ejército robot: 1 cristal, 2 cobre y 2 chatarra (C). Se usa con G.', p: () => `${Math.min(inv.crystal, 1)}/1 cristal · ${Math.min(inv.copper, 2)}/2 cobre · ${Math.min(inv.scrap, 2)}/2 chatarra`, ok: () => flags.empMade },
  { id: 'tower', t: 'Derriba la torre antiaérea', d: 'Una torre robot dispara a todo lo que vuela. Está al sur del campamento: rompe el núcleo rojo de su base.', p: () => structP(towerS), tg: () => TOWER, ok: () => towerS.dead },
  { id: 'beacon', t: 'Enciende la baliza en la colina', d: 'Necesitas 10 madera y 6 piedra.', p: () => `${Math.min(inv.wood, 10)}/10 madera · ${Math.min(inv.stone, 6)}/6 piedra`, tg: () => BEACON, ok: () => flags.beacon },
  { id: 'rescue', t: 'Resiste hasta el rescate', d: 'Defiende la baliza con los guerreros de la Marea. Usa el EMP (G) si te rodean.', p: () => `${Math.ceil(Math.max(rescueT, 0))} s`, tg: () => BEACON, ok: () => rescueT <= 0 && flags.rescueStarted },
  { id: 'c3wake', t: 'Sal de entre los restos', d: 'El helicóptero cayó en plena ciudad. Busca a Lucía.', tg: () => lucia.position, ok: () => flags.c3talk },
  { id: 'c3med', t: 'Medicinas para la capitana', d: 'Vega está herida. Busca un botiquín en la farmacia de la cruz verde.', tg: () => inv.medkit ? vega.position : PHARM, ok: () => inv.medkit > 0 || flags.vegaOk },
  { id: 'c3vega', t: 'Cura a la capitana Vega', d: 'Lleva el botiquín a la capitana.', tg: () => vega.position, ok: () => flags.vegaOk },
  { id: 'c3metro', t: 'Llega al refugio del metro', d: 'Vega vio humo y una bandera en la estación de metro, al este de la avenida.', tg: () => METRO, ok: () => flags.metroSeen },
  { id: 'c3ruiz', t: 'Habla con el sargento Ruiz', d: 'Él cuida a los pocos que quedan en la ciudad.', tg: () => ruiz.position, ok: () => flags.talkRuiz },
  { id: 'c3food', t: 'Saquea el supermercado', d: 'En el refugio no queda comida. Abre las cajas del supermercado del oeste.', p: () => `${Math.min(stats.cans || 0, 4)}/4 cajas`, tg: () => nearestLoot('super') || SUPER, ok: () => (stats.cans || 0) >= 4 },
  { id: 'c3patrol', t: '¡Patrulla en la avenida!', d: 'Una patrulla robot marcha hacia el refugio. Destrúyela antes de que llegue.', p: () => `${Math.min(stats.patK || 0, 6)}/6 robots`, tg: () => { const a = aliens.find(a => a.pat && !a.dead); return a ? a.g.position : METRO; }, ok: () => (stats.patK || 0) >= 6 },
  { id: 'c3leo', t: 'Busca al mecánico del puerto', d: 'Leo arregla un barco en el muelle, al sur de la ciudad.', tg: () => leo.position, ok: () => flags.talkLeo },
  { id: 'c3fuel', t: 'Bidones de la gasolinera', d: 'El barco necesita combustible. Hay bidones en la gasolinera del puerto, al oeste. Está vigilada.', p: () => `${Math.min(inv.fuel, 3)}/3 bidones`, tg: () => nearestLoot('fuel') || GAS, ok: () => inv.fuel >= 3 },
  { id: 'c3bat', t: 'Baterías de los autos', d: 'Saca 2 baterías de los autos abandonados marcados en amarillo.', p: () => `${Math.min(inv.battery, 2)}/2 baterías`, tg: () => nearestCar(), ok: () => inv.battery >= 2 },
  { id: 'c3mia', t: '¡Alguien pide ayuda!', d: 'Se oyen gritos en el edificio derrumbado del este. Rompe los escombros y habla con quien esté atrapado.', p: () => miaS.dead ? '' : structP(miaS), tg: () => mia.position, ok: () => flags.miaSaved },
  { id: 'c3boat', t: 'Lleva todo a Leo', d: 'Combustible y baterías para el barco Gaviota.', tg: () => leo.position, ok: () => flags.boatFixed },
  { id: 'c3jam', t: 'Destruye la antena de la plaza', d: 'La antena robot bloquea el motor y la radio del barco. Rompe su núcleo. La cuida un Centinela.', p: () => structP(jammer), tg: () => JAM, ok: () => jammer.dead },
  { id: 'c3gather', t: 'Reúne a todos', d: 'Avisa al sargento Ruiz en el refugio: es hora de ir al barco.', tg: () => ruiz.position, ok: () => flags.gathered },
  { id: 'c3dock', t: '¡Defiende el muelle!', d: 'Leo calienta el motor. Aguanta mientras todos suben al barco.', p: () => `${Math.ceil(Math.max(dockT, 0))} s`, tg: () => DOCK, ok: () => flags.dockStarted && dockT <= 0 },
  { id: 'c3sail', t: 'Sube al barco', d: '¡Todos a bordo! Es hora de irse.', tg: () => CL(4.5, 116, 1), ok: () => flags.sailed }
];
const MIDX = {}; MQ.forEach((q, i) => MIDX[q.id] = i);
const at = id => mi === MIDX[id], reached = id => mi >= MIDX[id];
const genP = k => GEN[k].dead ? 'Destruido' : `Generador ${Math.max(0, Math.ceil(GEN[k].hp))}/${GEN[k].max}`;
const MSTART = {
  gather: () => toast('Pista: la fibra sale del pasto alto amarillo'),
  fire: () => toast('Nueva receta: Fogata (C)'),
  spear: () => { nightFall = true; toast('Cae la noche… se oyen motores entre los árboles', true); sfx.growl(); },
  night: () => { killBase = stats.kills; },
  tomas: () => { tomas.visible = true; say([['Lucía', '¡Lo lograste! Pero Tomás no ha vuelto. Lo vi correr hacia el norte siguiendo un pitido raro.'], ['Lucía', 'Ten cuidado. Mira el mapa (M) si te pierdes.']]); },
  pick: () => say([['Tomás', 'Para reparar la radio también vamos a necesitar metal. Hay una cueva al noroeste del campamento con vetas de hierro.'], ['Tomás', 'Trenza cuerda con fibra y fabrica un pico de piedra (C). Las vetas se pican con clic.']]),
  mine: () => toast('La Cueva del Bosque está marcada en el mapa (M)'),
  ingot: () => say([['Tomás', '¡Buen material! Y saliste vivo del derrumbe…'], ['Tomás', 'Funde el hierro junto a la fogata: cada lingote usa 2 hierro y 1 carbón. Con eso haremos herramientas de verdad.']]),
  nico: () => { prints.visible = true; nico.visible = true; placeNPC(nico, VILLAGE.x + 3, VILLAGE.z - 6); sitNPC(nico, 'sit'); cineFence(); },
  trial: () => { for (let i = 0; i < 3; i++) { const w = tribals[i]; w.st = 'hostile'; w.hp = w.max; } toast('¡Pelea! Los guerreros se rinden al caer', true); },
  chief: () => { yara.userData.ex.visible = true; setTimeout(() => tribals.forEach(w => { if (w.st === 'yield') { sitNPC(w.g, null); w.st = 'home'; } }), 3000); toast('Los guerreros te respetan. Habla con Yara.'); },
  raid: () => cineRaid(),
  shelter: () => { tribals.forEach(w => w.st = 'home'); say([['Yara', 'Pelaste por nosotros. Desde hoy eres de la Marea. Toma este amuleto: te curará las heridas más rápido.'], ['Nico', '¡Vamos! Lucía debe estar desesperada. ¡Te sigo hasta el campamento!'], ['Yara', 'Esperen… ¿sienten el viento? El cielo cambia de color.']], null, () => { give('amulet', 1); sitNPC(nico, null); placeNPC(nico, C.x - 2, C.z + 11); cineStorm(); }); },
  storm: () => { stormT = 70; flags.stormStarted = true; toast('Resiste la tormenta: los robots atacan en la oscuridad', true); },
  partE: () => { storm.on = false; storm.next = rand(300, 420); toast('La tormenta pasó. El sol vuelve a salir.'); setTimeout(() => toast('Yara: los robots guardan la pieza en las ruinas del este'), 2500); },
  coat: () => toast('Nueva receta: Abrigo de piel (3 cueros)'),
  ironpick: () => say([['Kai (radio)', 'Vi a los robots meter la última pieza en la Mina Helada, en los Picos del norte. Detrás de una pared de hielo.'], ['Tomás', 'Un pico de piedra no la va a romper. Funde 2 lingotes y fabrica un pico de hierro.']]),
  partN: () => toast('La Mina Helada está en los Picos (mira el mapa)'),
  beacon: () => { ring.visible = true; },
  rescue: () => cineRescue(),
  tower: () => cineTower(),
  c3wake: () => startEnding(),
  c3med: () => toast('La farmacia está marcada en el mapa (M)'),
  c3vega: () => toast('Lleva el botiquín a la capitana Vega'),
  c3patrol: () => cinePatrol(),
  c3leo: () => say([['Ruiz', '¡Los detuviste! Eres más valiente que todo mi escuadrón junto.'], ['Ruiz', 'Ahora ve al muelle, al sur. Leo necesita ayuda con el barco.']]),
  c3bat: () => toast('Los autos con baterías están marcados en amarillo'),
  c3mia: () => toast('Se oyen gritos al este… ¡alguien pide ayuda!', true),
  c3boat: () => toast('Vuelve con Leo al muelle'),
  c3jam: () => cineJam(),
  c3gather: () => say([['Leo (radio)', '¡El motor ruge! ¡La computadora volvió a funcionar! Trae a todos al muelle. ¡Rápido!']]),
  c3dock: () => fadeJump(() => { P.pos.set(DOCK.x - 2, 1, DOCK.z - 6); P.yaw = 0; P.pitch = 0; cineDock(); }),
  c3sail: () => { aliens.forEach(a => a.flee = .01); say([['Leo', '¡Motor listo! ¡Todos arriba! ¡Sube al barco!']]); }
};
function checkMain() {
  if (mi >= MQ.length || dlg) return;
  if (MQ[mi].ok()) {
    toast('Completado: ' + MQ[mi].t); if (MQ[mi].id === 'storm') endStorm(); sfx.done(); mi++; pendingSave = true; saveT = 0;
    const q = MQ[mi], ch = q && CHAPTERS.find(c => c.id === q.id && c.n === 2);
    if (ch) { showChapter(ch); setTimeout(() => { if (MQ[mi] === q && MSTART[q.id]) MSTART[q.id](); }, 4300); }
    else if (q && MSTART[q.id]) MSTART[q.id]();
    if (mi >= MQ.length) cineFinal(); unlockSides(); hudDirty = true;
  }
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
    desc: () => 'Un robot gigante patrulla las laderas. Es peligroso: ve preparado.', tg: () => boss && !boss.dead ? boss.g.position : SENT },
  { id: 'alpha', n: 'El lobo alfa', npc: tukan, st: 'hidden', unlock: () => reached('shelter'), reward: 'Colmillo del alfa y 4 cueros',
    desc: q => q.st === 'avail' ? 'Tukan, un cazador de la aldea, quiere hablar contigo.' : q.st === 'ret' ? 'Vuelve con Tukan a la aldea.' : 'Un lobo enorme ataca a los cazadores en el bosque, al oeste del campamento. Derríbalo.',
    tg: q => q.st === 'active' ? (alphaWolf && !alphaWolf.dead ? alphaWolf.g.position : ALPHA) : tukan.position },
  { id: 'scout', n: 'El explorador perdido', npc: yara, st: 'hidden', unlock: () => unlocked.desierto && reached('partE'), reward: 'Arco y 12 flechas',
    desc: q => q.st === 'avail' ? 'Yara te necesita en la aldea.' : q.st === 'ret' ? 'Taro está a salvo. Vuelve con Yara.' : 'Busca a Taro en las dunas del oeste. Está herido: lleva una venda (3 fibras).',
    tg: q => q.st === 'active' ? taro.position : yara.position },
  { id: 'miner', n: 'El minero del desierto', npc: bruno, st: 'hidden', unlock: () => unlocked.desierto, reward: 'Casco de minero',
    desc: q => q.st === 'avail' ? 'Alguien acampa junto a la Mina del Desierto.' : `Lleva a Bruno 5 cobre y 2 oro (${Math.min(inv.copper, 5)}/5 · ${Math.min(inv.gold, 2)}/2). Están en las cuevas.`,
    tg: q => q.st === 'active' && !(inv.copper >= 5 && inv.gold >= 2) ? (P.cave ? oreTg(P.cave, ['copper', 'gold']) || P.cave.exitP : caves.desierto.ent) : bruno.position },
  { id: 'michi', n: 'La gata de Rosa', npc: rosa, st: 'hidden', unlock: () => cityG.visible && reached('c3food'), reward: '3 raciones y 2 vendas',
    desc: q => q.st === 'avail' ? 'La abuela Rosa, en el refugio, quiere pedirte algo.' : q.st === 'ret' ? 'Lleva a Michi con la abuela Rosa.' : 'Busca a Michi, una gata naranja, entre los autos de la calle del noroeste.',
    tg: q => q.st === 'active' ? CATP : rosa.position },
  { id: 'armory', n: 'La armería', npc: ruiz, st: 'hidden', unlock: () => cityG.visible && reached('c3leo'), reward: '2 pulsos EMP y 20 flechas',
    desc: q => q.st === 'avail' ? 'El sargento Ruiz tiene un encargo para ti.' : 'Abre la armería de la comisaría, al norte de la ciudad. Está vigilada.',
    tg: q => q.st === 'active' ? POLICE : ruiz.position }
];
const sq = id => SQ.find(q => q.id === id);
const here = q => (q.id === 'michi' || q.id === 'armory') === cityG.visible;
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
  if (talkCity(n)) return;
  if (n === lucia) {
    if (at('talk')) return say([['Lucía', '¡Despertaste! Pensé que no lo lograrías… La Esperanza‑7 quedó destrozada.'], ['Lucía', 'Estamos en una isla enorme, lejos de la costa. Tomás se fue a buscar ayuda hace un rato.'], ['Lucía', 'El kit de supervivencia salió volando con el impacto. Debería estar al oeste, entre los árboles. Lo marqué en tu mapa.'], ['Lucía', 'Y esa nave de las máquinas en el cielo… nos vigila. Tenemos que prepararnos antes de que anochezca.']], null, () => { flags.talk0 = true; });
    const tips = { pick: 'Necesitamos cuerda: junta fibra del pasto alto y trénzala (C).', mine: 'La cueva está al noroeste. Adentro está oscuro: enciende la linterna con L.', ingot: 'Pon el hierro junto a la fogata. Cada lingote: 2 hierro y 1 carbón.', nico: '¡Por favor, encuentra a Nico! Sigue las huellas al este, pasando la valla rota.', trial: '¿Guerreros? Ten cuidado… no queremos lastimar a nadie.', chief: 'Si son de la isla, quizá sepan cómo vencer a las máquinas.', raid: '¡Ayúdalos! Si caen ellos, caemos todos.', shelter: '¡Un refugio! 8 madera y 3 cuerda. ¡Rápido!', storm: 'No salgas de abajo del techo hasta que pase.', ambush: '¡Pelea!', ironpick: 'Para el pico de hierro: 2 lingotes, 2 madera y 1 cuerda.', partN: 'En la Mina Helada hace frío. No te quites el abrigo.', emp: 'Un EMP necesita cristal, cobre de las cuevas y chatarra de robot.', kit: 'La caja naranja del kit está al oeste de la nave.', wood: 'Necesitamos madera. Mantén el clic con el hacha frente a un árbol.', gather: 'Las piedras están por el suelo y las bayas en los arbustos con frutos rojos.', fire: 'Con 5 de madera y 3 de piedra podemos hacer una fogata. Pulsa C.', spear: 'Esos robots evitan el fuego: les recalienta los circuitos. Fabrica una lanza.', night: 'Quédate cerca de la fogata si te hieren. El fuego te cura.', genE: 'Los generadores tienen mucha vida. Lleva la lanza y comida.', partS: 'En el desierto el hambre sube rápido. Llévate carne asada.', coat: 'Los jabalíes dan cuero. Necesitas tres para el abrigo.', partN: 'Arriba hace un frío mortal. No te quites el abrigo.', radio: '¡Trae las piezas a la cabina de la nave!', tower: 'La torre está al sur del campamento. Golpea el núcleo rojo de la base.', beacon: 'La colina está al noreste del bosque. Lleva mucha madera.', rescue: '¡Resiste! ¡Ya casi llegan!' };
    return say([['Lucía', tips[MQ[mi] && MQ[mi].id] || 'Aquí estaré, cuidando el campamento.']]);
  }
  if (n === tomas) {
    if (at('tomas')) return say([['Tomás', '¡Gracias a Dios! Esos robots me persiguieron hasta acá… Escucha: ese pitido era la radio de emergencia.'], ['Tomás', 'Se rompió y los robots se llevaron tres piezas. Cada una está en una zona distinta de la isla: la selva, el desierto y las montañas.'], ['Tomás', 'Pero las máquinas cerraron esas zonas con vallas de energía roja. Cada valla tiene un generador del lado del bosque.'], ['Tomás', 'Rompe los generadores y el mapa se irá abriendo. Empieza por el del este. Te espero en el campamento.']], null, () => { flags.talkT = true; placeNPC(tomas, C.x + 5, C.z + 8); });
    return say([['Tomás', reached('beacon') ? 'La baliza va en lo alto de la colina del bosque.' : 'Cada generador que rompas abre una zona nueva. Revisa el mapa con M.']]);
  }
  if (n === yara) {
    if (at('chief')) return say([['Yara', 'Te pusimos a prueba porque las máquinas llegaron la misma noche que tu nave de fuego.'], ['Yara', 'Pensamos que tú las trajiste. Pero peleas con honor: tú también huyes de ellas.'], ['Yara', 'El niño está a salvo. Comió pescado y durmió en mi choza.'], ['Yara', 'Somos los Hijos de la Marea. Vivimos en esta isla desde antes que nuestros abuelos… y ahora las máquinas nos cazan.']], null, () => { flags.talkY = true; yara.userData.ex.visible = false; });
    const q = sq('scout');
    if (q.st === 'avail') return say([['Yara', 'Taro, nuestro mejor rastreador, fue a cazar a las dunas del oeste y no volvió.'], ['Yara', 'Si lo traes de vuelta, te daré el arco de mi padre.']], { yes: () => { q.st = 'active'; track = q.id; toast('Misión aceptada: ' + q.n); yara.userData.ex.visible = false; taro.visible = true; sitNPC(taro, 'sit'); hudDirty = true; } });
    if (q.st === 'ret') return say([['Yara', 'Taro volvió con vida gracias a ti. Toma el arco de mi padre, y flechas.']], null, () => { give('bow', 1); give('arrow', 12); sideDone('scout'); });
    return say([['Yara', reached('rescue') ? 'Los Hijos de la Marea defenderán la colina contigo.' : reached('partE') ? 'Las máquinas temen al fuego y a los golpes fuertes. Y tú ya sabes pegar fuerte.' : 'Ve en paz, amigo de la Marea.']]);
  }
  if (n === nico) {
    if (!reached('shelter')) return say([['Nico', '¡Viniste! No me lastimaron… me dieron pescado. Creen que nosotros trajimos a los robots.'], ['Nico', 'Hablá con la señora de pelo blanco. Es la jefa.']]);
    return say([['Nico', reached('beacon') ? '¡Nos vamos a casa! ¿Verdad que sí?' : 'Gracias por buscarme. Yara me enseñó que las flechas se hacen con madera, piedra y una pluma.']]);
  }
  if (n === tukan) {
    const q = sq('alpha');
    if (q.st === 'avail') return say([['Tukan', 'Extranjero. Un lobo enorme, el alfa, mató a dos de nuestros perros y ataca a los cazadores en el bosque.'], ['Tukan', 'Vive al oeste de tu campamento. Tráeme su derrota y te daré su colmillo.']], { yes: () => { accept(q, n).yes(); spawnAlpha(); } });
    if (q.st === 'ret') return say([['Tukan', 'El alfa cayó… Toma su colmillo: tus golpes tendrán su fuerza. Y estos cueros.']], null, () => { give('fang', 1); give('hide', 4); sideDone('alpha'); });
    if (q.st === 'active') return say([['Tukan', 'El alfa caza al oeste del bosque. Es grande y rápido: lleva lanza o arco.']]);
    return say([['Tukan', 'Los ciervos y los osos también dan cuero. El oso es peligroso: no lo enfrentes sin armadura.']]);
  }
  if (n === taro) {
    const q = sq('scout');
    if (q.st === 'active' && !flags.taroHelped) {
      if (inv.bandage > 0) return say([['Taro', '…¿Quién eres? ¿Te manda Yara? Un escorpión me picó y no puedo caminar.'], ['Taro', 'Una venda… gracias, extranjero. Ya puedo volver a la aldea.']], null, () => { inv.bandage--; flags.taroHelped = true; q.st = 'ret'; sitNPC(taro, null); placeNPC(taro, VILLAGE.x - 6, VILLAGE.z + 5); toast('Taro vuelve a la aldea. Habla con Yara.'); hudDirty = true; });
      return say([['Taro', 'Estoy herido… necesito una venda. Se hacen con 3 fibras (C).']]);
    }
    return say([['Taro', 'Te debo la vida. Las dunas esconden cosas peores que escorpiones.']]);
  }
  if (n === bruno) {
    const q = sq('miner');
    if (q.st === 'avail') return say([['Bruno', '¡Hola! Bruno, minero. Vine a buscar oro y me encontré con robots. Qué suerte la mía.'], ['Bruno', 'Si me traes 5 de cobre y 2 de oro, te armo un casco de minero con luz. Se enciende solo en la oscuridad.']], accept(q, n));
    if (q.st === 'active' && inv.copper >= 5 && inv.gold >= 2) return say([['Bruno', '¡Eso es oro del bueno! Toma tu casco. Equípalo como accesorio (I).']], null, () => { inv.copper -= 5; inv.gold -= 2; give('helmet', 1); sideDone('miner'); });
    if (q.st === 'active') return say([['Bruno', `Llevas ${inv.copper}/5 cobre y ${inv.gold}/2 oro. El oro brilla amarillo en las paredes de las minas.`]]);
    return say([['Bruno', 'En la Mina Helada dicen que hay cristal azul. Necesitarás un pico de hierro.']]);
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

// ---------- Guerreros de la Marea ----------
function hitTribal(w, d) {
  if (w.st !== 'hostile') return; w.hp -= d; sfx.hit(); _a.copy(w.g.position).setY(w.g.position.y + 1.2); burst(_a, 0xd8c8a0, 6, 2, .07);
  const k = w.g.position.clone().sub(P.pos).setY(0).normalize().multiplyScalar(.8); w.g.position.add(k); w.cd = Math.max(w.cd, .5);
  if (w.hp <= 0) { w.st = 'yield'; sitNPC(w.g, 'yield'); stats.yield++; toast(`${w.g.userData.name} se rinde`); tone(330, .3, 'triangle', .1, 220); hudDirty = true; }
}
function updTribe(dt, t) {
  if (state === 'play' && at('nico') && !flags.villageSeen && !dlg && P.pos.distanceTo(VILLAGE) < 30) cineVillage();
  for (const w of tribals) {
    const g = w.g, u = g.userData; w.cd -= dt; w.atk = Math.max(0, w.atk - dt);
    const pd = g.position.distanceTo(P.pos); u.body.visible = pd < 90; if (pd > 90 && w.st === 'idle') continue;
    if (w.st === 'yield') { animNPC(g, t, dt); continue; }
    let tgt = null, reach = 1.7; w.foe = null;
    if (w.st === 'hostile') tgt = pd < 45 ? P.pos : null;
    else if (w.st === 'ally') { let bd = 50; for (const a of aliens) if (!a.dead && !a.flee && !a.rise) { const d = a.g.position.distanceTo(g.position); if (d < bd) { bd = d; w.foe = a; } } tgt = w.foe ? w.foe.g.position : w.home; if (w.foe) reach = 1.3 + .6 * w.foe.sc; }
    else if (w.st === 'home') tgt = w.home;
    let moving = false;
    if (tgt) {
      const dx = tgt.x - g.position.x, dz = tgt.z - g.position.z, d = Math.hypot(dx, dz) || 1, close = w.foe || w.st === 'hostile' ? reach : .6;
      if (d > close) { const sp = w.st === 'hostile' ? 3.7 : 5; g.position.x += dx / d * sp * dt; g.position.z += dz / d * sp * dt; moving = true; }
      else if (w.st === 'home') w.st = 'idle';
      g.rotation.y = Math.atan2(dx, dz);
      if (d <= reach + .3 && w.cd <= 0 && (w.st === 'hostile' || w.foe)) { w.cd = 1.3; w.atk = .35; if (w.st === 'hostile') { if (state === 'play' && !dlg) hurt(7); } else { hitAlien(w.foe, 16, g.position); } }
    }
    g.position.y = H(g.position.x, g.position.z);
    if (moving) walkNPC(g, t + u.ph, 1);
    else if (w.st === 'idle') { if (pd < 8) g.rotation.y = Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z); u.legs.forEach(l => l.rotation.x = 0); animNPC(g, t, dt); }
    else u.legs.forEach(l => l.rotation.x *= .8);
    if (w.atk > 0) u.arms[1].rotation.x = -2.4 * Math.sin(w.atk / .35 * Math.PI);
  }
}

// ---------- Tormenta ----------
const storm = { on: false, t: 0, k: 0, next: 400, light: 0, snd: 0 };
function startStorm(dur) {
  storm.on = true; storm.t = dur;
  if (fire.visible) { fire.visible = false; fireCol.on = false; setTimeout(() => toast('La lluvia apagó la fogata. Vuelve a encenderla (C)'), 1400); }
  toast('¡Tormenta! Busca refugio o fuego', true);
}
function endStorm() { storm.on = false; storm.next = rand(300, 420); }
function updStorm(dt) {
  storm.k = lerp(storm.k, storm.on ? 1 : 0, Math.min(1, dt * (state === 'cine' ? .9 : .35)));
  if (storm.on) { if (!at('shelter') && !at('storm')) { storm.t -= dt; if (storm.t <= 0) { endStorm(); toast('La tormenta pasó'); } } }
  else if (reached('partE') && state === 'play' && !P.cave) { storm.next -= dt; if (storm.next <= 0) startStorm(rand(50, 80)); }
  if (storm.k > .5 && !P.cave && Math.random() < dt * .22) { storm.light = 1; const dl = rand(200, 1100); setTimeout(() => noise(1.8, .45, 180), dl); }
  storm.light = Math.max(0, storm.light - dt * 3.5);
  storm.snd -= dt; if (storm.k > .4 && !P.cave && storm.snd < 0) { storm.snd = 1.2; noise(1.4, .035 * storm.k, 4200); }
}

// ---------- Cinemáticas durante el juego ----------
let cineQ = null, lastDrum = -1;
const _cl = new V3(), CV = (x, y, z) => new V3(x, y, z);
function playCine(shots, done, mood) {
  cineQ = { shots, i: -1, t: 0, done, mood }; state = 'cine'; mouseDown = false; for (const k in keys) keys[k] = false;
  if (dlg) { dlg = null; $('dlg').classList.remove('on'); }
  exitCar(true); $('cine').classList.add('on'); $('hud').classList.remove('on'); held.visible = false; nextShot();
}
function nextShot() {
  const q = cineQ; q.i++; q.t = 0; const sh = q.shots[q.i]; if (!sh) { endCine(); return; }
  $('subs').textContent = sh.sub || ''; if (sh.sub) sayLine(sh.sub); if (sh.on && !sh.ran) { sh.ran = true; sh.on(); }
  for (const k of ['from', 'to', 'lookA', 'lookB']) if (typeof sh[k] === 'function') sh[k] = sh[k]();
  if (!sh.to) sh.to = sh.from; if (!sh.lookB) sh.lookB = sh.lookA;
}
function updCine(dt) {
  const q = cineQ; if (!q) return; const sh = q.shots[q.i]; q.t += dt; const k = smooth(0, 1, Math.min(1, q.t / sh.d));
  camera.position.lerpVectors(sh.from, sh.to, k); camera.lookAt(sh.follow ? sh.follow() : _cl.lerpVectors(sh.lookA, sh.lookB, k));
  if (sh.tick) sh.tick(q.t, dt);
  if (q.t >= sh.d && !(voice.busy() && q.t < sh.d + 6)) nextShot();
}
function endCine(skip) {
  const q = cineQ; if (!q) return; cineQ = null;
  if (skip) { voice.stop(); for (const sh of q.shots) if (sh.on && !sh.ran) { sh.ran = true; sh.on(); } }
  $('cine').classList.remove('on'); $('subs').textContent = ''; $('hud').classList.add('on'); held.visible = true;
  state = 'play'; hudDirty = true; if (q.done) q.done();
  if (state === 'play' && !locked && !noLock) pauseGame();
}
const drum = tt => { const b = tt * 2.4 | 0; if (b !== lastDrum) { lastDrum = b; tone(b % 4 === 0 ? 70 : 95, .3, 'sine', .35, 45); } };
const behind = (d, up) => CV(P.pos.x + Math.sin(P.yaw) * d, P.pos.y + up, P.pos.z + Math.cos(P.yaw) * d);
const ahead = (d, up) => CV(P.pos.x - Math.sin(P.yaw) * d, P.pos.y + up, P.pos.z - Math.cos(P.yaw) * d);
function cineFence() {
  const g = GEN.selva.pos, v = VILLAGE;
  playCine([
    { d: 3.5, from: CV(g.x - 12, g.y + 4, g.z - 10), to: CV(g.x - 8, g.y + 7, g.z + 9), lookA: CV(g.x, g.y + 3, g.z), lookB: CV(g.x + 8, g.y + 3, g.z), sub: 'La valla del este se apaga. La selva queda abierta.' },
    { d: 5, from: CV(g.x + 4, g.y + 16, g.z), to: CV(lerp(g.x, v.x, .65), v.y + 22, lerp(g.z, v.z, .65) - 8), lookA: CV(v.x, v.y, v.z), lookB: CV(v.x, v.y + 2, v.z), sub: 'Entre los árboles sube humo… y suena un tambor.', tick: drum },
    { d: 4, from: CV(v.x - 20, v.y + 11, v.z - 17), to: CV(v.x - 12, v.y + 7, v.z - 11), lookA: CV(v.x, v.y + 2, v.z), sub: 'No estamos solos en esta isla.', tick: drum }
  ], () => say([['Walkie de Lucía', '¿Me oyes? ¡Nico no está! Mi hermanito salió detrás de ti y no volvió.'], ['Walkie de Lucía', 'Tomás vio huellas que van hacia el este, a la selva. ¡Por favor, encuéntralo!']]));
}
function cineVillage() {
  const v = VILLAGE, p = P.pos.clone();
  playCine([
    { d: 3.5, from: CV(v.x + 5, v.y + 13, v.z + 22), to: CV(v.x - 4, v.y + 8, v.z + 13), lookA: CV(v.x, v.y + 1, v.z), sub: 'Una aldea escondida en la selva.', tick: drum },
    { d: 3.5, on: () => { for (let i = 0; i < 3; i++) { const w = tribals[i], a = P.yaw + Math.PI + (i - 1) * .9, x = p.x - Math.sin(a) * 3.6, z = p.z - Math.cos(a) * 3.6; w.g.position.set(x, H(x, z), z); w.g.rotation.y = Math.atan2(p.x - x, p.z - z); w.st = 'idle'; } }, from: () => behind(5, 3), to: () => behind(4, 2.4), lookA: () => ahead(2, 1), sub: '¡Guerreros! Te rodean en un instante.' },
    { d: 4, on: () => { yara.rotation.y = Math.atan2(p.x - yara.position.x, p.z - yara.position.z); }, from: () => { const d = p.clone().sub(yara.position).setY(0).normalize(); return CV(yara.position.x + d.x * 2.4, yara.position.y + 1.7, yara.position.z + d.z * 2.4); }, lookA: () => yara.position.clone().setY(yara.position.y + 1.6), sub: 'Yara: —¡Alto, extranjero! Las máquinas llegaron con tu nave de fuego.' },
    { d: 4, from: () => CV(nico.position.x + 2.5, nico.position.y + 1.4, nico.position.z + 2.5), lookA: () => nico.position.clone().setY(nico.position.y + .6), sub: 'Yara: —Tenemos al niño. Si quieres que te escuchemos, vence a nuestros tres mejores guerreros.' }
  ], () => { flags.villageSeen = true; say([['Yara', 'Es una prueba de honor. Cuando un guerrero cae, se rinde: nadie muere hoy.'], ['Yara', 'Si ganas, hablaremos. Si pierdes… volverás al mar por donde viniste.']]); });
}
function spawnRaid() { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; spawnAlien(VILLAGE.x + Math.cos(a) * 26, VILLAGE.z + Math.sin(a) * 26, 0, 4, { stay: true, raid: true }); } stats.raidK = 0; }
function cineRaid() {
  const v = VILLAGE;
  playCine([
    { d: 3.5, on: spawnRaid, from: CV(v.x + 3, v.y + 3, v.z + 3), to: CV(v.x + 2, v.y + 4, v.z + 2), follow: () => { const a = aliens.find(a => a.raid && !a.dead); return a ? _cl.copy(a.g.position).setY(a.g.position.y + 1.5) : _cl.set(v.x + 20, v.y, v.z); }, sub: '¡Las máquinas atacan la aldea!', tick: drum },
    { d: 3.5, from: () => { const d = P.pos.clone().sub(yara.position).setY(0).normalize(); return CV(yara.position.x + d.x * 2.6, yara.position.y + 1.8, yara.position.z + d.z * 2.6); }, lookA: () => yara.position.clone().setY(yara.position.y + 1.6), sub: 'Yara: —¡Hijos de la Marea, a las armas! Extranjero, pelea a nuestro lado.', on: () => tribals.forEach(w => { if (w.st === 'yield') sitNPC(w.g, null); w.st = 'ally'; }) }
  ]);
}
function cineStorm() {
  playCine([
    { d: 4.5, on: () => { storm.on = true; storm.t = 999; }, from: () => behind(1, 1.7), to: () => behind(3, 2.5), lookA: () => ahead(10, 3), lookB: () => ahead(12, 30), sub: 'El cielo se puso negro en minutos.' },
    { d: 4, on: () => { storm.light = 1; noise(2.2, .6, 160); }, from: () => behind(4, 3), to: () => behind(6, 4), lookA: () => ahead(6, 1.5), sub: 'Yara: —La gran tormenta. Apagará todos los fuegos. Busca refugio o te llevará.' }
  ], () => { startStorm(999); say([['Yara', 'Construye un refugio con madera y cuerda, y quédate bajo él hasta que pase. ¡Corre!']]); });
}
function cineAmbush() {
  const d0 = DRONE;
  playCine([
    { d: 3, from: () => behind(4, 2.5), to: () => behind(6, 5), lookA: () => ahead(3, .5), sub: 'La arena empieza a temblar…', on: () => { shake = .5; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; spawnAlien(P.pos.x + Math.cos(a) * 9, P.pos.z + Math.sin(a) * 9, 0, 3, { stay: true, amb: true, rise: 2 }); } stats.ambK = 0; sfx.boom(); } },
    { d: 3.5, from: CV(d0.x + 16, d0.y + 7, d0.z + 12), to: CV(d0.x + 11, d0.y + 5, d0.z + 15), follow: () => _cl.copy(P.pos).setY(P.pos.y + 1), sub: '¡Era una trampa! Robots salen de las dunas.' }
  ]);
}
function cineRescue() {
  const b = BEACON;
  playCine([
    { d: 3.5, from: CV(b.x + 22, b.y + 9, b.z + 20), to: CV(b.x + 16, b.y + 7, b.z + 14), lookA: CV(b.x, b.y + 4, b.z), sub: 'Halcón‑2: ¡Vemos la baliza! Llegamos en 75 segundos. ¡Aguanten!', on: () => { rescueT = 75; flags.rescueStarted = true; sfx.radio(); } },
    { d: 4.5, on: () => tribals.forEach((w, i) => { const a = i / tribals.length * 6.283, x = b.x + Math.cos(a) * 20, z = b.z + Math.sin(a) * 20; if (w.st === 'yield') sitNPC(w.g, null); w.g.visible = true; w.g.position.set(x, H(x, z), z); w.home.set(b.x + Math.cos(a) * 5, 0, b.z + Math.sin(a) * 5); w.st = 'ally'; }), from: CV(b.x - 14, b.y + 3, b.z + 16), to: CV(b.x - 10, b.y + 3.5, b.z + 12), lookA: CV(b.x, b.y + 1, b.z), sub: 'Yara: —¡Los Hijos de la Marea pelean contigo, amigo!', tick: drum }
  ], () => say([['Tomás', '¡Vienen por todos lados! ¡Defiendan la colina!'], ['Lucía', '¡Si te rodean, usa el pulso EMP (G)!']]));
}
function cineEnding() {
  const h = heli.position.clone(), b = BEACON;
  playCine([
    { d: 4, from: CV(h.x + 12, h.y + 3, h.z + 10), to: CV(h.x + 8, h.y + 2, h.z + 7), lookA: h, sub: 'Lucía, Tomás, Nico y tú suben al helicóptero.' },
    { d: 5.5, from: CV(b.x - 10, b.y + 2.5, b.z + 12), to: CV(b.x - 13, b.y + 3, b.z + 15), follow: () => heli.position, tick: (t, dt) => { heli.position.y += dt * (3 + t); heli.position.x += dt * t * 3; }, sub: 'Abajo, los Hijos de la Marea levantan sus lanzas para despedirlos.' },
    { d: 5, from: CV(b.x, b.y + 6, b.z), to: CV(b.x, b.y + 7, b.z + 2), follow: () => mother.position, sub: 'Rumbo al continente… donde la invasión empezó.' }
  ], toCity);
}

// ---------- Día, clima y zonas ----------
let hour = 7.5, nightFall = false, fogMul = 1, zoneTip = 0;
const cDay = new THREE.Color(0x9cc3d5), cDusk = new THREE.Color(0xd9865a), cNight = new THREE.Color(0x0a1022), cSky = new THREE.Color();
const ZFX = [{ fog: 1, tint: null }, { fog: .55, tint: 0x7f9a90 }, { fog: 1.05, tint: 0xe3c79a }, { fog: .32, tint: 0x9aa39a }, { fog: .75, tint: 0xdde6ee }, { fog: .6, tint: 0x8a8076 }];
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
  const sk = storm.k;
  if (sk > .01) { cSky.lerp(_tint.set(0x2a3036), .75 * sk); if (storm.light) cSky.offsetHSL(0, 0, storm.light * .35); scene.background.copy(cSky); scene.fog.color.copy(cSky); scene.fog.far *= 1 - .55 * sk; scene.fog.near *= 1 - .7 * sk; sun.intensity *= 1 - .65 * sk; hemi.intensity = hemi.intensity * (1 - .35 * sk) + storm.light * 1.4; stars.material.opacity *= 1 - sk; }
  if (P.cave && state !== 'menu') { scene.background.setRGB(.01, .01, .012); scene.fog.color.copy(scene.background); scene.fog.near = 4; scene.fog.far = 42; sun.intensity = 0; hemi.intensity = .2; stars.material.opacity = 0; caveLight.intensity = 1.25; }
  else caveLight.intensity = 0;
}
function updWeather(dt) {
  const z = P.zone, ash = cityG.visible, snow = z === 4 && !ash, rain = (z === 1 || storm.k > .3) && !snow && !ash; weather.visible = (rain || snow || ash) && state !== 'menu' && state !== 'intro' && !P.cave;
  if (!weather.visible) return;
  weather.material.color.set(ash ? 0x8a8580 : snow ? 0xffffff : 0x9fb3c8); weather.material.size = ash ? .11 : snow ? .16 : .07;
  weather.material.opacity = ash ? .6 : .55 + storm.k * .35; const fall = ash ? 1.3 : snow ? 2.2 + storm.k * 6 : 26 + storm.k * 10, t = performance.now() / 1000;
  for (let i = 0; i < WN; i++) {
    let y = wPos[i * 3 + 1] - fall * dt; if (snow || ash) wPos[i * 3] += Math.sin(t + i) * dt * .5;
    if (y < -3) { y += 28; wPos[i * 3] = rand(-30, 30); wPos[i * 3 + 2] = rand(-30, 30); } wPos[i * 3 + 1] = y;
  }
  wGeo.attributes.position.needsUpdate = true; weather.position.set(camera.position.x, camera.position.y - 8, camera.position.z);
}
function climate(dt) {
  if (P.cave) { const cv = P.cave, cold = cv.def.ice && !(eq.body === 'coat' || eq.body === 'armor') && !nearFire(); if (cold) P.hp -= dt * .8; const html = `<b>${cv.n}</b><span class="${cold ? 'bad' : ''}">${cold ? 'Hielo: pierdes salud sin abrigo' : eq.acc === 'lamp' || eq.acc === 'helmet' ? 'Oscuro: tu luz te guía' : 'Oscuro: equipa la linterna (L)'}</span>`; if ($('zone').innerHTML !== html) $('zone').innerHTML = html; return; }
  if (cityG.visible) { P.zone = 5; const html = `<b>Puerto Alba</b><span class="${isNight() ? 'bad' : ''}">${isNight() ? 'Noche: patrullan más robots' : 'Ciudad en ruinas: humo y patrullas'}</span>`; if ($('zone').innerHTML !== html) $('zone').innerHTML = html; return; }
  const z = zoneAt(P.pos.x, P.pos.z);
  if (z !== P.zone) { P.zone = z; if (state === 'play' && performance.now() - zoneTip > 1500) { zoneTip = performance.now(); toast(`${ZONES[z].n} · ${ZONES[z].clima}`); } hudDirty = true; }
  let st = '', bad = false;
  if (z === 4) { const safe = eq.body === 'coat' || eq.body === 'armor' || nearFire(); if (!safe) { P.hp -= dt * 1.1; st = 'Frío: equipa un abrigo'; bad = true; } else st = 'Frío: estás abrigado'; }
  else if (z === 2) { if (eq.acc !== 'canteen') { st = 'Calor: tienes hambre más rápido'; bad = true; } else st = 'Calor: la cantimplora te protege'; }
  else if (z === 3) st = eq.acc === 'boots' ? 'Barro: las botas te ayudan' : 'Barro y niebla: caminas lento';
  else if (z === 1) st = 'Lluvia constante';
  else st = 'Templado';
  if (storm.k > .6) { const wet = !sheltered() && !nearFire(); if (wet) P.hp -= dt * .45; st = wet ? 'Tormenta: busca refugio o fuego' : 'Tormenta: estás a cubierto'; bad = wet; }
  const el = $('zone'); const html = `<b>${ZONES[z].n}</b><span class="${bad ? 'bad' : ''}">${st}</span>`; if (el.innerHTML !== html) el.innerHTML = html;
}

// ---------- HUD ----------
const ICON = {
  seedcorn: '<circle cx="11" cy="13" r="3" fill="#f2c230"/><circle cx="18" cy="11" r="3" fill="#e8b020"/><circle cx="15" cy="19" r="3" fill="#f2c230"/>',
  seedcarrot: '<circle cx="11" cy="13" r="2.4" fill="#c88a4a"/><circle cx="18" cy="11" r="2.4" fill="#b87a3a"/><circle cx="15" cy="19" r="2.4" fill="#c88a4a"/><circle cx="21" cy="18" r="2" fill="#b87a3a"/>',
  sapling: '<rect x="14" y="14" width="2.5" height="12" fill="#6b4a2e"/><ellipse cx="11" cy="12" rx="5" ry="3" fill="#4a9a3a"/><ellipse cx="19" cy="10" rx="5" ry="3" fill="#3b8a35"/>',
  corn: '<ellipse cx="15" cy="15" rx="5" ry="10" fill="#f2c230"/><path d="M10 22 Q6 12 12 4 Q11 14 15 25z" fill="#4a9a3a"/>',
  carrot: '<path d="M10 10 L20 10 L15 28z" fill="#e8742a"/><path d="M12 10 L10 3 M15 10 L15 2 M18 10 L21 3" stroke="#3b8a35" stroke-width="2.5"/>',
  roastcorn: '<ellipse cx="15" cy="15" rx="5" ry="10" fill="#c88a20"/><circle cx="13" cy="11" r="1.4" fill="#6a3a10"/><circle cx="17" cy="17" r="1.4" fill="#6a3a10"/>',
  soup: '<path d="M5 13 h20 a10 10 0 0 1 -20 0z" fill="#8a5a3a"/><ellipse cx="15" cy="13" rx="10" ry="3" fill="#e8742a"/><circle cx="12" cy="13" r="1.3" fill="#f2c230"/>',
  laser: '<rect x="4" y="13" width="20" height="5" rx="2" fill="#50565f"/><rect x="8" y="11" width="10" height="2" fill="#6fe0ff"/><rect x="9" y="17" width="3" height="6" fill="#2b2f36"/><rect x="24" y="14" width="3" height="3" fill="#6fe0ff"/>',
  hammer: '<rect x="13" y="10" width="3" height="17" fill="#2b2f36"/><ellipse cx="14.5" cy="9" rx="9" ry="5" fill="#4e5a48"/><rect x="6" y="8" width="17" height="2" fill="#ff8a20"/>',
  cell: '<rect x="7" y="8" width="5" height="14" rx="2" fill="#6fe0ff"/><rect x="13" y="8" width="5" height="14" rx="2" fill="#4fc0e0"/><rect x="19" y="8" width="5" height="14" rx="2" fill="#6fe0ff"/>',
  saddle: '<path d="M6 14 Q15 6 24 14 L22 20 Q15 16 8 20z" fill="#7a3e1e"/><rect x="13" y="19" width="2.5" height="8" fill="#4a2414"/>',
  medkit: '<rect x="5" y="9" width="20" height="15" rx="2" fill="#f2f2ee"/><rect x="13" y="11" width="4" height="11" fill="#2ad06a"/><rect x="9.5" y="14.5" width="11" height="4" fill="#2ad06a"/><rect x="11" y="6" width="8" height="4" rx="1" fill="#b9c2c7"/>',
  fuel: '<rect x="7" y="8" width="16" height="19" rx="2" fill="#c0392b"/><rect x="17" y="4" width="4" height="5" fill="#333"/><rect x="10" y="12" width="10" height="2" fill="#e8a09a"/>',
  battery: '<rect x="5" y="10" width="20" height="14" rx="2" fill="#2b2f36"/><rect x="8" y="7" width="4" height="3" fill="#c0392b"/><rect x="18" y="7" width="4" height="3" fill="#888"/><path d="M15 12l-3 6h3l-1 5 4-7h-3l1-4z" fill="#ffd060"/>',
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
  part: '<rect x="6" y="9" width="18" height="13" rx="2" fill="#7fd8ff"/><circle cx="12" cy="15" r="3" fill="#0d1714"/>',
  fiber: '<path d="M8 27C9 17 7 10 5 4M14 27c0-9 1-16 3-23M20 27c1-8 4-13 7-17" stroke="#c8bf5a" stroke-width="2.5" fill="none"/>',
  rope: '<path d="M6 8c6-4 12 4 18 0M6 15c6-4 12 4 18 0M6 22c6-4 12 4 18 0" stroke="#c9a46a" stroke-width="3" fill="none"/>',
  feather: '<path d="M7 26C9 14 16 6 25 4c-2 9-8 16-18 22z" fill="#f2f2ec"/><path d="M7 26 22 8" stroke="#9a9a90" stroke-width="1.5"/>',
  coal: '<path d="M5 21l5-10 9-3 7 7-3 9-11 2z" fill="#25252a"/><path d="M12 13l5 3M16 20l4-2" stroke="#55555c" stroke-width="1.5"/>',
  iron: '<path d="M5 21l5-10 9-3 7 7-3 9-11 2z" fill="#5a5048"/><circle cx="12" cy="16" r="2.2" fill="#d07a3a"/><circle cx="19" cy="19" r="2.4" fill="#b5663a"/><circle cx="18" cy="12" r="1.6" fill="#d07a3a"/>',
  copper: '<path d="M5 21l5-10 9-3 7 7-3 9-11 2z" fill="#5a5048"/><circle cx="12" cy="16" r="2.2" fill="#3fbf96"/><circle cx="19" cy="19" r="2.4" fill="#d8823a"/><circle cx="18" cy="12" r="1.6" fill="#3fbf96"/>',
  gold: '<path d="M5 21l5-10 9-3 7 7-3 9-11 2z" fill="#5a5048"/><circle cx="13" cy="15" r="2.8" fill="#f2c230"/><circle cx="19" cy="19" r="2" fill="#ffd84a"/>',
  crystal: '<path d="M15 3l5 9-5 16-5-16z" fill="#6fe0ff"/><path d="M8 12l3 4-2 9-4-8z" fill="#a8f0ff"/><path d="M22 12l-3 4 2 9 4-8z" fill="#3fb8e0"/>',
  ingot: '<path d="M4 19l5-8h13l4 8z" fill="#b8c0c6"/><path d="M4 19h22v5H4z" fill="#7d858c"/>',
  scrap: '<path d="M5 22l3-10 7 2 3-7 7 5-2 10-9 3z" fill="#7a7f86"/><circle cx="14" cy="17" r="3" fill="#2b2f36"/><path d="M20 9l3 3" stroke="#ff3b30" stroke-width="2"/>',
  arrow: '<path d="M5 25 23 7" stroke="#9a6a3c" stroke-width="2.5"/><path d="m21 5 6-2-2 6z" fill="#9aa0a3"/><path d="M5 25l-1-5 3 2M5 25l5 1-2-3" stroke="#f2f2ec" stroke-width="2" fill="none"/>',
  pick: '<path d="M14 9h3v19h-3z" fill="#9a6a3c"/><path d="M3 11c4-6 20-6 24 0l-2 1c-5-3-15-3-20 0z" fill="#8c8c8c"/>',
  ironpick: '<path d="M14 9h3v19h-3z" fill="#9a6a3c"/><path d="M3 11c4-6 20-6 24 0l-2 1c-5-3-15-3-20 0z" fill="#d0d8de"/>',
  bow: '<path d="M9 3c10 4 10 20 0 24" stroke="#9a6a3c" stroke-width="3" fill="none"/><path d="M9 3v24" stroke="#e8e0c8" stroke-width="1"/><path d="M9 15h15" stroke="#9a6a3c" stroke-width="2"/><path d="m24 12 4 3-4 3z" fill="#9aa0a3"/>',
  sword: '<path d="M22 3l4 1-1 4L11 22l-3-3z" fill="#d0d8de"/><path d="M6 17l7 7-2 1-6-6z" fill="#8a6a3c"/><path d="M4 26l4-4 2 2-4 4z" fill="#5a3a22"/>',
  copperarmor: '<path d="M8 5h14l3 6-3 3v13H8V14l-3-3z" fill="#c9783a"/><path d="M8 13h14M8 19h14" stroke="#8a4a22" stroke-width="2"/>',
  helmet: '<path d="M5 20c0-8 4-13 10-13s10 5 10 13z" fill="#e0b030"/><rect x="4" y="20" width="22" height="3" fill="#8a6a20"/><circle cx="15" cy="13" r="3" fill="#fff6c0"/>',
  amulet: '<path d="M6 4c2 8 16 8 18 0" stroke="#c9a46a" stroke-width="2" fill="none"/><circle cx="15" cy="18" r="7" fill="#2a8aa0"/><path d="M15 12c3 3 3 9 0 12-3-3-3-9 0-12z" fill="#f2c230"/>',
  fang: '<path d="M6 4c2 8 16 8 18 0" stroke="#8a6a3c" stroke-width="2" fill="none"/><path d="M11 12h8l-4 15z" fill="#f2efe6"/>',
  stew: '<path d="M4 14h22c0 7-5 12-11 12S4 21 4 14z" fill="#6a4a30"/><ellipse cx="15" cy="14" rx="11" ry="3" fill="#b8643a"/><circle cx="11" cy="13" r="2" fill="#d8402c"/>',
  emp: '<circle cx="15" cy="15" r="9" fill="#2b2f36"/><circle cx="15" cy="15" r="5" fill="#6fe0ff"/><path d="M15 2v4M15 24v4M2 15h4M24 15h4" stroke="#6fe0ff" stroke-width="2"/>',
  shelter: '<path d="M3 26 15 6l12 20z" fill="#6b8a3a"/><path d="M12 26v-7h6v7z" fill="#3a2818"/>'
};
const ico = id => `<svg viewBox="0 0 30 30" aria-hidden="true">${ICON[id] || ''}</svg>`;
function renderHud() {
  hudDirty = false;
  const res = [['wood', '#9a6a3c', 'madera'], ['stone', '#9aa0a3', 'piedra'], ['fiber', '#c8bf5a', 'fibra'], ['berries', '#d8324a', 'bayas']].concat(inv.bow ? [['arrow', '#e8e0c8', 'flechas']] : [], inv.laser ? [['cell', '#6fe0ff', 'celdas']] : [], inv.emp ? [['emp', '#6fe0ff', 'EMP (G)']] : []);
  $('res').innerHTML = res.map(([k, c, n]) => `<div><i style="background:${c}"></i>${inv[k]} ${n}</div>`).join('');
  if (eq.weapon && !inv[eq.weapon]) eq.weapon = null;
  $('slots').innerHTML = HOT().map((k, i) => (k === 'hand' || inv[k] > 0) ? `<div class="slot panel has${(eq.weapon || 'hand') === k ? ' sel' : ''}" data-i="${i}"><span class="n">${i + 1}</span>${ico(k)}${WEAP[k].n}</div>` : '').join('');
  for (const k in views) views[k].visible = (eq.weapon || 'hand') === k;
  if (uiOpen === 'pack') renderPack();
}
let packTab = 'inv';
function renderPack() {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.t === packTab));
  const slotNames = { weapon: 'Arma', body: 'Cuerpo', acc: 'Accesorio' };
  $('eqrow').innerHTML = Object.keys(slotNames).map(s => `<div class="eq"><div><small>${slotNames[s]}</small><b>${eq[s] ? ITEMS[eq[s]].n : s === 'weapon' ? 'Manos' : 'Vacío'}</b></div>${eq[s] ? `<button class="sm" data-a="uneq:${s}">Desequipar</button>` : ''}</div>`).join('');
  if (packTab === 'inv') {
    const groups = [['Armas y herramientas', ['weapon', 'ammo', 'tool']], ['Ropa y accesorios', ['body', 'acc']], ['Comida y medicina', ['food', 'med']], ['Materiales', ['mat', 'quest']]];
    $('packbody').innerHTML = groups.map(([gn, ts]) => {
      const items = Object.keys(ITEMS).filter(k => ts.includes(ITEMS[k].t) && inv[k] > 0);
      return `<h3 class="cond" style="margin:10px 0 8px;font-size:18px;color:var(--dim)">${gn}</h3>` + (items.length ? `<div class="grid">${items.map(k => {
        const it = ITEMS[k], isEq = Object.values(eq).includes(k); let act = '';
        if (['weapon', 'body', 'acc'].includes(it.t)) act = isEq ? `<button class="sm" data-a="uneq:${it.t === 'weapon' ? 'weapon' : it.t}">Desequipar</button>` : `<button class="sm pri" data-a="eq:${k}">Equipar</button>`;
        else if (it.t === 'food') act = `<button class="sm pri" data-a="use:${k}">Comer</button>`;
        else if (it.t === 'med' || it.t === 'tool') act = `<button class="sm pri" data-a="use:${k}">Usar</button>`;
        return `<div class="it${isEq ? ' equipped' : ''}">${ico(k)}<b>${it.n}${inv[k] > 1 ? `<i>×${inv[k]}</i>` : ''}</b><span>${it.d}${isEq ? ' · Equipado' : ''}</span>${act ? `<div class="acts">${act}</div>` : ''}</div>`;
      }).join('')}</div>` : '<p style="color:var(--dim);margin:0">Nada todavía.</p>');
    }).join('');
  } else {
    let lastC = '';
    $('packbody').innerHTML = RECIPES.map(r => {
      const un = r.unlock(), dn = r.done && r.done(), ok = canPay(r.need) && (!r.near || r.near()), head = r.c !== lastC ? `<h3 class="cond" style="margin:12px 0 8px;font-size:18px;color:var(--dim)">${r.c}</h3>` : ''; lastC = r.c;
      const need = Object.keys(r.need).map(k => `<span style="color:${(inv[k] || 0) >= r.need[k] ? 'var(--alien)' : '#e08a8a'}">${inv[k] || 0}/${r.need[k]} ${ITEMS[k].n.toLowerCase()}</span>`).join(' · ');
      return head + `<div class="it" style="grid-template-columns:40px 1fr auto;margin-bottom:8px">${ico({ fire: 'wood', cook: 'cooked' }[r.id] || r.id)}<b>${r.n}</b><button class="sm pri" style="grid-row:span 2" data-a="craft:${r.id}" ${!un || dn || !ok ? 'disabled' : ''}>${dn ? 'Hecho' : un ? 'Fabricar' : 'Bloqueado'}</button><span>${un ? r.d + (r.near ? ' <b style="color:var(--ember)">Fogata</b>' : '') + '<br>' + need : 'Se desbloquea al avanzar en la historia.'}</span></div>`;
    }).join('');
  }
}
$('pack').addEventListener('click', e => {
  const t = e.target.closest('[data-t]'); if (t) { packTab = t.dataset.t; renderPack(); return; }
  if (e.target.closest('[data-close]')) { closeUI(); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const [a, id] = b.dataset.a.split(':');
  if (a === 'eq') equip(id); else if (a === 'uneq') unequip(id); else if (a === 'use') consume(id); else if (a === 'craft') { craft(id); if ((id === 'fire' && fire.visible) || (id === 'shelter' && shelter.visible)) { closeUI(); return; } }
  renderHud(); renderPack();
});
$('map').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeUI(); });
function openUI(name, tab) {
  if (dlg) return; uiOpen = name; mouseDown = false; for (const k in keys) keys[k] = false; if (document.exitPointerLock) document.exitPointerLock();
  $('pause').classList.remove('on');
  if (name === 'pack') { packTab = tab || 'inv'; $('pack').classList.add('on'); renderPack(); }
  else { $('map').classList.add('on'); $('zall').textContent = cityG.visible ? 'Ciudad' : 'Isla'; mapCenter(); renderQlog(); requestAnimationFrame(drawMap); }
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
function mapScale() { return mapc.width / (mapReg().w * 2) * MV.zoom; }
function clampView() { const R = mapReg(), lim = R.w - R.w / MV.zoom; MV.x = clamp(MV.x, R.x - lim, R.x + lim); MV.z = clamp(MV.z, R.z - lim, R.z + lim); }
function s2w(px, py) { const s = mapScale(), S = mapc.width; return [(px - S / 2) / s + MV.x, (py - S / 2) / s + MV.z]; }
function evPx(e) { const r = mapc.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * mapc.width, (e.clientY - r.top) / r.height * mapc.height]; }
function mapZoom(f, px, py) {
  const S = mapc.width; if (px === undefined) { px = S / 2; py = S / 2; }
  const [wx, wz] = s2w(px, py); MV.zoom = clamp(MV.zoom * f, 1, 7); const s = mapScale(); MV.x = wx - (px - S / 2) / s; MV.z = wz - (py - S / 2) / s; clampView(); drawMap();
}
function mapCenter() { const pp = P.cave ? P.cave.ent : P.pos; MV.x = pp.x; MV.z = pp.z; if (MV.zoom < 1.6) MV.zoom = 1.6; clampView(); }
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
  const [x, z] = s2w(...evPx(e)), R = mapReg(); if (Math.abs(x - R.x) > R.w || Math.abs(z - R.z) > R.w) return; route.push({ x, z }); syncRoute(); drawMap(); renderQlog(); tone(700, .05, 'sine', .05);
});
mapc.addEventListener('contextmenu', e => { e.preventDefault(); route.pop(); syncRoute(); drawMap(); renderQlog(); });
$('clr').addEventListener('click', () => { route.length = 0; syncRoute(); drawMap(); renderQlog(); });
$('zin').addEventListener('click', () => mapZoom(1.35)); $('zout').addEventListener('click', () => mapZoom(1 / 1.35));
$('zme').addEventListener('click', () => { mapCenter(); drawMap(); }); $('zall').addEventListener('click', () => { const R = mapReg(); MV.zoom = 1; MV.x = R.x; MV.z = R.z; drawMap(); });
const route = [], routeMarks = [];
const gPill = new THREE.CylinderGeometry(.25, .25, 14, 6, 1, true), mPill = B(0x7fd8ff, { transparent: true, opacity: .35, depthWrite: false });
function syncRoute() { routeMarks.forEach(m => scene.remove(m)); routeMarks.length = 0; for (const p of route) routeMarks.push(mesh(gPill, mPill, p.x, H(p.x, p.z) + 7, p.z, scene)); }
function trackedTarget() {
  if (track !== 'main') { const q = sq(track); if (q && ['active', 'avail', 'ret'].includes(q.st) && here(q)) return { p: q.tg(q), side: true, n: q.n }; track = 'main'; }
  const q = MQ[mi]; return q && q.tg ? { p: q.tg(), side: false, n: q.t } : null;
}
function drawMap() {
  if (uiOpen !== 'map') return;
  const r = mapc.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), S = Math.max(100, Math.round(r.width * dpr));
  if (mapc.width !== S) { mapc.width = mapc.height = S; }
  if (mapFogDirty) buildMapFog();
  const x = mapc.getContext('2d'), s = mapScale(), f = S / 760, W = (wx, wz) => [(wx - MV.x) * s + S / 2, (wz - MV.z) * s + S / 2];
  x.fillStyle = '#123a48'; x.fillRect(0, 0, S, S);
  const R = mapReg(), [l, t] = W(R.x - R.w, R.z - R.w), sz = R.w * 2 * s; x.imageSmoothingEnabled = MV.zoom < 3; x.drawImage(R.img, l, t, sz, sz); x.imageSmoothingEnabled = true; if (!R.city) x.drawImage(mapFog, l, t, sz, sz);
  const txt = (tx, px, py, col = '#fff', size = 15) => { x.font = `700 ${size * f}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; x.lineWidth = 4 * f; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(tx, px, py); x.fillStyle = col; x.fillText(tx, px, py); };
  const diamond = (px, py, col, sd = 9) => { x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.fillStyle = col; x.strokeStyle = '#000'; x.lineWidth = 2 * f; x.fillRect(-sd * f, -sd * f, sd * 2 * f, sd * 2 * f); x.strokeRect(-sd * f, -sd * f, sd * 2 * f, sd * 2 * f); x.restore(); };
  if (!R.city) {
  // cuadrícula
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 1; for (let g = -175; g <= 175; g += 25) { const [a] = W(g, 0), [, b] = W(0, g); x.beginPath(); x.moveTo(a, 0); x.lineTo(a, S); x.moveTo(0, b); x.lineTo(S, b); x.stroke(); }
  // vallas
  for (const k in GEN) { const G = GEN[k]; if (G.dead) continue; const d = ZONES[G.zi].d; x.strokeStyle = '#ff3b30'; x.lineWidth = 3 * f; x.setLineDash([8 * f, 5 * f]); x.beginPath(); x.arc(...W(0, 0), CR * s, d - Math.PI / 4, d + Math.PI / 4); x.stroke(); x.setLineDash([]); }
  // nombres de zona
  for (let i = 0; i < 5; i++) { const Z = ZONES[i], open = unlocked[Z.id], [a, b] = i ? W(Math.cos(Z.d) * 122, Math.sin(Z.d) * 122) : W(-20, 50); txt(open ? Z.n : `${Z.n} · bloqueada`, a, b, open ? 'rgba(255,255,255,.85)' : '#c9a0a0', open ? 17 : 16); if (!open) txt('Destruye su generador para explorarla', a, b + 18 * f, '#9aa', 12); }
  }
  // ruta
  if (route.length) {
    x.strokeStyle = '#7fd8ff'; x.lineWidth = 3 * f; x.setLineDash([10 * f, 7 * f]); x.beginPath(); x.moveTo(...W(P.pos.x, P.pos.z)); route.forEach(p => x.lineTo(...W(p.x, p.z))); x.stroke(); x.setLineDash([]);
    route.forEach((p, i) => { const [a, b] = W(p.x, p.z); x.fillStyle = '#0d1714'; x.strokeStyle = '#7fd8ff'; x.lineWidth = 3 * f; x.beginPath(); x.arc(a, b, 10 * f, 0, 7); x.fill(); x.stroke(); txt(String(i + 1), a, b + 5 * f, '#7fd8ff', 14); });
  }
  if (!R.city) {
  // lugares
  const [sx, sz2] = W(shuttle.position.x, shuttle.position.z); x.fillStyle = '#e0762f'; x.fillRect(sx - 7 * f, sz2 - 4 * f, 14 * f, 8 * f); txt('Nave', sx, sz2 - 10 * f);
  if (fire.visible) { const [a, b] = W(fire.position.x, fire.position.z); x.fillStyle = '#ffb347'; x.beginPath(); x.arc(a, b, 6 * f, 0, 7); x.fill(); txt('Fogata', a, b + 20 * f, '#ffb347', 13); }
  for (const k in GEN) { const G = GEN[k]; if (G.dead || !reached('tomas')) continue; const [a, b] = W(G.pos.x, G.pos.z); x.fillStyle = '#ff3b30'; x.strokeStyle = '#000'; x.lineWidth = 2 * f; x.fillRect(a - 6 * f, b - 6 * f, 12 * f, 12 * f); x.strokeRect(a - 6 * f, b - 6 * f, 12 * f, 12 * f); txt('Generador', a, b + 20 * f, '#ff8a7a', 12); }
  const places = [[reached('nico'), VILLAGE.x, VILLAGE.z, 'Aldea de la Marea'], [shelter.visible, shelter.position.x, shelter.position.z, 'Refugio'], [ramon.visible, -58, -6, 'Cabaña'], [unlocked.selva, RUINS.x, RUINS.z, 'Ruinas'], [unlocked.desierto, DRONE.x, DRONE.z, 'Dron caído'], [unlocked.montanas, PEAK.x, PEAK.z, 'Cumbre'], [unlocked.pantano, LAB.x, LAB.z, 'Laboratorio'], [reached('beacon'), BEACON.x, BEACON.z, 'Colina']];
  for (const cv of caveList) { if (!unlocked[ZONES[cv.def.zone].id]) continue; const [a, b] = W(cv.ent.x, cv.ent.z); x.fillStyle = '#6a4a2a'; x.strokeStyle = '#000'; x.lineWidth = 2 * f; x.beginPath(); x.arc(a, b + 3 * f, 7 * f, Math.PI, 0); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#000'; x.fillRect(a - 2.5 * f, b - 1 * f, 5 * f, 4 * f); txt(cv.n, a, b + 20 * f, '#e8c89a', 12); }
  for (const [ok, px, pz, n] of places) if (ok) { const [a, b] = W(px, pz); x.fillStyle = '#ddd'; x.beginPath(); x.arc(a, b, 3.5 * f, 0, 7); x.fill(); txt(n, a, b + 18 * f, '#ddd', 13); }
  for (const p of plots) if (!p.dead) { const [a, b] = W(p.x, p.z); x.fillStyle = p.grow >= 1 && p.crop ? '#f2c230' : '#6fae4a'; x.fillRect(a - 3.5 * f, b - 3.5 * f, 7 * f, 7 * f); }
  if (horse && !horse.dead) { const [a, b] = W(horse.g.position.x, horse.g.position.z); x.fillStyle = '#ffd08a'; x.beginPath(); x.arc(a, b, 5 * f, 0, 7); x.fill(); txt(horse.name, a, b - 10 * f, '#ffd08a', 13); }
  } else {
    for (const [p, n] of cityPlaces()) { const [a, b] = W(p.x, p.z); x.fillStyle = '#ddd'; x.beginPath(); x.arc(a, b, 3.5 * f, 0, 7); x.fill(); txt(n, a, b + 18 * f, '#ddd', 13); }
    if (at('c3bat')) for (const c of cars) if (c.bat && !c.taken) { const [a, b] = W(c.pos.x, c.pos.z); x.fillStyle = '#ffd060'; x.beginPath(); x.arc(a, b, 5 * f, 0, 7); x.fill(); txt('Batería', a, b - 9 * f, '#ffd060', 12); }
    for (const c of cars) if (!c.burnt && !(c.bat && c.taken) && c !== P.drive) { const [a, b] = W(c.g.position.x, c.g.position.z); x.fillStyle = '#7fd8ff'; x.fillRect(a - 3 * f, b - 3 * f, 6 * f, 6 * f); }
    txt('Puerto Alba', S / 2, 46 * f, '#fff', 20);
  }
  if (P.cave) txt(`Estás en: ${P.cave.n}`, S / 2, S - 16 * f, '#ffe0b0', 16);
  for (const q of SQ) if (['avail', 'active', 'ret'].includes(q.st) && here(q)) { const p = q.tg(q); if (!p) continue; const [a, b] = W(p.x, p.z); diamond(a, b, '#7fd8ff', 7); txt(q.n, a, b - 14 * f, '#7fd8ff', 14); }
  const mq = MQ[mi]; if (mq && mq.tg) { const p = mq.tg(); if (p) { const [a, b] = W(p.x, p.z); diamond(a, b, '#ff8a3c', 9); txt(mq.t, a, b - 16 * f, '#ff8a3c', 16); } }
  const pp = P.cave ? P.cave.ent : P.pos, [px, pz] = W(pp.x, pp.z); x.save(); x.translate(px, pz); x.rotate(-P.yaw); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 2 * f;
  x.beginPath(); x.moveTo(0, -13 * f); x.lineTo(9 * f, 10 * f); x.lineTo(0, 4 * f); x.lineTo(-9 * f, 10 * f); x.closePath(); x.fill(); x.stroke(); x.restore();
  txt('N', S / 2, 24 * f, '#fff', 20); txt(`Zoom ×${MV.zoom.toFixed(1)}`, S - 50 * f, S - 14 * f, '#ccc', 13);
}
function renderQlog() {
  const ch = chapAt(mi); let h = `<h3>Capítulo ${ch.n}: ${ch.t} (${Math.min(mi, chapEnd(ch)) - MIDX[ch.id]}/${chapEnd(ch) - MIDX[ch.id]})</h3>`;
  if (MQ[mi]) h += `<div class="q${track === 'main' ? ' tr' : ''}"><b>${MQ[mi].t}</b><span>${MQ[mi].d}</span><br>${track === 'main' ? '<small style="color:var(--ember)">Siguiendo</small>' : '<button class="sm" data-tr="main">Seguir</button>'}</div>`;
  if (cityG.visible) h += '<h3>Ciudad</h3><p style="color:var(--dim);font-size:14px;margin:0 0 8px">Puerto Alba: la invasión está muy avanzada. Quedan muy pocos sobrevivientes. El refugio del metro es seguro: los robots no se acercan a su fogata.</p>';
  else h += `<h3>Zonas (${Object.values(unlocked).filter(Boolean).length}/5)</h3>` + ZONES.slice(0, 5).map(Z => `<div class="zr${unlocked[Z.id] ? '' : ' lk'}"><i style="background:#${Z.col.toString(16).padStart(6, '0')}"></i><span><b>${Z.n}</b>${unlocked[Z.id] ? Z.clima : 'Bloqueada por una valla robot'}</span></div>`).join('');
  h += `<h3>Opcionales (${stats.side}/${SQ.length})</h3>`;
  const vis = SQ.filter(q => q.st !== 'hidden' && (here(q) || q.st === 'done'));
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
  let s = ''; for (const [ts, tx] of SUBS) if (t >= ts) s = tx; if ($('subs').textContent !== s) { $('subs').textContent = s; if (s) sayLine(s); }
  engSet(t >= 8 && t < 23 ? .2 + (t > 15 ? .1 : 0) : 0, false);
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
  engSet(0); voice.stop(); setTimeout(() => showChapter(CHAPTERS[0]), 2600);
  shuttle.visible = true; fighters.forEach(f => f.visible = false); lasers.forEach(l => l.visible = false);
  $('cine').classList.remove('on'); $('fadetxt').textContent = ''; $('fade').style.transition = 'none'; $('fade').style.opacity = 1;
  state = 'play'; hour = 7.5; P.pos.y = H(P.pos.x, P.pos.z); P.yaw = Math.atan2(-(lucia.position.x - P.pos.x), -(lucia.position.z - P.pos.z)); stats.t0 = performance.now();
  $('hud').classList.add('on');
  requestAnimationFrame(() => { $('fade').style.transition = 'opacity 2.5s'; $('fade').style.opacity = 0; });
  setTimeout(() => { toast('WASD para moverte · E para interactuar'); }, 3000);
  hudDirty = true; if (!locked && !noLock) pauseGame();
}

// ---------- Final y muerte ----------
let heliT = -1;
function startEnding() { state = 'ending'; heliT = 0; heli.visible = true; engSet(.3, true); aliens.forEach(a => a.flee = .01); toast('¡El helicóptero llegó!'); }
function updEnding(dt) {
  heliT += dt; rotor.rotation.y += dt * 25; const top = BEACON.clone().add(_tmp.set(9, 14, 4)), land2 = new V3(BEACON.x + 9, H(BEACON.x + 9, BEACON.z + 4) + 1.6, BEACON.z + 4), from = new V3(BEACON.x - 160, 60, BEACON.z + 140);
  if (heliT < 10) { heli.position.lerpVectors(from, top, heliT / 10); heli.lookAt(top); }
  else if (heliT < 14) heli.position.lerpVectors(top, land2, (heliT - 10) / 4);
  if (heliT > 10 && Math.random() < .5) puff(_a.set(heli.position.x + rand(-4, 4), H(heli.position.x, heli.position.z) + .3, heli.position.z + rand(-4, 4)), 0xd8cfb0, .6, new V3(rand(-3, 3), .5, rand(-3, 3)), 1, 2);
  if (heliT > 15 && state === 'ending') { engSet(.15, true); cineEnding(); }
}
function win() {
  state = 'win'; if (document.exitPointerLock) document.exitPointerLock(); $('pause').classList.remove('on');
  const min = Math.round((performance.now() - stats.t0) / 60000);
  engSet(0); voice.stop(); $('wstats').innerHTML = [['Capítulos completados', '3/3'], ['Días sobrevividos', stats.day], ['Zonas exploradas', `${Object.values(unlocked).filter(Boolean).length}/5`], ['Robots destruidos', stats.kills], ['Animales cazados', stats.hunt], ['Árboles talados', stats.trees], ['Minerales extraídos', stats.ores], ['Misiones opcionales', `${stats.side}/${SQ.length}`], ['Tiempo de juego', `${min} min`]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
  $('win').classList.add('on');
}
$('again').addEventListener('click', () => location.reload());
function die() { dismount(true); state = 'dead'; if (document.exitPointerLock) document.exitPointerLock(); $('pause').classList.remove('on'); $('dead').classList.add('on'); }
$('revive').addEventListener('click', () => {
  $('dead').classList.remove('on'); if (P.cave) { P.cave = null; setCaveVis(null); } const s = cityG.visible ? METRO : fire.visible ? fire.position : lucia.position; P.pos.set(s.x + 2, 0, s.z + 2); P.pos.y = H(P.pos.x, P.pos.z);
  P.hp = 60; P.food = Math.max(P.food, 45); for (const a of aliens) if (!a.boss && a.g.position.distanceTo(P.pos) < 25) a.flee = .01;
  state = mi >= MQ.length ? 'ending' : 'play'; lock();
});

// ---------- Capítulos ----------
const CHAPTERS = [
  { n: 1, id: 'talk', t: 'Náufragos', s: 'Sobrevive en la isla y encuentra a los tuyos.' },
  { n: 2, id: 'raid', t: 'Escapar de la isla', s: 'Lucha junto a la tribu, repara la radio y pide rescate.' },
  { n: 3, id: 'c3wake', t: 'La ciudad caída', s: 'Puerto Alba está en ruinas y quedan muy pocos. Busca un barco para huir.' }
];
const chapAt = i => { let c = CHAPTERS[0]; for (const ch of CHAPTERS) if (i >= MIDX[ch.id]) c = ch; return c; };
const chapEnd = ch => CHAPTERS[ch.n] ? MIDX[CHAPTERS[ch.n].id] : MQ.length;
let chapT = 0;
function showChapter(ch) {
  $('chN').textContent = `Capítulo ${ch.n}`; $('chT').textContent = ch.t; $('chS').textContent = ch.s; $('chap').classList.add('on'); chapT = 5;
  tone(220, 1.6, 'triangle', .1); setTimeout(() => tone(330, 1.4, 'triangle', .08), 250); setTimeout(() => tone(440, 1.8, 'sine', .07), 500);
  voice.say('Narrador', `Capítulo ${['uno', 'dos', 'tres'][ch.n - 1]}. ${ch.t}.`);
}

// ---------- Voces de los personajes ----------
const OPT = { voice: true, music: true, hq: true };
try { Object.assign(OPT, JSON.parse(localStorage.getItem('us_opt') || '{}')); } catch (e) {}
function syncOpt() { document.querySelectorAll('[data-opt]').forEach(b => { const k = b.dataset.opt; b.textContent = k === 'hq' ? `Gráficos: ${OPT.hq ? 'alto' : 'bajo'}` : `${k === 'voice' ? 'Voces' : 'Música'}: ${OPT[k] ? 'sí' : 'no'}`; b.setAttribute('aria-pressed', OPT[k] ? 'true' : 'false'); }); }
function saveOpt() { try { localStorage.setItem('us_opt', JSON.stringify(OPT)); } catch (e) {} syncOpt(); }
syncOpt();
let tts = null;
try { if (window.claude && window.claude.use) window.claude.use('tts').then(t => { tts = t; }, () => {}); } catch (e) {}
const VOX = { 'Lucía': ['airy', 1.05, 1.25], 'Tomás': ['rounded', 1, .85], 'Yara': ['glassy', .92, 1.05], 'Nico': ['airy', 1.12, 1.6], 'Mía': ['airy', 1.12, 1.7], 'Vega': ['glassy', 1.02, 1.1], 'Ruiz': ['rounded', .95, .72], 'Rosa': ['glassy', .88, 1.15], 'Leo': ['buttery', 1.02, .95], 'Radio': ['rounded', 1.05, .9], 'Halcón': ['rounded', 1.05, .9], 'Ramón': ['buttery', .9, .7], 'Sofía': ['glassy', 1.05, 1.15], 'Mara': ['glassy', 1, 1.1], 'Kai': ['buttery', .95, .9], 'Elena': ['airy', 1, 1.2], 'Tukan': ['rounded', .95, .8], 'Taro': ['buttery', 1, .9], 'Bruno': ['rounded', 1, .8], 'Narrador': ['buttery', .95, .85] };
function vox(name) { for (const k in VOX) if (name.includes(k)) return VOX[k]; return VOX.Narrador; }
const voice = {
  speaking: false, until: 0, noTts: false, esVoice: null, tok: 0,
  clean: t => t.replace(/\*[^*]*\*/g, ' ').replace(/[—«»]/g, '').replace(/…/g, '... ').replace(/‑/g, '-').replace(/\s+/g, ' ').trim(),
  say(name, text) {
    if (!OPT.voice) return; text = this.clean(text); if (!text) return;
    const [v, rate, pitch] = vox(name), tok = ++this.tok; this.speaking = true; this.until = performance.now() + 900 + text.length * 62 / rate;
    if (tts && !this.noTts) {
      tts.speak(text, { voice: v, rate, language: 'es' }).then(() => { if (tok === this.tok) this.speaking = false; }, e => {
        if (tok === this.tok) this.speaking = false; const c = e && e.code;
        if (c === 'not_granted' || c === 'unsupported' || c === 'unavailable') { this.noTts = true; if (tok === this.tok) this.web(text, rate, pitch, tok); }
      });
      return;
    }
    this.web(text, rate, pitch, tok);
  },
  web(text, rate, pitch, tok) {
    const S = window.speechSynthesis; if (!S || !window.SpeechSynthesisUtterance) { this.speaking = false; return; }
    try {
      S.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES';
      if (!this.esVoice) { const vs = S.getVoices().filter(v => /^es/i.test(v.lang)); this.esVoice = vs.find(v => /419|AR|MX|US/i.test(v.lang)) || vs[0] || null; }
      if (this.esVoice) { u.voice = this.esVoice; u.lang = this.esVoice.lang; }
      u.rate = rate; u.pitch = pitch; u.onend = u.onerror = () => { if (tok === this.tok) this.speaking = false; }; this.speaking = true; setTimeout(() => { if (tok === this.tok) S.speak(u); }, S.speaking || S.pending ? 80 : 0);
    } catch (e) { this.speaking = false; }
  },
  stop() { this.tok++; this.speaking = false; try { if (tts) tts.stop(); } catch (e) {} try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {} },
  busy() { return OPT.voice && this.speaking && performance.now() < this.until + 3000; }
};
function sayLine(sub) { const m = sub.match(/^([^:.!?¡¿]{2,26}):\s*(.+)$/); if (m) voice.say(m[1], m[2]); else voice.say('Narrador', sub); }

// ---------- Música y motores ----------
const music = { mode: null, g: null, next: 0, step: 0 };
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function musicInit() { if (!ac || music.g) return; music.g = ac.createGain(); music.g.gain.value = 0; music.g.connect(aOut()); setInterval(() => { if (document.hidden) return; try { updMusic(OPT.music ? musicMode() : null); } catch (e) {} }, 250); }
function mNote(f, t, dur, type, vol, cut) {
  const o = ac.createOscillator(), fl = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.9, dur * .3)); g.gain.setValueAtTime(vol, t + dur * .6); g.gain.linearRampToValueAtTime(0, t + dur);
  o.connect(fl).connect(g).connect(music.g); o.start(t); o.stop(t + dur + .05);
}
function mHit(t, k) {
  const buf = noiseBuf(k === 'k' ? .3 : k === 's' ? .18 : .05, k === 'h' ? 6 : 3);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buf; f.type = k === 'h' ? 'highpass' : 'lowpass'; f.frequency.value = k === 'k' ? 140 : k === 's' ? 1800 : 7000; g.gain.value = k === 'k' ? .8 : k === 's' ? .22 : .07;
  s.connect(f).connect(g).connect(music.g); s.start(t);
  if (k === 'k') { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + .25); og.gain.setValueAtTime(.45, t); og.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(og).connect(music.g); o.start(t); o.stop(t + .32); }
}
const PROG = { cine: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]], action: [[45, 52, 57], [44, 51, 56], [41, 48, 53], [43, 50, 55]], city: [[38, 45, 50, 53], [34, 41, 46, 50], [36, 43, 48, 51], [33, 40, 45, 48]] };
function updMusic(mode) {
  if (!ac || !music.g) return;
  if (mode !== music.mode) { music.mode = mode; music.step = 0; music.next = ac.currentTime + .1; }
  music.g.gain.setTargetAtTime(OPT.music && mode ? (mode === 'city' ? .4 : .55) * (voice.busy() ? .45 : 1) : 0, ac.currentTime, .35);
  if (!mode || !OPT.music) return;
  const now = ac.currentTime; if (music.next < now - .5) music.next = now + .05;
  const beat = mode === 'action' ? .22 : .5, pr = PROG[mode];
  while (music.next < now + .7) {
    const t = music.next, s = music.step, ch = pr[(s / (mode === 'action' ? 16 : 8) | 0) % pr.length];
    if (mode === 'action') {
      if (s % 16 === 0) ch.forEach(m => mNote(mtof(m), t, beat * 16, 'sawtooth', .022, 900));
      mNote(mtof(ch[0] - 12), t, beat * .9, 'sawtooth', .06, 380);
      if (s % 8 === 0 || s % 8 === 3) mHit(t, 'k'); if (s % 8 === 4) mHit(t, 's'); if (s % 2 === 1) mHit(t, 'h');
    } else {
      if (s % 8 === 0) ch.forEach(m => mNote(mtof(m), t, beat * 8.6, mode === 'city' ? 'triangle' : 'sawtooth', mode === 'city' ? .03 : .02, mode === 'city' ? 600 : 1100));
      if (mode === 'cine' && s % 2 === 0) mNote(mtof(ch[(s / 2 | 0) % ch.length] + 12), t, beat * 1.8, 'triangle', .035, 2400);
      if (mode === 'city' && s % 8 === 4 && Math.random() < .5) mNote(mtof(ch[2] + 12), t, beat * 3, 'sine', .03, 1800);
      if (mode === 'cine' && s % 8 === 0) mHit(t, 'k');
    }
    music.step++; music.next += beat;
  }
}
const COMBAT = ['night', 'raid', 'storm', 'ambush', 'tower', 'rescue', 'c3patrol', 'c3jam', 'c3dock', 'c3fuel'];
function musicMode() {
  if (state === 'intro') return introT < 24 ? 'cine' : null;
  if (state === 'cine') return (cineQ && cineQ.mood) || 'cine';
  if (state === 'win') return 'cine';
  if (state !== 'play' && state !== 'ending') return null;
  if (at('trial') && tribals.some(w => w.st === 'hostile')) return 'action';
  if (aliens.some(a => !a.dead && !a.flee && (a.boss || (MQ[mi] && COMBAT.includes(MQ[mi].id))) && a.g.position.distanceTo(P.pos) < 40)) return 'action';
  return inCity() ? 'city' : null;
}
const eng = { g: null };
function engInit() {
  if (!ac || eng.g) return; const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), a = buf.getChannelData(0); for (let i = 0; i < len; i++) a[i] = Math.random() * 2 - 1;
  const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; eng.f = ac.createBiquadFilter(); eng.f.type = 'lowpass'; eng.f.frequency.value = 400; eng.g = ac.createGain(); eng.g.gain.value = 0;
  eng.lfo = ac.createOscillator(); eng.lfo.frequency.value = 11; eng.lg = ac.createGain(); eng.lg.gain.value = 0; eng.lfo.connect(eng.lg).connect(eng.g.gain);
  s.connect(eng.f).connect(eng.g).connect(aOut()); s.start(); eng.lfo.start();
}
function engSet(v, heli) { if (!eng.g) return; const t = ac.currentTime; eng.g.gain.setTargetAtTime(v, t, .3); eng.lg.gain.setTargetAtTime(heli ? v * .9 : 0, t, .3); eng.f.frequency.setTargetAtTime(heli ? 300 : 700, t, .3); }
function audioStart() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === 'suspended') ac.resume(); musicInit(); engInit(); }

// ---------- Capítulo 2: la torre antiaérea ----------
function shootTower() { if (!towerG.visible || towerS.dead) return; laserBetween(towerBeam, _a.copy(TOWER).setY(TOWER.y + 17.6), _b.set(TOWER.x + rand(-70, 70), TOWER.y + rand(90, 150), TOWER.z + rand(-70, 70))); towerShot = .12; if (P.pos.distanceTo(TOWER) < 90) sfx.laser(); }
function cineTower() {
  const t = TOWER;
  playCine([
    { d: 4, on: () => { towerG.visible = true; towerCol.on = true; sfx.radio(); }, from: CV(t.x + 16, H(t.x + 16, t.z + 14) + 4, t.z + 14), to: CV(t.x + 11, H(t.x + 11, t.z + 9) + 3, t.z + 9), lookA: CV(t.x, t.y + 8, t.z), lookB: CV(t.x, t.y + 18, t.z), sub: 'Halcón‑2: ¡Fuego antiaéreo! ¡Una torre robot nos dispara desde la isla!' },
    { d: 4, from: CV(t.x - 8, H(t.x - 8, t.z + 10) + 2.2, t.z + 10), lookA: CV(t.x, t.y + 17, t.z), tick: () => { if (Math.random() < .1) shootTower(); }, sub: 'Halcón‑2: No podemos acercarnos hasta que la derriben. ¡Apunten al núcleo rojo de la base!' }
  ], () => say([['Tomás', 'La torre está al sur del campamento, pasando el bosque. Golpea el núcleo con todo lo que tengas.'], ['Lucía', 'Si te rodean, el pulso EMP también le hace daño a la torre.']]), 'action');
}

// ---------- Capítulo 3: Puerto Alba ----------
let dockT = 0, jamBoss = null, cryT = 0, cityFxT = 0, boomT = 20;
function enterCityWorld(load) {
  cityG.visible = true; flags.inCity = true; mother.position.set(CITY.x + 70, 270, CITY.z - 430); sea.position.x = CITY.x; sea.position.z = CITY.z;
  heli.visible = true; heli.position.set(CRASH.x, 2.3, CRASH.z); heli.rotation.set(.22, 1.1, .62); rotor.rotation.set(.25, .4, .15); heliCol.on = true;
  for (const n of npcs) if (!CITY_NPCS.includes(n) && n !== lucia && n !== tomas && n !== nico) n.visible = false;
  tribals.forEach(w => { w.g.visible = false; w.st = 'idle'; }); storm.on = false; storm.k = 0; storm.next = 1e5;
  fire.visible = false; fireCol.on = false; shelter.visible = false; shelterCols.forEach(c => c.on = false); beacon.visible = false; ring.visible = false; beaconLight.intensity = 0;
  for (const a of aliens) scene.remove(a.g); aliens.length = 0; boss = null;
  for (const a of animals) if (!a.fly) a.g.visible = false;
  if (!enterCityWorld.fauna) { enterCityWorld.fauna = true; for (let i = 0; i < 6; i++) { const g = makeAnimal('gull', CITY.x + rand(-60, 60), CITY.z + rand(40, 110)); g.alt = rand(16, 30); g.rad = rand(14, 40); } }
  if (!load) {
    [lucia, tomas, nico].forEach(n => { n.visible = true; sitNPC(n, null); n.userData.ex.visible = false; });
    placeNPC(lucia, CRASH.x + 4, CRASH.z + 3.5); placeNPC(tomas, CRASH.x - 3.5, CRASH.z + 4.5); placeNPC(nico, CRASH.x + 1.5, CRASH.z + 6);
    vega.visible = true; placeNPC(vega, CRASH.x - 4.5, CRASH.z + 3); sitNPC(vega, 'sit');
    ruiz.visible = true; placeNPC(ruiz, METRO.x - 3, METRO.z - 9); rosa.visible = true; placeNPC(rosa, METRO.x + 4, METRO.z + 3); sitNPC(rosa, 'sit');
    leo.visible = true; placeNPC(leo, DOCK.x + 2, DOCK.z + 12); mia.visible = true; placeNPC(mia, MIA.x, MIA.z - 1); sitNPC(mia, 'sit');
  }
  mapFogDirty = true; hudDirty = true;
}
const hk = { t: 0, boom: false, hit: false }, HA = CL(-130, -150, 46), HB = CL(4, -16, 30);
function heliFly(dt) {
  hk.t += dt; const T = Math.min(hk.t, 17.5); rotor.rotation.y += dt * 25;
  if (T < 12) { const u = T / 12; heli.position.lerpVectors(HA, HB, u); heli.position.y = 46 - 16 * u; _a.lerpVectors(HA, HB, Math.min(1, u + .03)); _a.y = heli.position.y; heli.lookAt(_a); engSet(.32, true); }
  else if (!hk.boom) {
    const k = (T - 12) / 5.5, a = T * 4.5, r = 7 * (1 - k); heli.position.set(lerp(HB.x, CRASH.x, k) + Math.cos(a) * r, lerp(30, 2.3, Math.pow(k, 1.4)), lerp(HB.z, CRASH.z, k) + Math.sin(a) * r); heli.rotation.set(.25 * k, a * 1.3, .5 * k);
    if (Math.random() < .9) puff(heli.position, Math.random() < .3 ? 0xff7a2a : 0x333333, rand(.6, 1.2), new V3(rand(-1, 1), rand(1, 2), rand(-1, 1)), 2, 3, 0, .7);
  }
  if (hk.t >= 17.5 && !hk.boom) crashBoom();
}
function crashBoom() {
  hk.boom = true; heli.position.set(CRASH.x, 2.3, CRASH.z); heli.rotation.set(.22, 1.1, .62); heliCol.on = true; engSet(0); sfx.boom(); shake = 1.5;
  burst(heli.position, 0xff8030, 40, 9, .4); for (let i = 0; i < 20; i++) puff(heli.position, 0x333333, rand(1, 2), new V3(rand(-2, 2), rand(1, 4), rand(-2, 2)), 3, 4, 0, .7);
  const fl = $('flash'); fl.style.transition = 'none'; fl.style.opacity = 1; requestAnimationFrame(() => { fl.style.transition = 'opacity 1.6s'; fl.style.opacity = 0; });
}
function toCity() {
  dismount(true);
  state = 'cine'; voice.stop(); mouseDown = false; for (const k in keys) keys[k] = false; if (dlg) { dlg = null; $('dlg').classList.remove('on'); }
  const f = $('fade'); f.style.transition = 'opacity 1.2s'; f.style.opacity = 1; $('hud').classList.remove('on'); $('cine').classList.add('on'); held.visible = false;
  setTimeout(() => { $('fadetxt').textContent = 'Horas después…'; }, 1300);
  setTimeout(() => {
    $('fadetxt').textContent = ''; enterCityWorld(false); P.pos.set(CRASH.x + 4, 1, CRASH.z + 9); hk.t = 0; hk.boom = false; hk.hit = false; heliFly(0);
    f.style.transition = 'opacity 1.5s'; f.style.opacity = 0; cineCity();
  }, 3800);
}
function cineCity() {
  const tk = (t, dt) => heliFly(dt);
  playCine([
    { d: 5, from: CL(-70, -70, 18), to: CL(-52, -52, 22), follow: () => heli.position, tick: tk, sub: 'Horas después, el Halcón‑2 llega a la costa del continente.' },
    { d: 5, from: CL(60, 30, 48), to: CL(30, 0, 42), lookA: CL(30, -40, 0), lookB: CL(0, -60, 0), tick: tk, sub: 'Puerto Alba. La ciudad que conocían ya no existe.' },
    { d: 3.5, from: CL(20, -6, 8), to: CL(16, -2, 6), follow: () => heli.position, sub: 'Vega: ¡Nos marcaron desde la plaza! ¡Agárrense!',
      tick: (t, dt) => { tk(t, dt); if (hk.t > 10.4 && hk.t < 12.4 && Math.random() < .5) { laserBetween(towerBeam, _a.copy(JAM).setY(26), heli.position); towerShot = .08; sfx.laser(); } if (hk.t > 11.6 && !hk.hit) { hk.hit = true; sfx.boomS(); burst(heli.position, 0xffa040, 25, 6, .3); shake = .6; } } },
    { d: 4.5, from: CL(-12, 18, 4), to: CL(-14, 16, 3), follow: () => heli.position, tick: tk, sub: '' }
  ], () => { towerBeam.visible = false; if (!hk.boom) crashBoom(); afterCrash(); }, 'action');
}
function afterCrash() {
  P.pos.set(CRASH.x + 4, 1, CRASH.z + 9); P.yaw = Math.atan2(-(lucia.position.x - P.pos.x), -(lucia.position.z - P.pos.z)); P.pitch = 0; P.hp = Math.min(P.hp, 70); P.vy = 0;

  showChapter(CHAPTERS[2]); pendingSave = true;
}
const faceCam = (n, d = 2.4, up = 1.75) => { const v = P.pos.clone().sub(n.position).setY(0).normalize(); return CV(n.position.x + v.x * d, n.position.y + up, n.position.z + v.z * d); };
function cineMetro() {
  playCine([
    { d: 3.5, from: () => behind(2, 2.2), to: () => behind(1, 2), lookA: METRO.clone().setY(2), sub: 'Una barricada de bolsas de arena. Humo de una fogata.' },
    { d: 4, on: () => { ruiz.rotation.y = Math.atan2(P.pos.x - ruiz.position.x, P.pos.z - ruiz.position.z); }, from: () => faceCam(ruiz), lookA: () => ruiz.position.clone().setY(ruiz.position.y + 1.6), sub: 'Ruiz: ¡Alto! ¡Manos arriba!… Tranquilo, eres humano. Pasa, rápido.' },
    { d: 4, from: CV(METRO.x + 10, 9, METRO.z - 14), to: CV(METRO.x + 6, 7, METRO.z - 10), lookA: METRO.clone().setY(1.5), sub: 'Quedan pocos sobrevivientes en Puerto Alba. Muy pocos.' }
  ], () => { flags.metroSeen = true; });
}
function spawnPatrol(n = 6) { for (let i = 0; i < n; i++) { const a = spawnAlien(CITY.x + 60 + (i % 2 ? 2.5 : -2.5), CITY.z - 70 - i * 3, 0, 1.5, { stay: true, pat: true }); if (a) a.goal = METRO.clone(); } }
function cinePatrol() {
  playCine([
    { d: 3.5, on: () => { stats.patK = 0; spawnPatrol(6); }, from: CL(64, -36, 2.2), to: CL(63, -40, 2), follow: () => { const a = aliens.find(a => a.pat && !a.dead); return a ? _cl.copy(a.g.position).setY(2.5) : _cl.copy(CL(60, -70, 2)); }, sub: 'Ruiz: ¡Patrulla! ¡Vienen por la avenida del este!', tick: drum },
    { d: 3.5, from: () => faceCam(ruiz), lookA: () => ruiz.position.clone().setY(ruiz.position.y + 1.6), sub: 'Ruiz: Si llegan al refugio, estamos perdidos. ¡Detenlos antes!' }
  ], null, 'action');
}
function cineMia() {
  flags.miaCine = true;
  playCine([
    { d: 4, from: CV(MIA.x - 14, 9, MIA.z + 18), to: CV(MIA.x - 8, 6, MIA.z + 13), lookA: CV(MIA.x, 2, MIA.z), sub: 'Bajo los escombros, una voz pide ayuda.' },
    { d: 3.5, from: CV(MIA.x + 1.5, 2.2, MIA.z + 2), lookA: () => mia.position.clone().setY(1.3), sub: 'Mía: ¡Ayuda! ¡Estoy atrapada! ¡No puedo salir!' }
  ], () => say([['Mía', '¡Por favor! ¡Las piedras tapan la salida! ¡Rómpelas!']]));
}
function spawnJamBoss() { const b = spawnAlien(JAM.x, JAM.z, 5, 8, { boss: true, name: 'Centinela urbano' }); if (b) { b.jam = true; b.hp = b.max = 380; } return b; }
function cineJam() {
  playCine([
    { d: 4, from: CV(JAM.x + 18, 3, JAM.z + 20), to: CV(JAM.x + 14, 4, JAM.z + 15), lookA: CV(JAM.x, 6, JAM.z), lookB: CV(JAM.x, 24, JAM.z), sub: 'Leo (radio): Esa antena bloquea todo: el motor, la radio, hasta las brújulas.' },
    { d: 3.5, on: () => { if (!jamBoss || jamBoss.dead) jamBoss = spawnJamBoss(); }, from: CV(JAM.x - 10, 4, JAM.z + 12), follow: () => jamBoss && !jamBoss.dead ? _cl.copy(jamBoss.g.position).setY(4) : _cl.copy(JAM).setY(4), sub: 'Un Centinela urbano custodia la plaza.', tick: drum }
  ], null, 'action');
}
const DOCKERS = () => [[lucia, -2, 100], [tomas, 2, 101], [nico, -1, 104], [vega, 2, 106], [ruiz, -2, 95], [rosa, 1.5, 110], [mia, -1.5, 112]];
function cineDock() {
  playCine([
    { d: 4, on: () => { DOCKERS().forEach(([n, dx, dz]) => { n.visible = true; sitNPC(n, null); placeNPC(n, CITY.x + dx, CITY.z + dz); n.rotation.y = Math.PI; }); placeNPC(leo, DOCK.x + 3.5, CITY.z + 116); dockT = 75; flags.dockStarted = true; }, from: CL(-12, 118, 5), to: CL(-9, 112, 4.5), lookA: CL(8, 110, 1.5), sub: 'Leo: ¡Necesito un minuto y medio para calentar el motor!' },
    { d: 3.5, from: CL(0, 84, 3), to: CL(0, 80, 3.5), lookA: CL(0, 40, 2), sub: 'Ruiz: ¡Ahí vienen! ¡Que nadie pase del muelle!', tick: drum }
  ], () => say([['Lucía', '¡Aguanta! ¡Si te rodean, usa el pulso EMP (G)!']]), 'action');
}
function cineFinal() {
  const bp = () => boat.position;
  playCine([
    { d: 4.5, on: () => { CITY_NPCS.concat([lucia, tomas, nico]).forEach(n => n.visible = false); aliens.forEach(a => a.flee = .01); }, from: CL(-6, 100, 4), to: CL(-8, 96, 5), follow: () => _cl.copy(bp()).setY(2), tick: (t, dt) => { bp().z += dt * t * 1.2; bp().x += dt * t * .4; }, sub: 'El Gaviota se aleja del muelle con todos a bordo.' },
    { d: 5, from: CL(30, 150, 30), to: CL(20, 170, 36), lookA: CL(0, 0, 10), tick: (t, dt) => { bp().z += dt * 8; }, sub: 'Lucía: Puerto Alba… nunca pensé que la vería así.' },
    { d: 5, from: () => bp().clone().add(new V3(10, 4, 14)), follow: () => bp(), tick: (t, dt) => { bp().z += dt * 8; }, sub: 'Vega: Rumbo al sur. Dicen que en las islas del sur todavía resisten.' },
    { d: 6, from: () => bp().clone().add(new V3(-6, 3, 10)), to: () => bp().clone().add(new V3(-8, 6, 12)), follow: () => mother.position, tick: (t, dt) => { bp().z += dt * 8; }, sub: 'Pero la nave nodriza sigue en el cielo. Esta historia continuará…' }
  ], win, 'cine');
}
function updCity(dt, t) {
  if (!cityG.visible) return;
  cityFlames.forEach((f, i) => f.scale.set(1, .75 + Math.sin(t * 11 + i * 1.7) * .3, 1));
  campFlames.forEach((f, i) => f.scale.set(1, .8 + Math.sin(t * 13 + i * 2) * .25, 1));
  cityLights.forEach((l, i) => { l.position.copy(cityFires[i]).setY(cityFires[i].y + 2); l.intensity = 1.6 + Math.sin(t * 9 + i) * .4; });
  campLight.intensity = 1.4 + Math.sin(t * 17) * .25;
  cityFxT -= dt; if (cityFxT < 0) { cityFxT = .22; const p = cityFires[(Math.random() * 3) | 0]; puff(_a.copy(p).setY(p.y + 2.5), 0x2a2a2a, rand(.8, 1.4), new V3(rand(-.3, .3) + .5, rand(2, 3), rand(-.3, .3)), 5, 3, 0, .45); if (Math.random() < .5) puff(_a.copy(heli.position).setY(3.5), 0x444444, rand(.4, .8), new V3(.3, 2, 0), 3, 2, 0, .4); }
  cityDrones.forEach(d => { d.ph += dt * .12; d.s.position.set(CITY.x + Math.cos(d.ph) * d.r, 42 + Math.sin(t + d.ph) * 2, CITY.z - 20 + Math.sin(d.ph) * d.r); d.s.rotation.y += dt * 2; });
  for (const c of cars) if (c.bat) { const on = at('c3bat') && !c.taken; c.mark.visible = on; c.hood.rotation.x = on ? -1.1 : 0; if (on) c.mark.position.y = 2.4 + Math.sin(t * 3) * .15; }
  if (!jammer.dead) { jamRings.forEach((r, i) => { r.rotation.z += dt * (1 + i); r.position.y = 9 + i * 5 + Math.sin(t * 2 + i) * .4; }); jamCore.rotation.y += dt * 2; }
  if (jamFall >= 0 && jamFall < 3) { jamFall += dt; jamG.rotation.x = Math.min(1.45, jamFall * jamFall * .5); if (jamG.rotation.x >= 1.45) { jamFall = 3; jamCol.on = false; shake = .8; sfx.boomS(); burst(_a.copy(JAM).setY(2), 0x8a847a, 30, 8, .3); } }
  if (state !== 'play') return;
  if (at('c3metro') && !flags.metroSeen && P.pos.distanceTo(METRO) < 26) cineMetro();
  if (at('c3mia') && !flags.miaCine && P.pos.distanceTo(MIA) < 30) cineMia();
  if (at('c3mia') && !miaS.dead) { cryT -= dt; const d = P.pos.distanceTo(MIA); if (cryT < 0 && d < 70 && !dlg) { cryT = rand(7, 11); if (d < 45 && !voice.busy()) voice.say('Mía', ['¡Ayuda!', '¿Hay alguien ahí?', '¡Estoy aquí abajo!'][(Math.random() * 3) | 0]); else toast('Se oyen gritos al este…'); } }
  boomT -= dt; if (boomT < 0) { boomT = rand(18, 40); setTimeout(() => noise(2, .1, 160), rand(0, 400)); }
}
function updStructs(dt) {
  towerShot -= dt; if (towerShot <= 0) towerBeam.visible = false;
  if (towerG.visible && !towerS.dead) { towerTop.rotation.y += dt * .6; towerCore.rotation.y += dt * 2; if (towerShot < -1.4 && state === 'play' && P.pos.distanceTo(TOWER) < 160) shootTower(); }
  if (towerFall >= 0 && towerFall < 3) { towerFall += dt; towerG.rotation.z = Math.min(1.45, towerFall * towerFall * .5); if (towerG.rotation.z >= 1.45) { towerFall = 3; towerCol.on = false; shake = .8; sfx.boomS(); burst(_a.copy(TOWER).setY(TOWER.y + 2), 0x8a847a, 30, 8, .3); } }
}
const cityPlaces = () => [[PHARM, 'Farmacia'], [SUPER, 'Supermercado'], [METRO, 'Refugio del metro'], [GAS, 'Gasolinera'], [DOCK, 'Muelle'], [JAM, jammer.dead ? 'Antena (destruida)' : 'Antena robot'], [POLICE, 'Comisaría'], [MIA, 'Edificio derrumbado'], [CRASH, 'Helicóptero']];
const nearestLoot = kind => nearest(loots.filter(l => l.kind === kind && !l.taken).map(l => l.pos));
const nearestCar = () => nearest(cars.filter(c => c.bat && !c.taken).map(c => c.pos));
function talkCity(n) {
  if (!cityG.visible) return false;
  const q = MQ[mi] && MQ[mi].id;
  if (n === lucia) {
    if (at('c3wake')) { say([['Lucía', '¡Estás vivo! El helicóptero quedó destrozado… pero estamos todos.'], ['Lucía', 'La capitana Vega está herida. Tiene la pierna lastimada y mucho dolor.'], ['Lucía', 'Vi una farmacia con una cruz verde, ahí nomás, al norte de la avenida. ¡Busca un botiquín!']], null, () => { flags.c3talk = true; }); return true; }
    const tips = { c3med: 'La farmacia es la de la cruz verde, al norte de la avenida.', c3vega: '¡Rápido, llévale el botiquín a Vega!', c3metro: 'Vega dice que hay gente en la estación de metro, al este de la avenida.', c3ruiz: 'Habla con el sargento. Parece que él organiza todo acá.', c3food: 'El supermercado está al oeste. Seguro hay robots cuidándolo.', c3patrol: '¡Detén a esos robots antes de que lleguen al refugio!', c3leo: 'El puerto está al sur. Busca al mecánico.', c3fuel: 'La gasolinera está en el puerto, del lado oeste.', c3bat: 'Los autos con el capó abierto tienen baterías. Están marcados en el mapa.', c3mia: '¿Escuchas eso? ¡Alguien grita en el edificio derrumbado del este!', c3boat: 'Lleva todo al barco de Leo.', c3jam: 'La antena está en la plaza central. Ve preparado: un Centinela la cuida.', c3gather: 'Hay que avisarle a Ruiz. ¡Nos vamos!', c3dock: '¡Aguanta! ¡Ya casi está!', c3sail: '¡Sube al barco!' };
    say([['Lucía', tips[q] || 'Nunca pensé que vería la ciudad así…']]); return true;
  }
  if (n === tomas) { say([['Tomás', reached('c3ruiz') ? 'Ruiz dice que los robots patrullan más de noche. Si oscurece, quédate cerca del refugio.' : 'Esto es peor de lo que imaginaba. ¿Dónde está toda la gente?']]); return true; }
  if (n === nico) { say([['Nico', reached('c3boat') ? '¡Mía y yo jugamos a las cartas! Ella hace trampa.' : 'Tengo miedo… pero vos siempre nos salvás.']]); return true; }
  if (n === vega) {
    if (at('c3vega') && inv.medkit > 0) { say([['Vega', '¿Un botiquín? Me salvaste… Déjame vendar esta pierna.'], ['Vega', 'Cuando caímos vi humo y una bandera en la estación de metro, al este de la avenida. Debe haber sobrevivientes.'], ['Vega', 'Ve tú primero. Nosotros te seguimos despacio.']], null, () => { inv.medkit--; flags.vegaOk = true; sitNPC(vega, null); hudDirty = true; }); return true; }
    if (!flags.vegaOk) { say([['Vega', 'Capitana Vega, piloto del Halcón‑2… Ay. Creo que tengo la pierna rota.'], ['Vega', 'Necesito un botiquín. Lucía dice que hay una farmacia cerca.']]); return true; }
    say([['Vega', reached('c3jam') ? 'Sin esa antena, el barco no puede navegar ni pedir ayuda. Hay que tirarla.' : 'Gracias por curarme. Pronto podré caminar sola.']]); return true;
  }
  if (n === ruiz) {
    if (at('c3ruiz')) { say([['Ruiz', 'Sargento Ruiz. Antes vivían once mil personas en Puerto Alba. Hoy quedamos… nosotros.'], ['Ruiz', 'Los robots llegaron hace tres semanas. Derribaron los edificios buscando gente.'], ['Ruiz', 'En el muelle hay un barco, el Gaviota. Leo, un mecánico, intenta arreglarlo para irnos al sur.'], ['Ruiz', 'Pero lo urgente primero: no nos queda comida. El supermercado del oeste todavía tiene cajas. ¿Puedes ir?']], null, () => { flags.talkRuiz = true; }); return true; }
    if (at('c3gather')) { say([['Ruiz', '¿La antena cayó? ¡Entonces es ahora o nunca!'], ['Ruiz', '¡Todos de pie! ¡Rosa, Mía, nos vamos al muelle!']], null, () => { flags.gathered = true; }); return true; }
    const aq = sq('armory');
    if (aq.st === 'avail') { say([['Ruiz', 'La armería de la comisaría, al norte, sigue cerrada. Ahí guardábamos pulsos EMP.'], ['Ruiz', 'Toma mi llave. Lo que encuentres, quédatelo: lo vas a necesitar más que yo.']], accept(aq, n)); return true; }
    say([['Ruiz', isNight() ? 'De noche patrullan más. Puedes dormir en las carpas del refugio.' : 'Aquí estás a salvo: los robots no se acercan al fuego de la barricada.']]); return true;
  }
  if (n === rosa) {
    const mq = sq('michi');
    if (mq.st === 'avail') { say([['Rosa', 'Hijo, ¿no viste a mi gata? Se llama Michi, es naranja. Se escapó cuando empezaron las explosiones.'], ['Rosa', 'La vi por última vez en la calle del noroeste, entre los autos. Si me la traes, te doy lo que guardé.']], accept(mq, n)); return true; }
    if (mq.st === 'ret') { say([['Rosa', '¡Michi! ¡Mi bebé! Gracias, gracias. Toma, guardé estas latas y vendas para una ocasión especial.']], null, () => { give('ration', 3); give('bandage', 2); sideDone('michi'); cat.visible = true; cat.position.set(rosa.position.x + .8, 1, rosa.position.z + .6); }); return true; }
    say([['Rosa', reached('c3boat') ? 'Esa nena, Mía, me recuerda a mi nieta. Cuídala.' : 'Cuando yo era joven, este puerto estaba lleno de barcos y de música…']]); return true;
  }
  if (n === leo) {
    if (at('c3leo')) { say([['Leo', '¡Eh! ¿Alguien vivo? Leo, mecánico. Este es el Gaviota: el último barco que flota en Puerto Alba.'], ['Leo', 'El motor anda, pero no tengo combustible. Hay bidones en la gasolinera del puerto, al oeste.'], ['Leo', 'Y necesito dos baterías. Sácalas de los autos abandonados: te marco en el mapa los que todavía sirven.']], null, () => { flags.talkLeo = true; }); return true; }
    if (at('c3boat')) { say([['Leo', '¡Combustible y baterías! Eres un genio. Déjame conectar todo…'], ['Leo', '…No. El motor arranca, pero la computadora se vuelve loca. Es esa antena robot de la plaza: bloquea todas las señales.'], ['Leo', 'Si no la destruyes, no saldremos ni del puerto.']], null, () => { inv.fuel = Math.max(0, inv.fuel - 3); inv.battery = Math.max(0, inv.battery - 2); flags.boatFixed = true; hudDirty = true; }); return true; }
    say([['Leo', { c3fuel: 'Bidones rojos, en la gasolinera. Ten cuidado: los robots la vigilan.', c3bat: 'Dos baterías. Busca los autos marcados en el mapa.', c3mia: '¿Gritos? Ve, yo sigo con el motor.', c3jam: 'La antena está en la plaza central. ¡Destrúyela!', c3gather: '¡Trae a todos! Yo caliento el motor.', c3dock: '¡Ya casi! ¡Aguanta!', c3sail: '¡Sube!' }[q] || 'Este barco nos va a sacar de aquí. Te lo prometo.']]); return true;
  }
  if (n === mia) {
    if (at('c3mia') && miaS.dead) { say([['Mía', 'Gracias… pensé que nadie me iba a encontrar.'], ['Mía', 'Me escondí cuando vinieron las máquinas, y el techo se cayó.'], ['Mía', '¿Me llevas con los demás? ¿Hay más gente?']], null, () => { fadeJump(() => { sitNPC(mia, null); placeNPC(mia, METRO.x - 2, METRO.z + 5); flags.miaSaved = true; toast('Mía está a salvo en el refugio'); }); }); return true; }
    if (at('c3mia')) { say([['Mía', '¡Aquí! ¡Rompe las piedras!']]); return true; }
    say([['Mía', 'Ruiz dice que eres un héroe. ¿Es verdad que viviste en una isla con una tribu?']]); return true;
  }
  return false;
}

// ---------- Guardar y cargar partida ----------
const SKEY = 'ultima_senal_partida_v1';
let saveData = null, cloudDoc = null, saveT = 0, pendingSave = false;
function readLocalSave() { try { const s = localStorage.getItem(SKEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function saveInfo(d) { const ch = chapAt(d.mi), q = MQ[d.mi]; return `Capítulo ${ch.n}: ${ch.t} · ${q ? q.t : 'Final'} · Día ${d.stats && d.stats.day || 1}`; }
function showContinue() { const b = $('cont'); if (!b) return; b.style.display = saveData ? '' : 'none'; $('contInfo').textContent = saveData ? 'Partida guardada: ' + saveInfo(saveData) : ''; }
saveData = readLocalSave(); showContinue();
(async () => {
  try {
    if (!window.claude || !window.claude.use) return; const [db, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !u) return;
    const id = await u.id(); if (!id) return; cloudDoc = db.doc(`data/users/${id}/partida`); const snap = await cloudDoc.get();
    if (snap.exists) { const d = JSON.parse(snap.data().json); if (d && d.mi !== undefined && (!saveData || d.when > saveData.when)) { saveData = d; showContinue(); } }
  } catch (e) {}
})();
function snapshot() {
  const r2 = v => Math.round(v * 100) / 100;
  return { v: 1, when: Date.now(), mi, killBase, rescueT, stormT, dockT, hour, nightFall, track, lampOn,
    inv: Object.assign({}, inv), eq: Object.assign({}, eq), stats: Object.assign({}, stats, { play: Math.round((performance.now() - stats.t0) / 1000) }), flags: Object.assign({}, flags), unlocked: Object.assign({}, unlocked),
    P: [r2(P.pos.x), r2(P.pos.y), r2(P.pos.z), r2(P.yaw), r2(P.hp), r2(P.food), r2(P.sta), P.cave ? P.cave.id : null],
    sq: SQ.map(q => [q.st, q.base || 0]), route: route.map(p => [r2(p.x), r2(p.z)]),
    fire: fire.visible ? [r2(fire.position.x), r2(fire.position.z)] : null, shelter: shelter.visible ? [r2(shelter.position.x), r2(shelter.position.z), r2(shelter.rotation.y)] : null,
    gen: Object.keys(GEN).filter(k => GEN[k].dead), eggs: eggs.map(e => e.dead), blocks: blocks.map(b => b.on),
    npcs: npcs.map(n => [n.visible, r2(n.position.x), r2(n.position.z), r2(n.rotation.y), n.userData.ex.visible, n.userData.sit || 0]),
    tribals: tribals.map(w => [w.st, r2(w.g.position.x), r2(w.g.position.z), Math.round(w.hp), r2(w.home.x), r2(w.home.z), w.g.visible]),
    structs: structs.map(s => [s.dead, Math.round(s.hp)]), loots: loots.map(l => l.taken), cars: cars.map(c => c.taken), cat: cat.visible,
    storm: [storm.on, r2(storm.t), r2(storm.next)],
    farm: { plots: plots.filter(p => !p.dead).map(p => [r2(p.x), r2(p.z), r2(p.rot), p.crop, r2(p.grow)]), saps: saplings.map(s => [r2(s.x), r2(s.z), r2(s.grow), s.type]), planted: planted.slice(),
      horse: horse && !horse.dead ? [r2(horse.g.position.x), r2(horse.g.position.z), horse.name, horse.ci] : null },
    builds: builds.map(b => [b.type, r2(b.x), r2(b.z), r2(b.rot), b.uses]) };
}
function clearFarm() {
  clearBuilds();
  dismount(true); for (const p of plots) { p.dead = true; scene.remove(p.g); } plots.length = 0;
  for (const s of saplings) scene.remove(s.g); saplings.length = 0; growing.length = 0;
  for (let i = trees.length - 1; i >= 0; i--) if (trees[i].planted) { const t = trees[i]; scene.remove(t.g); t.col.on = false; trees.splice(i, 1); } planted.length = 0;
  if (horse) { horse.tame = false; horse.dead = .01; horse = null; }
}
function loadFarm(f) {
  if (!f) return;
  (f.plots || []).forEach(q => { const p = makePlot(q[0], q[1], q[2]); if (q[3]) plantCrop(p, q[3], q[4]); });
  (f.saps || []).forEach(q => makeSapling(q[0], q[1], q[2], q[3]));
  (f.planted || []).forEach(q => { const t = makeTree(q[0], q[1], q[2]); t.planted = true; planted.push(q); });
  if (f.horse) { horseCi = f.horse[3] | 0; const a = makeAnimal('horse', f.horse[0], f.horse[1]); tameHorse(a, f.horse[2], true); a.home = a.g.position.clone(); }
}
function saveGame(manual, force) {
  const fail = m => { if (manual) { toast(m, true); const b = $('saveBtn'); if (b) b.textContent = m; } else pendingSave = true; return false; };
  if (state !== 'play' || dlg || cineQ || chapT > 0) return fail('Ahora no se puede guardar');
  if (!force && aliens.some(a => !a.dead && !a.flee && a.g.position.distanceTo(P.pos) < 22)) return fail('No puedes guardar con robots cerca');
  const d = snapshot(), js = JSON.stringify(d); saveData = d; let ok = false;
  try { localStorage.setItem(SKEY, js); ok = true; } catch (e) {}
  if (cloudDoc) { ok = true; cloudDoc.set({ json: js, when: d.when }).then(() => {}, () => {}); }
  pendingSave = false; saveT = 0; showContinue();
  if (!ok) return fail('Este navegador no deja guardar');
  if (manual) { const b = $('saveBtn'); if (b) b.textContent = 'Partida guardada ✓'; } else toast('Progreso guardado');
  return true;
}
function placeFireAt(x, z) { fire.position.set(x, baseH(x, z), z); fire.visible = true; fireCol.x = x; fireCol.z = z; fireCol.on = true; fireLight.position.set(x, fire.position.y + 1.5, z); }
function placeShelterAt(x, z, rot) {
  shelter.position.set(x, baseH(x, z), z); shelter.rotation.y = rot; shelter.visible = true; shelter.updateMatrixWorld(true);
  [[-1.4, -1.1], [1.4, -1.1], [-1.4, 1.1], [1.4, 1.1]].forEach(([lx, lz], i) => { const w = shelter.localToWorld(new V3(lx, 0, lz)); Object.assign(shelterCols[i], { x: w.x, z: w.z, on: true }); });
  shelterInt.pos.set(x, shelter.position.y + 1, z);
}
function derivePlacements() {
  if (reached('pick')) { tomas.visible = true; placeNPC(tomas, C.x + 5, C.z + 8); }
  if (reached('nico')) { nico.visible = true; prints.visible = true; if (reached('shelter')) placeNPC(nico, C.x - 2, C.z + 11); else { placeNPC(nico, VILLAGE.x + 3, VILLAGE.z - 6); if (!reached('chief')) sitNPC(nico, 'sit'); } }
  if (reached('raid')) { yara.userData.ex.visible = false; tribals.forEach(w => { w.st = 'idle'; sitNPC(w.g, null); placeNPC(w.g, w.home.x, w.home.z); }); }
}
const MRESUME = {
  raid: () => { tribals.forEach(w => { if (w.st === 'yield') sitNPC(w.g, null); w.st = 'ally'; }); for (let i = Math.min(6, stats.raidK); i < 6; i++) { const a = i / 6 * 6.283; spawnAlien(VILLAGE.x + Math.cos(a) * 26, VILLAGE.z + Math.sin(a) * 26, 0, 4, { stay: true, raid: true }); } },
  ambush: () => { for (let i = Math.min(5, stats.ambK); i < 5; i++) spawnAlien(P.pos.x, P.pos.z, 10, 16, { stay: true, amb: true }); },
  c3wake: () => { if (!flags.inCity) toCity(); },
  c3patrol: () => spawnPatrol(6 - Math.min(6, stats.patK || 0)),
  c3jam: () => { if (!jammer.dead) jamBoss = spawnJamBoss(); },
  c3dock: () => { if (!flags.dockStarted) cineDock(); },
  tower: () => { towerG.visible = true; towerCol.on = !towerS.dead; }
};
function resetWorld() {
  clearFarm();
  for (const a of aliens) scene.remove(a.g); aliens.length = 0; boss = null;
}
function loadGame(d) {
  $('start').classList.remove('on'); resetWorld();
  impacted = true; placeWreck(); shuttle.visible = true; fighters.forEach(f => f.visible = false); lasers.forEach(l => l.visible = false);
  mi = clamp(d.mi || 0, 0, MQ.length - 1); killBase = d.killBase || 0; rescueT = d.rescueT || 0; stormT = d.stormT || 0; dockT = d.dockT || 0; hour = d.hour || 8; nightFall = !!d.nightFall; track = d.track || 'main'; lampOn = !!d.lampOn;
  for (const k in inv) inv[k] = 0; Object.assign(inv, d.inv || {}); Object.assign(eq, d.eq || {}); Object.assign(stats, d.stats || {}); stats.t0 = performance.now() - ((d.stats && d.stats.play) || 0) * 1000;
  for (const k in flags) delete flags[k]; Object.assign(flags, d.flags || {}); for (const k in flags) if (k.startsWith('g_')) delete flags[k];
  Object.assign(unlocked, d.unlocked || {}); mapFogDirty = true;
  for (const k of d.gen || []) { const G = GEN[k]; if (G) { G.dead = true; G.core.visible = G.rg.visible = G.fence.visible = false; } }
  (d.sq || []).forEach((s, i) => { if (SQ[i]) { SQ[i].st = s[0]; SQ[i].base = s[1]; } });
  for (const q of SQ) if (q.st !== 'hidden') {
    if (q.id === 'caps') { capsule.visible = true; capsule.position.copy(CAPS); capsule.rotation.z = .15; capsCol.on = true; }
    if (q.id === 'nest') nest.visible = true;
    if (q.id === 'sentinel' && q.st !== 'done' && !flags.inCity) boss = spawnAlien(SENT.x, SENT.z, 0, 3, { boss: true });
    if (q.id === 'alpha' && q.st === 'active' && !flags.inCity) spawnAlpha();
  }
  (d.eggs || []).forEach((dead, i) => { if (dead && eggs[i]) { eggs[i].dead = true; eggs[i].m.visible = false; } });
  (d.blocks || []).forEach((on, i) => { const b = blocks[i]; if (b) { b.on = on; b.g.visible = on; b.cols.forEach(c => c.on = on); } });
  crate.visible = !flags.kit; crateCol.on = crate.visible;
  for (const k in partObjs) partObjs[k].visible = !flags['part_' + k];
  loadFarm(d.farm); loadBuilds(d.builds);
  if (d.fire) placeFireAt(d.fire[0], d.fire[1]); if (d.shelter) placeShelterAt(d.shelter[0], d.shelter[1], d.shelter[2]);
  if (flags.beacon) { beacon.visible = true; addCol(BEACON.x, BEACON.z, 1.3); beaconLight.position.set(BEACON.x, BEACON.y + 6, BEACON.z); }
  ring.visible = at('beacon') && !flags.beacon;
  if (reached('tower')) { towerG.visible = true; towerCol.on = true; }
  (d.structs || []).forEach((s, i) => { const st = structs[i]; if (!st) return; st.hp = s[1] || st.max; if (s[0] && !st.dead) { st.dead = true; st.hp = 0; st.die(true); } });
  (d.loots || []).forEach((t, i) => { if (t && loots[i]) { loots[i].taken = true; loots[i].g.visible = false; } });
  (d.cars || []).forEach((t, i) => { if (t && cars[i]) cars[i].taken = true; });
  if (d.cat === false) cat.visible = false;
  if (flags.inCity) enterCityWorld(true);
  if (d.npcs) d.npcs.forEach((s, i) => { const n = npcs[i]; if (!n) return; n.visible = s[0]; placeNPC(n, s[1], s[2]); n.rotation.y = s[3]; n.userData.ex.visible = s[4]; sitNPC(n, s[5] || null); });
  else derivePlacements();
  (d.tribals || []).forEach((s, i) => { const w = tribals[i]; if (!w) return; w.st = s[0]; placeNPC(w.g, s[1], s[2]); w.hp = s[3]; w.home.set(s[4], 0, s[5]); w.g.visible = s[6]; sitNPC(w.g, w.st === 'yield' ? 'yield' : null); });
  if (d.storm && !flags.inCity) { storm.on = d.storm[0]; storm.t = d.storm[1]; storm.next = d.storm[2]; storm.k = storm.on ? 1 : 0; }
  route.length = 0; (d.route || []).forEach(([x, z]) => route.push({ x, z })); syncRoute();
  if (d.P) { const p = d.P; P.pos.set(p[0], p[1], p[2]); P.yaw = p[3]; P.hp = p[4]; P.food = p[5]; P.sta = p[6]; if (p[7] && caves[p[7]]) { const cv = caves[p[7]]; P.cave = cv; setCaveVis(cv); caveLight.position.set(cv.c.x, cv.c.y + 7, cv.c.z); caveLight.color.set(cv.def.light); } }
  P.pitch = 0; P.vy = 0; if (!P.cave) P.pos.y = groundAt(P.pos.x, P.pos.z);
  state = 'play'; $('cine').classList.remove('on'); $('fade').style.transition = 'none'; $('fade').style.opacity = 0; $('hud').classList.add('on'); held.visible = true; hudDirty = true; renderHud();
  const r = MQ[mi] && MRESUME[MQ[mi].id]; if (r) r();
  unlockSides(); pendingSave = false; saveT = 0;
}
function startChapter(n) {
  const fl = { talk0: 1, kit: 1, fire: 1, spear: 1, talkT: 1, cv_bosque: 1, caveIn: 1, villageSeen: 1, talkY: 1 };
  const d = { mi: MIDX.raid, hour: 10, inv: { axe: 1, spear: 1, pick: 1, lamp: 1, bandage: 2, wood: 6, stone: 4, fiber: 4, rope: 1, cooked: 2, berries: 3 }, eq: { weapon: 'spear', body: null, acc: 'lamp' }, stats: { day: 3, yield: 3, ingots: 2, kills: 6, ores: 6 }, flags: fl,
    unlocked: { bosque: true, selva: true, desierto: false, pantano: false, montanas: false }, gen: ['selva'], P: [VILLAGE.x - 12, VILLAGE.y, VILLAGE.z + 4, Math.PI / 2, 100, 90, 100, null] };
  if (n === 3) {
    Object.assign(fl, { part_selva: 1, part_desierto: 1, part_montanas: 1, radio: 1, empMade: 1, beacon: 1, stormStarted: 1, rescueStarted: 1, towerDown: 1, cv_montanas: 1, shelterDone: 1 });
    d.mi = MIDX.c3wake; d.inv = { axe: 1, spear: 1, ironpick: 1, bow: 1, arrow: 15, sword: 1, lamp: 1, coat: 1, copperarmor: 1, emp: 1, bandage: 3, cooked: 3, wood: 4, stone: 4, scrap: 2, berries: 2 };
    d.eq = { weapon: 'sword', body: 'copperarmor', acc: 'lamp' }; d.stats = { day: 8, yield: 3, ingots: 4, kills: 40, ores: 20, trees: 30 };
    d.unlocked = { bosque: true, selva: true, desierto: true, pantano: false, montanas: true }; d.gen = ['selva', 'desierto', 'montanas']; d.structs = structs.map(s => [s === towerS, 0]);
  }
  loadGame(d);
  if (n === 2) { showChapter(CHAPTERS[1]); setTimeout(() => { if (at('raid') && state === 'play') cineRaid(); }, 4300); }
  else toCity();
}
function spawnAlpha() {
  if (alphaWolf && !alphaWolf.dead) return; alphaWolf = makeAnimal('wolf', ALPHA.x, ALPHA.z);
  Object.assign(alphaWolf, { hp: 120, dmg: 13, agg: 24, night: false, n: 'Lobo alfa', alpha: true, run: 8.6, rr: 1.1, h: 1.1 }); alphaWolf.g.scale.setScalar(1.6);
  const t = label('Lobo alfa', '#ffb347', 2.6); t.position.y = 1.6; alphaWolf.g.add(t);
}

// ---------- Mapa de la ciudad ----------
const CMW = 130, mapCity = document.createElement('canvas'); mapCity.width = mapCity.height = MB;
function buildCityMap() {
  const x = mapCity.getContext('2d'), img = x.createImageData(MB, MB), c = new THREE.Color();
  const cols = { road: 0x3a3b3d, walk: 0x8a8780, plaza: 0x6e7060, port: 0x77746d, pier: 0x8a6a44, out: 0x4e4a44, sea: 0x163e4c };
  for (let j = 0; j < MB; j++) for (let i = 0; i < MB; i++) { c.set(cols[cityCell(i / MB * CMW * 2 - CMW, j / MB * CMW * 2 - CMW)]); const k = (j * MB + i) * 4; img.data[k] = c.r * 255; img.data[k + 1] = c.g * 255; img.data[k + 2] = c.b * 255; img.data[k + 3] = 255; }
  x.putImageData(img, 0, 0); const s = MB / (CMW * 2);
  for (const b of boxes) { x.fillStyle = b.hw < 2.2 && b.hd < 2.2 ? 'rgba(120,60,40,.9)' : 'rgba(36,34,32,.95)'; x.fillRect((b.x - b.hw - CITY.x + CMW) * s, (b.z - b.hd - CITY.z + CMW) * s, b.hw * 2 * s, b.hd * 2 * s); }
}
const mapReg = () => cityG.visible ? { x: CITY.x, z: CITY.z, w: CMW, img: mapCity, city: true } : { x: 0, z: 0, w: MAPW, img: mapBase, city: false };

// ---------- Bucle principal ----------
let vig = 0, shake = 0, spawnT = 3, smokeT = 0, cullT = 0, lastT = performance.now(), fenceTip = 0, deepTip = 0;
function pushOut(x, z, r) { const dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz), m = r + .35; if (d < m && d > 1e-4) { P.pos.x = x + dx / d * m; P.pos.z = z + dz / d * m; } }
function fenceBlocks(x, z) { if (Math.hypot(x, z) < CR - .8) return false; const zi = zoneAt(x, z); return zi > 0 && zi < 5 && !unlocked[ZONES[zi].id]; }
function updPlayer(dt) {
  let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), str = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
  if (TM.on) { fwd = TM.y; str = TM.x; }
  if (P.drive) { driveCar(dt, fwd, str, keys.ShiftLeft || keys.ShiftRight || TM.run); fwd = str = 0; }
  const moving = (fwd || str) && !dlg, gy = P.cave ? 0 : H(P.pos.x, P.pos.z), inWater = !P.cave && gy < SEA + .15;
  const sprint = moving && (keys.ShiftLeft || keys.ShiftRight || TM.run) && P.sta > 2 && fwd > 0;
  let sp = sprint ? 8.6 : 4.8; if (P.ride) { sp = sprint ? 15.5 : 7.5; if (inWater) sp *= .6; } else if (eq.acc !== 'boots') { if (inWater) sp *= .55; if (P.zone === 3) sp *= .75; }
  if (P.ride) P.ride.rideSp = moving ? sp : 0;
  if (moving) {
    const l = Math.hypot(fwd, str), sx = Math.sin(P.yaw), cz = Math.cos(P.yaw);
    const nx = P.pos.x + (-sx * fwd + cz * str) / l * sp * dt, nz = P.pos.z + (-cz * fwd - sx * str) / l * sp * dt;
    if (P.cave) { const cv = P.cave; if (caveInside(cv, nx, nz)) { P.pos.x = nx; P.pos.z = nz; } else if (caveInside(cv, nx, P.pos.z)) P.pos.x = nx; else if (caveInside(cv, P.pos.x, nz)) P.pos.z = nz; }
    else if (H(nx, nz) < SEA - 1.3) { if (performance.now() - deepTip > 4000) { deepTip = performance.now(); toast(cityG.visible ? 'El agua del puerto es demasiado profunda.' : 'El agua es demasiado profunda. No puedes dejar la isla.'); } }
    else if (cityG.visible && (Math.abs(nx - CITY.x) > 100 || nz - CITY.z < -100)) { if (performance.now() - fenceTip > 3500) { fenceTip = performance.now(); toast('Escombros y vallas robot cierran la ciudad.', true); } }
    else if (fenceBlocks(nx, nz)) { if (performance.now() - fenceTip > 3500) { fenceTip = performance.now(); toast('Valla de energía robot. Destruye su generador para pasar (mira el mapa).', true); tone(120, .2, 'sawtooth', .05); } }
    else { P.pos.x = nx; P.pos.z = nz; }
    P.bob += dt * (sprint ? 14 : 9);
  }
  if (sprint) P.sta = Math.max(0, P.sta - dt * (P.ride ? 6 : 22)); else P.sta = Math.min(100, P.sta + dt * (moving ? 10 : 18) * (P.zone === 2 && eq.acc !== 'canteen' ? .5 : 1));
  if (!P.drive) for (const c of colliders) { if (!c.on) continue; const ddx = P.pos.x - c.x, ddz = P.pos.z - c.z; if (Math.abs(ddx) > 6 || Math.abs(ddz) > 6) continue; const d = Math.hypot(ddx, ddz), m = c.r + .35; if (d < m && d > 1e-4) { P.pos.x = c.x + ddx / d * m; P.pos.z = c.z + ddz / d * m; } }
  if (!P.drive && !P.cave) for (const b of bboxes) { const dx = P.pos.x - b.x, dz = P.pos.z - b.z, ex = b.hw + .35, ez = b.hd + .35; if (Math.abs(dx) < ex && Math.abs(dz) < ez) { if (ex - Math.abs(dx) < ez - Math.abs(dz)) P.pos.x = b.x + (dx < 0 ? -ex : ex); else P.pos.z = b.z + (dz < 0 ? -ez : ez); } }
  if (cityG.visible && !P.drive) for (const b of boxes) { if (!b.on) continue; const dx = P.pos.x - b.x, dz = P.pos.z - b.z, ex = b.hw + .35, ez = b.hd + .35; if (Math.abs(dx) < ex && Math.abs(dz) < ez) { if (ex - Math.abs(dx) < ez - Math.abs(dz)) P.pos.x = b.x + (dx < 0 ? -ex : ex); else P.pos.z = b.z + (dz < 0 ? -ez : ez); } }
  // robots y animales grandes también son sólidos
  if (!P.drive) for (const a of aliens) if (!a.dead) pushOut(a.g.position.x, a.g.position.z, .45 * a.sc);
  for (const a of animals) if (!a.dead && a.rr >= .7 && a !== P.ride) pushOut(a.g.position.x, a.g.position.z, a.rr * .65 * a.g.scale.x);
  for (const w of tribals) if (w.g.visible) pushOut(w.g.position.x, w.g.position.z, .35);
  const g2 = P.cave ? groundAt(P.pos.x, P.pos.z) : Math.max(groundAt(P.pos.x, P.pos.z), SEA - 1.1);
  if (keys.Space && P.ground && !dlg && P.sta > 5 && !P.drive) { P.vy = P.ride ? 8.2 : 7.2; P.ground = false; P.sta -= 6; }
  P.vy -= 20 * dt; P.pos.y += P.vy * dt;
  if (P.pos.y <= g2) { P.pos.y = g2; P.vy = 0; P.ground = true; }
  else if (P.ground && P.vy <= 0 && P.pos.y - g2 < .6) P.pos.y = g2;
  else P.ground = false;
  const heat = P.zone === 2 && eq.acc !== 'canteen' ? 2.4 : 1;
  P.food = Math.max(0, P.food - dt * (sprint ? .55 : .32) * heat);
  if (P.food <= 0) P.hp -= dt * 1.5; else if (P.food > 40 && P.hp < 100 && (P.zone !== 4 || P.cave)) P.hp = Math.min(100, P.hp + dt * (eq.acc === 'amulet' ? 1 : .5));
  if (nearFire() && P.hp < 100) P.hp = Math.min(100, P.hp + dt * 3);
  climate(dt);
  if (P.hp <= 0) { P.hp = 0; die(); }
  const bob = moving && P.ground ? Math.sin(P.bob) * .05 : 0;
  camera.position.set(P.pos.x + (shake ? rand(-shake, shake) * .3 : 0), P.pos.y + (P.ride ? 2.7 : 1.65) + bob, P.pos.z);
  camera.rotation.set(P.pitch, P.yaw, 0); if (P.drive) driveCam();
  held.position.set(.38 + Math.cos(P.bob * .5) * (moving ? .015 : 0), -.33 + Math.abs(Math.sin(P.bob * .5)) * (moving ? .02 : 0), -.55);
  const k = swingT > 0 ? Math.sin((1 - swingT / swingMax) * Math.PI) : 0; held.rotation.set(-k * 1.1, k * .3, 0);
  if ((eq.weapon || 'hand') === 'spear') held.position.z = -.55 - k * .4;
}
function guards(key, pos, n, radius = 32) { if (flags['g_' + key] || pos.distanceTo(P.pos) > radius) return; flags['g_' + key] = true; for (let i = 0; i < n; i++) spawnAlien(pos.x, pos.z, 4, 9, { stay: true }); toast('¡Hay robots custodiando la zona!', true); }
function updAliens(dt) {
  const city = inCity();
  const want = city ? (at('c3dock') ? 9 : at('c3patrol') || at('c3jam') ? 1 : isNight() ? 5 : 3) : at('rescue') ? 8 : at('storm') ? 5 : at('night') ? 4 : (isNight() && reached('spear')) || (storm.on && reached('partE')) ? 4 : 0;
  spawnT -= dt; const alive = aliens.filter(a => !a.dead && !a.flee && !a.stay).length;
  if (state === 'play' && !P.cave && alive < want && spawnT <= 0 && city) { const dk = at('c3dock'); spawnAlien(dk ? DOCK.x : P.pos.x, dk ? DOCK.z - 46 : P.pos.z, dk ? 0 : 30, dk ? 24 : 46); spawnT = dk ? 1.8 : 6; }
  else if (state === 'play' && !P.cave && alive < want && spawnT <= 0) { const c = at('rescue') ? BEACON : P.pos; spawnAlien(c.x, c.z, at('rescue') ? 22 : 28, at('rescue') ? 34 : 44); spawnT = at('rescue') ? 2 : 4.5; }
  const day = !city && !isNight() && !at('night') && !at('rescue') && !storm.on;
  for (const k in GEN) if (!GEN[k].dead && reached('tomas')) guards('gen' + k, GEN[k].pos, 3);
  for (const k in PARTS) if (k !== 'montanas' && partObjs[k].visible && unlocked[k]) guards('part' + k, PARTS[k], 3);
  if (P.cave === caves.montanas) guards('icecave', caves.montanas.c, 3, 60);
  if (city) { if (reached('c3food') && !reached('c3patrol')) guards('super', SUPER, 3, 30); if (at('c3fuel')) guards('gas', GAS, 4, 34); if (at('c3jam') && !jammer.dead) guards('jam', JAM, 3, 45); if (sq('armory').st === 'active') guards('police', POLICE, 4, 30); }
  else if (at('tower') && !towerS.dead) guards('tower', TOWER, 4, 45);
  if (P.cave === caves.bosque && at('mine') && inv.iron >= 4 && inv.coal >= 2 && !flags.caveIn && P.pos.distanceTo(caves.bosque.exitP) > 8) caveIn(caves.bosque);
  const nq = sq('nest'); if (nq.st === 'active') guards('nest', NEST, 3, 35);
  if (nq.st === 'active' && eggs.every(e => e.dead)) { nq.st = 'ret'; toast('Fábrica destruida. Vuelve con Sofía.'); hudDirty = true; }
  const hq = sq('hunter'); if (hq.st === 'active' && stats.boars - hq.base >= 3) { hq.st = 'ret'; toast('Tienes los jabalíes. Vuelve con Mara.'); hudDirty = true; }
  if (sq('cienaga').st === 'active' && GEN.pantano.dead && unlocked.pantano) guards('lab', LAB, 2, 30);
  for (let i = aliens.length - 1; i >= 0; i--) {
    const a = aliens[i], g = a.g; a.t += dt;
    if (a.dead) { a.dead -= dt; g.position.y -= dt * 1.2; g.rotation.z += dt * 1.5; if (a.dead <= 0) { scene.remove(g); aliens.splice(i, 1); } continue; }
    if (a.rise > 0) { a.rise -= dt; const gy = baseH(g.position.x, g.position.z); g.position.y = gy - a.rise * 1.3; g.rotation.y = Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z); if (Math.random() < .5) puff(_a.set(g.position.x + rand(-.7, .7), gy + .2, g.position.z + rand(-.7, .7)), 0xd5b06a, .4, new V3(rand(-1, 1), 1.5, rand(-1, 1)), 1, 1.5); continue; }
    if (day && !a.flee && !a.stay) a.flee = .01;
    const dx = P.pos.x - g.position.x, dz = P.pos.z - g.position.z, d = Math.hypot(dx, dz) || 1;
    let mx = 0, mz = 0;
    if (a.flee) { a.flee += dt; mx = -dx / d; mz = -dz / d; if (a.flee > 9 || d > 70) { scene.remove(g); aliens.splice(i, 1); continue; } }
    else if (a.boss && d > 26) { const hx = a.home.x - g.position.x, hz = a.home.z - g.position.z, hd = Math.hypot(hx, hz); if (hd > 2) { mx = hx / hd * .5; mz = hz / hd * .5; } }
    else if (a.goal && d > 22) { const gx = a.goal.x - g.position.x, gz = a.goal.z - g.position.z, gd = Math.hypot(gx, gz); if (gd > 14) { mx = gx / gd; mz = gz / gd; } }
    else if (a.stay && !a.boss && d > 40) { mx = 0; mz = 0; }
    else if (d > 1.5 * a.sc) { mx = dx / d; mz = dz / d; }
    if (fire.visible && !a.flee && !a.boss) { const fx = g.position.x - fire.position.x, fz = g.position.z - fire.position.z, fd = Math.hypot(fx, fz); if (fd < 7.5) { mx = fx / fd; mz = fz / fd; } }
    if (city && !a.flee && !a.boss) { const fx = g.position.x - METRO.x, fz = g.position.z - METRO.z, fd = Math.hypot(fx, fz); if (fd < 14) { mx = fx / fd; mz = fz / fd; } }
    for (const o of aliens) if (o !== a && !o.dead) { const ox = g.position.x - o.g.position.x, oz = g.position.z - o.g.position.z, od = Math.hypot(ox, oz); if (od < 1.2 && od > 0) { mx += ox / od * .6; mz += oz / od * .6; } }
    const sp = a.sp * (a.flee ? 1.4 : 1) * (at('rescue') ? 1.15 : 1), nx = g.position.x + mx * sp * dt, nz = g.position.z + mz * sp * dt;
    let bx = nx, bz = nz; if (a.type !== 'drone' && bboxHit(bx, bz, .5)) { if (!bboxHit(bx, g.position.z, .5)) bz = g.position.z; else if (!bboxHit(g.position.x, bz, .5)) bx = g.position.x; else { bx = g.position.x; bz = g.position.z; } }
    if (city && boxHit(bx, bz, .5)) { if (!boxHit(bx, g.position.z, .5)) bz = g.position.z; else if (!boxHit(g.position.x, bz, .5)) bx = g.position.x; else { bx = g.position.x; bz = g.position.z; } }
    const cvA = caveAt(bx, bz); if (cvA ? caveInside(cvA, bx, bz, .5) : H(bx, bz) > SEA - .8) { g.position.x = bx; g.position.z = bz; }
    g.position.y = cvA ? cvA.c.y : Math.max(H(g.position.x, g.position.z), SEA - .8);
    g.rotation.y = Math.atan2(mx || dx, mz || dz);
    if (a.rot) { a.body.position.y = 1.5 + Math.sin(a.t * 3) * .15; a.body.rotation.z = Math.sin(a.t * 1.7) * .08; for (const r of a.rot) r.rotation.y += dt * 40; }
    const sw = (mx || mz) ? Math.sin(a.t * (a.type === 'scout' ? 15 : a.type === 'brute' ? 7 : 11)) * .6 : 0; a.legs[0].rotation.x = sw; a.legs[1].rotation.x = -sw; a.arms[0].rotation.x = -1 - sw * .5; a.arms[1].rotation.x = -1 + sw * .5;
    a.cd -= dt; a.growl -= dt; if (a.growl < 0 && d < 25) { a.growl = rand(4, 9); sfx.growl(); }
    if (!a.flee && state === 'play' && d < (a.boss ? 3.4 : 1.9 * Math.max(1, a.sc)) && a.cd <= 0 && (Math.abs(P.pos.y - g.position.y) < 2 * a.sc || a.type === 'drone') && !dlg) { a.cd = a.boss ? 1.6 : a.type === 'brute' ? 1.6 : a.type === 'scout' ? .8 : 1.1; hurt(a.boss ? 20 : a.dmg); if (a.type === 'drone') { burst(_tmp.copy(P.pos).setY(P.pos.y + 1.4), 0x80d0ff, 8, 3, .06); tone(1400, .12, 'sawtooth', .05, 300); } a.arms[0].rotation.x = -2; }
    a.flash = Math.max(0, a.flash - dt); a.mat.emissive.setRGB(a.flash > 0 ? .8 : 0, 0, 0);
  }
}
function updWorld(dt, t) {
  for (const tr of trees) if (tr.fall >= 0) { tr.fall += dt; tr.inner.rotation.x = Math.min(Math.PI / 2, tr.fall * tr.fall * 2.2); if (tr.fall > 1.6) { const s = Math.max(0, 1 - (tr.fall - 1.6) * 2); tr.g.scale.setScalar(s); if (s === 0) { scene.remove(tr.g); tr.fall = -2; } } }
    else if (tr.fall === -1 && tr.inner.rotation.z) tr.inner.rotation.z *= .8;
  for (const b of bushes) if (!b.ber.visible && (b.regrow -= dt) <= 0) b.ber.visible = true;
  for (const m of mushrooms) if (!m.g.visible && (m.regrow -= dt) <= 0) m.g.visible = true;
  for (const c of cacti) if (!c.fr.visible && (c.regrow -= dt) <= 0) c.fr.visible = true;
  for (const f of fibers) if (!f.b.visible && (f.regrow -= dt) <= 0) f.b.visible = true;
  for (const f of feathers) if (!f.g.visible && (f.regrow -= dt) <= 0) f.g.visible = true;
  for (const o of ores) if (!o.chunks.visible && (o.regrow -= dt) <= 0) o.chunks.visible = true;
  villageFlames.forEach((f, i) => f.scale.set(1, .8 + Math.sin(t * 12 + i * 2) * .25, 1));
  if (empT >= 0) { empT += dt; const sc = 1 + empT * 30; empRing.scale.set(sc, sc, sc); empRing.material.opacity = Math.max(0, .8 - empT * 1.6); if (empT > .5) { empT = -1; empRing.position.y = -99; } }
  updArrows(dt); updDrops(dt, t); updBuilds(dt); updStructs(dt); updCity(dt, t);
  cullT -= dt; if (cullT < 0) { cullT = .3; const cx = camera.position.x, cz = camera.position.z, R2 = (state === 'menu' || state === 'intro' ? Math.min(400, scene.fog.far + 15) : Math.min(190, scene.fog.far + 15)) ** 2; for (const o of cull) o.visible = (o.position.x - cx) ** 2 + (o.position.z - cz) ** 2 < R2; }
  smokeT -= dt; if (smokeT < 0 && state !== 'menu') { smokeT = .18; puff(_a.set(C.x + rand(-1, 1), H(C.x, C.z) + 2, C.z + rand(-1, 1)), 0x4a4a4a, rand(.25, .5), new V3(rand(-.3, .3) + .4, rand(1.5, 2.5), rand(-.3, .3)), 4, 1.8, 0, .3); }
  if (!fire.visible) fireLight.intensity = 0;
  if (fire.visible) { fireFlames.forEach((f, i) => f.scale.set(1, .8 + Math.sin(t * 13 + i * 2) * .25, 1)); fireLight.intensity = 1.6 + Math.sin(t * 17) * .25 + Math.sin(t * 7) * .2; if (Math.random() < .1) puff(_a.copy(fire.position).setY(fire.position.y + 1), 0xffa040, .06, new V3(rand(-.3, .3), 2, rand(-.3, .3)), .8); }
  if (beacon.visible) { beaconFlames.forEach((f, i) => f.scale.set(1, .8 + Math.sin(t * 11 + i * 2) * .3, 1)); beaconLight.intensity = 3 + Math.sin(t * 13) * .5; }
  ring.material.opacity = .5 + Math.sin(t * 4) * .4;
  for (const k in partObjs) { const g = partObjs[k]; if (g.visible) { g.userData.b.rotation.y += dt * 2; g.userData.b.position.y = .7 + Math.sin(t * 3) * .15; } }
  for (const k in GEN) { const G = GEN[k]; if (!G.dead) { G.core.rotation.y += dt * 2; G.rg.rotation.x = Math.PI / 2 + Math.sin(t * 2) * .3; G.rg.rotation.y += dt; } }
  mFence.opacity = .13 + Math.sin(t * 3) * .05;
  for (const e of eggs) if (!e.dead) { e.m.material.emissive.setRGB(.05, .3 + Math.sin(t * 3) * .15, .6 + Math.sin(t * 3) * .2); e.m.rotation.y += dt * 1.5; }
  for (const n of npcs) if (n.visible) { n.userData.body.visible = n.position.distanceTo(P.pos) < 90; if (n.position.distanceTo(P.pos) < 8) n.rotation.y = Math.atan2(P.pos.x - n.position.x, P.pos.z - n.position.z); n.userData.ex.position.y = 2.7 + Math.sin(t * 3) * .08; if (n.position.distanceTo(P.pos) < 40) animNPC(n, t, dt); }
  if (capsFall >= 0) { capsFall += dt; const u = Math.min(1, capsFall / 3); capsule.position.set(CAPS.x + (1 - u) * 40, CAPS.y + (1 - u) * 120, CAPS.z - (1 - u) * 30); if (Math.random() < .8 && u < 1) puff(capsule.position, 0xff9a40, .7, new V3(0, 1, 0), 1, 1.5); if (u >= 1) { capsFall = -1; sfx.boom(); burst(capsule.position, 0xffa040, 20, 6, .3); capsule.rotation.z = .15; } }
  if (capsule.visible && capsFall < 0 && !flags.capsOpen && Math.random() < .05) puff(_a.copy(CAPS).setY(CAPS.y + 2.5), 0x777777, .5, new V3(.3, 1.5, 0), 3, 2, 0, .5);
  mother.rotation.y += dt * .02; mother.getObjectByName('beam').material.opacity = .08 + Math.sin(t * .7) * .04;
  sea.position.y = SEA + Math.sin(t * .6) * .06;
  lamp.intensity = (lampOn && eq.acc === 'lamp') || (eq.acc === 'helmet' && (P.cave || isNight() || storm.k > .5)) ? 1.6 : 0;
}
function updHud(dt) {
  if (hudDirty) renderHud();
  $('mHp').style.width = P.hp + '%'; $('mFood').style.width = P.food + '%'; $('mSta').style.width = P.sta + '%';
  $('day').textContent = 'Día ' + stats.day; const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 6) * 10; $('hour').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}${isNight() ? ' · noche' : ''}`;
  const q = MQ[mi];
  if (q && state !== 'ending') { const ch = chapAt(mi); $('oN').textContent = `Capítulo ${ch.n} · Misión ${mi - MIDX[ch.id] + 1} de ${chapEnd(ch) - MIDX[ch.id]}`; $('oT').textContent = q.t; $('oD').textContent = q.d; $('oP').textContent = q.p ? q.p() : ''; }
  else { $('oN').textContent = 'Final'; $('oT').textContent = '¡Sube al helicóptero!'; $('oD').textContent = ''; $('oP').textContent = ''; }
  const sideHtml = SQ.filter(s => (s.st === 'active' || s.st === 'ret') && here(s)).map(s => `<div><b>${s.n}${track === s.id ? ' · siguiendo' : ''}</b><br>${s.desc(s)}</div>`).join('');
  if ($('side').innerHTML !== sideHtml) $('side').innerHTML = sideHtml;
  const tt = trackedTarget(), wp = $('wp');
  if (tt && tt.p) { wp.className = tt.side ? 'side' : ''; placeMarker(wp, tt.p, Math.round(Math.hypot(tt.p.x - P.pos.x, tt.p.z - P.pos.z)) + ' m'); } else wp.style.display = 'none';
  if (route.length) { const r = route[0], d = Math.hypot(r.x - P.pos.x, r.z - P.pos.z); if (d < 4) { route.shift(); syncRoute(); toast(route.length ? 'Punto de ruta alcanzado' : 'Ruta completada'); tone(880, .1); } placeMarker($('wpr'), route[0] ? _tmp.set(route[0].x, H(route[0].x, route[0].z), route[0].z) : null, route[0] ? `Ruta ${Math.round(Math.hypot(route[0].x - P.pos.x, route[0].z - P.pos.z))} m` : ''); } else $('wpr').style.display = 'none';
  let pr = '';
  if (!dlg) {
    const it = focusInteract(); if (it) pr = `[E] ${it.label()}`;
    else { const w = WEAP[eq.weapon || 'hand'], tg = aimTarget(w.reach); if (tg && tg.kind === 'tree') pr = w.chop ? 'Clic: talar' : inv.axe ? 'Equipa el hacha (2)' : 'Necesitas un hacha'; else if (tg && tg.kind === 'gen') pr = `Generador ${Math.ceil(tg.o.hp)}/${tg.o.max} · clic para golpear`; else if (tg && tg.kind === 'alien' && tg.o.boss) pr = `Centinela ${Math.ceil(tg.o.hp)}/${tg.o.max}`; else if (tg && tg.kind === 'struct') pr = `${tg.o.n} ${Math.ceil(tg.o.hp)}/${tg.o.max} · clic para golpear`; }
  }
  if (P.food < 20 && !pr) pr = 'Tienes hambre: pulsa F para comer';
  $('prompt').textContent = pr;
  vig = Math.max(0, vig - dt * 1.2); $('vig').style.opacity = Math.max(vig, P.hp < 30 ? .35 + Math.sin(performance.now() / 300) * .15 : 0);
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; const t = now / 1000;
  for (const it of ints) if (it.npc) it.pos.copy(it.npc.position).setY(it.npc.position.y + 1.5); else if (it.horse) it.pos.copy(it.horse.g.position).setY(it.horse.g.position.y + 1.3);
  updFarm(dt);
  npcCol.forEach((c, i) => { c.on = npcs[i].visible; c.x = npcs[i].position.x; c.z = npcs[i].position.z; });
  if (state === 'menu') { updAnimals(dt, t); const a = t * .04; camera.position.set(Math.sin(a) * 210, 70, Math.cos(a) * 210); camera.lookAt(0, 10, 0); hour = 18.6; updDay(0); updWorld(dt, t); updParticles(dt); }
  else if (state === 'intro') { updIntro(dt); updDay(0); updWorld(dt, t); updParticles(dt); }
  else if (state === 'cine') { updCine(dt); updDay(dt * .3); updStorm(dt); updWeather(dt); updAliens(dt); updAnimals(dt, t); updTribe(dt, t); updWorld(dt, t); updParticles(dt); if (heli.visible) rotor.rotation.y += dt * 25; }
  else if ((state === 'play' || state === 'ending') && !uiOpen && !$('pause').classList.contains('on')) {
    swingT = Math.max(0, swingT - dt); if (mouseDown && swingT <= 0 && !dlg) attack();
    shake = Math.max(0, shake - dt);
    if (state === 'play' && at('rescue') && !dlg) rescueT -= dt;
    if (state === 'play' && at('storm') && !dlg) stormT -= dt;
    if (state === 'play' && at('c3dock') && !dlg) dockT -= dt;
    if (state === 'play') { saveT += dt; if ((pendingSave && saveT > 2.5) || saveT > 180) saveGame(false); }
    updPlayer(dt); updStorm(dt); updDay(dt); updWeather(dt); updAliens(dt); updAnimals(dt, t); updTribe(dt, t); updWorld(dt, t); updParticles(dt); if (state === 'play') { checkMain(); unlockSides(); }
    if (state === 'ending') updEnding(dt);
    updHud(dt);
  } else if (uiOpen === 'map') drawMap();
  if (chapT > 0) { chapT -= dt; if (chapT <= 0) $('chap').classList.remove('on'); }
  if (state !== 'menu') dynRes(); updTouchUI(); updMusic(OPT.music ? musicMode() : null); updSky(performance.now() / 1000); updShadows(dt); autoQuality(dt);
  renderer.render(scene, camera);
}
populate(); buildMapBase(); buildCityMap(); setQuality(OPT.hq);
$('go').addEventListener('click', () => { goFull(); audioStart(); lock(); startIntro(); });
$('cont').addEventListener('click', () => { if (!saveData) return; goFull(); audioStart(); lock(); try { loadGame(saveData); toast(`Partida cargada · Capítulo ${chapAt(mi).n}`); } catch (e) { console.error(e); toast('No se pudo cargar la partida'); } });
$('chaps').addEventListener('click', () => { const l = $('chaplist'); l.style.display = l.style.display === 'flex' ? 'none' : 'flex'; });
$('chaplist').addEventListener('click', e => { const b = e.target.closest('[data-ch]'); if (!b) return; const n = +b.dataset.ch; goFull(); audioStart(); lock(); if (n === 1) startIntro(); else startChapter(n); });
document.addEventListener('click', e => { const b = e.target.closest('[data-opt]'); if (!b) return; OPT[b.dataset.opt] = !OPT[b.dataset.opt]; if (!OPT.voice) voice.stop(); if (b.dataset.opt === 'hq') { OPT.hqUser = true; setQuality(OPT.hq); } saveOpt(); });
$('saveBtn').addEventListener('click', () => saveGame(true));
$('saveMenu').addEventListener('click', () => { const b = $('saveMenu'); if (saveGame(true, true)) { b.textContent = 'Guardado ✓ Volviendo al menú…'; setTimeout(() => location.reload(), 700); } else b.textContent = 'No se pudo guardar ahora'; });
requestAnimationFrame(frame);
if (location.hash === '#debug') window.dbg = { hitAlien, builds, drops, caches, placeBuild, get eq() { return eq; }, attack, ores, spawnAlien, caveMob, enterCar, exitCar, get drive() { return P.drive; }, makeAnimal, makeNPC, P, inv, flags, aliens, animals, GEN, npcs, tribals, caves, ores, storm, stats, VILLAGE, yara, nico, enterCave, startStorm, playCine, get state() { return state; }, get mi() { return MQ[mi] && MQ[mi].id; }, unlocked, unlockZone, SQ, H, zoneAt, PARTS, setMi: id => { mi = MIDX[id]; if (MSTART[id]) MSTART[id](); unlockSides(); hudDirty = true; }, setHour: h => hour = h, give, equip, plots, saplings, get horse() { return horse; }, horseKey, tameHorse, craft, growTree, scene, renderer, setQuality, towerS, jammer, miaS, structs, startChapter, toCity, saveGame, loadGame, snapshot, cityG, CITY, METRO, JAM, MIA, DOCK, voice, loots, cars, boxes, MQ, get cineQ() { return cineQ; }, get dockT() { return dockT; }, set dockT(v) { dockT = v; } };
}
