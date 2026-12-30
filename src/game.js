import { THREE, bend, clamp, lerp, initEnv } from './kit.js';
import { Track } from './track.js';
import { makeBike, makeRider, makeRival, makeCop, blink } from './models.js';
import { Arrest } from './scenes.js';
import { Thrill } from './race.js';
import { Finish } from './finish.js';
import { LANES, RACE_LENGTH, RACE_ITEMS, VIOLATIONS, BIKES, MAPS, gadgetTime } from './data.js';
import { t, tr } from './i18n.js';
import { S, save, look, progress } from './save.js';
import { sfx, engine, siren, music, tickMusic } from './audio.js';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const free = o => o.traverse(m => m.geometry?.dispose()); // hand the memory back; shared shapes simply load again
const up = k => S.up[k] || 0;

export class Game {
  constructor(canvas, ui) {
    this.ui = ui; this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); initEnv(this.r); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12; this.r.shadowMap.enabled = S.gfx > 0; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.quality();
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(60, 1, .1, 420); this.lookAt = new THREE.Vector3(); this.track = new Track(this.scene); this.time = 0; this.mode = 'home'; this.slow = 0;
    this.cops = [makeCop(), makeCop(), makeCop()]; this.scene.add(...this.cops); this.deck = this.makeDeck(); this.scene.add(this.deck); this.p = {}; this.rivals = []; this.thrill = new Thrill(this);
    addEventListener('resize', () => this.size()); this.size(); this.rebuild(); this.home();
  }
  quality() { const d = devicePixelRatio || 1; this.q = S.gfx === 0 ? Math.min(d, 1) : Math.min(d, 2); this.r.setPixelRatio(this.q); }
  places() { return S.map === 'tour' ? MAPS.map((_, i) => i) : [Math.max(0, MAPS.findIndex(m => m.id === S.map))]; }
  size() { const w = innerWidth, h = innerHeight; this.r.setSize(w, h, false); this.camera.aspect = w / h; this.portrait = w < h; this.camera.fov = w < h ? 70 : 52; this.camera.updateProjectionMatrix(); }
  makeDeck() { const { g } = { g: new THREE.Group() }; const m = (w, h, l, c, x, y) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshLambertMaterial({ color: c })); b.position.set(x, y, 0); g.add(b); }; m(11, .4, 1, '#6d6e72', 0, -.22); m(.3, .9, 1, '#c9c6bb', -5.4, .3); m(.3, .9, 1, '#c9c6bb', 5.4, .3); m(.12, .02, 1, '#f2b91d', -2.6, .01); m(.12, .02, 1, '#e9e7dc', 0, .01); m(.12, .02, 1, '#e9e7dc', 2.6, .01); g.visible = false; return g; }
  rebuild() { // after any garage change
    if (this.bike) { this.scene.remove(this.bike); free(this.bike); } this.bike = makeBike(S.bike, look()); this.rider = makeRider(S.bike, false, undefined, S.char); this.tilt = new THREE.Group(); this.tilt.add(this.rider); this.bike.userData.body.add(this.tilt); this.scene.add(this.bike);
  }
  home() { this.endScene(); this.thrill.stop(); this.mode = 'home'; this.track.onPlace = null; const pl = this.places(); this.track.reset(7, { empty: true, gadgets: false, places: [pl[pl.length - 1]], offset: { sipocot: 29, lubak: 1, ilocos: 14 }[MAPS[pl[pl.length - 1]].id] ?? 1 }); this.track.move(0, 0); this.clearRivals(); this.cops.forEach((c, i) => { c.visible = i < 1; }); this.deck.visible = false; this.rider.userData.wearHelmet(false); this.rider.visible = true; this.bike.visible = true; this.tilt.rotation.x = 0; this.tilt.position.set(0, 0, 0); music(true); engine(0); siren(0); }
  endScene() { if (this.arrest) { this.arrest.dispose(); this.arrest = null; } }
  clearRivals() { for (const v of this.rivals) { this.scene.remove(v.m, v.tag); free(v.m); v.tag.material.map.dispose(); v.tag.material.dispose(); } this.rivals = []; this.town = false; }
  resetPlayer() {
    const B = BIKES.find(b => b.id === S.bike); this.stat = { top: 1 + up('makina') * .035 + B.speed, side: 13 + up('gulong') * 1.6 + B.grip * 20, jump: 8.3 + up('shock') * .32, back: 5 - up('preno') * .55 };
    this.p = { lane: 2, from: 2, x: LANES[2], y: 0, vy: 0, duck: 0, safe: 0, hurt: 0, slowT: 0, lean: 0, air: false }; this.g = {}; this.speed = 14; this.score = 0; this.money = 0; this.heat = 0; this.viol = {}; this.near = 1; this.nearT = 3.2; this.counterT = 0; this.sky = null; this.patT = 8; this.revives = 0; this.onRoof = null;
    this.endScene(); this.deck.visible = false; this.rider.visible = this.bike.visible = true; this.rider.userData.wearHelmet(false); this.lookAt.set(1, 1, -8); this.camera.position.set(2.5, 1.6, 5);
  }
  startRun() { Arrest.warm(); this.thrill.stop(); const pl = this.places(); this.track.onPlace = null; this.track.reset(Math.random() * 1e9 | 0, { places: pl }); if (pl.length > 1) this.track.onPlace = i => this.ui.toast(t('arrive', MAPS[i].name), 'good'); this.clearRivals(); this.resetPlayer(); this.mode = 'run'; this.viol.tsinelas = 1; const L = look(); if (L.pipe === 2) this.viol.pipe = 1; if (L.mirror === 0) this.viol.salamin = 1; sfx('whistle'); music(true); this.ui.hud(this); }
  // rivals: [{id,name,bike,look,char,ai,skill}]
  startRace(seed, rivals, net, pot = 0) {
    this.track.onPlace = null; this.track.reset(seed, { cops: false, kinds: ['helmet', 'kape', 'saging', 'tsinelas', 'saging', 'tsinelas', 'tsinelas'], every: 62, start: 70, places: [seed % MAPS.length] }); this.track.raceProps(RACE_LENGTH); this.clearRivals(); this.resetPlayer(); this.mode = 'race'; this.net = net; this.count = 3.6; this.raceT = 0; this.placed = 0; this.finish = new Finish(this, net); this.cops.forEach(c => c.visible = false); this.thrill.start(pot);
    this.rivals = rivals.map((v, i) => { const m = makeRival(v); const lane = [1, 3, 0][i % 3], tag = nameTag(v.name); this.scene.add(m, tag); return { ...v, m, tag, lane, x: LANES[lane], d: 0, v: v.ai ? 13 : 0, y: 0, vy: 0, seen: 0, stumble: 0, boost: 0, nextBoost: 5 + i * 2.5 + Math.random() * 4 }; });
    this.ui.hud(this);
  }
  // ---- input ----
  dir(k) {
    if (this.paused || !['run', 'race'].includes(this.mode)) return; const p = this.p;
    if (this.mode === 'race' && k === 'up' && (this.count > .6 || this.raceT < .75 && !this.thrill.launch)) return this.thrill.tap(); if (this.count > .5) return;
    if (k === 'left' || k === 'right') {
      const n = clamp(p.lane + (k === 'left' ? -1 : 1), ...this.track.lanes(this.track.dist + 4)); if (n === p.lane) return; sfx('swipe');
      if (this.mode === 'run' && !this.sky && p.y < 1.5) for (const e of this.track.ents) if (e.car && !e.fling && e.lane === p.lane && Math.abs(e.x - p.x) < 1.2) { const gap = e.d - e.hl - this.track.dist; if (gap > .5 && gap < this.speed * .5 + (e.v ? 6 : 0)) { this.violate('singit', .22); this.score += 25 * this.mult(); sfx('horn'); break; } }
      if (this.mode === 'race' && p.y < 1.5) for (const e of this.track.ents) if (e.car && !e.fling && e.lane === p.lane && Math.abs(e.x - p.x) < 1.2) { const gap = e.d - e.hl - this.track.dist; if (gap > .5 && gap < this.speed * .55 + (e.v ? 6 : 0)) { this.thrill.shave(); break; } }
      p.from = p.lane; p.lane = n;
    } else if (k === 'up') { if (!p.air) { p.vy = this.stat.jump; p.air = true; p.duck = 0; sfx('jump'); this.mission('jump', 1); } }
    else if (k === 'down') { if (p.air) p.vy = -17; p.duck = .72; sfx('duck'); this.mission('duck', 1); }
  }
  useHelmet() { if (this.mode === 'run' && !this.g.helmet && S.helmets > 0) { S.helmets--; save(); this.gadget('helmet'); } }
  mission(k, n) { if (this.mode === 'home') return; const h = progress(k, n); if (h) this.ui.toast(t('mHit', tr(h)), 'good'); }
  mult() { return S.level * (1 + .25 * Math.floor(this.heat)) * (this.g.viral ? 2 : 1); }
  violate(k, heat) { this.viol[k] = (this.viol[k] || 0) + 1; const was = Math.floor(this.heat); this.heat = Math.min(5, this.heat + heat); this.ui.violation(VIOLATIONS[k]); if (Math.floor(this.heat) > was) { sfx('whistle'); this.nearT = Math.max(this.nearT, 1.6); this.ui.heatUp(Math.floor(this.heat)); } if (k === 'singit' || k === 'red') this.mission(k, 1); }
  gadget(k) {
    this.g[k] = gadgetTime(k, S.gad[k]); this.g['_' + k] = this.g[k]; sfx('gadget'); this.mission('gadget', 1); this.ui.gadget(k);
    if (k === 'helmet') { this.rider.userData.wearHelmet(true); this.helmetWorn = 1; } if (k === 'wangwang' && this.mode === 'run') this.viol.wangwang = (this.viol.wangwang || 0) + 1;
    if (k === 'skyway') { const len = this.g.skyway * Math.max(20, this.speed) * 1.15; this.sky = { a: this.track.dist, b: this.track.dist + len }; let l = this.p.lane; for (let d = this.track.dist + 34; d < this.sky.b - 8; d += 24) { l = clamp(l + (Math.random() < .5 ? -1 : 1), ...this.track.lanes(d)); this.track.line(l, d, d + 17, () => 6.8, 2.6); } }
  }
  crash(e, kind) {
    const p = this.p; if (p.safe > 0) return;
    if (this.g.kape || this.g.helmet && kind !== 'bump') { this.toss(e); if (!this.g.kape) { this.g.helmet = 0; this.rider.userData.wearHelmet(false); p.safe = 1.1; sfx('crash'); this.shake = .5; this.ui.toast(t('helmetSaved'), 'good'); } return; }
    if (this.mode === 'race') { this.thrill.boostT = 0; sfx(kind === 'bump' ? 'bump' : 'crash'); this.shake = .4; if (kind === 'hit') { this.speed = 3; p.safe = 1.8; this.toss(e); this.ui.toast(t('fell')); } else { this.speed *= .55; p.safe = .7; } return; }
    if (kind === 'bump' && !(p.hurt > 0)) { p.hurt = this.stat.back; this.nearT = p.hurt; p.safe = .5; this.speed *= .8; this.shake = .35; sfx('bump'); this.buzz(40); this.violate('bangga', .5); return; }
    this.caught(e);
  }
  buzz(p) { if (S.sound) try { navigator.vibrate?.(p); } catch { /* not supported */ } }
  toss(e) { if (!e.fling) { e.fling = .01; e.fx = (e.x > this.p.x ? 1 : -1) * 9 || 9; e.y += .3; sfx('bump'); } }
  caught(e) {
    const st = Math.floor(this.heat); if (!this.helmetWorn) this.viol.nohelmet = 1; const lines = Object.entries(this.viol).map(([k, n]) => ({ text: tr(VIOLATIONS[k][0]), n, sum: VIOLATIONS[k][1] * n })), multa = lines.reduce((a, l) => a + l.sum, 0), impound = st >= 3 || Math.random() < .28;
    this.result = { lines, multa, impound, score: Math.floor(this.score), dist: Math.floor(this.track.dist), money: this.money, place: MAPS[this.track.map].name, bawas: Math.ceil(this.money * (impound ? .2 : .1)), newBest: this.score > S.best };
    this.mode = 'caught'; this.buzz([80, 60, 160]); engine(0); music(false); this.ui.hideHud(); this.arrest = new Arrest(this, impound, e);
  }
  bank() { const R = this.result; if (!R || R.banked) return; R.banked = 1; S.coins += R.money - R.bawas; S.best = Math.max(S.best, R.score); S.bestDist = Math.max(S.bestDist, R.dist); S.bestMulta = Math.max(S.bestMulta, R.multa); save(); }
  revive() { S.pleas--; save(); this.endScene(); this.bike.rotation.set(0, 0, 0); this.track.clear(-20, 55); const p = this.p; p.y = 0; p.vy = 0; p.air = false; p.lane = p.lane || 1; p.x = LANES[p.lane]; p.safe = 2.5; p.hurt = 0; this.heat = 1; this.near = 0; this.nearT = 0; this.speed = 16; this.revives++; this.mode = 'run'; music(true); this.ui.hud(this); }

  // ---- frame ----
  frame(dt) {
    if (this.mode === 'race' && !this.paused) dt *= this.thrill.slow; this.time += dt; tickMusic(); if (this.mode !== 'home' && this.camera.view?.enabled) this.camera.clearViewOffset();
    if (!this.paused) { if (this.mode === 'run' || this.mode === 'race') this.play(dt); else if (this.mode === 'caught') { this.track.move(0, dt); this.arrest.update(dt); } else if (this.mode === 'home') this.idle(dt); else if (this.mode === 'coast') this.coast(dt); }
    this.camera.lookAt(this.lookAt); this.r.render(this.scene, this.camera);
  }
  idle(dt) {
    const t = this.time, b = this.bike; b.position.set(2.5, 0, 0); b.rotation.set(0, 2.55, 0); this.tilt.rotation.x = Math.sin(t * 1.6) * .012; this.rider.userData.head.rotation.y = Math.sin(t * .7) * .5; bend.value.set(0, .0011);
    const c = this.cops[0]; c.position.set(4.4, 0, -9.5); c.rotation.set(0, Math.PI + .25, 0); blink(c, t * .4);
    const h = innerHeight, w = innerWidth, f = this.ui.free?.() || { a: h * .25, b: h * .6 }, P = this.portrait, cam = this.camera;
    if (P) { this.lookAt.set(2.42, .86, 0); const H = Math.max(110, f.b - f.a), T = Math.tan(cam.fov * Math.PI / 360) * 2, far = clamp(1.85 / (T * H / h), 3.2, 8.5), a = Math.sin(t * .25) * .03; cam.position.set(2.42 - Math.sin(.25 + a) * far, .86 + far * .13, Math.cos(.25 + a) * far); cam.setViewOffset(w, h, -w * .06, h / 2 - (f.a + f.b) / 2, w, h); } else { cam.clearViewOffset(); cam.position.set(.3, 1.4, 4.4); this.lookAt.set(.75, 1, 0); }
  }
  coast(dt) { this.raceT += dt; this.speed = Math.max(6, this.speed * (1 - dt)); this.track.move(this.speed * dt, dt); this.spin(this.speed * dt); this.rivalStep(dt); this.finish?.step(dt); this.chaseCam(dt); }
  ramp(e) { const l = e.d - this.track.dist; return l > 7 ? 0 : l > 2 ? 2.15 * (7 - l) / 5 : 2.15; }
  play(dt) {
    const p = this.p, T = this.track, race = this.mode === 'race';
    if (race && this.count > 0) { const c = Math.ceil(this.count - .6); this.count -= dt; const n = Math.ceil(this.count - .6); if (n !== c && n >= 0) { sfx(n ? 'beep' : 'go'); this.ui.count(n); } if (this.count > .6) { T.move(0, dt); this.pose(dt, 0); this.rivalStep(0); this.chaseCam(dt); this.ui.tick(this); return; } }
    if (race) this.raceT += dt;
    // speed
    const D = T.dist, goal = (race ? Math.min(31, 21 + this.raceT * .32) : Math.min(34, 17 + D * .0052)) * this.stat.top * (race ? this.thrill.mul : 1) * (this.g.kape ? (this.thrill.boostT > 0 && race ? 1.2 : 1.55) : 1) * (this.sky ? 1.12 : 1); this.speed += (goal - this.speed) * Math.min(1, dt * (race && this.thrill.boostT > 0 ? 5 : this.speed < 12 ? 1.4 : 2.2)); const dd = this.speed * dt;
    for (const k of Object.keys(this.g)) if (k[0] !== '_' && this.g[k] > 0) { this.g[k] -= dt; if (this.g[k] <= 0) { this.g[k] = 0; if (k === 'helmet') this.rider.userData.wearHelmet(false); if (k === 'kape') p.safe = 1; } }
    p.safe = Math.max(0, p.safe - dt); p.hurt = Math.max(0, p.hurt - dt); p.duck = Math.max(0, p.duck - dt); T.heat = this.heat; T.move(dd, dt, this.speed);
    // sideways
    { const [lo, hi] = T.lanes(T.dist + this.speed * 1.3), was = this.town; this.town = lo > 0; if (this.town && !was) this.ui.toast(t('two')); if (was && !this.town) this.ui.toast(t('four')); if (p.lane < lo || p.lane > hi) { p.lane = p.from = clamp(p.lane, lo, hi); p.safe = Math.max(p.safe, .9); } }
    const tx = LANES[p.lane], ox = p.x; p.x += clamp(tx - p.x, -this.stat.side * dt, this.stat.side * dt); p.lean = lerp(p.lean, clamp((ox - p.x) / dt * .045, -.6, .6), Math.min(1, dt * 14));
    // up and down
    let floor = 0, roof = null; const box = [];
    if (this.sky) { const s = this.sky, rise = clamp((T.dist - s.a) / 26, 0, 1), fall = clamp((s.b - T.dist) / 22, 0, 1); floor = 5.9 * Math.min(rise, fall) ** 1.2; this.deck.visible = true; const a = s.a + 24, b = s.b - 20; this.deck.scale.z = Math.max(1, b - a); this.deck.position.set(0, 5.85, T.dist - (a + b) / 2); if (T.dist > s.b - 30) T.clear(-5, 62); if (T.dist > s.b) { this.sky = null; this.g.skyway = 0; this.deck.visible = false; p.safe = 1.2; } if (p.y < floor) { p.y = floor; p.vy = 0; p.air = false; } }
    else for (const e of T.ents) {
      if (e.deco || e.fling) continue; const inZ = Math.abs(e.d - T.dist) < e.hl + .75, inX = Math.abs(e.x - p.x) < e.hw + .24;
      if (inZ && inX) { const h = e.ramp ? this.ramp(e) : e.top; if (!e.low && !e.over && p.y >= h - (e.ramp ? .75 : .55)) { if (h > floor) { floor = h; roof = e; } } else box.push(e); }
      if (!inX) e.beside = inZ; else if (!inZ) e.beside = false;
    }
    p.vy -= 23 * dt; p.y += p.vy * dt; if (p.y <= floor) { if (p.air && p.vy < -6 && !calm) this.dip = .12; p.y = floor; p.vy = 0; p.air = false; } else if (p.y > floor + .08) p.air = true;
    if (roof && !p.air && roof.kind !== 'car' && this.onRoof === null) { this.onRoof = roof; if (!race) this.violate('bubong', .3); this.mission('bubong', 1); } if (floor === 0) this.onRoof = null;
    for (const e of box) {
      if (e.low) { if (p.y > .42) continue; this.crash(e, 'bump'); if (!e.fling) this.toss(e); break; }
      if (e.over) { if (p.duck > 0 && p.y < .3) continue; this.crash(e, 'bump'); if (!e.fling) this.toss(e); break; }
      if (e.beside && Math.abs(tx - p.x) > .05) { const to = p.from; p.from = p.lane; p.lane = to; e.beside = true; this.crash(e, 'bump'); } else if (!(p.safe > 0 && e.beside)) this.crash(e, 'hit');
      if (this.mode === 'caught') return; break;
    }
    if (this.mode === 'caught') return;
    // things on the road
    for (const e of T.ents) {
      if (e.kind === 'gadget' && Math.abs(e.d - T.dist) < 1.2 && Math.abs(e.x - p.x) < 1.1 && Math.abs(p.y + .8 - e.y) < 1.6) { e.gone = true; RACE_ITEMS[e.what] ? this.thrill.take(e.what) : this.gadget(e.what); }
      if (e.red && !e.passed && e.d < T.dist) { e.passed = 1; if (!race && !this.sky) this.violate('red', .55); } if (this.g.wangwang && e.car && !e.aside && e.d - T.dist < 60 && e.d > T.dist && !e.crossX) e.aside = 1;
    }
    if (T.checkAt && T.checkAt < T.dist) { T.checkAt = 0; if (!race && !this.sky) this.violate('check', .7); }
    let got = 0; const mag = this.g.magnet > 0; for (const c of T.coins) { const z = c.d - T.dist; if (mag && z < 16 && z > -2) { c.x += (p.x - c.x) * Math.min(1, dt * 11); c.y += (p.y + .7 - c.y) * Math.min(1, dt * 11); if (z > 1) c.d -= dt * 14; } if (Math.abs(z) < 1.1 && Math.abs(c.x - p.x) < 1 && Math.abs(c.y - p.y - .7) < 1.15) { c.got = 1; got += c.val; } }
    if (got) { this.money += got; sfx('coin'); this.mission('coins', got); }
    if (race) { if (T.dist >= RACE_LENGTH) { const at = this.raceT - (T.dist - RACE_LENGTH) / Math.max(8, this.speed); this.mission('race', 1); this.finish.cross(S.id, at); this.net?.send('end', { t: +at.toFixed(3) }); this.thrill.stop(); this.mode = 'coast'; T.o.empty = true; engine(0); this.ui.judging(); this.finish.step(0); return; } }
    else {
      const wrong = p.lane === 0 && Math.abs(p.x - LANES[0]) < .6 && !this.sky; this.score += dd * this.mult() * (wrong ? 2 : 1);
      if (wrong) { this.counterT += dt; this.heat = Math.min(5, this.heat + dt * .11); this.mission('counter', dt); if (this.counterT > 1.4 && !this.counted) { this.counted = 1; this.violate('counter', .3); } } else { this.counterT = 0; this.counted = 0; }
      this.wrong = wrong; this.heat = Math.max(0, this.heat - dt * .018); this.mission('dist', T.dist); this.police(dt);
    }
    if (race) { this.rivalStep(dt); this.thrill.step(dt); this.finish.step(dt); } this.spin(dd); this.pose(dt, dd); this.chaseCam(dt); engine(.035 + (look().pipe === 2 ? .035 : look().pipe ? .012 : 0), 60 + this.speed * 5 + (p.air ? 40 : 0)); this.ui.tick(this);
  }
  pose(dt) {
    const p = this.p, b = this.bike; b.position.set(p.x, p.y, 0); const wheelie = (this.g.kape ? .2 : this.thrill.boostT > 0 && this.mode === 'race' ? .13 : 0) + (p.air ? clamp(p.vy * .03, -.18, .25) : 0); b.rotation.set(lerp(b.rotation.x, wheelie, .2), -p.lean * -.45, p.lean + (this.mode === 'race' && this.thrill.spinT > 0 ? Math.sin(this.thrill.spinT * 15) * .3 : 0)); b.userData.body.position.y = b.userData.dy + Math.sin(this.time * 31) * .005 + (p.air ? 0 : this.track.rough * (Math.sin(this.time * 23) * Math.sin(this.time * 7.3)) * .03) - (this.dip = Math.max(0, (this.dip || 0) - dt * .6));
    const d = p.duck > 0 ? 1 : 0, q = this.tilt.userData.q = lerp(this.tilt.userData.q || 0, d, Math.min(1, dt * 16)); this.tilt.rotation.x = -.95 * q; this.tilt.position.set(0, .1 * q, .78 * q);
    b.visible = !(p.safe > 0 && !this.g.kape && Math.sin(this.time * 34) > .3);
  }
  spin(dd) { for (const w of this.bike.userData.wheels) w.rotation.x -= dd / w.userData.r; }
  police(dt) {
    const stars = Math.floor(this.heat), p = this.p; this.nearT = Math.max(0, this.nearT - dt); const want = this.nearT > 0 ? 1 : stars >= 4 ? .32 : 0; this.near += (want - this.near) * Math.min(1, dt * (want > this.near ? 3.5 : 1.1));
    const n = stars >= 3 ? 3 : stars >= 1 ? 2 : 1; this.cops.forEach((c, i) => { c.visible = i < n && this.near > .03 && !this.sky; if (!c.visible) return; const ox = [-1.15, 1.2, .1][i], tx = clamp(p.x + ox, this.town ? -2.3 : -4.6, this.town ? 2.3 : 4.6); c.position.x = lerp(c.position.x, tx, Math.min(1, dt * (5 - i))); c.position.y = Math.min(p.y, .01); c.position.z = lerp(10, 1.35 + i * .5, this.near); c.rotation.set(0, 0, clamp((c.position.x - tx) * .25, -.4, .4)); blink(c, this.time + i * .3); for (const w of c.userData.wheels) w.rotation.x -= this.speed * dt * 3; });
    siren(this.near * .035 + stars * .003);
    // Five-star behaviour: the police mobile overtakes on the wrong side and cuts in ahead.
    if (stars >= 4 && !this.sky && !this.pat) { this.patT -= dt; if (this.patT < 0) { this.patT = 11; const e = this.track.spawn('patrol', this.town ? 1 : 0, this.track.dist - 8, { v: this.speed + 26, deco: true }); this.pat = { e, t: 0 }; this.ui.toast(t('block'), 'bad'); } }
    if (this.pat) { const { e } = this.pat, T = this.track; blink(e.m, this.time); if (e.gone || !T.ents.includes(e)) this.pat = null; else if (e.v > 0) { const gap = e.d - T.dist; if (gap > 62) { e.v = this.speed + 1; const L = p.lane || 1, free = !T.ents.some(o => o !== e && !o.red && o.kind !== 'gadget' && o.lane === L && Math.abs(o.d - e.d) < o.hl + 9); if (free || (this.pat.t += dt) > 4) { if (free) { e.lane = L; e.v = 0; e.deco = false; e.cut = 1; } else e.v = 60; } } } if (this.pat && e.cut) e.x += (LANES[e.lane] - e.x) * Math.min(1, dt * 7); }
  }
  chaseCam(dt) {
    const p = this.p, P = this.portrait, h = p.y * .72; const k = Math.min(1, dt * 7), c = this.camera.position; c.x = lerp(c.x, p.x * (.72 + (P ? .28 * Math.min(1, Math.abs(this.glance || 0) / 1.5) : 0)), k); c.y = lerp(c.y, (P ? 4 : 3.0) + h, k); c.z = lerp(c.z, P ? 6.2 : 5.0, k);
    if (this.shake > 0 && !calm) { this.shake -= dt; c.x += (Math.random() - .5) * this.shake * .5; c.y += (Math.random() - .5) * this.shake * .5; }
    { let L = p.x * .62; if (P && this.glance) { const D = c.z + 6, b = (p.x - c.x) / c.z, m = Math.tan(this.camera.fov * Math.PI / 360) * this.camera.aspect * .6; L = c.x + D * clamp((L + this.glance - c.x) / D, b - m, b + m); } this.lookAt.x = lerp(this.lookAt.x, L, k); } // never lets your own bike leave the frame this.lookAt.y = lerp(this.lookAt.y, (P ? 1.15 : 1.3) + h, k); this.lookAt.z = lerp(this.lookAt.z, -6, k);
    { let w = 0; if (P && !calm && !this.sky) { const L = this.track.landmark(); if (L) w = L[0] * clamp((92 - L[1]) / 26, 0, 1) * clamp((L[1] - 14) / 16, 0, 1) * 1.75; } this.glance = lerp(this.glance || 0, w, Math.min(1, dt * 2.2)); }
    const fov = (P ? 70 : 52) + (this.g.kape ? 9 : this.mode === 'race' && this.thrill.boostT > 0 ? 11 : 0) + this.speed * .12; if (Math.abs(this.camera.fov - fov) > .1) { this.camera.fov = lerp(this.camera.fov, fov, k * .6); this.camera.updateProjectionMatrix(); }
    bend.value.x = lerp(bend.value.x, this.track.bend(), Math.min(1, dt * 2.5)); bend.value.y = .0010;
  }
  // ---- race rivals: people send positions, AI drives itself ----
  netPos(id, m) { const v = this.rivals.find(r => r.id === id); if (!v || v.gone && !m.end || id.startsWith('ai')) return; v.seen = this.time; v.nd = m.d; v.v = m.v; v.lane = m.l; v.ny = m.y; if (m.end) { v.done = 1; this.finish.cross(id, m.t); } }
  // Computer riders in an online race: the referee drives them, the other phones only draw them.
  bots() { return this.rivals.filter(v => v.ai && !v.gone).map(v => [v.id, +v.d.toFixed(1), +v.v.toFixed(1), v.lane, +v.y.toFixed(1)]); }
  netBots(list) { if (this.finish.referee()) return; for (const [id, m] of list) { const v = this.rivals.find(r => r.id === id && r.ai); if (v) { v.fed = this.time; v.nd = m.d; v.v = m.v; v.lane = m.l; v.ny = m.y; } } }
  rivalStep(dt) {
    const T = this.track;
    this.rivals.forEach((v, i) => {
      if (!v.ai || v.ai && this.net && this.time - (v.fed ?? -9) < 2 && !this.finish.referee()) { if (!v.ai && !v.gone && this.time - v.seen > 5 && this.raceT > 5) v.gone = true; if (v.gone) v.v *= 1 - Math.min(1, dt); v.nd = (v.nd || 0) + v.v * dt; v.d = lerp(v.d, v.nd, Math.min(1, dt * 6)); v.y = lerp(v.y, v.ny || 0, Math.min(1, dt * 10)); if (v.nd - v.d > 60) v.d = v.nd; }
      else if (dt) {
        v.stumble = Math.max(0, v.stumble - dt); v.boost = Math.max(0, v.boost - dt); v.nextBoost -= dt; if (v.nextBoost < 0) { v.nextBoost = 7 + Math.random() * 6; v.boost = 1.5; } const gap = v.d - T.dist, band = clamp(1 - gap * .0012, .92, 1.06), goal = Math.min(31, 21 + this.raceT * .32) * (1 + (this.stat.top - 1) * .9) * v.skill * band * (v.stumble ? .55 : 1) * (v.boost ? 1.24 : 1) * (1 + Math.sin(this.raceT * .5 + i * 2) * .03); v.v += (goal - v.v) * Math.min(1, dt * 1.8); v.d += v.v * dt; v.vy -= 23 * dt; v.y = Math.max(0, v.y + v.vy * dt);
        { const [lo, hi] = T.lanes(v.d + 25); v.lane = clamp(v.lane, lo, hi); }
        let ahead = null; for (const e of T.ents) if (!e.deco && !e.fling && e.lane === v.lane) { const z = e.d - e.hl - v.d; if (z > -1 && z < 15 && (!ahead || z < ahead.z)) ahead = { z, e }; }
        if (ahead && v.y < .1) { if (ahead.e.low && ahead.z < 6) v.vy = 8.3; else if (!ahead.e.low && !ahead.e.over) { const free = [v.lane - 1, v.lane + 1].filter(l => l >= Math.max(1, T.lanes(v.d)[0]) && l <= T.lanes(v.d)[1] && !T.ents.some(e => !e.deco && !e.low && e.lane === l && Math.abs(e.d - v.d - 4) < e.hl + 5)); if (free.length) v.lane = free[Math.random() * free.length | 0]; else if (ahead.z < 1) { v.stumble = 1.1; this.track.ents.includes(ahead.e) && (v.lane = v.lane === 1 ? 2 : v.lane - 1); } } }
        if (Math.random() < dt * .05 * (1.1 - v.skill) * 10) v.stumble = .8;
      }
      if (v.d >= RACE_LENGTH && !v.done && dt) { v.done = 1; }
      const ox = v.x; v.x += clamp(LANES[v.lane] - v.x, -11 * dt, 11 * dt); const z = -(v.d - T.dist), vis = z > -170 && z < 3.2, side = Math.abs(z) < 2.4 && Math.abs(v.x - this.p.x) < .8 ? (i % 2 ? -.95 : .95) : 0; v.off = lerp(v.off || 0, side, .15); v.m.visible = vis; v.tag.visible = vis && z < 1; if (vis) { v.m.position.set(v.x + v.off, v.y, z); v.m.rotation.z = lerp(v.m.rotation.z, dt ? (ox - v.x) / dt * .04 : 0, .2); v.tag.position.set(v.x + v.off, v.y + 2.25 - Math.max(0, -z) ** 2 * .001, z); const s = 1 + Math.max(0, -z) * .035; v.tag.scale.set(1.5 * s, .38 * s, 1); for (const w of v.m.userData.wheels) w.rotation.x -= v.v * dt * 3; }
    });
  }
  place() { return 1 + this.rivals.filter(v => v.done || !v.gone && v.d > this.track.dist).length; }
}
function nameTag(name) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#1c4fb0'; x.fillRect(8, 6, 240, 44); x.beginPath(); x.moveTo(116, 50); x.lineTo(140, 50); x.lineTo(128, 62); x.fill(); x.fillStyle = '#fff'; x.font = '700 30px BarlowSC, sans-serif'; x.textAlign = 'center'; x.fillText(name.slice(0, 14), 128, 39, 226); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthTest: false })); s.renderOrder = 5; return s; }
