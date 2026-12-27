// Surfaces, sky and wind. Every texture is drawn here from noise when the page opens: no image files, no licences.
import * as T from '../vendor/three-188.js';

export function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise that tiles
const G = (() => { const r = rng(11), a = new Float32Array(65536); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
const noise = (x, y, px, py = px) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = (a, n) => ((a % n) + n) % n,
  h = (a, b) => G[(m(a, px) * 157 + m(b, py) * 7919) & 65535]; return mix(mix(h(xi, yi), h(xi + 1, yi), u), mix(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
export const fbm = (u, v, fx, fy, oct = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise(u * fx, v * fy, fx, fy); n += a; a *= .5; fx *= 2; fy *= 2; } return s / n; };

// f(u, v) returns [r, g, b (0-1, sRGB), height, roughness]
function surface(size, f, bump = 2, aniso = 8) {
  const col = new Uint8Array(size * size * 4), nrm = new Uint8Array(size * size * 4), H = new Float32Array(size * size), R = new Float32Array(size * size);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) { const p = f(x / size, y / size); col[i * 4] = clamp(p[0]) * 255; col[i * 4 + 1] = clamp(p[1]) * 255; col[i * 4 + 2] = clamp(p[2]) * 255; col[i * 4 + 3] = 255; H[i] = p[3]; R[i] = p[4]; }
  const at = (x, y) => H[((y + size) % size) * size + (x + size) % size];
  const rgh = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) { const dx = (at(x - 1, y) - at(x + 1, y)) * bump * size / 256, dy = (at(x, y - 1) - at(x, y + 1)) * bump * size / 256, l = 1 / Math.hypot(dx, dy, 1);
    nrm[i * 4] = (dx * l * .5 + .5) * 255; nrm[i * 4 + 1] = (dy * l * .5 + .5) * 255; nrm[i * 4 + 2] = (l * .5 + .5) * 255; nrm[i * 4 + 3] = 255; rgh[i * 4 + 1] = clamp(R[i]) * 255; rgh[i * 4] = rgh[i * 4 + 2] = 0; rgh[i * 4 + 3] = 255; }
  const tex = (d, srgb) => { const t = new T.DataTexture(d, size, size); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: tex(col, true), normalMap: tex(nrm), roughnessMap: tex(rgh) };
}
const wood = (planks, tint, tone = 1) => (u, v) => {
  const p = u * planks, id = Math.floor(p), f = p - id, seam = Math.min(f, 1 - f) * 2, gap = smooth(0, .055, seam), o = G[(id * 977 + 13) & 65535];
  const warp = fbm(u + o, v, planks * 2, 3, 3), g = fbm(u + warp * .06 + o, v + o, planks * 22, 2, 4), ring = .5 + .5 * Math.sin((f * 6 + warp * 9 + o * 20) * 3.1), knot = smooth(.79, .9, fbm(u + o * .7, v * 1 + o, planks * 2, 5, 2));
  const l = (.66 + g * .42 + ring * .13 - knot * .42) * (.84 + o * .32) * mix(.16, 1, gap) * tone;
  return [tint[0] * l, tint[1] * l * (1 - knot * .1), tint[2] * l * (1 - knot * .2), gap * .5 + g * .22 + ring * .05, .62 + g * .26 - ring * .05];
};

let cache = null;
export function materials(tier) {
  if (cache) return cache;
  const S = tier === 'low' ? 128 : tier === 'mid' ? 256 : 512, std = (s, o = {}) => new T.MeshStandardMaterial({ ...s, ...o }), n2 = k => new T.Vector2(k, k), M = {};
  const cedar = surface(S, wood(4, [.74, .49, .31]), 3), grey = surface(S, wood(4, [.6, .55, .48]), 3), paint = surface(S, (u, v) => { const g = fbm(u, v, 48, 3, 4), d = fbm(u, v, 5, 5, 4), worn = smooth(.68, .8, fbm(u, v, 20, 6, 4)), l = .84 + g * .12 + d * .1 - worn * .16; return [l, l, l, g * .3 - worn * .2, .48 + g * .2 + worn * .25]; }, 1.6);
  const soil = surface(S, (u, v) => { const a = fbm(u, v, 9, 9, 5), b = fbm(u, v, 40, 40, 3), c = smooth(.63, .75, fbm(u + .3, v, 26, 26, 2)), l = .32 + a * .5 + b * .28 + c * .3; return [.36 * l, .245 * l, .16 * l, a * .7 + b * .5 + c * .3, .95]; }, 5);
  const mulch = surface(S, (u, v) => { const a = fbm(u + fbm(u, v, 6, 6, 2) * .2, v, 14, 34, 3), b = fbm(u, v + a * .1, 44, 16, 3), l = .25 + a * .7 + b * .42; return [.42 * l, .25 * l, .15 * l, a * .8 + b * .6, .92]; }, 5);
  const stone = surface(S, (u, v) => { const a = fbm(u, v, 6, 6, 5), b = fbm(u, v, 90, 90, 2), l = .62 + a * .4 + (b - .5) * .3; return [.72 * l, .7 * l, .655 * l, a * .4 + b * .25, .82 + b * .12]; }, 2.4);
  const bark = surface(S, (u, v) => { const w = fbm(u, v, 5, 5, 3), r = Math.abs(fbm(u + w * .16, v, 13, 3, 4) - .5) * 2, c = fbm(u, v, 40, 30, 2), l = .28 + r * 1.15 + c * .26; return [.5 * l, .405 * l, .315 * l, r * 1.1 + c * .2, .94]; }, 6);
  const birch = surface(S, (u, v) => { const a = fbm(u, v, 3, 8, 4), k = smooth(.66, .73, fbm(u, v, 3, 34, 3)), l = .9 + a * .14; return [mix(.88 * l, .14, k), mix(.86 * l, .12, k), mix(.81 * l, .1, k), a * .2 - k * .4, .7 + k * .2]; }, 3);
  const metal = surface(S, (u, v) => { const a = fbm(u, v, 2, 120, 3), b = fbm(u, v, 5, 5, 4), l = .86 + a * .12 + b * .06; return [l, l, l, a * .2, .3 + a * .22 + b * .14]; }, .8);
  const clay = surface(S >> 1, (u, v) => { const a = fbm(u, v, 5, 5, 4), b = fbm(u, v, 3, 60, 2), s = smooth(.62, .8, fbm(u + .5, v, 7, 5, 4)), l = .82 + a * .3; return [mix(.72, .8, s) * l, mix(.36, .66, s) * l, mix(.23, .56, s) * l, b * .3, .86]; }, 1.4);
  const rubber = surface(S >> 1, (u, v) => { const b = fbm(u, v, 40, 40, 3), l = .1 + b * .05; return [l, l, l * 1.04, b * .4, .82]; }, 1.6);
  Object.assign(M, {
    cedar: std(cedar, { normalScale: n2(.9) }), grey: std(grey), soil: std(soil, { normalScale: n2(1.4) }), mulch: std(mulch, { normalScale: n2(1.3) }), stone: std(stone), bark: std(bark, { normalScale: n2(1.4) }), birch: std(birch), clay: std(clay), rubber: std(rubber),
    twilight: std(paint, { color: '#7347bd' }), cream: std(paint, { color: '#efe8d8' }), black: std(paint, { color: '#26272a' }), limeP: std(paint, { color: '#9fd61c' }), red: std(paint, { color: '#d1522f' }), yellow: std(paint, { color: '#f0b92c' }),
    steel: std(metal, { metalness: 1, color: '#c9ced2' }), dark: std(metal, { metalness: .85, color: '#3b3e44' }), alu: std(metal, { metalness: .9, color: '#e8ecee' }), roof: std(metal, { metalness: .7, color: '#7d858f' }), brass: std(metal, { metalness: 1, color: '#c9973f' }),
    glass: new T.MeshPhysicalMaterial({ color: '#dff5f2', metalness: 0, roughness: .04, transparent: true, opacity: .17, envMapIntensity: 1.9, side: T.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: .03 }),
    water: new T.MeshPhysicalMaterial({ color: '#2c5f68', roughness: .03, metalness: 0, clearcoat: 1, envMapIntensity: 1.6 }),
    pit: new T.MeshStandardMaterial({ color: '#0b0b0c', roughness: 1 }),
  });
  for (const [k, m] of Object.entries(M)) m.name = k;
  return cache = M;
}

// ---------- building from parts: every part with the same surface becomes one drawing
const V = new T.Vector3(), N = new T.Vector3(), E = new T.Euler();
export function boxUV(g, scale, seed = 0) { // real-world texture size, grain along the longest side
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new T.Vector3()).toArray(), long = s.indexOf(Math.max(...s)), p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); N.fromBufferAttribute(n, i); const a = [Math.abs(N.x), Math.abs(N.y), Math.abs(N.z)], k = a.indexOf(Math.max(...a)), ax = [0, 1, 2].filter(j => j !== k), c = V.toArray(); let [u, v] = ax; if (u === long) [u, v] = [v, u]; uv[i * 2] = c[u] * scale + seed; uv[i * 2 + 1] = c[v] * scale + seed * 1.7; }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}
export class Kit {
  constructor() { this.by = new Map(); this.n = 0; }
  add(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(E.set(rx, ry, rz)), typeof s === 'number' ? new T.Vector3(s, s, s) : new T.Vector3(...s)));
    if (!this.by.has(m)) this.by.set(m, []); this.by.get(m).push(g); return this;
  }
  box(w, h, d, m, x, y, z, rx, ry, rz, r = .018) { const g = new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r, w * .3, h * .3, d * .3)); return this.add(boxUV(g, .42, ++this.n * .37), m, x, y, z, rx, ry, rz); }
  tube(a, b, h, m, x, y, z, rx, ry, rz, n = 18) { const g = new T.CylinderGeometry(a, b, h, n, 1); return this.add(g, m, x, y, z, rx, ry, rz); }
  bar(p, q, r, m, n = 10) { const a = new T.Vector3(...p), b = new T.Vector3(...q), d = b.clone().sub(a), l = d.length(), g = new T.CylinderGeometry(r, r, l, n, 1); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); a.add(b).multiplyScalar(.5); return this.add(g, m, a.x, a.y, a.z); }
  done(parent, cast = true) { const out = []; for (const [m, gs] of this.by) { const o = new T.Mesh(T.mergeGeometries(gs), m); o.castShadow = cast && !m.transparent; o.receiveShadow = true; if (m.transparent) o.renderOrder = 3; parent.add(o); out.push(o); } return out; }
}

// ---------- wind, shared by everything that grows
export const U = { uT: { value: 0 }, uWind: { value: 1 }, uPress: { value: null }, uBot: { value: new T.Vector3(0, -99, 0) } };
export const WIND = `uniform float uT, uWind;
float gust(vec2 p){ vec2 q = p*.17 + vec2(uT*.62, uT*.24); return (sin(q.x + sin(q.y*1.7 + uT*.2))*.55 + sin(q.x*2.3 - q.y*1.9 + uT*.7)*.3 + sin(p.x*2.7 + p.y*2.1 + uT*3.3)*.15) * uWind; }`;
export function sway(m, amp, flutter = 0) { // trunks lean, leaves flutter
  const on = s => { Object.assign(s.uniforms, { uT: U.uT, uWind: U.uWind });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      { vec2 o = instanceMatrix[3].xz; float g = gust(o + position.xz*.35), h = max(0., position.y); transformed.x += g*h*h*${amp.toFixed(4)}; transformed.z += gust(o.yx + 7.)*h*h*${(amp * .6).toFixed(4)};
        ${flutter ? `float f = sin(uT*5.2 + dot(position, vec3(9.1, 7.3, 8.7)) + o.x)*${flutter.toFixed(4)}*(.45 + abs(g)); transformed += vec3(f, f*.6, -f*.8);` : ''} }
      #endif`); };
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); on(s); }; m.customProgramCacheKey = () => `sway${amp}${flutter}${m.userData.leaf || ''}`; return m;
}
export function leafy(map, o = {}) { // cut-out leaves that glow when the sun is behind them
  const m = new T.MeshStandardMaterial({ map, alphaTest: .42, side: T.DoubleSide, roughness: .62, envMapIntensity: .75, ...o }); m.userData.leaf = 1; m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 d = fwidth(vMapUv*vec2(textureSize(map, 0))); diffuseColor.a *= 1. + clamp(log2(max(d.x, d.y)), 0., 4.)*.3; }`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float b = pow(saturate(dot(-geometryViewDir, directLight.direction)*.5 + .5), 3.); reflectedLight.directDiffuse += directLight.color*diffuseColor.rgb*vec3(1.15, 1.2, .45)*b*.42; }
      #endif`); };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map, alphaTest: .42, side: T.DoubleSide }); m.userData.depth = depth; return m;
}

// ---------- leaf pictures
const card = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
function leaf(x, len, wid, h, s, l) { // one leaf, base at the origin, pointing up
  const g = x.createLinearGradient(-wid, 0, wid, 0); g.addColorStop(0, hsl(h + 5, s, l * .8)); g.addColorStop(.49, hsl(h, s, l * 1.08)); g.addColorStop(.51, hsl(h, s, l * .9)); g.addColorStop(1, hsl(h - 7, s, l * 1.24)); x.fillStyle = g;
  x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-wid * 1.25, -len * .25, -wid, -len * .72, 0, -len); x.bezierCurveTo(wid, -len * .72, wid * 1.25, -len * .25, 0, 0); x.fill();
  x.strokeStyle = hsl(h - 8, s * .8, l * 1.5); x.globalAlpha = .55; x.lineWidth = Math.max(.7, len * .022); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * .94); for (let i = 1; i < 5; i++) { const y = -len * i * .18; x.moveTo(0, y); x.lineTo(-wid * .66, y - len * .15); x.moveTo(0, y); x.lineTo(wid * .66, y - len * .15); } x.stroke(); x.globalAlpha = 1;
}
export function leafCards() {
  const cluster = (h, s, l, n, len, wid, seed) => card(512, 512, x => { const r = rng(seed); x.translate(256, 256); x.lineCap = 'round'; for (let i = 0; i < 9; i++) { x.save(); x.rotate(i * .7 + r()); x.strokeStyle = '#4b3825'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(20, -80, 0, -170); x.stroke(); x.restore(); }
    for (let i = 0; i < n; i++) { const t = i / n, a = r() * 6.283, d = 205 * Math.sqrt(1 - t) * (.5 + r() * .5); x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + Math.PI / 2 + (r() - .5) * 2.1); x.scale(1, .72 + r() * .35); leaf(x, len * (.75 + r() * .45), wid * (.8 + r() * .4), h + (r() - .5) * 20, s + (r() - .5) * 14, l * (.62 + t * .55 + r() * .16)); x.restore(); } });
  return {
    maple: cluster(96, 44, 29, 150, 58, 21, 3), oak: cluster(106, 38, 23, 170, 50, 15, 5), birch: cluster(82, 50, 35, 200, 36, 13, 8), shrub: cluster(112, 40, 24, 190, 44, 17, 12),
    spruce: card(512, 256, x => { const r = rng(4); x.lineCap = 'round'; const twig = (x0, y0, a, len, w) => { x.save(); x.translate(x0, y0); x.rotate(a); x.strokeStyle = '#4a3726'; x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(len, 0); x.stroke(); for (let i = 4; i < len; i += 2.1) for (const s of [-1, 1]) { const l = (20 + r() * 9) * (1 - i / len * .45); x.strokeStyle = hsl(140 + r() * 24, 22 + r() * 12, 17 + r() * 18); x.lineWidth = 3.1; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + l * .62, s * l * .74); x.stroke(); } x.restore(); };
      for (let i = 0; i < 13; i++) for (const s of [-1, 1]) twig(24 + i * 33, 128, s * (.95 - i * .035), (102 - i * 5) * (.8 + r() * .3), 3); twig(6, 128, 0, 492, 7); }),
    bloom: card(256, 256, x => { const r = rng(21); x.fillStyle = '#8d8d8d'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 560; i++) { const px = r() * 256, py = r() * 256, t = i / 560, l = 58 + t * 38; for (const [ox, oy] of [[0, 0], [256, 0], [-256, 0], [0, 256], [0, -256]]) { x.save(); x.translate(px + ox, py + oy); x.rotate(px); for (let k = 0; k < 4; k++) { x.rotate(1.571); x.fillStyle = hsl(0, 0, l + (k % 2) * 4); x.beginPath(); x.ellipse(0, 6, 5.6, 7, 0, 0, 7); x.fill(); } x.fillStyle = hsl(60, 20, 66); x.beginPath(); x.arc(0, 0, 1.9, 0, 7); x.fill(); x.restore(); } } }),
  };
}

// ---------- sky
export const SKIES = {
  night: { turf: '#101c10', sky: ['#0b0b22', '#1d1a4a', '#3f3580'], ink: '#F5F7F2', dir: [-.52, .6, -.34], zen: [.006, .008, .034], mid: [.028, .03, .11], hor: [.12, .095, .27], gnd: [.012, .016, .02], sun: [.62, .72, 1], sunI: 1.05, disc: 5, env: .95, exp: 1.5, cloud: [.09, .08, .2], cover: .42, fog: [.05, .048, .13], fogD: .0095, stars: 1, lamp: 1, bloom: .5, wind: .8 },
  dawn: { turf: '#2a3518', sky: ['#3b4f86', '#a8849c', '#f0b08a'], ink: '#F5F7F2', dir: [-.86, .36, -.08], zen: [.12, .2, .46], mid: [.5, .42, .56], hor: [1.5, .82, .5], gnd: [.1, .11, .1], sun: [1, .67, .4], sunI: 7.4, disc: 60, env: .9, exp: .92, cloud: [1.5, .82, .66], cover: .5, fog: [.62, .46, .44], fogD: .006, stars: .06, lamp: .45, bloom: .4, wind: .7 },
  day: { turf: '#24401a', sky: ['#2f66b0', '#6fa3dc', '#c4dcec'], ink: '#F5F7F2', dir: [-.5, .62, .56], zen: [.075, .2, .56], mid: [.2, .42, .84], hor: [.72, .88, 1.06], gnd: [.17, .2, .12], sun: [1, .9, .72], sunI: 6.4, disc: 90, env: .95, exp: 1.42, cloud: [1.5, 1.5, 1.5], cover: .5, fog: [.56, .7, .86], fogD: .0048, stars: 0, lamp: 0, bloom: .22, wind: 1 },
  dusk: { turf: '#2b3012', sky: ['#23255c', '#8a5a86', '#f0935a'], ink: '#F5F7F2', dir: [.86, .36, -.1], zen: [.055, .07, .26], mid: [.22, .17, .36], hor: [1.7, .72, .32], gnd: [.07, .08, .05], sun: [1, .56, .28], sunI: 8.2, disc: 60, env: 1.3, exp: 1.02, cloud: [1.5, .52, .38], cover: .52, fog: [.44, .25, .2], fogD: .005, stars: .22, lamp: .8, bloom: .48, wind: .9 },
};
export function sky(P) {
  const u = Object.fromEntries(['zen', 'mid', 'hor', 'gnd', 'sun', 'cloud'].map(k => [k, { value: new T.Vector3(...P[k]) }]));
  return new T.Mesh(new T.SphereGeometry(300, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { ...u, dir: { value: new T.Vector3(...P.dir).normalize() }, disc: { value: P.disc }, cover: { value: P.cover }, stars: { value: P.stars }, uT: U.uT },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `varying vec3 d; uniform vec3 zen, mid, hor, gnd, sun, cloud, dir; uniform float disc, cover, stars, uT;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ float s = 0., a = .5; for(int i = 0; i < 6; i++){ s += a*n2(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p; a *= .5; } return s; }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), c = dot(v, dir); vec3 k = mix(hor, mid, smoothstep(0., .2, y)); k = mix(k, zen, smoothstep(.12, .72, y));
        k += sun*(pow(max(c, 0.), 6.)*.16 + pow(max(c, 0.), 48.)*.45)*(disc > 10. ? 1. : .22);
        if(stars > 0.){ vec3 q = v*190.; vec2 s = floor(vec2(atan(v.x, v.z)*150., v.y*190.)), f = fract(vec2(atan(v.x, v.z)*150., v.y*190.)) - .5; float r = h2(s); k += stars*step(.985, r)*smoothstep(.32, .0, length(f))*(.4 + 1.6*h2(s + 3.))*smoothstep(.03, .3, y)*(.75 + .25*sin(uT*2. + r*900.)); }
        float cl = 0.; if(v.y > .008){ vec2 p = v.xz/(v.y + .12)*.95 + vec2(uT*.004, 0.); float a = fb(p + fb(p*1.7)*.35), b = fb(p + dir.xz*.16); cl = smoothstep(1. - cover - .02, 1. - cover + .24, a)*smoothstep(.008, .13, v.y); float lit = clamp(.55 + (a - b)*2.6, .16, 1.35); k = mix(k, mix(k*.62 + cloud*.1, cloud, lit*.62) + sun*pow(max(c, 0.), 10.)*.5*(1. - cl), cl*.86); }
        k += sun*disc*smoothstep(.99955, .99985, c)*(1. - cl*.85); k = mix(gnd, k, smoothstep(-.06, .004, v.y)); gl_FragColor = vec4(k, 1.); }` }));
}
