// Everything that makes a race a race: boost, drafting, the start, dirty tricks, banter and the photo finish.
// game.js drives; this file only bends its speed and throws things.
import { THREE, Build, matBody, matGlow, clamp, lerp, shadow } from './kit.js';
import { LANES, RACE_LENGTH, RACE_ITEMS, CHARS } from './data.js';
import { t, tr } from './i18n.js';
import { S } from './save.js';
import { sfx, tempo } from './audio.js';
const STEP = 34, pick = a => a[Math.random() * a.length | 0], charOf = id => CHARS.find(c => c.id === id) || CHARS[0];
export const slipper = () => { const b = new Build(.02).gl(.3); b.loft([[-.3, .035, -.035, .1], [-.16, .04, -.035, .135], [.02, .035, -.035, .1], [.2, .035, -.035, .105], [.3, .03, -.03, .06]], '#1d6fd0', { n: 3 }); b.loft([[-.29, .06, .03, .09], [-.15, .065, .03, .12], [.02, .06, .03, .09], [.2, .06, .03, .095], [.29, .055, .03, .05]], '#f4f1e6', { n: 3 }); b.tube([[-.11, .05, -.02], [-.04, .16, -.1], [0, .07, -.2], [.04, .16, -.1], [.11, .05, -.02]], .02, '#ffc91f', 12); return b.mesh(); };
export const peel = () => { const b = new Build(.02).gl(.3); b.ball(.07, '#8a6a1c', 0, .1, 0, 1, 1.5, 1); for (let i = 0; i < 4; i++) { const a = i * 1.571 + .4, c = Math.cos(a), s = Math.sin(a); b.tube([[c * .03, .15, s * .03], [c * .2, .13, s * .2], [c * .36, .035, s * .36], [c * .5, .05, s * .5]], .06, i % 2 ? '#ffd21f' : '#f7c40a', 9); } return b.mesh(); };

export class Thrill {
  constructor(g) { this.g = g; this.flame = new THREE.Group(); for (const x of [.17]) for (const [r, l, c] of [[.07, .62, '#ff7a1a'], [.042, .4, '#fff2a8']]) { const m = new Build().add(new THREE.ConeGeometry(r, l, 9), c, 0, 0, l / 2, 1.571).mesh(matGlow); m.position.set(x, .42, .78); this.flame.add(m); }
    const L = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 34, 1, 8).rotateX(-1.571), new THREE.MeshBasicMaterial({ color: '#ff2418', transparent: true, opacity: .4, depthWrite: false })); L.position.y = .06; L.renderOrder = 2; L.visible = false; L.frustumCulled = false; g.scene.add(L); this.warn = L; this.air = []; }
  start(pot) {
    this.pot = pot; this.gauge = STEP; this.boostT = 0; this.item = null; this.draft = 0; this.draftOn = false; this.launch = 0; this.spinT = 0; this.last = false; this.slow = 1; this.quiet = 3; this.incoming = null; this.seen = {}; this.aiT = 9 + Math.random() * 4; this.hint = 0; this.side = {}; this.photo = false;
    for (const a of this.air) this.g.scene.remove(a.m); this.air = []; this.warn.visible = false; tempo(1); this.g.bike.userData.body.add(this.flame); this.flame.visible = false;
  }
  stop() { tempo(1); this.slow = 1; this.warn.visible = false; this.flame.visible = false; for (const a of this.air) this.g.scene.remove(a.m); this.air = []; }
  get mul() { return (this.boostT > 0 ? 1.34 : 1) * (this.draftOn ? 1.07 : 1) * (this.launch < 0 ? .3 : 1) * (this.spinT > 0 ? .45 : 1); }
  fill(n) { const was = this.gauge / STEP | 0; this.gauge = clamp(this.gauge + n, 0, 100); if ((this.gauge / STEP | 0) > was) sfx('beep'); }
  // ---- the start: tap the moment the lamps turn green ----
  tap() {
    const g = this.g; if (this.launch) return;
    if (g.count > .6) { if (g.count > 3.2) return; this.launch = -.9; sfx('no'); g.ui.toast(t('early'), 'bad'); return; }
    if (g.raceT < .75) { const best = g.raceT < .38; this.launch = 1; this.boostT = best ? 1.5 : .8; g.speed = best ? 24 : 19; sfx('boost'); g.ui.toast(t(best ? 'perfect' : 'goodStart'), 'good'); }
  }
  boost() { const g = this.g; if (g.count > .5 || this.spinT > 0) return; if (this.gauge < STEP) { sfx('no'); return; } if (this.boostT > .3) return; this.gauge -= STEP; this.boostT = 1.7; sfx('boost'); g.buzz(30); g.mission('boost', 1); }
  shave() { this.fill(14); sfx('horn'); this.g.ui.pop(t('shave')); }
  // ---- things you pick up and use on other people ----
  take(k) { this.item = k; sfx('gadget'); this.g.ui.toast(tr(RACE_ITEMS[k].name) + '. ' + tr(RACE_ITEMS[k].what)); }
  use() {
    const g = this.g, T = g.track, p = g.p; if (!this.item || g.count > .5) return;
    if (this.item === 'saging') { this.drop(T.dist - 2.4, p.lane, 'me'); g.net?.send('item', { w: 'saging', d: +(T.dist - 2.4).toFixed(1), l: p.lane }); }
    else { const v = g.rivals.filter(v => !v.done && v.d > T.dist + 1 && v.d < T.dist + 85).sort((a, b) => a.d - b.d)[0]; if (!v) { sfx('no'); return g.ui.toast(t('noTarget')); } this.throwAt(v); g.net?.send('item', { w: 'tsinelas', to: v.id }); }
    this.item = null; sfx('throw');
  }
  drop(d, lane, by) { const T = this.g.track, m = T.get('peel', () => { const o = new THREE.Group(); o.add(peel(), shadow(1, 1)); return o; }); T.ents.push({ m, kind: 'peel', lane, x: LANES[lane], y: 0, d, v: 0, hw: 0, hl: 0, deco: true, keep: 170, by, age: 0 }); }
  mesh() { return this.pool?.pop() || slipper(); }
  throwAt(v) { const m = this.mesh(), p = this.g.p; this.g.scene.add(m); this.air.push({ m, v, t: 0, T: clamp((v.d - this.g.track.dist) / 42, .45, 1.5), x0: p.x, d0: this.g.track.dist, lane: v.lane, hit: !v.ai || Math.random() < .86 }); }
  comes(from) { // a slipper is flying at you: it lands in the lane you are in right now
    if (this.incoming || this.spinT > 0 || this.g.p.safe > .5) return; const g = this.g, m = this.mesh(); g.scene.add(m); this.incoming = { m, t: 0, T: 1.35, lane: g.p.lane, from }; g.ui.toast(t('incoming', from), 'bad'); sfx('whistle');
  }
  slip(why) { const g = this.g, p = g.p; if (p.safe > 0 || g.g.kape) return; if (g.g.helmet) { g.g.helmet = 0; g.rider.userData.wearHelmet(false); p.safe = 1; sfx('crash'); return g.ui.toast(t('helmetSaved'), 'good'); } this.spinT = .85; this.boostT = 0; g.speed *= .5; g.shake = .4; sfx('crash'); g.buzz([40, 30, 60]); g.ui.toast(t(why), 'bad'); p.safe = .9; }
  net(id, m) { // from another player's browser: already cleaned in net.js, and limited to one trick every 1.5s
    const v = this.g.rivals.find(r => r.id === id && !r.ai); if (!v || this.g.time - (this.seen[id] || -9) < 1.5) return; this.seen[id] = this.g.time;
    if (m.w === 'saging') this.drop(Math.min(m.d, RACE_LENGTH), m.l, id); else if (m.to === S.id) this.comes(v.name); else { const b = this.g.rivals.find(r => r.ai && r.id === m.to); if (b && this.g.finish.referee()) { b.stumble = 1.5; b.v *= .5; } }
  }
  say(who, id, kind) { if (this.quiet > 0) return; this.quiet = 4.8; this.g.ui.banter(who, tr(pick(charOf(id).lines[kind]))); }
  step(dt) {
    const g = this.g, T = g.track, p = g.p, D = T.dist, left = RACE_LENGTH - D; this.quiet -= dt; this.boostT = Math.max(0, this.boostT - dt); this.spinT = Math.max(0, this.spinT - dt); if (this.launch < 0) this.launch = Math.min(0, this.launch + dt) || 1;
    // risk fills the boost: sitting in someone's wake, or riding against traffic
    let tow = null; for (const v of g.rivals) if (!v.done && v.d - D > 3 && v.d - D < 19 && Math.abs(v.x - p.x) < 1 && p.y < 1) tow = v; const was = this.draftOn; this.draft = tow ? this.draft + dt : 0; this.draftOn = this.draft > .25; if (this.draftOn) { this.fill(dt * 21); if (!was) g.ui.pop(t('draft')); }
    if (p.lane === 0 && Math.abs(p.x - LANES[0]) < .6) { this.fill(dt * 15); }
    // things in the air
    for (const a of [...this.air]) { a.t += dt; const k = Math.min(1, a.t / a.T), d = lerp(a.d0, a.v.d, k); a.m.position.set(lerp(a.x0, a.v.x, k), 1.1 + Math.sin(k * 3.14) * 1.5, -(d - D)); a.m.rotation.set(a.t * 13, a.t * 9, 0); if (k === 1) { this.air.splice(this.air.indexOf(a), 1); this.done(a.m); if (a.v.ai) { if (a.hit) { a.v.stumble = 1.5; a.v.v *= .5; sfx('bump'); g.ui.pop(t('hitThem', a.v.name)); this.fill(12); g.mission('tsinelas', 1); this.quiet = Math.min(this.quiet, 0); this.say(a.v.name, a.v.char, 'hurt'); } else g.ui.pop(t('dodged', a.v.name)); } else sfx('bump'); } }
    { const n = this.incoming; this.warn.visible = !!n && Math.sin(g.time * 30) > -.3; if (n) { n.t += dt; const k = Math.min(1, n.t / n.T); this.warn.position.set(LANES[n.lane], .06, -9); n.m.position.set(LANES[n.lane], 3.4 - k * 2.4 + Math.sin(k * 3.14) * .8, lerp(7, -.2, k)); n.m.rotation.set(n.t * 12, n.t * 8, 0); n.m.scale.setScalar(1.1); if (k === 1) { n.m.scale.setScalar(1); this.done(n.m); this.incoming = null; if (p.lane === n.lane && p.y < 1.1 && Math.abs(p.x - LANES[n.lane]) < 1.1) this.slip('slapped'); else { this.fill(20); g.ui.pop(t('nice')); sfx('swipe'); } } } }
    // banana peels
    for (const e of T.ents) if (e.kind === 'peel' && !e.gone) { e.age += dt; if (e.age > .5 && Math.abs(e.d - D) < 1 && Math.abs(e.x - p.x) < .85 && p.y < .35 && !(p.safe > 0)) { e.gone = true; this.slip('slipped'); } for (const v of g.rivals) if (v.ai && !e.gone && (e.age > .5 || e.by !== v.id) && Math.abs(e.d - v.d) < 1.2 && v.lane === e.lane && v.y < .3) { e.gone = true; v.stumble = 1.6; v.v *= .45; if (Math.abs(v.d - D) < 60) { sfx('bump'); g.ui.pop(t(e.by === 'me' ? 'theySlip' : 'someoneSlip', v.name)); if (e.by === 'me') this.fill(12); } } }
    // computer riders play dirty too, a little less as they get further ahead
    this.aiT -= dt; if (this.aiT < 0 && left > 120 && g.finish.referee()) { this.aiT = 8.5 + Math.random() * 6; const near = g.rivals.filter(v => v.ai && !v.done && Math.abs(v.d - D) < 75), v = near.length && pick(near); if (v) { if (v.d > D + 6) { this.drop(v.d - 2.5, v.lane, v.id); g.net?.send('item', { w: 'saging', d: +(v.d - 2.5).toFixed(1), l: v.lane }); } else if (v.d < D - 2) this.comes(v.name); else v.boost = 1.6; } }
    // who passed whom
    for (const v of g.rivals) { const gap = v.d - D, s = this.side[v.id]; if (gap > 1.6 && s !== 1) { if (s === -1 && !v.done) { sfx('horn'); this.say(v.name, v.char, 'pass'); } this.side[v.id] = 1; } else if (gap < -1.6 && s !== -1) { if (s === 1) { this.fill(8); this.say(S.name || t('you'), S.char, 'pass'); g.mission('overtake', 1); } this.side[v.id] = -1; } }
    if (!this.last && left < 250) { this.last = true; tempo(1.22); g.ui.toast(t('lastBit'), 'bad'); sfx('horn'); }
    // a close finish plays out in slow motion, but never while real people are in the race
    const tight = left < 11 && left > -2 && g.rivals.every(v => v.ai) && g.rivals.some(v => Math.abs(v.d - D) < 7 && !v.done); if (tight && !this.photo) { this.photo = true; g.ui.stamp(t('photo')); } this.slow = tight ? .36 : 1;
    const f = this.boostT > 0; this.flame.visible = f; if (f) for (const c of this.flame.children) c.scale.set(1, 1, .75 + Math.random() * .7);
  }
  done(m) { this.g.scene.remove(m); (this.pool ||= []).push(m); }
  // seconds to the rider just ahead, or just behind if you lead
  gap() { const g = this.g, D = g.track.dist, L = g.rivals.filter(v => !v.done), a = L.filter(v => v.d > D).sort((x, y) => x.d - y.d)[0], b = L.filter(v => v.d <= D).sort((x, y) => y.d - x.d)[0], v = a || b; return v ? { name: v.name, s: Math.abs(v.d - D) / Math.max(12, g.speed), ahead: !!a } : null; }
}
