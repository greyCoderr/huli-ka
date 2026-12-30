// The live road: place changes, traffic rows, coins, gadgets.
import { THREE, Build, matBody, matWorn, matGlow, rng, shade, Quads, bake } from './kit.js';
import { LIGHT, HI, ready } from './tx.js';
import { VEHICLES, makeVehicle, makeObstacle, makeGadget, coinGeo, makePatrol } from './models.js';
import { nightWalls, plants, person, skyTexture, signs, signId } from './paint.js';
import { PIECE, VIEW, buildPiece, placeSeq, piecesOf, STOPS, NARROW } from './maps.js';
import { roadBend } from './roads.js';
import { LANES, MAPS, placeLen } from './data.js';
import { S } from './save.js';
export const SEE = 190;
const pick = (a, r) => a[r() * a.length | 0];
// ---- The live road ----------------------------------------------------------
export class Track {
  constructor(scene) {
    this.scene = scene; this.root = new THREE.Group(); scene.add(this.root);
    this.hemi = new THREE.HemisphereLight('#fff', '#8c8478', 1.5); this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.position.set(-17, 19, 6); scene.add(this.hemi, this.sun);
    { const s = this.sun, c = s.shadow.camera; s.castShadow = !LIGHT; s.target.position.set(0, 0, -20); scene.add(s.target); s.position.z -= 20; Object.assign(c, { left: -34, right: 26, top: 26, bottom: -30, near: 1, far: 75 }); s.shadow.mapSize.setScalar(HI > 1 ? 2048 : 1024); s.shadow.bias = -.0006; s.shadow.normalBias = .05; s.shadow.radius = 2.5; }
    scene.fog = new THREE.Fog('#fff', 60, SEE);
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(520, 205.66), new THREE.MeshBasicMaterial({ fog: false, depthWrite: false, toneMapped: false })); this.sky.position.set(0, 69.17, -230); this.sky.renderOrder = 9; /* drawn last, so hidden sky costs nothing */ scene.add(this.sky);
    this.kits = {}; this.coinMesh = new THREE.InstancedMesh(coinGeo(), matBody, 160); this.coinMesh.frustumCulled = false; scene.add(this.coinMesh);
    this.pools = {}; this.pieces = []; this.reset(1);
  }
  kit(i) { // scenery for a place is built once, then reused
    if (!this.kits[i]) { const M = MAPS[i]; this.kits[i] = { pieces: Object.fromEntries(piecesOf(M.id).map(k => [k, buildPiece(M, k)])), seq: placeSeq(M.id), sky: skyTexture(M) }; }
    return this.kits[i];
  }
  fresh() { const t = VIEW.tall; if (this.tall === t) return; if (this.tall !== undefined) for (const i in this.kits) if (MAPS[i].id === 'sipocot') { for (const k in this.kits[i].pieces) this.kits[i].pieces[k].traverse(m => m.geometry?.dispose()); delete this.kits[i]; } this.tall = t; } // phone turned round since the last ride
  landmark() { let b = null; for (const p of this.pieces) { const L = p.m.userData.look; if (!L) continue; const g = p.d - this.dist - L[1]; if (g > 14 && (!b || g < b[1])) b = [L[0] * (L[2] || 1), g]; } return b; } // side and distance of the next one
  warm(maps) { this.fresh(); maps.forEach(i => this.kit(i)); return ready(); } // builds the scenery and fetches its pictures before the ride
  place(i) {
    this.map = i; const D = MAPS[i], K = this.kit(i); this.sky.material.map = K.sky; this.sky.material.needsUpdate = true; this.scene.background = new THREE.Color(D.fog);
    this.scene.fog.color.set(D.fog); this.scene.fog.near = D.id === 'lubak' ? 45 : 70; this.hemi.intensity = D.amb; this.sun.intensity = D.dir; this.sun.color.set(D.sun); this.hemi.color.set(D.night ? '#a3a6e6' : D.low ? '#f3cfd0' : '#e2ecfa'); this.sun.position.set(...(D.low ? [-15, 12, -37] : [-17, 19, -14])); /* sunset sits ahead of you, daylight comes over the left shoulder */ this.hemi.groundColor.set(D.night ? '#7a5f78' : D.low ? '#a08478' : '#a39a8a'); nightWalls(D.night); if (matBody.envMap) matBody.envMapIntensity = matWorn.envMapIntensity = D.night ? .4 : 1.1; this.rough = D.lubak || 0; this.onPlace?.(i);
  }
  seg(d) { // which place a metre belongs to, and how far into it
    const P = this.o.places; if (P.length === 1) return { map: P[0], d }; const L = P.map(i => placeLen(MAPS[i].id)), T = L.reduce((a, b) => a + b); d = (Math.max(0, d) % T); let i = 0; while (d >= L[i]) d -= L[i++]; return { map: P[i], d };
  }
  bend(ahead = 0) { const g = this.seg(this.dist + ahead); return roadBend(MAPS[g.map].id, Math.max(0, g.d)); }
  stop() { const g = this.seg(this.dist), id = MAPS[g.map].id, S = STOPS[id]; if (!S) return MAPS[g.map].name; const n = placeSeq(id).length * PIECE, d = Math.max(0, g.d) % n; let r = S[0][1]; for (const [a, t] of S) if (d >= a - 20) r = t; return r; }
  narrow(d) { if (MAPS[this.seg(d).map].id !== 'sipocot' || d < 0) return false; const n = placeSeq('sipocot').length * PIECE, m = this.seg(d).d % n; return m >= NARROW[0] && m < NARROW[1]; }
  lanes(d) { return this.narrow(d) ? [1, 2] : [0, 3]; } // which lanes you may use at this metre
  reset(seed, o = {}) {
    this.see = S.gfx === 0 ? 125 : SEE; this.scene.fog.far = this.see; this.r = rng(seed); this.o = { gadgets: true, cops: true, start: 60, places: [0], ...o }; this.dist = 0; this.nextRow = this.o.start; this.nextGadget = this.o.every ? 95 : 150; this.nextLeft = 90; this.nextRed = 420; this.rows = 0; this.heat = 0;
    for (const e of this.ents || []) this.free(e); this.ents = []; this.coins = []; this.pieces.forEach(p => this.root.remove(p.m)); this.pieces = []; this.nextPiece = -1; this.fresh(); for (const i of this.o.places) this.kit(i); this.place(this.o.places[0]); this.move(0, 0);
  }
  get(key, make) { const P = this.pools[key] ||= []; const m = P.pop() || make(); m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(1); m.position.set(0, 0, 0); m.userData.key = key; this.root.add(m); return m; }
  free(e) { this.root.remove(e.m); (this.pools[e.m.userData.key] ||= []).push(e.m); }
  spawn(kind, lane, d, x = {}) {
    let m;
    if (VEHICLES[kind]) { const v = this.r() * 4 | 0; m = this.get(kind + v, () => makeVehicle(kind, rng(v * 31 + kind.length))); } else if (kind === 'patrol') m = this.get(kind, makePatrol); else { const v = kind === 'lubak' ? this.r() * 2 | 0 : x.sign; m = this.get(kind + (v ?? ''), () => makeObstacle(kind, v)); }
    const u = m.userData, e = { m, kind, lane, x: LANES[lane], y: 0, d, v: 0, hw: u.half[0], hl: u.half[1], top: u.top, low: u.low, over: u.over, ramp: u.ramp, car: !!VEHICLES[kind] || kind === 'patrol', ...x };
    if (e.v < 0 || e.face) m.rotation.y = Math.PI; if (!m.userData.lit) { m.userData.lit = 1; shade(m); } m.position.x = e.x; this.ents.push(e); return e;
  }
  line(lane, d0, d1, f = () => .7, step = 2.6, val = 2) { for (let d = d0; d <= d1; d += step) this.coins.push({ x: LANES[lane], y: f((d - d0) / Math.max(1, d1 - d0)), d, val }); }
  townRow(speed) { // two lanes: lane 1 comes toward you, lane 2 is yours. One of them is always open, or can be jumped.
    const r = this.r, d = this.nextRow, k = Math.min(1, d / 3500), gap = speed * (1.35 - k * .3), a = r() < .62 ? 2 : 1, b = 3 - a, roll = r(), kind = () => pick(['trike', 'trike', 'trike', 'jeep', 'jeep', 'car'], r), put = (l, z) => { const e = this.spawn(kind(), l, z, l === 1 ? { face: 1 } : {}); e.d += e.hl; return e.hl * 2; }; let len = 6; this.rows++;
    if (roll < .42) { len = put(a, d); this.line(b, d, d + Math.max(8, len)); }
    else if (roll < .6) { len = put(a, d); const z = d + len + speed * .95; len += speed * .95 + put(b, z); this.line(b, d, d + 6); this.line(a, z, z + 6); }
    else if (roll < .78) { this.spawn('barrier', a, d + 1.5); if (r() < .5 + k * .3) this.spawn('barrier', b, d + 1.5); this.line(b, d - 5, d + 7, t => .7 + Math.sin(t * Math.PI) * 1.5, 1.7); }
    else if (roll < .9) { const sg = pick(['HAPPY FIESTA', 'BAWAL TUMAWID'], r); for (const l of r() > .5 ? [1, 2] : [a]) this.spawn('tarp', l, d, { sign: sg }); this.line(b, d - 4, d + 5, () => .5); }
    else for (let i = 0; i < 3; i++) this.line(i % 2 ? a : b, d + i * 9, d + i * 9 + 6), len = 26;
    this.nextRow = d + len + gap;
  }
  row(speed) {
    if (this.narrow(this.nextRow)) return this.townRow(speed); if (this.narrow(this.nextRow + 55)) { this.nextRow += 30; return; } // clear road before the lanes merge
    const r = this.r, d = this.nextRow, k = Math.min(1, d / 3500), gap = speed * (1.25 - k * .35); let len = 6; this.rows++;
    const own = [1, 2, 3].sort(() => r() - .5), roll = r() * (d < 350 ? .8 : 1); // the first stretch stays gentle
    const veh = () => pick(this.rough === 1 ? ['truck', 'truck', 'bus', 'bus', 'car', 'jeep', 'trike'] : this.rough ? ['trike', 'trike', 'trike', 'jeep', 'car', 'bus', 'truck'] : ['jeep', 'jeep', 'taxi', 'car', 'trike', 'trike', 'bus', 'truck'], r);
    if (this.heat >= 3 && this.o.cops && roll < .2) { this.spawn('check', own[0], d); this.spawn('check', own[1], d); this.spawn('barrier', own[2], d); this.checkAt = d; len = 8; }
    else if (roll < .3) { const n = k > .25 && r() > .45 ? 2 : 1; for (let i = 0; i < n; i++) { const e = this.spawn(veh(), own[i], d); e.d += e.hl; len = Math.max(len, e.hl * 2); } this.line(own[2], d, d + Math.max(8, len)); }
    else if (roll < .48 || this.rough === 1 && roll < .68 && r() < .75) { const n = r() < .3 + k * .5 ? 3 : 2; for (let i = 0; i < n; i++) this.spawn(r() < this.rough ? 'lubak' : r() > .4 ? 'barrier' : 'hukay', own[i], d + 1.5); const l = n === 3 ? own[0] : own[2]; n === 3 ? this.line(l, d - 5, d + 7, t => .7 + Math.sin(t * Math.PI) * 1.5, 1.7) : this.line(l, d - 3, d + 9); }
    else if (roll < .62) { const sg = pick(['HAPPY FIESTA', 'BAWAL TUMAWID', 'DAAN SARADO'], r); for (const l of r() > .5 ? [1, 2, 3] : own.slice(0, 2)) this.spawn('tarp', l, d, { sign: sg }); this.line(own[0], d - 4, d + 5, () => .5); }
    else if (roll < .82) { // ramp up, ride the roofs
      const l = own[0], a = this.spawn('ramp', l, d + 8.8); let end = a.d + 8.8; const n = 1 + (r() * 2 | 0); for (let i = 0; i < n; i++) { const e = this.spawn('truck', l, end + 6.2); end = e.d + 5.3; }
      this.line(l, d + 8, end - 2, () => 2.85, 2.6); const e = this.spawn(veh(), own[1], d + 6); e.d += e.hl; if (r() < k) this.spawn('barrier', own[2], d + 22); len = end - d;
    } else { const a = this.spawn(veh(), own[0], d), b = this.spawn(veh(), own[1], d + 3); a.d += a.hl; b.d += b.hl; this.spawn(r() > .5 ? 'barrier' : 'tarp', own[2], d + 5); len = Math.max(a.hl, b.hl) * 2 + 3; }
    if (this.rough && r() < this.rough * .8) this.spawn('lubak', 1 + (r() * 3 | 0), d + len + gap * .5); this.nextRow = d + len + gap;
  }
  prop(key, d, make) { const m = this.get(key, () => { const g = shade(make()); g.userData.lit = 1; return g; }); this.ents.push({ m, kind: 'prop', x: 0, y: 0, d, v: 0, hw: 0, hl: 0, deco: true, far: true }); }
  raceProps(L) { // starting grid, finish arch, crowds behind barriers
    const frame = (word, c) => () => { const b = new Build(.04).gl(.7), q = new Quads(signs), v = new Quads(plants), G = new Build(), r = rng(word.length * 9); for (const k of [-1, 1]) { for (const a of [-.35, .35]) for (const z of [-.35, .35]) b.bar([k * 6.3 + a, 0, z], [k * 6.3 + a, 7.4, z], .05, '#c3c9cd', .05, 6); for (let i = 0; i < 9; i++) for (const z of [-.35, .35]) b.bar([k * 6.3 - .35, i * .82, z], [k * 6.3 + .35, i * .82 + .82, z], .03, '#c3c9cd', .03, 5); b.gl(.2).box(1.3, .5, 1.3, '#26282c', k * 6.3, .25, 0); b.gl(.7); }
      for (const y of [6.2, 7.5]) for (const z of [-.35, .35]) b.bar([-6.7, y, z], [6.7, y, z], .05, '#c3c9cd', .05, 6); for (let i = 0; i < 14; i++) for (const z of [-.35, .35]) b.bar([-6.6 + i * .94, i % 2 ? 6.2 : 7.5, z], [-5.66 + i * .94, i % 2 ? 7.5 : 6.2, z], .03, '#c3c9cd', .03, 5); q.add(signId(word), 9.6, 2.1, 0, 6.85, .5); b.gl(.2).box(9.8, 2.2, .1, c, 0, 6.85, .42); for (let i = 0; i < 6; i++) G.ball(.12, '#fff3c4', -4 + i * 1.6, 8.05, .4);
      for (let i = 0; i < 4; i++) q.add(signId('FINISH'), 0, 0, 0, 0, 0); if (word === 'FINISH') for (let i = 0; i < 22; i++) for (let j = 0; j < 3; j++) b.gl(.05).add(new THREE.PlaneGeometry(.49, .49).rotateX(-Math.PI / 2), (i + j) % 2 ? '#f4f3ee' : '#17181b', -5.15 + i * .49, .035, .5 - j * .49); else for (const [x, z] of [[1.3, 1.6], [-1.3, 1.6], [3.9, 1.6], [-3.9, 1.6]]) { b.gl(.05); for (const [w, d, ox, oz] of [[1.5, .1, 0, -1.2], [.1, 1, -.7, -.7], [.1, 1, .7, -.7]]) b.box(w, .012, d, '#f4f3ee', x + ox, .03, z + oz); }
      for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const z = 6 - i * 4.1; q.add(signId('CHEVRON'), 4, .95, k * 5.95, .55, z, -k * 1.571); b.gl(.3).box(.1, 1.05, 4.05, '#e9e7e0', k * 6.02, .55, z); for (let n = 0; n < 3; n++) person(v, r() * 8 | 0, k * (6.7 + r() * 1.3), z + (r() - .5) * 3.6, 1.72 + r() * .14, (r() - .5) * .8); }
      const g = new THREE.Group(); g.add(b.mesh(), q.mesh(), v.mesh(), G.mesh(matGlow)); return bake(g); };
    this.prop('gate_start', 15, frame('START', '#c8161a')); this.prop('gate_finish', L, frame('FINISH', '#17181b')); for (const [d, k] of [[L * .25, 1], [L * .5, -1], [L * .75, 1]]) this.prop('chev' + k, d, () => { const b = new Build(.03), q = new Quads(signs), x = k * 6.6; for (let i = 0; i < 3; i++) { q.add(signId('CHEVRON'), 2.6, .65, x, 1.6, -i * 5); b.gl(.4).bar([x, 0, -i * 5 - .03], [x, 1.9, -i * 5 - .03], .05, '#6e757a'); } const g = new THREE.Group(); g.add(b.mesh(), q.mesh()); return bake(g); });
  }
  crossing() { // red light with one jeep creeping across; it always blocks a single known lane when you arrive
    const d = this.nextRow, b = this.get('cross', () => { const b = new Build(), L = new Build(); for (let i = 0; i < 9; i++) b.box(.62, .02, 3, '#eceadf', -4.7 + i * 1.17, .02, 5); b.box(10.6, .02, .4, '#eceadf', 0, .02, 7.4); b.box(70, .03, 7, '#434446', 0, .0, -1.5); for (const k of [-1, 1]) { b.cyl(.09, 8.4, '#4c5357', k * 5.7, 4.2, -6, 0, 0, 0, 8); b.box(2.6, .1, .1, '#4c5357', k * 4.5, 8.3, -6); b.box(.6, 1.4, .3, '#1b1b1d', k * 3.6, 7.9, -6); L.ball(.24, '#ff2418', k * 3.6, 8.25, -5.86); } const g = new THREE.Group(); g.add(b.mesh(), L.mesh(matGlow)); return g; });
    this.ents.push({ m: b, kind: 'cross', x: 0, y: 0, d, v: 0, hw: 0, hl: 0, deco: true, red: true });
    const lane = 1 + (this.r() * 3 | 0), e = this.spawn(pick(['jeep', 'trike', 'taxi'], this.r), lane, d + 1); e.crossX = LANES[lane]; e.m.rotation.y = -Math.PI / 2;[e.hw, e.hl] = [e.hl * .62, e.hw];
    for (const l of [1, 2, 3]) if (l !== lane) { this.line(l, d - 6, d + 8); break; } this.nextRow = d + 34; this.nextRed = d + 420;
  }
  move(dd, dt, speed = 18) {
    this.dist += dd; const D = this.dist;
    const now = this.seg(D); if (now.map !== this.map) this.place(now.map);
    while (this.nextPiece * PIECE < D + this.see) { const i = this.nextPiece++, g = this.seg(i * PIECE), K = this.kit(g.map), n = K.seq.length, m = K.pieces[K.seq[((Math.round(g.d / PIECE) + (this.o.offset || 0)) % n + n) % n]].clone(); this.root.add(m); this.pieces.push({ m, d: i * PIECE }); }
    while (this.pieces.length && this.pieces[0].d < D - 34) this.root.remove(this.pieces.shift().m);
    this.clock = (this.clock || 0) + dt; for (const p of this.pieces) { const near = p.d - D < 66; if (near !== p.near) { p.near = near; for (const c of p.m.children) if (c.isMesh && c.material !== matGlow && !c.material.transparent) c.castShadow = near && !c.userData.flat; } p.m.position.z = -(p.d - D); for (const c of p.m.children) if (c.userData.spin) c.rotation.z = this.clock * c.userData.spin + p.d; }
    if (!this.o.empty) while (this.nextRow < D + SEE) this.nextRow > this.nextRed && !this.narrow(this.nextRow - 20) && !this.narrow(this.nextRow + 60) ? this.crossing() : this.row(speed);
    if (!this.o.empty) while (this.nextLeft < D + SEE) { // oncoming traffic, with better money for the brave
      const d = this.nextLeft; if (this.narrow(d + 20) || this.narrow(d + 60) || this.narrow(Math.max(0, d - 130))) { this.nextLeft += 30; continue; } if (this.r() > .3) this.spawn(pick(['jeep', 'car', 'taxi', 'trike', 'bus'], this.r), 0, d + 40, { v: -9 }); this.line(0, d, d + 12, () => .7, 3, 5); this.nextLeft += 46 + this.r() * 50;
    }
    if (this.o.gadgets && !this.o.empty) while (this.nextGadget < D + SEE) { const k = pick(this.o.kinds || ['helmet', 'helmet', 'magnet', 'magnet', 'kape', 'wangwang', 'viral', 'skyway'], this.r); this.gadget(k, 1 + (this.r() * 3 | 0), this.nextGadget); this.nextGadget += (this.o.every || 190) + this.r() * (this.o.every || 130); }
    for (let i = this.ents.length; i--;) {
      const e = this.ents[i]; e.d += e.v * dt;
      if (e.fling) { e.fling += dt; e.y += (7 - e.fling * 16) * dt; e.x += e.fx * dt; e.m.rotation.z += dt * 5; e.m.rotation.x += dt * 3; }
      if (e.crossX !== undefined && !e.fling) e.x = e.crossX + Math.max(-14, Math.min(14, (e.d - D) * .16));
      if (e.aside) e.x += (Math.sign(e.lane === 0 ? -1 : e.lane - 1.5) * 7.4 - e.x) * Math.min(1, dt * 4);
      if (e.kind === 'gadget') { e.m.rotation.y += dt * 2.5; e.m.position.y = e.y + Math.sin(D * .1) * .08; } else e.m.position.y = e.y;
      if (e.far) e.m.visible = e.d - D < this.see + 5; e.m.position.x = e.x; e.m.position.z = -(e.d - D); if (e.lane === 0 && !e.fling && this.narrow(e.d)) e.x += (LANES[1] - e.x) * Math.min(1, dt * 5);
      if (e.d < D - (e.keep || 20) || e.gone) { this.free(e); this.ents.splice(i, 1); }
    }
    this.coins = this.coins.filter(c => !c.got && c.d > D - 6); this.drawCoins();
  }
  gadget(k, lane, d, y = 1.05) { if (this.narrow(d)) lane = lane === 1 ? 1 : 2; for (const e of this.ents) if (e.car && e.lane === lane && Math.abs(e.d - d) < e.hl + 3) { d = e.d + e.hl + 5; } const m = this.get('g_' + k, () => makeGadget(k)); this.ents.push({ m, kind: 'gadget', what: k, x: LANES[lane], y, d, v: 0, hw: .5, hl: .5, deco: true }); }
  drawCoins() { const M = Track.M ||= new THREE.Matrix4(), R = Track.R ||= new THREE.Matrix4(); let n = 0; R.makeRotationY(this.dist * .16); for (const c of this.coins) { if (n >= 160) break; if (c.d > this.dist + 130) continue; const s = c.val > 2 ? 1.3 : 1; M.copy(R).scale({ x: s, y: s, z: s }).setPosition(c.x, c.y, -(c.d - this.dist)); this.coinMesh.setMatrixAt(n++, M); } this.coinMesh.count = n; this.coinMesh.instanceMatrix.needsUpdate = true; }
  clear(a, b) { for (const e of this.ents) if (!e.deco && e.d > this.dist + a && e.d < this.dist + b) e.gone = true; }
}
