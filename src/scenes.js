// The arrest: either a ticket, or the bike rides away on the police mobile.
import { makePerson, makePatrol, makeCop, blink } from './models.js';
import { lerp, clamp } from './kit.js';
import { sfx, siren } from './audio.js';
import { t as tl } from './i18n.js';
import { S } from './save.js';
const ease = t => t * t * (3 - 2 * t), seg = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
export class Arrest {
  constructor(game, impound, hit) {
    const g = this.g = game, T = g.track; this.t = 0; this.impound = impound; this.px = g.p.x; this.s = g.p.x > 0 ? 1 : -1; this.y0 = g.p.y; this.fired = {};
    for (const e of T.ents) { e.v = 0; const z = T.dist - e.d; if (e !== hit && !e.red && z + e.hl > -9 - (impound ? 6 : 0) && z - e.hl < 14) e.gone = true; }
    if (hit) { hit.aside = 0; if (impound || !hit.car) hit.gone = true; else { hit.d = T.dist + hit.hl + 1.35; hit.x = this.px; } }
    T.coins = T.coins.filter(c => c.d > T.dist + 12);
    this.cam0 = g.camera.position.clone(); this.look0 = g.lookAt.clone();
    const K = Arrest.warm(); this.off = K.off; this.guy = K.guy; this.cops = K.cops; this.off.visible = this.guy.visible = false;
    this.all = [this.off, this.guy, ...this.cops]; if (impound) { this.pat = K.pat; this.all.push(this.pat); this.pat.position.z = -60; }
    g.scene.add(...this.all); g.cops.forEach(c => c.visible = false); sfx('crash');
  }
  static warm() { const K = Arrest.K ||= { off: makePerson(true), cops: [makeCop(), makeCop()], pat: makePatrol() }; if (K.char !== S.char) { K.guy = makePerson(false, S.char); K.char = S.char; } return K; } // built once, so the arrest never stutters
  once(k, t, f) { if (this.t >= t && !this.fired[k]) { this.fired[k] = 1; f(); } }
  update(dt) {
    const t = this.t += dt, { g, s, px } = this, bike = g.bike, C = g.camera;
    // the bump: bike bucks, slides, settles
    const k = seg(t, 0, .5); bike.position.set(px, lerp(this.y0, 0, seg(t, 0, .3)) + Math.sin(k * 3.14) * .25, 0); bike.rotation.set(Math.sin(k * 3.14) * .22, lerp(0, s * .35, k), k * .1 * s);
    if (t > .75) { g.rider.visible = false; this.guy.visible = true; }
    const gx = px - s * 1.05; this.guy.position.set(gx, 0, .25); this.guy.rotation.y = s * Math.PI / 2 * (this.impound && t > 3.1 ? .15 : 1);
    this.cops.forEach((c, i) => { const q = seg(t, .25 + i * .2, 1.25 + i * .2); c.position.set(px + s * (i ? 1.75 : 1.5), 0, lerp(16, i ? -2.6 : .4, q)); c.rotation.y = -s * .5 * q; c.rotation.z = Math.sin(q * 3.14) * .15; blink(c, g.time + i); });
    this.once('whistle', .5, () => sfx('whistle')); this.once('huli', 1.05, () => { sfx('stamp'); g.ui.stamp(tl('caught')); });
    if (t > 1.2) this.off.visible = true;
    const walk = seg(t, 1.2, 2), ox = lerp(px - s * 3.4, gx - s * 1.0, walk); this.off.position.set(ox, Math.abs(Math.sin(t * 9)) * .04 * (walk < 1 ? 1 : 0), .3); this.off.rotation.y = -s * Math.PI / 2 * -1 * -1;
    const oa = this.off.userData.arms, ga = this.guy.userData.arms; oa[0].rotation.x = .95; oa[0].rotation.z = .3; oa[1].rotation.x = .95 + Math.sin(t * 22) * .07 * (t > 2 ? 1 : 0); oa[1].rotation.z = -.35 + Math.sin(t * 13) * .06; this.off.userData.head.rotation.x = t > 2 ? -.3 : 0;
    // rider scratches his head, then gives up
    ga[1].rotation.x = 2.5 + Math.sin(t * 14) * .12; ga[1].rotation.z = -.5; ga[0].rotation.x = .2; this.guy.userData.head.rotation.x = -.25;
    let tx = px - s * 1.55, ty = 1.15, tz = 0, cx = px - s * 1.9, cy = 1.75, cz = g.portrait ? 5.6 : 4.3;
    if (this.impound) {
      const back = seg(t, 1.1, 2.3), go = Math.max(0, t - 3.9), pz = lerp(-34, -4.3, back) - go * go * 4.5; this.pat.position.set(px, 0, pz); blink(this.pat, g.time);
      for (let i = 0; i < 4; i++) this.once('b' + i, 1.2 + i * .28, () => sfx('beep'));
      const up = seg(t, 2.5, 3.5); if (up > 0) { bike.position.set(px, lerp(0, .86, Math.min(1, up * 1.5)) + Math.sin(up * 3.14) * .5, lerp(0, pz + 1.45, up)); bike.rotation.set(Math.sin(up * 3.14) * .3, lerp(s * .35, 0, up), Math.sin(t * 20) * .02 * (go > 0 ? 1 : 0)); }
      this.once('load', 3.5, () => { sfx('stamp'); }); if (go > 0) { ga[0].rotation.x = 2.9 + Math.sin(t * 16) * .2; ga[1].rotation.x = 2.9 - Math.sin(t * 16) * .2; ga[1].rotation.z = 0; }
      cx = px - s * 3.6; cy = 2.3; cz = g.portrait ? 6.6 : 5; tx = px - s * .5; tz = -2.4; ty = 1; if (go > 0) tz -= go * 1.2;
    }
    const q = seg(t, .2, 1.3); C.position.lerpVectors(this.cam0, { x: cx, y: cy, z: cz }, q); g.lookAt.lerpVectors(this.look0, { x: tx, y: ty, z: tz }, q); siren(t < 2 ? .05 : .015);
    this.once('done', this.impound ? 5 : 3.5, () => this.finish());
  }
  finish() { if (this.over) return; this.over = 1; siren(0); this.g.ui.ticket(this.g.result); }
  dispose() { this.g.scene.remove(...this.all); this.g.rider.visible = true; }
}
