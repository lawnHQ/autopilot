// Everything that grows: lawn, trees, shrubs, flowers, greenhouse plants, the forest behind.
import * as T from '../vendor/three-188.js';
import { rng, clamp, mix, U, WIND, sway, leafy, leafCards, fbm } from './materials.js';

const UP = new T.Vector3(0, 1, 0), q0 = new T.Quaternion(), m0 = new T.Matrix4(), v0 = new T.Vector3(), s0 = new T.Vector3();
let C = null; const cards = () => C ??= leafCards();

// ---------- the lawn: real blades in patches, so patches off screen cost nothing
export const STRIPE = `float stripe(vec2 p){ float a = dot(p, vec2(.913, .408))*.62; return smoothstep(-.12, .12, sin(a*3.14159)); }`;
export function lawn({ height, keep, area, per, tall = .15, chunk = 5 }) {
  const r = rng(31), B = 6, pos = [], nor = [], tip = []; // one tuft
  for (let b = 0; b < B; b++) { const a = r() * 6.283, d = Math.sqrt(r()) * .085, bx = Math.cos(a) * d, bz = Math.sin(a) * d, f = r() * 6.283, h = tall * (.65 + r() * .6), w = .0085 + r() * .005, lean = (.2 + r() * .7) * h, cx = Math.cos(f), cz = Math.sin(f);
    const at = (t, s) => { const ww = w * (1 - t * t * .9); return [bx + cz * s * ww + cx * lean * t * t, h * t * (1 - .12 * t), bz - cx * s * ww + cz * lean * t * t]; }, pts = [at(0, -1), at(0, 1), at(.55, -1), at(.55, 1), at(1, 0)], ts = [0, 0, .55, .55, 1];
    for (const k of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { pos.push(...pts[k]); nor.push(cx * .8, .6, cz * .8); tip.push(ts[k]); } }
  const base = new T.BufferGeometry(); base.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); base.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); base.setAttribute('tip', new T.BufferAttribute(new Float32Array(tip), 1));
  const m = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .58, side: T.DoubleSide, envMapIntensity: .55 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uT: U.uT, uWind: U.uWind, uPress: U.uPress });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${WIND}\n${STRIPE}\nattribute vec4 at; attribute vec3 av; attribute float tip; uniform sampler2D uPress; varying vec3 vG;`)
      .replace('#include <beginnormal_vertex>', `float cr = cos(at.w), sr = sin(at.w); mat2 R = mat2(cr, sr, -sr, cr); vec3 objectNormal = normal; objectNormal.xz = R*objectNormal.xz; objectNormal = normalize(mix(objectNormal, vec3(0., 1., .12), .74));`)
      .replace('#include <begin_vertex>', `vec3 transformed = position*vec3(av.x, av.x, av.x); transformed.xz = R*transformed.xz; float pr = texture2D(uPress, (at.xz - vec2(-20., -15.))/vec2(40., 28.)).r;
        float g = gust(at.xz); float st = stripe(at.xz); transformed.xz += (vec2(g, g*.45)*.42 + vec2(.0, st > .5 ? -.3 : .3)*.5)*transformed.y*tip; transformed.y *= 1. - pr*.72; transformed.xz *= 1. + pr*.5; transformed += at.xyz;
        vec3 c = mix(vec3(.026, .058, .012), vec3(.16, .27, .046), tip); c = mix(c, c*vec3(1.55, 1.18, .72), av.y); c *= mix(.7, 1.22, st)*(1. + g*.1*tip)*(1. - pr*.22); vG = mix(c, c*vec3(1.5, 1.12, .6), av.z);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb = vG;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      { float b = pow(saturate(dot(-geometryViewDir, directLight.direction)*.5 + .5), 4.); reflectedLight.directDiffuse += directLight.color*vG*vec3(1.3, 1.25, .4)*b*.8; }
      #endif`); };
  const g = new T.Group(), [x0, x1, z0, z1] = area;
  for (let cx = x0; cx < x1; cx += chunk) for (let cz = z0; cz < z1; cz += chunk) { const at = [], av = [], far = clamp((-cz - 4) / 14), n = Math.round(per * chunk * chunk * mix(1, .42, far));
    for (let i = 0; i < n; i++) { const x = cx + r() * chunk, z = cz + r() * chunk, k = keep(x, z); if (k <= 0 || r() > k) continue; at.push(x, height(x, z) - .012, z, r() * 6.283); const dry = fbm(x / 40 + .5, z / 40 + .5, 12, 12, 3); av.push((.8 + r() * .45) * mix(1, 1.5, far) * k, r() * .55, clamp((dry - .52) * 2.4)); }
    if (!at.length) continue; const ig = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'tip']) ig.setAttribute(k, base.attributes[k]); ig.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(at), 4)); ig.setAttribute('av', new T.InstancedBufferAttribute(new Float32Array(av), 3)); ig.instanceCount = at.length / 4;
    ig.boundingSphere = new T.Sphere(new T.Vector3(cx + chunk / 2, height(cx + chunk / 2, cz + chunk / 2), cz + chunk / 2), chunk * .82); const o = new T.Mesh(ig, m); o.receiveShadow = true; o.userData.full = ig.instanceCount; g.add(o); }
  g.userData.density = f => g.children.forEach(o => { o.geometry.instanceCount = Math.round(o.userData.full * f); }); return g;
}

// ---------- trees grown from a rule: a trunk that forks, leaves at the ends
function grow(kind, seed, lod) {
  const r = rng(seed), wood = [], leaves = [], K = { maple: { h: 1.15, r: .115, up: .62, fork: 4, spread: .75, len: .82, dep: 4, leaf: .74, squash: 1 }, oak: { h: .95, r: .15, up: .42, fork: 4, spread: .98, len: .88, dep: 4, leaf: .8, squash: .82 }, birch: { h: 1.5, r: .07, up: .85, fork: 3, spread: .5, len: .8, dep: 4, leaf: .58, squash: 1.35 } }[kind];
  const limb = (p, d, len, rad, dep) => { const side = v0.set(r() - .5, r() * .3, r() - .5).multiplyScalar(len * .38).clone(), e = p.clone().addScaledVector(d, len).add(side.multiplyScalar(dep === K.dep ? .25 : .7)), mid = p.clone().lerp(e, .5).addScaledVector(side, .4), end = dep === 0 ? .006 : rad * .62;
    const n = dep > 2 ? 9 : dep > 1 ? 6 : 4; if (rad > .007) { const c = new T.CatmullRomCurve3([p, mid, e]), g = new T.TubeGeometry(c, dep > 2 ? 5 : 3, 1, n, false), a = g.attributes.position, uv = g.attributes.uv, seg = dep > 2 ? 5 : 3;
      for (let i = 0; i <= seg; i++) { const ctr = c.getPointAt(i / seg), flare = dep === K.dep ? 1 + .75 * Math.pow(1 - i / seg, 5) : 1, R = mix(rad, end, i / seg) * flare; for (let j = 0; j <= n; j++) { const k = i * (n + 1) + j; v0.fromBufferAttribute(a, k).sub(ctr).multiplyScalar(R).add(ctr); a.setXYZ(k, v0.x, v0.y, v0.z); uv.setXY(k, j / n * Math.max(1, Math.round(rad * 14)), i / seg * len * 1.4); } } g.deleteAttribute('normal'); g.computeVertexNormals(); wood.push(g.toNonIndexed()); }
    if (dep <= 1) { const c = Math.round((dep ? 3 : 5) * lod); for (let i = 0; i < c; i++) leaves.push([p.clone().lerp(e, .35 + r() * .75).add(new T.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(.34)), K.leaf * (.7 + r() * .5)]); }
    if (!dep) return; const f = K.fork + (r() > .6 ? 1 : 0) - (dep === 1 ? 1 : 0), a0 = r() * 6.283; for (let i = 0; i < f; i++) { const a = a0 + i * 2.4 + r() * .5, tilt = K.spread * (.6 + r() * .6) * (i ? 1 : .35), nd = new T.Vector3(Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)); nd.applyQuaternion(q0.setFromUnitVectors(UP, d)); nd.y += K.up * .28; nd.normalize(); limb(p.clone().lerp(e, i ? .72 + r() * .28 : 1), nd, len * K.len * (.72 + r() * .28), end * (i ? .82 : 1), dep - 1); } };
  limb(new T.Vector3(0, -.06, 0), new T.Vector3((r() - .5) * .12, 1, (r() - .5) * .12).normalize(), K.h, K.r, K.dep);
  return { wood: T.mergeGeometries(wood), leaf: crown(leaves, r) };
}
function crown(list, r) { // leaf cards with normals that point out of the crown: that is what makes foliage look soft and full
  const c = new T.Vector3(); list.forEach(([p]) => c.add(p)); c.multiplyScalar(1 / list.length); let R = 0; list.forEach(([p]) => { R = Math.max(R, p.distanceTo(c)); }); const pos = [], nor = [], uv = [], n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  for (const [p, s] of list) { n.copy(p).sub(c); const depth = n.length() / R; n.normalize(); const face = n.clone().add(new T.Vector3(r() - .5, r() - .3, r() - .5).multiplyScalar(1.5)).normalize(); a.set(r() - .5, r() - .5, r() - .5).cross(face).normalize().multiplyScalar(s / 2); b.crossVectors(face, a); const P = (i, j) => [p.x + a.x * i + b.x * j, p.y + a.y * i + b.y * j, p.z + a.z * i + b.z * j], nn = n.clone(); nn.y += .25; nn.normalize().multiplyScalar(1);
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { pos.push(...P(i, j)); nor.push(nn.x, nn.y, nn.z); uv.push(i * .5 + .5, j * .5 + .5); } void depth; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); return g;
}
function shrub(seed, lod) { const r = rng(seed), L = [], stems = []; for (let i = 0; i < 7; i++) { const a = i * .9, g = new T.CylinderGeometry(.008, .018, .5, 5); g.translate(0, .25, 0); g.rotateZ(.55 * (.4 + r() * .7)); g.rotateY(a); stems.push(g.toNonIndexed()); }
  for (let i = 0; i < 92 * lod; i++) { const a = r() * 6.283, y = r(), R = .52 * Math.sqrt(1 - Math.pow(y * .95, 2.4)) * (.72 + r() * .3); L.push([new T.Vector3(Math.cos(a) * R, .1 + y * .66, Math.sin(a) * R), .4 * (.7 + r() * .5)]); } return { wood: T.mergeGeometries(stems), leaf: crown(L, r) }; }

// a set of the same plant: one drawing for the wood, one for the leaves. set(i, scale) lets each one grow on its own.
class Stand {
  constructor(parts, spots, parent) { this.at = spots; this.m = parts.map(([g, mat]) => { const o = new T.InstancedMesh(g, mat, Math.max(1, spots.length)); o.count = spots.length; o.castShadow = o.receiveShadow = true; if (mat.userData.depth) o.customDepthMaterial = mat.userData.depth; o.frustumCulled = false; parent.add(o); return o; }); spots.forEach((_, i) => this.set(i, 1)); }
  set(i, k) { const p = this.at[i], s = Math.max(.0001, p.s * k); q0.setFromAxisAngle(UP, p.r || 0); m0.compose(v0.set(p.x, p.y, p.z), q0, s0.set(s, s * (p.t || 1), s)); this.m.forEach(o => { o.setMatrixAt(i, m0); o.instanceMatrix.needsUpdate = true; }); }
  tint(j, cols) { const c = new T.Color(); this.at.forEach((p, i) => this.m[j].setColorAt(i, c.set(cols(p, i)))); }
}
const leafMat = (map, color, amp, fl) => { const m = leafy(map, { color }); sway(m, amp, fl); sway(m.userData.depth, amp, fl); return m; };

export function grove(parent, M, spots, tier) { // spots: {x,y,z,s,r,kind: tree|bush}
  const lod = tier === 'high' ? 1 : tier === 'mid' ? .62 : .5, c = cards(), kinds = [['maple', 3, '#ffffff'], ['oak', 9, '#ffffff'], ['birch', 14, '#ffffff'], ['maple', 27, '#e9ffd0']], sets = [], bark = sway(M.bark.clone(), .006), birch = sway(M.birch.clone(), .01), where = new Map(), trees = spots.filter(p => p.kind === 'tree'), bushes = spots.filter(p => p.kind === 'bush');
  kinds.forEach(([k, seed, tint], n) => { const mine = trees.filter((_, i) => i % 4 === n), g = grow(k, seed, lod), st = new Stand([[g.wood, k === 'birch' ? birch : bark], [g.leaf, leafMat(c[k], tint, k === 'birch' ? .01 : .006, .012)]], mine, parent); mine.forEach((p, i) => where.set(p, k2 => st.set(i, k2))); sets.push(st); });
  const cols = ['#f08bb4', '#f6f3ea', '#8f8cf0', '#f7c9da'], bloomG = new T.IcosahedronGeometry(.105, 2); for (let v = 0; v < 2; v++) { const mine = bushes.filter((_, i) => i % 2 === v), g = shrub(5 + v * 6, lod), r = rng(77 + v), heads = []; for (let i = 0; i < 22; i++) { const a = i * 2.4, y = .3 + (i / 22) * .52, R = .55 * Math.sqrt(1 - Math.pow((y - .1) * .95, 2.2)); const b = bloomG.clone(); b.scale(1, .78, 1); b.scale(.8 + r() * .45, .8 + r() * .45, .8 + r() * .45); b.translate(Math.cos(a) * R, y, Math.sin(a) * R); heads.push(b.index ? b.toNonIndexed() : b); }
    const bm = sway(new T.MeshStandardMaterial({ map: c.bloom, roughness: .7 }), .02, .004), st = new Stand([[g.wood, bark], [g.leaf, leafMat(c.shrub, '#ffffff', .02, .007)], [T.mergeGeometries(heads), bm]], mine, parent); st.tint(2, (_, i) => cols[(i * 2 + v) % 4]); mine.forEach((p, i) => where.set(p, k => st.set(i, k))); sets.push(st); }
  return where;
}

export function forest(parent, M, spots, tier) { // the conifers behind the yard: pages that were there before Mercury
  const c = cards(), r = rng(8), pos = [], nor = [], uv = [], wood = new T.CylinderGeometry(.01, .085, 2.95, 7).translate(0, 1.42, 0), N = tier === 'low' ? 110 : tier === 'mid' ? 190 : 270;
  // branches spiral up the trunk, long and drooping at the bottom, short and reaching at the top; each is a bent spray of needles
  for (let i = 0; i < N; i++) { const t = Math.pow((i + r()) / N, 1.12), y = .22 + t * 2.62, L = (mix(1, .1, Math.pow(t, .82)) + .03) * (.72 + r() * .5), a = i * 2.39996 + (r() - .5) * .8, cx = Math.cos(a), cz = Math.sin(a), droop = mix(.62, -.55, Math.pow(t, .8)) + (r() - .5) * .22, w = L * (.36 + r() * .1) + .035, roll = (r() - .5) * 1.1, hook = .16 * (1 - t);
    const P = (u, s) => { const out = L * u * (1 - Math.abs(droop) * .18 * u), ww = w * (u < .1 ? .8 : 1); return [cx * out - cz * ww * s, y - L * droop * u * (1.15 - .3 * u) + hook * L * u * u + s * ww * roll * .5, cz * out + cx * ww * s]; };
    for (const [p, q] of [[0, .5], [.5, 1]]) for (const [u, s] of [[p, -1], [q, -1], [q, 1], [p, -1], [q, 1], [p, 1]]) { pos.push(...P(u, s)); nor.push(cx * .7 - cz * s * .3, .5 + t * .25, cz * .7 + cx * s * .3); uv.push(u, s * .5 + .5); } }
  const core = new T.ConeGeometry(.42, 2.35, 9, 6, true).translate(0, 1.5, 0); { const p = core.attributes.position; for (let i = 0; i < p.count; i++) { const k = .75 + r() * .5; p.setXYZ(i, p.getX(i) * k, p.getY(i) + (r() - .5) * .1, p.getZ(i) * k); } core.computeVertexNormals(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
  const st = new Stand([[wood, sway(M.bark.clone(), .004)], [g, leafMat(c.spruce, '#ffffff', .004, .004)], [core, sway(new T.MeshStandardMaterial({ color: '#0f1a0d', roughness: 1, envMapIntensity: .4 }), .004)]], spots, parent); st.m[0].castShadow = st.m[2].castShadow = false; const k = new T.Color(); spots.forEach((p, i) => st.m[1].setColorAt(i, k.setHSL(.24 + r() * .1, .3, .62 + r() * .34))); return st;
}

export function ridges(tier) { // wooded hills far away: thousands of small trees standing on them, softened by the air
  const g = new T.Group(), r = rng(5), cone = [[1, 0, 1.5], [.74, .62, 1.25], [.46, 1.2, 1.1]].map(([w, y, h]) => new T.ConeGeometry(w, h, 6, 1, true).translate(0, y + h / 2, 0)), round = new T.IcosahedronGeometry(1, 1).scale(1, 1.05, 1).translate(0, 1.25, 0), tree = T.mergeGeometries(cone), at = [[], []];
  [[-46, -1.2, 3.2, 2.1, 5], [-84, 1.6, 6.4, 2.7, 9], [-150, 9, 13, 4, 17]].forEach(([z, top, amp, size, seed], n) => { const W = 150 + n * 90, H = (x, d) => (top + amp * 2 * (fbm(x / W + .5, seed * .13, 5 + n, 4, 3) - .5)) - d * d * (.013 - n * .003) - 1.5, q = new T.PlaneGeometry(W, 46, 90, 10); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const d = p.getZ(i); p.setXYZ(i, p.getX(i), H(p.getX(i), d) - (d > 0 ? d * .16 : 0), z + d); } q.computeVertexNormals(); g.add(new T.Mesh(q, new T.MeshStandardMaterial({ color: '#23341a', roughness: 1 })));
    const N = (tier === 'low' ? 420 : 1150) + n * 200; for (let i = 0; i < N; i++) { const x = (r() - .5) * W, d = (r() - .35) * 30, s = size * (.6 + r() * .55); at[r() > .42 ? 0 : 1].push([x, H(x, d) - (d > 0 ? d * .16 : 0) - .3, z + d, s, r()]); } });
  [tree, round].forEach((geo, k) => { const o = new T.InstancedMesh(geo.index ? geo.toNonIndexed() : geo, new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: .8 }), at[k].length), c = new T.Color(); at[k].forEach(([x, y, z, s, t], i) => { m0.compose(v0.set(x, y, z), q0.setFromAxisAngle(UP, t * 6), s0.set(s * (k ? .62 : .5), s * (k ? .62 : .95), s * (k ? .62 : .5))); o.setMatrixAt(i, m0); o.setColorAt(i, k ? c.setHSL(.24 + t * .06, .34, .13 + t * .08) : c.setHSL(.31 + t * .07, .3, .085 + t * .05)); }); o.frustumCulled = false; g.add(o); }); return g;
}

// ---------- flowers, one per page improvement
export function flowers(parent, spots) {
  const petal = (n, len, w, lift, ring = 0) => { const out = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + ring, g = new T.PlaneGeometry(w, len, 2, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) / len + .5, x = p.getX(k) * Math.sin(Math.PI * clamp(y * .86 + .13)); p.setXYZ(k, x, lift * Math.sin(y * 2.2) - y * y * len * .32 + Math.abs(x) * .22, .028 + y * len); } g.rotateY(a); g.computeVertexNormals(); out.push(g.toNonIndexed()); } return out; };
  const head = T.mergeGeometries([...petal(13, .15, .062, .035), ...petal(9, .11, .055, .05, .3)]), eye = new T.SphereGeometry(.05, 14, 9).scale(1, .62, 1).translate(0, .018, 0), stem = new T.CylinderGeometry(.0075, .011, 1, 6).translate(0, .5, 0), leaves = []; const r = rng(6); for (let i = 0; i < 9; i++) { const g = new T.PlaneGeometry(.075, .36, 2, 4), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k) / .36 + .5; p.setXYZ(k, p.getX(k) * Math.sin(Math.PI * clamp(y * .9 + .08)), Math.sin(y * 1.9) * .2, y * .24 + Math.abs(p.getX(k)) * .3); } g.rotateY(i * .75 + r()); g.computeVertexNormals(); leaves.push(g.toNonIndexed()); }
  const mk = (g, color, o = {}) => { const m = new T.InstancedMesh(g, sway(new T.MeshStandardMaterial({ color, roughness: .62, side: T.DoubleSide, ...o }), .05), Math.max(1, spots.length)); m.count = spots.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; };
  const H = mk(head, '#ffffff'), E = mk(eye, '#5a3414', { roughness: .95 }), S = mk(stem, '#3f6b28'), L = mk(T.mergeGeometries(leaves), '#3d6f2b'), cols = ['#c8f23a', '#f06b9c', '#ffc12e', '#f7f4ea', '#8c6bf2'], c = new T.Color(); spots.forEach((_, i) => H.setColorAt(i, c.set(cols[i % 5])));
  const e = new T.Euler(), set = (i, k) => { const p = spots[i], s = Math.max(.0001, k * p.s); m0.compose(v0.set(p.x, p.y, p.z), q0.setFromAxisAngle(UP, i * 2.1), s0.set(s, s * p.h, s)); S.setMatrixAt(i, m0); m0.compose(v0, q0, s0.set(s, s, s)); L.setMatrixAt(i, m0); m0.compose(v0.set(p.x, p.y + p.h * s, p.z), q0.setFromEuler(e.set(.55 + (i % 3) * .12, i * .4 % .6 - .3, 0, 'YXZ')), s0.set(s, s, s)); H.setMatrixAt(i, m0); E.setMatrixAt(i, m0); [H, E, S, L].forEach(o => { o.instanceMatrix.needsUpdate = true; }); };
  spots.forEach((_, i) => set(i, 1)); return set;
}

// ---------- a plant in a pot, 0 (just planted) to 4 (ready)
export function potted(stage, seed, flower) {
  const g = new T.Group(), r = rng(seed * 13 + 5), h = .2 + stage * .17, L = [], green = new T.MeshStandardMaterial({ color: '#4d8a33', roughness: .6 }); const stem = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3((r() - .5) * .06, h * .5, (r() - .5) * .06), new T.Vector3((r() - .5) * .05, h, 0)]), 8, .013, 6), green); stem.castShadow = true; g.add(stem);
  for (let i = 0; i < 4 + stage * 5; i++) { const t = (i + 1) / (5 + stage * 5), a = i * 2.4, l = .2 * (1.15 - t * .5), p = new T.PlaneGeometry(l * .55, l, 2, 4), q = p.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k) / l + .5; q.setXYZ(k, q.getX(k) * Math.sin(Math.PI * clamp(y * .88 + .1)), Math.sin(y * 2.3) * l * .34, y * l + Math.abs(q.getX(k)) * .1); } p.rotateY(a); p.translate(0, h * (.12 + t * .84), 0); p.computeVertexNormals(); L.push(p.toNonIndexed()); }
  const lv = new T.Mesh(T.mergeGeometries(L), new T.MeshStandardMaterial({ color: seed % 2 ? '#5c9a3a' : '#477f33', roughness: .5, side: T.DoubleSide })); lv.castShadow = lv.receiveShadow = true; g.add(lv);
  if (stage === 4) { const f = []; for (let i = 0; i < 16; i++) { const p = new T.PlaneGeometry(.075, .16, 1, 3), q = p.attributes.position; for (let k = 0; k < q.count; k++) { const y = q.getY(k) / .16 + .5; q.setXYZ(k, q.getX(k) * Math.sin(Math.PI * clamp(y * .8 + .16)), (i % 2 ? .05 : .09) * Math.sin(y * 2), .02 + y * .15); } p.rotateY(i * 1.18); p.translate(0, h, 0); p.computeVertexNormals(); f.push(p.toNonIndexed()); } const o = new T.Mesh(T.mergeGeometries(f), new T.MeshStandardMaterial({ color: flower, roughness: .55, side: T.DoubleSide, emissive: flower, emissiveIntensity: .12 })); o.castShadow = true; g.add(o); const c = new T.Mesh(new T.SphereGeometry(.04, 12, 8), new T.MeshStandardMaterial({ color: '#e9b22b', roughness: .9 })); c.position.y = h + .02; g.add(c); }
  return g;
}
