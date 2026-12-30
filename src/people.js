// Riders and police. One textured body with bones each, so the same body can sit on any bike, turn its head or raise its arms.
import * as THREE from 'three';
import { bendy } from './kit.js';
import { picture, ready } from './tx.js';
import cops from './people/cops.js';
import kamote from './people/kamote.js';
const unpack = data => { const raw = Uint8Array.from(atob(data), c => c.charCodeAt(0)).buffer, hl = new DataView(raw).getUint32(0, true); return { raw, H: JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, hl))), base: 4 + hl }; };
// Each character has two bodies: <id>.js rides, <id>-stand.js stands. The standing one is sharper and only fetched for the shop and the arrest.
// The riding police and Boy Kamote are always here. Everyone else is fetched when needed.
const PACK = { cops: unpack(cops), kamote: unpack(kamote) }, busy = {};
const load = key => PACK[key] ? Promise.resolve() : busy[key] ||= import(`./people/${key}.js`).then(m => { PACK[key] = unpack(m.default); picture(`people-${key}.webp`); return ready(); }).catch(e => { delete busy[key]; console.warn('Missing character', key, e); });
export const loadChar = id => load(id), loadStand = id => load(id + '-stand');
export const hasChar = id => !!PACK[id];
const pick = (id, end = '') => PACK[id + end] ? id + end : (end && Object.keys(PACK).find(k => k.endsWith(end))) || 'kamote'; // someone is always there, even offline
const BONES = ['pelvis', 'spine', 'chest', 'neck', 'head', ...['L', 'R'].flatMap(s => ['uarm', 'farm', 'hand', 'thigh', 'shin', 'foot'].map(b => b + s))];
const V = a => new THREE.Vector3(...a), UP = new THREE.Vector3(), geos = {}, mats = {};
// White shirts take the colour in `shirt`, so rivals do not all look like you.
function skin(id, shirt = '#ffffff') {
  const key = id + shirt, near = /-stand$/.test(id); if (mats[key]) return mats[key]; // seen up close: a little shine on skin and hair
  const m = mats[key] = bendy(near ? new THREE.MeshPhongMaterial({ map: picture(`people-${id}.webp`), specular: '#1b1613', shininess: 20 }) : new THREE.MeshLambertMaterial({ map: picture(`people-${id}.webp`) })), f = m.onBeforeCompile, u = { value: new THREE.Color(shirt) }; m.customProgramCacheKey = () => 'people' + near;
  m.onBeforeCompile = s => { f(s); s.uniforms.uShirt = u; s.fragmentShader = 'uniform vec3 uShirt;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec3 q = diffuseColor.rgb; float hi = max(q.r, max(q.g, q.b)), lo = min(q.r, min(q.g, q.b)); diffuseColor.rgb *= mix(vec3(1.), uShirt, smoothstep(.3, .5, hi) * (1. - smoothstep(.12, .3, (hi - lo) / hi))); }'); }; return m;
}
function geo(key) {
  if (geos[key]) return geos[key]; const { raw, base, H } = PACK[key], g = new THREE.BufferGeometry(), get = (T, [o, n]) => new T(raw.slice(base + o, base + o + n * T.BYTES_PER_ELEMENT));
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(get(Int16Array, H.P), v => v / 8000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(get(Int8Array, H.N), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(get(Uint16Array, H.U), 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(get(Uint8Array, H.J), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(get(Uint8Array, H.W), 4, true)); g.setIndex(new THREE.BufferAttribute(get(Uint16Array, H.I), 1)); return geos[key] = g;
}
// pose: { bone: [joint position, direction] }. Bones left out keep the pose they were modelled in.
function body(id, pose = {}, shirt) {
  const H = PACK[id].H.bones, holds = {}, bones = BONES.map(k => { const b = new THREE.Bone(), h = holds[k] = new THREE.Bone(), [p, d] = pose[k] || [V(H[k][0]), V(H[k][1])]; h.position.copy(p); h.quaternion.setFromUnitVectors(V(H[k][1]), UP.copy(d).normalize()); h.add(b); return b; });
  const m = new THREE.SkinnedMesh(geo(id), skin(id, shirt)), root = new THREE.Group(); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m); for (const k of BONES) root.add(holds[k]);
  m.bind(new THREE.Skeleton(bones, BONES.map(k => new THREE.Matrix4().makeTranslation(...H[k][0].map(v => -v)))), new THREE.Matrix4());
  const at = k => bones[BONES.indexOf(k)]; return { root, m, at, holds, H };
}
// Two-bone reach: where the elbow or knee goes when the hand or foot has to be at `b`.
function reach(a, b, l1, l2, pole) { const d = b.clone().sub(a), L = Math.min(d.length(), (l1 + l2) * .999); d.normalize(); const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = V(pole); p.addScaledVector(d, -p.dot(d)).normalize(); return [a.clone().addScaledVector(d, x).addScaledVector(p, h), a.clone().addScaledVector(d, L)]; }
export function seated(R, cop, shirt, char) { // R = one entry of RIG in models.js
  const id = cop ? 'cops' : pick(char), H = PACK[id].H.bones, big = PACK[id].H.big || 1, P = {}, lean = R.lean || .1, sporty = ['sport', 'hyper'].includes(R.type), len = k => H[k][2]; let p = new THREE.Vector3(0, R.seat + .095 * big, R.hip + .02 + (big - 1) * .22);
  for (const [k, d] of [['pelvis', [0, 1, .12 - lean * .6]], ['spine', [0, 1, -lean]], ['chest', [0, 1, -.13 - lean]], ['neck', [0, 1, -.45 - lean * .3]], ['head', [0, 1, .05]]]) { const q = V(d).normalize(); P[k] = [p.clone(), q]; p = p.clone().addScaledVector(q, len(k)); }
  const on = (k, j) => { const q = new THREE.Quaternion().setFromUnitVectors(V(H[k][1]), P[k][1]); return V(H[j][0]).sub(V(H[k][0])).applyQuaternion(q).add(P[k][0]); }, [bz, by] = R.bar, [fx, fy, fz] = R.foot;
  for (const [s, g] of [['L', -1], ['R', 1]]) {
    const a = on('chest', 'uarm' + s), [e, w] = reach(a, new THREE.Vector3(g * (sporty ? .29 : .325), by + .045 * big, bz + .115 * big), len('uarm' + s), len('farm' + s), [g * .8, -1, .35]); P['uarm' + s] = [a, e.clone().sub(a)]; P['farm' + s] = [e, w.clone().sub(e)]; P['hand' + s] = [w, V([-g * .1, -.16, -1])];
    const h = on('pelvis', 'thigh' + s), [k, f] = reach(h, new THREE.Vector3(g * fx, fy + (cop ? .1 : .085) * big, fz + .045 * big), len('thigh' + s), len('shin' + s), [g * (big > 1 ? .9 : .35), .55, -1]); P['thigh' + s] = [h, k.clone().sub(h)]; P['shin' + s] = [k, f.clone().sub(k)]; P['foot' + s] = [f, V([g * .12, -.22, -1])];
  }
  const B = body(id, P, shirt); B.root.userData.head = B.at('head'); return B.root;
}
export function standing(cop, char) { // userData.arms swing from the shoulder; userData.fore bends the elbow
  const B = body(pick(cop ? 'cops' : char, '-stand')), H = B.H; for (const s of ['L', 'R']) { const link = (kid, dad) => { const h = B.holds[kid + s]; B.at(dad + s).add(h); h.position.copy(V(H[kid + s][0])).sub(V(H[dad + s][0])); }; link('farm', 'uarm'); link('hand', 'farm'); }
  B.root.userData = { head: B.at('head'), arms: [B.at('uarmL'), B.at('uarmR')], fore: [B.at('farmL'), B.at('farmR')], hands: [B.at('handL'), B.at('handR')] }; return B.root;
}
// A still copy for people who never move on their own: traffic, rivals, police. Cheaper for the phone.
export function frozen(root) {
  root.updateMatrixWorld(true); const out = new THREE.Group(), a = new THREE.Vector3(), n = new THREE.Vector3(); root.traverse(m => {
    if (!m.isMesh) return; if (!m.isSkinnedMesh) { const c = new THREE.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld), m.material); c.renderOrder = m.renderOrder; c.frustumCulled = false; out.add(c); return; }
    m.skeleton.update(); const g = new THREE.BufferGeometry(), P = m.geometry.attributes.position, N = m.geometry.attributes.normal, p = new Float32Array(P.count * 3), q = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { n.fromBufferAttribute(N, i).multiplyScalar(.01).add(a.fromBufferAttribute(P, i)); m.applyBoneTransform(i, a); m.applyBoneTransform(i, n); n.sub(a).normalize(); a.toArray(p, i * 3); n.toArray(q, i * 3); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); const U = m.geometry.attributes.uv, u = new Float32Array(U.count * 2); for (let i = 0; i < U.count; i++) { u[i * 2] = U.getX(i); u[i * 2 + 1] = U.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(m.geometry.index); const c = new THREE.Mesh(g, m.material); c.frustumCulled = false; c.castShadow = c.receiveShadow = true; out.add(c);
  }); return out;
}
