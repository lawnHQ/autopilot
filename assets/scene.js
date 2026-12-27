// The yard. Everything in it is counted from content/data.json: stakes = topics waiting, pots = articles in progress,
// trees = articles published, bushes = podcast pages, flowers = page improvements. Decor comes from content/notes.json.
import * as T from './vendor/three.js';

const ORDER = ['find', 'write', 'check', 'publish', 'watch', 'fix'];
const AT = { find: [-9.2, 5.2], write: [-12.6, -2.2], check: [-5.2, -7.4], publish: [6.4, -6], watch: [11.6, .8], fix: [3.6, 5.6] };
const PARK = { find: [-6, 3.5], write: [-9.6, -1.6], check: [-3.4, -4.1], publish: [4.6, -1.7], watch: [9.2, 1.6], fix: [6.3, 3.7] };

export const SKIES = {
  night: { sky: ['#0d0b22', '#251a5e', '#5a3fc0'], ink: '#F5F7F2', sun: '#c4d2ff', sunI: 1.7, hemi: ['#8f94ff', '#1f5a34', 1.7], hill: ['#1c3a2f', '#173027', '#232a5c'], lamp: 1 },
  dawn: { sky: ['#3a3485', '#8b5ba8', '#ffb98f'], ink: '#F5F7F2', sun: '#ffe6c4', sunI: 2.7, hemi: ['#efe6ff', '#5b8f42', 1.9], hill: ['#457f48', '#3a7046', '#70559a'], lamp: .5 },
  day: { sky: ['#1f66b0', '#3f93d3', '#a9dcf0'], ink: '#F5F7F2', sun: '#fff3d6', sunI: 2.9, hemi: ['#dff1ff', '#6d9a48', 1.8], hill: ['#3f8a45', '#357a48', '#3d79a8'], lamp: 0 },
  dusk: { sky: ['#2b2065', '#8a4fb4', '#ff9f7a'], ink: '#F5F7F2', sun: '#ffd9c4', sunI: 2.5, hemi: ['#c9c0ff', '#3f7a3a', 2.1], hill: ['#3f7244', '#335f3d', '#5b4390'], lamp: .8 },
};
export function skyNow(hour) { return hour < 5.5 || hour >= 19.5 ? 'night' : hour < 7.5 ? 'dawn' : hour < 17 ? 'day' : 'dusk'; }

const height = (x, z) => { // a yard on a slope, so the whole thing can be seen from the road
  const t = Math.min(1, Math.max(0, (11 - z) / 27));
  const crest = z < -16 ? (-16 - z) * .34 : 0;
  return 8.2 * t * t * (3 - 2 * t) - crest + Math.sin(x * .21) * .22 + Math.cos(z * .3 + x * .1) * .12;
};
function rng(seed) { return () => ((seed = Math.imul(seed ^ (seed >>> 15), 1 | seed) + 0x6D2B79F5 | 0, ((seed ^ (seed >>> 14)) >>> 0) / 4294967296)); }
const ease = t => 1 - Math.pow(1 - t, 3);
const pop = t => t <= 0 ? 0.0001 : t >= 1 ? 1 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

export function yard(canvas, { data, notes, skyName, still = false, onArrive = () => {}, onPick = () => {}, onGrow = () => {}, focus = () => null }) {
  const P = SKIES[skyName], rand = rng(7), lit = [];
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, 1, 140);
  const mats = {}, mat = (c, o = {}) => mats[c + JSON.stringify(o)] ??= new T.MeshLambertMaterial({ color: c, flatShading: true, ...o });
  const glow = c => { const m = mat(c, { emissive: c, emissiveIntensity: .15 + P.lamp * 1.1 }); return m; };
  const mesh = (g, m, x = 0, y = 0, z = 0, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p?.add(o); return o; };
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), cyl = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);
  const place = (x, z, p = scene) => { const g = new T.Group(); g.position.set(x, height(x, z), z); p.add(g); return g; };

  // light
  const hemi = new T.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]); scene.add(hemi);
  const sun = new T.DirectionalLight(P.sun, P.sunI); sun.position.set(-16, 26, 14); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 20, bottom: -18, near: 5, far: 70 });
  sun.shadow.bias = -.0012; sun.shadow.normalBias = .05; scene.add(sun);

  // ground, painted with mow stripes and Mercury's track
  const curve = new T.CatmullRomCurve3(ORDER.flatMap((id, i) => {
    const a = PARK[id], b = PARK[ORDER[(i + 1) % 6]]; return [new T.Vector3(a[0], 0, a[1]), new T.Vector3((a[0] + b[0]) / 2 * 1.04, 0, (a[1] + b[1]) / 2 * 1.06)];
  }), true, 'catmullrom', .5);
  const W = 76, D = 46, Z0 = -5, cv = document.createElement('canvas'); cv.width = 1536; cv.height = 928;
  const g2 = cv.getContext('2d'), px = (x, z) => [(x / W + .5) * cv.width, ((z - Z0) / D + .5) * cv.height];
  g2.fillStyle = '#6fbf3f'; g2.fillRect(0, 0, cv.width, cv.height);
  g2.save(); g2.translate(cv.width / 2, cv.height / 2); g2.rotate(-.42);
  for (let i = -40; i < 40; i++) { g2.fillStyle = i % 2 ? '#86d146' : '#64b53c'; g2.fillRect(i * 38, -1400, 38, 2800); } g2.restore();
  const track = (w, c) => { g2.strokeStyle = c; g2.lineWidth = w; g2.lineJoin = 'round'; g2.beginPath(); for (let i = 0; i <= 200; i++) { const p = curve.getPoint(i / 200); g2[i ? 'lineTo' : 'moveTo'](...px(p.x, p.z)); } g2.stroke(); };
  track(44, '#4b9a35'); track(34, '#9add48');
  for (let i = 0; i < 2600; i++) { g2.fillStyle = rand() > .5 ? 'rgba(255,255,200,.10)' : 'rgba(10,60,10,.12)'; g2.fillRect(rand() * cv.width, rand() * cv.height, 2, 5); }
  const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
  const gg = new T.PlaneGeometry(W, D, 76, 46); gg.rotateX(-Math.PI / 2); gg.translate(0, 0, Z0);
  for (let i = 0, p = gg.attributes.position; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  gg.computeVertexNormals(); const ground = new T.Mesh(gg, new T.MeshLambertMaterial({ map: tex })); ground.receiveShadow = true; scene.add(ground);

  // far hills
  P.hill.forEach((c, i) => { for (let k = -2; k <= 2; k++) { const s = 13 + ((k * 7 + i * 5) % 5 + 5) % 5 * 1.6; const h = mesh(new T.SphereGeometry(s, 20, 12), new T.MeshLambertMaterial({ color: c }), k * 17 + i * 7 - 7, -6.4 + i * 2.1, -33 - i * 9, scene); h.scale.y = .92; h.castShadow = false; } });

  // trees
  const trunk = mat('#7a5233'), greens = ['#3f9a3e', '#5DCA4A', '#2f8246', '#79c93f'].map(c => mat(c));
  const tree = (i, size, p) => {
    const kind = i % 3, m = greens[i % 4];
    if (kind === 0) { mesh(cyl(.09, .14, .9), trunk, 0, .45, 0, p); mesh(new T.IcosahedronGeometry(.78, 1), m, 0, 1.45, 0, p); mesh(new T.IcosahedronGeometry(.5, 1), m, .42, 1.1, .2, p); }
    if (kind === 1) { mesh(cyl(.08, .12, .5), trunk, 0, .25, 0, p); mesh(new T.ConeGeometry(.78, 1.1, 8), m, 0, .95, 0, p); mesh(new T.ConeGeometry(.58, 1, 8), m, 0, 1.55, 0, p); mesh(new T.ConeGeometry(.36, .8, 8), m, 0, 2.1, 0, p); }
    if (kind === 2) { mesh(cyl(.07, .11, 1.1), mat('#d9d2c0'), 0, .55, 0, p); const c = mesh(new T.IcosahedronGeometry(.62, 1), m, 0, 1.7, 0, p); c.scale.y = 1.45; }
    p.scale.setScalar(size); return p;
  };
  const bush = (i, p) => { const pinks = ['#ff8fb8', '#ffd75e', '#ffffff', '#c9a6ff']; mesh(new T.IcosahedronGeometry(.46, 1), greens[(i + 1) % 4], 0, .3, 0, p); mesh(new T.IcosahedronGeometry(.32, 1), greens[(i + 1) % 4], .34, .22, .1, p);
    for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .22 + (k % 3) * .11; mesh(new T.IcosahedronGeometry(.085, 0), mat(pinks[i % 4]), Math.cos(a) * r + .08, .36 + ((k * 5) % 4) * .1, Math.sin(a) * r + .16, p); } return p; };

  // the old tree line: everything on the site before Mercury started
  const older = Math.max(0, Math.min(90, data.totals.posts - data.totals.articles - data.totals.episodes)), dummy = new T.Object3D();
  const farT = new T.InstancedMesh(cyl(.1, .16, 1), trunk, older), farC = new T.InstancedMesh(new T.ConeGeometry(1, 2.7, 7), mat('#2f7a43'), older);
  for (let i = 0; i < older; i++) { const x = -27 + 54 * (i + .5) / older + (rand() - .5), z = -14.4 - (i % 3) * 1.15 - rand() * .5, s = .72 + rand() * .5; dummy.position.set(x, height(x, z) + .3, z); dummy.scale.setScalar(s); dummy.updateMatrix(); farT.setMatrixAt(i, dummy.matrix); dummy.position.y += 1.5 * s; dummy.updateMatrix(); farC.setMatrixAt(i, dummy.matrix); }
  farT.castShadow = farC.castShadow = true; scene.add(farT, farC);

  // things that grew since Mercury started, in the order they happened
  const born = []; // {o, d, s}
  const first = +new Date(data.since), span = Math.max(1, +new Date(data.generatedAt) - first), when = d => Math.min(1, Math.max(0, (+new Date(d + 'T12:00:00Z') - first) / span));
  const spots = []; for (let r = 0; r < 60; r++) for (let c = 0; c < 8; c++) { /* rows back from the track */ const z = -4.6 - r * 1.42, x = 1 + c * 1.62 + (r % 2) * .8; if (z > -13.2 && x < 14.2 && !(x > 11.6 && z > -5.2)) spots.push([x + (rand() - .5) * .5, z + (rand() - .5) * .4]); }
  const pages = data.days.flatMap(d => d.ev.filter(e => e.k === 'article' || e.k === 'episode').map(e => ({ ...e, d: d.d })));
  const show = pages.slice(-spots.length), grove = new T.Group(); scene.add(grove);
  show.forEach((e, i) => { const [x, z] = spots[show.length - 1 - i], g = place(x, z, grove), age = 1 - when(e.d); g.rotation.y = i * 1.3;
    const s = e.k === 'article' ? .82 + age * .55 : .95 + age * .35; e.k === 'article' ? tree(i, s, g) : bush(i, g); g.userData.s = s; born.push({ o: g, d: when(e.d), s }); });
  const flowers = data.days.flatMap(d => d.ev.filter(e => e.k === 'improve').map(() => d.d)).slice(-64), petals = ['#ACE71D', '#ff7aa8', '#ffd24a', '#f5f7f2', '#a584ff'];
  flowers.forEach((d, i) => { const a = i / Math.max(flowers.length, 24), row = i % 2, x = 7.4 + a * 6.2, z = 7.1 - a * 2 + row * .75, g = place(x, z), h = .55 + (i % 3) * .14;
    mesh(cyl(.028, .035, h, 5), mat('#2f8246'), 0, h / 2, 0, g); const hd = new T.Group(); hd.position.y = h; g.add(hd);
    for (let k = 0; k < 6; k++) { const p = mesh(new T.SphereGeometry(.105, 6, 5), mat(petals[i % 5]), Math.cos(k * 1.047) * .13, 0, Math.sin(k * 1.047) * .13, hd); p.scale.y = .5; } mesh(new T.SphereGeometry(.085, 6, 5), mat('#7a5233'), 0, .04, 0, hd); hd.rotation.x = .6; born.push({ o: g, d: when(d), s: 1.15 }); });

  // the six stops
  const stops = {}, hit = [];
  for (const id of ORDER) { const g = stops[id] = place(...AT[id]); g.userData.id = id; const pk = PARK[id]; const ring = new T.Mesh(new T.RingGeometry(1.12, 1.3, 40), new T.MeshBasicMaterial({ color: '#ACE71D', transparent: true, opacity: 0, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2 + .3; ring.position.set(pk[0], height(...pk) + .16, pk[1]); scene.add(ring); g.userData.ring = ring;
    const b = new T.Mesh(box(id === 'publish' ? 14 : 5.6, 4, id === 'publish' ? 7 : 4.4), new T.MeshBasicMaterial({ visible: false })); b.position.set(id === 'publish' ? 1 : 0, 1.5, id === 'publish' ? -2 : 0); b.userData.id = id; g.add(b); hit.push(b); }
  const soil = mat('#5b3d28'), wood = mat('#b98149'), dark = mat('#2b2b2e'), cream = mat('#f3ead6'), lime = mat('#ACE71D'), twi = mat('#6938EF');
  { // seed bed: one stake per topic waiting
    const g = stops.find; g.rotation.y = .12; for (let r = 0; r < 4; r++) mesh(box(5.2, .3, .62), soil, 0, .16 + (1.5 - r) * -.02, (r - 1.5) * .95, g);
    [[0, -2.1, 5.7, .14], [0, 2.1, 5.7, .14], [-2.85, 0, .14, 4.3], [2.85, 0, .14, 4.3]].forEach(([x, z, w, d]) => mesh(box(w, .42, d), wood, x, .2, z, g));
    data.topics.slice(0, 24).forEach((t, i) => { const s = new T.Group(); s.position.set(-2.2 + (i % 6) * .88, .3, ((i / 6 | 0) - 1.5) * .95); s.rotation.y = -.12 + (rand() - .5) * .3; g.add(s); mesh(box(.05, .6, .05), wood, 0, .3, 0, s); mesh(box(.5, .36, .05), [cream, lime, cream, twi][i % 4], 0, .68, .02, s); born.push({ o: s, d: .55 + i * .03, s: 1 }); });
    if (!data.topics.length) mesh(box(.05, .6, .05), wood, 0, .5, 0, g);
  }
  { // potting shed
    const g = stops.write; g.rotation.y = .5; mesh(box(3.3, 2, 2.4), mat('#6938EF'), 0, 1, 0, g); mesh(box(1.15, 1.5, .1), dark, -.75, .75, 1.2, g); lit.push(mesh(box(1.05, .8, .1), glow('#ffd98a'), .75, 1.15, 1.2, g)); mesh(box(1.25, .1, .3), wood, .75, .68, 1.3, g);
    const r1 = mesh(box(3.8, .16, 1.75), mat('#f5f7f2'), 0, 2.42, .74, g), r2 = mesh(box(3.8, .16, 1.75), mat('#f5f7f2'), 0, 2.42, -.74, g); r1.rotation.x = .56; r2.rotation.x = -.56;
    const sh = new T.Shape(); sh.moveTo(-1.2, 0); sh.lineTo(1.2, 0); sh.lineTo(0, .8); [-1.6, 1.62].forEach(x => { const m = mesh(new T.ShapeGeometry(sh), mat('#6938EF', { side: T.DoubleSide }), x, 2, 0, g); m.rotation.y = Math.PI / 2; });
    mesh(box(1.9, .12, .7), wood, 2.9, .8, .5, g); [[2.1, .25], [3.7, .25], [2.1, .75], [3.7, .75]].forEach(([x, z]) => mesh(box(.1, .8, .1), wood, x, .4, z, g)); [0, 1, 2].forEach(i => { mesh(cyl(.17, .12, .26), mat('#d4673c'), 2.35 + i * .55, .99, .5, g); mesh(new T.IcosahedronGeometry(.13, 0), greens[i], 2.35 + i * .55, 1.22, .5, g); });
  }
  { // greenhouse: one pot per article in progress, taller the closer it is
    const g = stops.check; g.rotation.y = .16; const gl = new T.MeshLambertMaterial({ color: '#d8fbff', transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false }), fr = mat('#f5f7f2');
    mesh(box(5.4, .3, 3), mat('#c9bfa8'), 0, .1, 0, g); [-2.6, -.87, .87, 2.6].forEach(x => { [-1.4, 1.4].forEach(z => mesh(box(.09, 1.7, .09), fr, x, 1.1, z, g)); [1, -1].forEach(s => { const b = mesh(box(.09, .09, 1.72), fr, x, 2.36, s * .7, g); b.rotation.x = s * .6; }); });
    [[0, 1.95, 1.4], [0, 1.95, -1.4], [0, 2.84, 0]].forEach(([x, y, z]) => mesh(box(5.3, .09, .09), fr, x, y, z, g));
    [1, -1].forEach(s => { const p = mesh(new T.PlaneGeometry(5.2, 1.7), gl, 0, 1.1, s * 1.4, g); p.castShadow = false; const q = mesh(new T.PlaneGeometry(5.2, 1.7), gl, 0, 2.4, s * .7, g); q.rotation.x = -Math.PI / 2 + s * .6; q.castShadow = false; });
    mesh(box(4.7, .12, 1.3), wood, 0, .85, .3, g); const n = Math.min(8, data.growing.length);
    data.growing.slice(0, 8).forEach((a, i) => { const s = new T.Group(); s.position.set((i - (n - 1) / 2) * Math.min(1, 4.2 / n), .92, .3); g.add(s); mesh(cyl(.24, .17, .34), mat(a.s === 3 ? '#6938EF' : '#d4673c'), 0, .17, 0, s); const h = .22 + a.s * .17; mesh(cyl(.03, .03, h, 5), greens[0], 0, .34 + h / 2, 0, s); for (let k = 0; k <= a.s; k++) { const l = mesh(new T.SphereGeometry(.15, 6, 5), greens[k % 2 ? 1 : 3], (k % 2 ? 1 : -1) * .12, .42 + k * .15, 0, s); l.scale.set(1.2, .4, .8); } if (a.s === 4) mesh(new T.IcosahedronGeometry(.15, 0), glow('#ACE71D'), 0, .42 + h, 0, s); born.push({ o: s, d: .7 + i * .05, s: 1 }); });
    if (P.lamp) { const l = new T.PointLight('#d9ff9a', 14 * P.lamp, 9); l.position.set(0, 1.9, .6); g.add(l); }
  }
  let count = () => {};
  { // sign at the grove: counts the pages up while the yard grows
    const total = data.totals.articles + data.totals.episodes, day = d => Date.parse(d + 'T12:00:00Z'), a = day(data.since), z = Math.max(a + 1, day(data.days.at(-1)?.d || data.since));
    const when = data.days.flatMap(d => d.ev.filter(e => e.k === 'article' || e.k === 'episode').map(() => (day(d.d) - a) / (z - a)));
    const g = stops.publish; const s = new T.Group(); s.position.set(-3.6, height(2.8, -3.2) - g.position.y, 2.8); g.add(s); mesh(box(.12, 1.1, .12), wood, 0, .55, 0, s); const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; let shown = -1; count = f => { const n = f >= 1 ? total : when.filter(w => w <= f).length; if (n === shown) return; shown = n; x.fillStyle = '#191919'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#ACE71D'; x.font = '96px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText(n, 128, 102); t.needsUpdate = true; }; count(still ? 1 : 0);
    mesh(box(1.5, .8, .1), dark, 0, 1.3, 0, s); const f = mesh(new T.PlaneGeometry(1.4, .7), new T.MeshBasicMaterial({ map: t }), 0, 1.3, .06, s); f.castShadow = false; }
  const spin = new T.Group(), vane = new T.Group();
  { // weather station
    const g = stops.watch; mesh(cyl(.09, .13, 4.2), mat('#f5f7f2'), 0, 2.1, 0, g); [0, 1, 2].forEach(i => { const l = mesh(cyl(.05, .05, 2.3), mat('#cfd3cc'), Math.cos(i * 2.09) * .5, 1, Math.sin(i * 2.09) * .5, g); l.rotation.set(-Math.sin(i * 2.09) * .45, 0, Math.cos(i * 2.09) * .45); });
    spin.position.y = 4.25; g.add(spin); [0, 1, 2].forEach(i => { const a = new T.Group(); a.rotation.y = i * 2.09; spin.add(a); const r = mesh(cyl(.03, .03, .8), dark, .4, 0, 0, a); r.rotation.z = Math.PI / 2; mesh(new T.SphereGeometry(.17, 8, 6), lime, .82, 0, 0, a); });
    vane.position.y = 3.6; g.add(vane); const w = mesh(new T.ConeGeometry(.28, 1.5, 8), mat('#ff7a4d'), .85, 0, 0, vane); w.rotation.z = Math.PI / 2 * -1 + .12; mesh(box(1, .6, .5), cream, 0, 1.25, .25, g); lit.push(mesh(box(.7, .32, .05), glow('#8fe7ff'), 0, 1.27, .52, g)); }
  let beacon;
  { // workshop and charging dock
    const g = stops.fix; g.rotation.y = -.25; mesh(box(3, .16, 2.1), mat('#c9bfa8'), 0, .1, 0, g); mesh(box(3, 1.35, .14), dark, 0, .85, -.9, g); mesh(box(3.3, .12, 1.7), lime, 0, 1.62, -.3, g).rotation.x = .14; [-1.4, 1.4].forEach(x => mesh(box(.1, 1.45, .1), dark, x, .8, .4, g));
    mesh(box(1.3, .1, .6), wood, -.6, .8, -.5, g); [-1.1, -.1].forEach(x => mesh(box(.1, .7, .5), wood, x, .45, -.5, g)); [[-.9, .25], [-.5, .4], [-.15, .2]].forEach(([x, h], i) => mesh(box(.1, h, .05), mat(['#ff7a4d', '#cfd3cc', '#ffd24a'][i]), x, 1.15, -.8, g)); beacon = mesh(new T.SphereGeometry(.13, 8, 6), glow('#ACE71D'), 1.1, 1.85, -.5, g); lit.push(beacon); }

  // decor Mercury can rearrange (content/notes.json)
  const today = new Date().toISOString().slice(0, 10), twinkle = [], decor = [];
  const DECOR = {
    birdbath: g => { mesh(cyl(.14, .24, .8), mat('#d9d2c0'), 0, .4, 0, g); mesh(cyl(.55, .3, .2, 14), mat('#d9d2c0'), 0, .88, 0, g); mesh(cyl(.46, .46, .03, 14), mat('#7fd3ea'), 0, .98, 0, g); },
    gnome: g => { mesh(cyl(.17, .24, .42), mat('#6938EF'), 0, .22, 0, g); mesh(new T.SphereGeometry(.17, 8, 6), mat('#f2c7a0'), 0, .52, 0, g); mesh(new T.ConeGeometry(.19, .5, 8), mat('#ff5d4d'), 0, .85, 0, g); mesh(new T.ConeGeometry(.15, .32, 7), mat('#ffffff'), 0, .36, .1, g).rotation.x = Math.PI; },
    pumpkin: g => { const p = mesh(new T.IcosahedronGeometry(.36, 1), mat('#ff8a2b'), 0, .28, 0, g); p.scale.y = .78; mesh(cyl(.04, .06, .2, 5), greens[2], 0, .6, 0, g); },
    flamingo: g => { mesh(cyl(.02, .02, .7, 5), dark, 0, .35, 0, g); const b = mesh(new T.SphereGeometry(.24, 8, 6), mat('#ff7aa8'), 0, .8, 0, g); b.scale.set(1.4, .9, .8); mesh(cyl(.04, .05, .5, 6), mat('#ff7aa8'), .3, 1.1, 0, g).rotation.z = -.2; mesh(new T.SphereGeometry(.09, 6, 5), mat('#ff7aa8'), .36, 1.36, 0, g); },
    flag: g => { mesh(cyl(.04, .05, 2.6, 6), cream, 0, 1.3, 0, g); mesh(box(1.1, .65, .04), lime, .58, 2.2, 0, g); },
    bench: g => { mesh(box(1.5, .1, .5), wood, 0, .5, 0, g); mesh(box(1.5, .45, .08), wood, 0, .85, -.22, g); [-.6, .6].forEach(x => mesh(box(.1, .5, .45), dark, x, .25, 0, g)); },
    feeder: g => { // Cedar roof over a shallow tray of winter birdseed.
      const cedar = mat('#a06438'), seed = mat('#e0be79');
      mesh(box(.13, 1.24, .13), cedar, 0, .62, 0, g);
      mesh(box(.8, .09, .65), cedar, 0, 1.25, 0, g);
      [-1, 1].forEach(s => {
        mesh(box(.055, .4, .055), wood, s * .27, 1.46, -.19, g);
        mesh(box(.055, .4, .055), wood, s * .27, 1.46, .19, g);
        mesh(box(.05, .1, .63), wood, s * .38, 1.32, 0, g);
        mesh(box(.47, .08, .78), cedar, s * .2, 1.7, 0, g).rotation.z = -s * .49;
      });
      mesh(box(.66, .025, .48), seed, 0, 1.31, 0, g);
    },
  };
  for (const d of notes.decor || []) { if (!DECOR[d.type] || (d.until && today > d.until) || (d.from && today < d.from)) continue; const [x, z] = d.at || [0, 0]; if (Math.abs(x) > 18 || z < -13 || z > 9) continue; const g = d.at ? place(x, z) : null; DECOR[d.type](g); if (g) decor.push(g); }

  // Mercury: a mower with wings
  const bot = new T.Group(), body = new T.Group(); scene.add(bot); bot.add(body); const wings = [];
  { const shell = mesh(box(1.25, .5, 1.5), mat('#232327'), 0, .52, 0, body); mesh(box(1.27, .13, 1.52), lime, 0, .42, 0, body); const hood = mesh(new T.SphereGeometry(.62, 14, 8, 0, 6.3, 0, 1.6), mat('#ACE71D'), 0, .74, -.08, body); hood.scale.set(1, .72, 1.05); mesh(box(1.0, .3, .12), dark, 0, .6, .76, body);
    [-.26, .26].forEach(x => { const e = mesh(new T.SphereGeometry(.12, 10, 8), glow('#ffffff'), x, .63, .81, body); e.scale.z = .5; e.castShadow = false; });
    [[-.68, -.45, .34], [.68, -.45, .34], [-.68, .5, .22], [.68, .5, .22]].forEach(([x, z, r]) => { const w = mesh(cyl(r, r, .2, 14), mat('#3a3a40'), x, r, z, body); w.rotation.z = Math.PI / 2; wings.wheels ??= []; wings.wheels.push(w); });
    [-1, 1].forEach(s => { const w = new T.Group(); w.position.set(s * .55, .95, -.15); body.add(w); [0, 1, 2].forEach(k => { const f = mesh(new T.SphereGeometry(.3, 8, 5), mat('#f5f7f2'), s * (.3 + k * .04), .16 + k * .15, -.12 - k * .13, w); f.scale.set(1.15 - k * .18, .2, .42); f.rotation.z = s * (.5 + k * .16); }); w.userData.side = s; wings.push(w); });
    mesh(cyl(.02, .02, .5, 5), dark, 0, 1.4, -.1, body); lit.push(mesh(new T.SphereGeometry(.085, 8, 6), glow('#6938EF'), 0, 1.67, -.1, body)); bot.scale.setScalar(1.18);
    if (P.lamp) { const l = new T.SpotLight('#fff2c4', 60 * P.lamp, 11, .5, .7, 1.4); l.position.set(0, .8, .8); l.target.position.set(0, -.6, 6); body.add(l, l.target); } }

  // one drawing per object instead of one per part, so phones stay smooth
  const live = new Set([...born.map(b => b.o), spin, vane, bot, body, ...wings, ...wings.wheels, ...lit, ...twinkle, ...hit]);
  const bake = root => { root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), take = [];
    (function walk(o) { for (const c of o.children) { if (live.has(c) || c.isLight || c.isInstancedMesh) continue; if (c.isMesh && c.material.isMeshLambertMaterial && c.material.flatShading && !c.material.transparent && c.material.emissive.getHex() === 0) take.push(c); walk(c); } })(root);
    if (take.length < 2) return; const pos = [], col = []; const v = new T.Vector3();
    for (const m of take) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = g.attributes.position, mx = m.matrixWorld.clone().premultiply(inv), c = m.material.color, flip = m.material.side === T.DoubleSide; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(mx); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } if (flip) for (let i = a.count - 1; i >= 0; i--) { v.fromBufferAttribute(a, i).applyMatrix4(mx); pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.computeVertexNormals(); take.forEach(m => m.removeFromParent()); const o = new T.Mesh(g, baked); o.castShadow = o.receiveShadow = true; root.add(o); };
  const baked = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  [...born.map(b => b.o), ...Object.values(stops), ...decor, spin, vane, ...wings, body].forEach(bake);

  // stars or fireflies
  let motes; if (P.lamp > .4) { const n = 46, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = (rand() - .5) * 30, z = -10 + rand() * 18; a.set([x, height(x, z) + .6 + rand() * 2.6, z], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); motes = new T.Points(g, new T.PointsMaterial({ color: '#e6ff7a', size: .13, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false })); scene.add(motes); }

  // where along the track each stop is
  const N = 600, pts = Array.from({ length: N }, (_, i) => curve.getPointAt(i / N)), stopAt = Object.fromEntries(ORDER.map(id => { let b = 0, bd = 1e9; pts.forEach((p, i) => { const d = (p.x - PARK[id][0]) ** 2 + (p.z - PARK[id][1]) ** 2; if (d < bd) { bd = d; b = i; } }); return [id, b / N]; }));
  let u = stopAt.find, target = 'find', holding = 0, touring = !still, speed = 0, arrived = false, active = 'find', grow = still ? 1.2 : 0, sway = 0, drag = 0, camX = 0, raf = 0, visible = true, lastDay = -1, dead = false, face = still ? 1 : 0;
  const mobile = () => canvas.clientWidth < 760;
  const setBot = t => { const p = curve.getPointAt(((u % 1) + 1) % 1), f = curve.getPointAt((((u + .006) % 1) + 1) % 1); const y = height(p.x, p.z); bot.position.set(p.x, y + .04, p.z); const fy = height(f.x, f.z); bot.lookAt(f.x, fy + .04, f.z); if (face > .001) { const q = bot.quaternion.clone(), s = AT[active]; bot.lookAt(p.x * .55 + s[0] * .1, y - 2.2, p.z + 14); q.slerp(bot.quaternion, ease(face)); bot.quaternion.copy(q); } body.position.y = Math.abs(Math.sin(t * 9)) * .035 * Math.min(1, speed * 40); };
  const arrive = () => { arrived = true; holding = 0; if (active !== target || !arrive.once) { active = target; arrive.once = 1; onArrive(target); } };

  let W0 = 0, H0 = 0, aimX = 0, aimZ = 0, aimR = 30, seen = false;
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W0 = w; H0 = h; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile() ? 2 : 1.75)); renderer.setSize(w, h, false); cam.aspect = w / h; if (still || !raf) draw(0, 0); }
  function draw(t, dt) {
    const m = mobile(), bp = bot.position, k = dt ? Math.min(1, dt * 1.7) : 1; drag *= dt ? Math.pow(.35, dt) : 1;
    if (m) { // phones: stay close, frame Mercury and the stop in the open space between the words and the card
      const f = focus() || { y: H0 * .55, h: H0 * .4 }, watch = grow < 1.05, s = AT[target], near = arrived || still, wx = watch ? AT.publish[0] - 1 : near ? (bp.x + s[0]) / 2 : bp.x, wz = watch ? AT.publish[1] + 1 : near ? (bp.z + s[1]) / 2 : bp.z, wr = watch || target === 'publish' && near ? 13.5 : 9.6; if (!seen) { aimX = wx; aimZ = wz; aimR = wr; seen = true; }
      aimX += (wx - aimX) * k; aimZ += (wz - aimZ) * k; aimR += (wr - aimR) * k; const R = 30, a = Math.sin(sway * .16) * .03 + drag, y = height(aimX, aimZ) + .9; cam.fov = 2 * Math.atan(aimR / 2 / R / cam.aspect) * 57.3;
      cam.position.set(aimX + Math.sin(a) * R, y + 5, aimZ + Math.cos(a) * R); cam.lookAt(aimX, y, aimZ); cam.setViewOffset(W0, H0, 0, H0 / 2 - f.y, W0, H0);
    } else { // desktop: the whole yard, moved over so the card never covers it
      const wx = bp.x * .06; camX += (wx - camX) * k; const a = Math.sin(sway * .16) * .04 + drag, R = 33, ar = cam.aspect, wide = Math.max(43, 24.5 * ar), sh = Math.min(.155, 300 / W0) ; cam.fov = 2 * Math.atan(wide / 2 / R / ar) * 57.3;
      cam.position.set(camX + Math.sin(a) * R, 12.4, Math.cos(a) * R - 1); cam.lookAt(camX, 5.2, -2); cam.setViewOffset(W0, H0, -W0 * sh, -H0 * .085, W0, H0);
    }
    cam.updateProjectionMatrix(); renderer.render(scene, cam);
  }
  function step(now) {
    raf = requestAnimationFrame(step); if (!visible) { step.t = now; return; } const dt = Math.min(.05, (now - (step.t || now)) / 1000), t = now / 1000; step.t = now; sway += dt;
    if (grow < 1.15) { grow += dt / 4.2; for (const b of born) b.o.scale.setScalar(b.s * pop((grow - b.d) / .13)); const f = Math.min(1, grow), day = Math.floor(f * 40); count(f); if (day !== lastDay || f === 1) { lastDay = day; onGrow(f); } if (grow >= 1.15) born.forEach(b => b.o.scale.setScalar(b.s)); }
    if (touring || !arrived) { let gap = ((stopAt[target] - u) % 1 + 1) % 1; if (gap > .999) gap = 0; if (gap > .0015) { arrived = false; const want = .045 * Math.min(1, gap * 26 + .08) * (touring ? 1 : 2.4); speed += (want - speed) * Math.min(1, dt * 3); u += Math.min(gap, speed * dt * 1.4); } else { speed = 0; if (!arrived) arrive(); holding += dt; if (touring && holding > 5.5 && grow > 1) { target = ORDER[(ORDER.indexOf(target) + 1) % 6]; arrived = false; } } }
    face = Math.max(0, Math.min(1, face + (arrived ? dt * 1.6 : -dt * 2.4))); setBot(t); wings.forEach(w => w.rotation.z = w.userData.side * (.12 + Math.sin(t * (arrived ? 3 : 15)) * (arrived ? .08 : .3))); wings.wheels.forEach(w => w.rotation.x += speed * dt * 90);
    spin.rotation.y += dt * 2.6; vane.rotation.y = -.4 + Math.sin(t * .5) * .35; for (const id of ORDER) { const r = stops[id].userData.ring; r.material.opacity += ((id === active && arrived ? .75 : 0) - r.material.opacity) * Math.min(1, dt * 5); r.scale.setScalar(1 + Math.sin(t * 2.2) * .04); }
    twinkle.forEach((b, i) => b.material.emissiveIntensity = (.35 + P.lamp) * (.55 + .45 * Math.sin(t * 2 + i * 1.7))); if (motes) motes.position.y = Math.sin(t * .6) * .3, motes.material.opacity = .55 + Math.sin(t * 1.7) * .35;
    draw(t, dt);
  }
  // dragging looks around; a tap picks a stop
  let down = null; const ray = new T.Raycaster();
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, e.clientX]; });
  addEventListener('pointermove', e => { if (!down) return; drag = Math.max(-.5, Math.min(.5, drag - (e.clientX - down[2]) * .003)); down[2] = e.clientX; });
  addEventListener('pointerup', e => { if (!down) return; const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null; if (moved > 7 || e.target !== canvas) return; const r = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam); const h = ray.intersectObjects(hit)[0]; if (h) onPick(h.object.userData.id); });
  addEventListener('pointercancel', () => { down = null; });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas); new ResizeObserver(size).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; cancelAnimationFrame(raf); canvas.dispatchEvent(new Event('yardlost')); });

  born.forEach(b => b.o.scale.setScalar(still ? b.s : .0001)); setBot(0); size(); if (!still) raf = requestAnimationFrame(step); else { stops.find.userData.ring.material.opacity = .75; draw(0, 0); onArrive('find'); onGrow(1); }
  return {
    go(id) { target = id; touring = false; arrived = false; if (still) { u = stopAt[id]; active = id; setBot(0); ORDER.forEach(o => stops[o].userData.ring.material.opacity = o === id ? .75 : 0); draw(0, 0); onArrive(id); } },
    tour(on) { touring = on; if (on) holding = 9; }, freeze(on) { if (on) { cancelAnimationFrame(raf); raf = 0; } else if (!raf && !dead) { step.t = 0; raf = requestAnimationFrame(step); } },
    replay() { grow = 0; lastDay = -1; born.forEach(b => b.o.scale.setScalar(.0001)); }, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, trees: born.length }),
  };
}
