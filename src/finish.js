// Who won, decided once.
// In an online race every phone sees the others a moment late, so each one judging for itself could name two winners.
// Here one phone is the referee: the rider with the lowest id who is still connected. It drives the computer riders,
// collects finishing times and announces one order. Everyone, the referee included, shows that order and nothing else.
import { RACE_LENGTH } from './data.js';
import { S } from './save.js';
const HOLD = 1.1, GIVE_UP = 9; // seconds to wait for a close rival's time, and for a referee that never answers
export class Finish {
  constructor(g, net) { this.g = g; this.net = net; this.times = new Map(); this.order = []; this.final = false; this.t = 0; this.first = 0; this.mine = 0; this.sent = 0; }
  people() { return this.g.rivals.filter(v => !v.ai && !v.gone); }
  referee() { return !this.net || !this.replaced && this.people().every(v => S.id < v.id); }
  // Someone else is already refereeing, because this phone went quiet for a while. There can only be one, so step back.
  heard(id) { if (S.id < id && this.referee()) this.replaced = true; }
  // A rider crossed the line. Only the first time counts.
  cross(id, time) { if (!this.times.has(id)) this.times.set(id, Math.max(0, time)); if (id === S.id) this.mine = this.t; }
  ids() { return new Set([S.id, ...this.g.rivals.map(v => v.id)]); }
  // The referee's word. The first order heard is kept; later messages may only add riders to the end of it.
  hear(list) { const ok = this.ids(), add = list.filter(id => ok.has(id)); if (this.order.some((id, i) => add[i] !== id && add.length > i)) return; for (const id of add) if (!this.order.includes(id)) this.order.push(id); }
  step(dt) {
    this.t += dt; for (const v of this.g.rivals) if (v.ai && v.d >= RACE_LENGTH && !this.times.has(v.id) && this.referee()) this.cross(v.id, this.g.raceT - (v.d - RACE_LENGTH) / Math.max(8, v.v));
    if (this.times.size && !this.first) this.first = this.t;
    const news = this.referee() ? [...this.times].filter(([id]) => !this.order.includes(id)).sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1)) : [];
    if (news.length) {
      const wait = this.people().length ? HOLD : 0;
      if (this.wait === undefined) this.wait = this.t; if (this.t - this.wait >= wait) { for (const [id] of news) this.order.push(id); this.wait = undefined; this.tell(); }
    }
    if (this.net && this.referee() && this.order.length && this.t - this.sent > 1) this.tell(); // say it again in case someone missed it
    if (!this.mine || this.final) return; const at = this.order.indexOf(S.id);
    if (at >= 0 && (!this.net || navigator.onLine !== false)) { this.final = true; this.g.ui.raceEnd(this.g, at + 1, this.standing()); } else if (this.t - this.mine > GIVE_UP) { this.final = true; this.g.ui.raceEnd(this.g, 0, []); }
  }
  tell() { this.sent = this.t; this.net?.send('order', { o: this.order }); }
  // The announced order, then whoever is still riding by distance.
  standing() { const by = new Map([[S.id, { me: 1, id: S.id }], ...this.g.rivals.map(v => [v.id, v])]), rest = this.g.rivals.filter(v => !this.order.includes(v.id)).sort((a, b) => b.d - a.d); return [...this.order.map(id => by.get(id)), ...rest]; }
}
