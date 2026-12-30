// Modelling kit: smooth lofted bodies, rounded boxes, textured quads.
// Everything is generated in code, so there are no 3D files to download.
import * as THREE from 'three';
import { LIGHT, picture } from './tx.js';
export { THREE };
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Same seed gives the same road, which is how racers share one track.
export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// The road bends away from the camera. Every material shares these two numbers.
export const bend = { value: new THREE.Vector2(0, 0.0011) };
export function bendy(mat, gloss, leaf) {
  mat.onBeforeCompile = s => {
    s.uniforms.uBend = bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + (gloss ? 'attribute float gloss, metal; varying float vGloss, vMetal;\n' : '') + s.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      float bz = min(mvPosition.z, 0.0);
      mvPosition.xy += vec2(uBend.x, -uBend.y) * bz * bz;
      gl_Position = projectionMatrix * mvPosition;${gloss ? ' vGloss = gloss; vMetal = metal;' : ''}`);
    if (leaf) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); // both sides of a leaf card catch the same light
    if (gloss && mat.isMeshStandardMaterial) { s.fragmentShader = 'varying float vGloss, vMetal;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.95, .17, vGloss);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMetal * .8 + (1. - vMetal) * .22 * smoothstep(.8, 1., vGloss);'); return; }
    if (gloss) s.fragmentShader = 'varying float vGloss, vMetal;\n' + s.fragmentShader.replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\n specularStrength *= vGloss;').replace('#include <envmap_fragment>', 'specularStrength *= .3 + 1.5 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.);\n#include <envmap_fragment>');
  };
  if (gloss) mat.customProgramCacheKey = () => 'gloss'; if (leaf) mat.customProgramCacheKey = () => 'leaf';
  return mat;
}
// A small painted sky that shows up as reflections in paint, chrome and glass.
const ec = document.createElement('canvas'); ec.width = 256; ec.height = 128;
{ const c = ec.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 128); [[0, '#7fb4e0'], [.36, '#dcecf5'], [.485, '#ffffff'], [.5, '#5d5a55'], [.62, '#3a3936'], [1, '#22211f']].forEach(s => g.addColorStop(...s)); c.fillStyle = g; c.fillRect(0, 0, 256, 128); c.fillStyle = '#fff'; c.fillRect(50, 10, 60, 14); c.fillRect(170, 16, 40, 10); }
// Road wear for traffic, walls and street furniture: scratches, rain streaks, and dust that gathers near the ground.
const grime = { value: picture('grime.webp', { repeat: true, aniso: 1 }) };
function worn(mat, far) { // far = the cheaper version for walls and street clutter
  const f = mat.onBeforeCompile, key = mat.customProgramCacheKey(); mat.customProgramCacheKey = () => key + 'worn' + !!far; mat.onBeforeCompile = s => {
    f(s); s.uniforms.uGrime = grime; s.vertexShader = 'varying vec3 vObj, vObn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObj = position; vObn = normal;');
    s.fragmentShader = 'uniform sampler2D uGrime; varying vec3 vObj, vObn;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 a = abs(vObn); vec2 q = a.x > .6 ? vObj.zy : a.y > .6 ? vObj.xz : vObj.xy; vec3 g = texture2D(uGrime, q * ${far ? .6 : .37}).rgb, h = ${far ? 'g' : 'texture2D(uGrime, q * 1.9).rgb'}; float side = step(a.y, .6), low = side * smoothstep(1.3, .0, vObj.y);
        diffuseColor.rgb *= ${far ? '.84 + .32 * mix(h.r, g.g, .3)' : '.62 + .76 * mix(h.r, g.g, .4)'}; diffuseColor.rgb *= 1. - side * ${far ? '.26' : '.42'} * smoothstep(.58, .9, g.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .23, .15), clamp(low * (g.g * 1.3 - .3), 0., .45)); }`);
  }; return mat;
}
const env = new THREE.CanvasTexture(ec); env.mapping = THREE.EquirectangularReflectionMapping; env.colorSpace = THREE.SRGBColorSpace;
export const matSolid = worn(bendy(new THREE.MeshLambertMaterial({ vertexColors: true })), true);
// Paint, chrome, plastic, cloth and skin in one material: `gloss` and `metal` are stored per corner.
const shiny = () => !LIGHT ? bendy(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), true) : bendy(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: '#8a8a8a', envMap: env, combine: THREE.MixOperation, reflectivity: .42, side: THREE.DoubleSide }), true);
export const matBody = shiny(), matWorn = worn(shiny()); // your bike stays clean, everything else has been out in the rain
export const weather = o => { o.traverse(m => { if (m.material === matBody) m.material = matWorn; }); return o; };
export async function initEnv(renderer) { if (LIGHT) return; const i = new Image(); i.src = 'tx/env.jpg'; try { await i.decode(); } catch { return; } const t = new THREE.Texture(i); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; const g = new THREE.PMREMGenerator(renderer); const e = g.fromEquirectangular(t).texture; for (const m of [matBody, matWorn]) { m.envMap = e; m.envMapIntensity = 1; m.needsUpdate = true; } g.dispose(); t.dispose(); }
export const matGlow = bendy(new THREE.MeshBasicMaterial({ vertexColors: true }));

const col = new THREE.Color(), V = (x, y, z) => new THREE.Vector3(x, y, z), se = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
const crom = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function stations(S, per = 5) { // smooth curve through hand-placed cross sections
  const o = []; for (let i = 0; i < S.length - 1; i++) { const p = [S[Math.max(0, i - 1)], S[i], S[i + 1], S[Math.min(S.length - 1, i + 2)]]; for (let k = 0; k < per; k++) o.push(S[0].map((_, j) => crom(p[0][j], p[1][j], p[2][j], p[3][j], k / per))); } o.push(S[S.length - 1]); return o;
}
// Detail level: 1 for the bike you look at, lower for things seen from far away.
export const detail = { q: 1, at(q, f) { const o = this.q; this.q = q; try { return f(); } finally { this.q = o; } } };
const sg = (n, min = 5) => Math.max(min, Math.round(n * detail.q));
// Smooths flat-shaded triangles across gentle turns and keeps real edges sharp.
export function soften(g, sharp = .8) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, n = P.length / 3, map = new Map(); for (let i = 0; i < n; i++) { const k = Math.round(P[i * 3] * 2000) + ',' + Math.round(P[i * 3 + 1] * 2000) + ',' + Math.round(P[i * 3 + 2] * 2000); const L = map.get(k); L ? L.push(i) : map.set(k, [i]); }
  const O = N.slice(); for (const L of map.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] > sharp) { x += N[j * 3]; y += N[j * 3 + 1]; z += N[j * 3 + 2]; } const l = Math.hypot(x, y, z) || 1; O[i * 3] = x / l; O[i * 3 + 1] = y / l; O[i * 3 + 2] = z / l; } N.set(O); return g;
}
export class Build {
  constructor(round = 0) { this.p = []; this.n = []; this.c = []; this.s = []; this.e = []; this.round = round; this.g = 0; }
  gl(g) { this.g = g; return this; } // gloss for whatever is added next: 0 cloth and rubber, .5 plastic, 1 paint and chrome
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo; if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z);
    const P = g.attributes.position.array, N = g.attributes.normal.array; col.set(color); const hi = Math.max(col.r, col.g, col.b), lo = Math.min(col.r, col.g, col.b), mt = this.g >= .7 && hi - lo < .12 && lo > .2 && hi < .72 ? 1 : 0; /* shiny grey means bare metal */ for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); } for (let i = 0; i < P.length / 3; i++) { this.c.push(col.r, col.g, col.b); this.s.push(this.g); this.e.push(mt); } return this;
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) {
    const r = Math.min(this.round, w * .3, h * .3, d * .3); if (r < .008) return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, H = [w / 2, h / 2, d / 2], v = [0, 0, 0], n = V();
    for (let i = 0; i < P.count; i++) { [v[0], v[1], v[2]] = [P.getX(i), P.getY(i), P.getZ(i)]; n.set(...v.map(c => Math.abs(c) > .4 ? Math.sign(c) : 0)); n.normalize(); const q = v.map((c, j) => Math.sign(c) * (H[j] - r)); P.setXYZ(i, q[0] + n.x * r, q[1] + n.y * r, q[2] + n.z * r); N.setXYZ(i, n.x, n.y, n.z); }
    return this.add(g, color, x, y, z, rx, ry, rz);
  }
  cyl(r, h, color, x, y, z, rx, ry, rz, seg = 16, r2 = r) { return this.add(new THREE.CylinderGeometry(r2, r, h, sg(seg)), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.SphereGeometry(r, sg(14, 6), sg(10, 5)).scale(sx, sy, sz), color, x, y, z); }
  half(r, color, x, y, z, sx = 1, sy = 1, sz = 1, to = 1.75) { return this.add(new THREE.SphereGeometry(r, sg(18, 8), sg(9, 5), 0, 6.2832, 0, to).scale(sx, sy, sz), color, x, y, z); }
  ring(R, t, color, x, y, z, arc = 6.2832, from = 0, sx = 1) { return this.add(new THREE.TorusGeometry(R, t, sg(8), sg(Math.max(8, 26 * arc / 6.28 | 0), 7), arc).rotateZ(from).rotateY(Math.PI / 2).scale(sx, 1, 1), color, x, y, z); }
  bar(a, b, r, color, r2 = r, seg = 10) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r, d.length(), sg(seg, 4)); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); A.add(B).multiplyScalar(.5); return this.add(g, color, A.x, A.y, A.z);
  }
  limb(a, b, r, color, r2 = r) { this.bar(a, b, r, color, r2, 12); this.ball(r, color, ...a); return this.ball(r2, color, ...b); }
  tube(pts, r, color, seg = 18) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), sg(seg, 6), r, sg(7, 4)), color); }
  // Side silhouette [z, y] pushed out to a width; soft = curve through the points.
  side(pts, w, color, x = 0, bevel = .03, soft = false) {
    let q = pts.map(p => new THREE.Vector2(p[0], p[1])); if (soft) q = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), true, 'catmullrom', .5).getPoints(pts.length * sg(5, 2)).slice(0, -1).map(p => new THREE.Vector2(p.x, p.y));
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(q), { depth: Math.max(.004, w - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: detail.q < .8 ? 1 : 3, steps: 1 }); g.rotateY(-Math.PI / 2); return this.add(g, color, x + w / 2 - bevel, 0, 0);
  }
  // Loft along z. Station: [z, top, bottom, halfWidth]. up = true lofts along y with [y, back, front, halfWidth].
  // opt.a limits the section angle, which paints a stripe that hugs the body.
  loft(S, color, { n = 2.6, seg = 20, up = false, a = null, slope = 0, from = 0, to = 1, grow = 0, x = 0, per = 5 } = {}) {
    seg = sg(seg, 8); per = sg(per, 2); const R = stations(S, per), i0 = Math.round(from * (R.length - 1)), i1 = Math.round(to * (R.length - 1)), pos = [], idx = [], open = !!a, m = open ? 6 : seg, rows = [];
    for (let i = i0; i <= i1; i++) rows.push(R[i]); const L = m + 1;
    rows.forEach(([z, t, b, w], i) => { const cy = (t + b) / 2, h = Math.abs(t - b) / 2 + grow, W = w + grow, u = i / Math.max(1, rows.length - 1); for (let k = 0; k <= m; k++) { const g = open ? lerp(a[0], a[1], k / m) + slope * u : k / m * Math.PI * 2, X = W * se(Math.cos(g), n) + x, Y = cy + h * se(Math.sin(g), n); up ? pos.push(X, z, Y) : pos.push(X, Y, z); } });
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < m; k++) { const q = i * L + k; idx.push(q, q + L, q + 1, q + 1, q + L, q + L + 1); }
    if (!open) for (const e of [0, rows.length - 1]) { const [z, t, b] = rows[e], c = pos.length / 3; up ? pos.push(x, z, (t + b) / 2) : pos.push(x, (t + b) / 2, z); for (let k = 0; k < m; k++) e ? idx.push(c, e * L + k + 1, e * L + k) : idx.push(c, k, k + 1); }
    if (up) for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
    // winding: make faces point away from the middle
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    { const N = g.attributes.normal, P = g.attributes.position, k = Math.floor(rows.length / 2) * L + (open ? m / 2 | 0 : 0); const [, t, b] = rows[Math.floor(rows.length / 2)], cy = (t + b) / 2, dot = (P.getX(k) - x) * N.getX(k) + (up ? (P.getZ(k) - cy) * N.getZ(k) : (P.getY(k) - cy) * N.getY(k)); if (dot < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } }
    if (!open) { const N = g.attributes.normal; for (let i = 0; i < rows.length; i++) { const p = i * L, q = p + m, v = V(N.getX(p) + N.getX(q), N.getY(p) + N.getY(q), N.getZ(p) + N.getZ(q)).normalize(); N.setXYZ(p, v.x, v.y, v.z); N.setXYZ(q, v.x, v.y, v.z); } }
    return this.add(g, color);
  }
  stripe(S, color, a, o = {}) { this.loft(S, color, { ...o, a, grow: .006 }); return this.loft(S, color, { ...o, a: [Math.PI - a[0], Math.PI - a[1]], slope: -(o.slope || 0), grow: .006 }); }
  // Body panel like the plastics on a real bike: a thin shaped shell with sharp edges, on both sides.
  // Station along z: [z, top, bottom, x at top, x at the crease, x at bottom]. crease = how high the fold line sits.
  // u/v paint only part of the panel, which is how stripes follow its shape.
  skin(S, color, { crease = .5, fold = .022, per = 4, u = null, v = null, slope = 0, grow = 0, sides = [-1, 1], hard = true } = {}) {
    const R = stations(S, sg(per, 2)), n = R.length - 1, rows = R.map(([z, t, b, xt, xm, xb]) => { const m = lerp(b, t, crease); return [[xt - fold, t - fold * .5, z], [xt, t, z], [xm, m, z], [xb, b, z], [xb - fold, b + fold * .5, z]]; }), P = [], tri = (a, b, c) => { for (const q of [a, b, c]) P.push(...q); };
    for (const s of sides) { const M = p => [p[0] * s, p[1], p[2]], quad = (a, b, c, d) => { [a, b, c, d] = [a, b, c, d].map(M); s > 0 ? (tri(a, b, c), tri(a, c, d)) : (tri(a, c, b), tri(a, d, c)); };
      if (v) { // a painted stripe: sampled finely so slanted edges stay clean
        const mix = (a, b, t) => a.map((q, i) => lerp(q, b[i], t)), at = (f, h) => { const i = Math.min(n - 1, f | 0), t = f - i, C = q => mix(rows[i][q], rows[i + 1][q], t), p = h >= crease ? mix(C(2), C(1), (h - crease) / (1 - crease)) : mix(C(3), C(2), h / crease); return [p[0] + grow, p[1], p[2]]; };
        const m = sg(Math.max(8, 40 * (u[1] - u[0]) + Math.abs(slope) * 16)), c = h => clamp(h, 0, 1); for (let i = 0; i < m; i++) { const k = i / m, k2 = (i + 1) / m, f0 = lerp(u[0], u[1], k) * n, f1 = lerp(u[0], u[1], k2) * n, a0 = c(v[0] + slope * k), a1 = c(v[1] + slope * k), b0 = c(v[0] + slope * k2), b1 = c(v[1] + slope * k2), am = clamp(crease, a0, a1), bm = clamp(crease, b0, b1); if (a1 - a0 < .001 && b1 - b0 < .001) continue; quad(at(f0, a1), at(f0, am), at(f1, bm), at(f1, b1)); quad(at(f0, am), at(f0, a0), at(f1, b0), at(f1, bm)); } }
      else { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) quad(rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); for (const [i, f] of [[0, 1], [n, 0]]) { const q = rows[i]; f ? quad(q[0], q[4], q[3], q[1]) : quad(q[1], q[3], q[4], q[0]); f ? tri(M(q[1]), M(q[3]), M(q[2])) : tri(M(q[1]), M(q[2]), M(q[3])); } } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
    return this.add(soften(g), color);
  }
  // Free-form panel, both sides: rows of [x, y, z] points across the panel. Rows are joined with a smooth curve, columns keep their crease.
  patch(rows, color, { per = 3, mirror = true, sharp = .82 } = {}) {
    per = sg(per, 1); const cr = (a, b, c, d, t) => a.map((_, i) => .5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t)), R = [], n = rows.length - 1, P = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < per; k++) R.push(rows[i].map((_, j) => cr(rows[Math.max(0, i - 1)][j], rows[i][j], rows[i + 1][j], rows[Math.min(n, i + 2)][j], k / per))); R.push(rows[n]);
    for (const s of mirror ? [1, -1] : [1]) for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < R[0].length - 1; j++) { const q = [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j]].map(p => [p[0] * s, p[1], p[2]]); if (s < 0) q.reverse(); P.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return this.add(soften(g, sharp), color);
  }
  lathe(pts, color, x, y, z, seg = 40) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), sg(seg, 14)).rotateZ(Math.PI / 2), color, x, y, z); }
  geo() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('gloss', this.s, 1); f('metal', this.e, 1); g.computeBoundingSphere(); return g;
  }
  // Darkens toward the ground, a cheap stand-in for soft contact shading.
  ao(y1 = .9, k = .45) { for (let i = 0; i < this.p.length / 3; i++) { const s = lerp(1 - k, 1, clamp(this.p[i * 3 + 1] / y1, 0, 1)); for (let j = 0; j < 3; j++) this.c[i * 3 + j] *= s; } return this; }
  mesh(mat = matBody) { const m = new THREE.Mesh(this.geo(), mat); m.frustumCulled = false; return m; }
}
// Textured rectangles cut from one picture sheet.
export class Quads {
  constructor(sheet) { this.k = sheet; this.p = []; this.n = []; this.u = []; this.t = []; }
  // sub = [left, bottom, right, top] uses part of the cell. tint paints bare plaster (building sheet only).
  add(id, w, h, x, y, z, ry = 0, rx = 0, nrm = null, { sub = [0, 0, 1, 1], tint = '#ffffff' } = {}) {
    const { cols, rows, pad = .004 } = this.k, g = new THREE.PlaneGeometry(w, h).toNonIndexed(), uv = g.attributes.uv.array, cx = id % cols, cy = id / cols | 0;
    for (let i = 0; i < uv.length; i += 2) { uv[i] = lerp(sub[0], sub[2], uv[i]); uv[i + 1] = lerp(sub[1], sub[3], uv[i + 1]); uv[i] = (cx + pad * cols + uv[i] * (1 - 2 * pad * cols)) / cols; uv[i + 1] = 1 - (cy + 1 - pad * rows - uv[i + 1] * (1 - 2 * pad * rows)) / rows; }
    if (rx) g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); this.p.push(...g.attributes.position.array); if (nrm) for (let i = 0; i < 6; i++) this.n.push(...nrm); else this.n.push(...g.attributes.normal.array); this.u.push(...uv); if (this.k.tint) { col.set(tint); for (let i = 0; i < 6; i++) this.t.push(col.r, col.g, col.b); } return this;
  }
  mesh() { const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); if (this.k.tint) f('tint', this.t, 3); const m = new THREE.Mesh(g, this.k.mat); m.frustumCulled = false; return m; }
}
// Soft blob under every vehicle: far cheaper than real shadows on an old phone.
export function radial(stops) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 32); stops.forEach(s => g.addColorStop(...s)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const matShadow = bendy(new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.6)'], [.5, 'rgba(0,0,0,.34)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false })), shGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export function shadow(w, l) { const m = new THREE.Mesh(shGeo, matShadow); m.scale.set(w, 1, l); m.position.y = .03; m.renderOrder = 1; m.frustumCulled = false; return m; }

// Joins every mesh that shares a material into one, so a jeepney costs two draws instead of ten.
export function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), keep = []; root.traverse(o => { if (!o.isMesh) return; (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o); });
  const out = new THREE.Group(); for (const [mat, L] of by) { const A = {}; let order = 0; for (const o of L) { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); order = Math.max(order, o.renderOrder); for (const k in g.attributes) (A[k] ||= []).push(g.attributes[k]); }
    const g = new THREE.BufferGeometry(); for (const k in A) { const z = A[k][0].itemSize, arr = new Float32Array(A[k].reduce((n, a) => n + a.array.length, 0)); let i = 0; for (const a of A[k]) { arr.set(a.array, i); i += a.array.length; } g.setAttribute(k, new THREE.BufferAttribute(arr, z)); } const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; m.userData.flat = L.every(o => o.userData.flat) ? 1 : 0; out.add(m); }
  return out;
}
// Who throws and who catches a sun shadow. Painted glows and blobs stay out of it.
export const shade = (o, cast = true) => { o.traverse(m => { if (m.isMesh && !m.material.transparent && m.material !== matGlow) { m.castShadow = cast; m.receiveShadow = true; } }); return o; };
