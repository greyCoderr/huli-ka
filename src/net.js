// Online play. With Supabase keys: real leaderboard and real racers.
// Without keys: the board stays on this device, and two tabs of the same browser can race each other for testing.
import { SUPABASE_URL as URL_, SUPABASE_KEY as KEY } from './online-config.js';
import { S, look } from './save.js';
import { BIKES, CONCEPTS, MAPS, CHARS, POTS } from './data.js';
export const online = () => !!(URL_ && KEY);

async function rpc(fn, body) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(fn + ' ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
}
export const topScores = kind => rpc('top_scores', { p_kind: kind });
export async function submitScore() {
  if (!online() || !S.name || !(S.best || S.races)) return false;
  try { await rpc('submit_score', { p_id: S.id, p_secret: S.secret, p_name: S.name, p_score: S.best, p_dist: S.bestDist, p_multa: S.bestMulta, p_wins: S.wins, p_races: S.races }); return true; } catch { return false; }
}

let sb;
async function client() {
  if (sb) return sb;
  if (!self.supabase) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/supabase.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  return sb = self.supabase.createClient(URL_, KEY, { auth: { persistSession: false } });
}
async function open(name, on) { // one small interface, two transports
  if (online()) {
    const c = await client(), ch = c.channel(name, { config: { broadcast: { self: false } } }); ch.on('broadcast', { event: 'm' }, x => on(x.payload));
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), 7000); ch.subscribe(s => { if (s === 'SUBSCRIBED') { clearTimeout(t); ok(); } else if (s === 'CHANNEL_ERROR') { clearTimeout(t); no(new Error(s)); } }); });
    return { send: m => ch.send({ type: 'broadcast', event: 'm', payload: m }), close: () => c.removeChannel(ch) };
  }
  if (!self.BroadcastChannel) return { send() { }, close() { } };
  const b = new BroadcastChannel('hulika-' + name); b.onmessage = e => on(e.data); return { send: m => b.postMessage(m), close: () => b.close() };
}
const text = (v, n) => String(v ?? '').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, n), num = (v, a, b) => Math.max(a, Math.min(b, Number(v) || 0));
const me = () => ({ id: S.id, name: S.name || 'Rider', bike: S.bike, char: S.char, look: { ...look() } });
const potIn = v => POTS.includes(v) ? v : 0;
function clean(p) { // never trust what another browser sends
  const L = { ...BIKES[0].look }, max = { tire: 2, drop: 2, pipe: 2, mirror: 2, box: 1, livery: 5 }; for (const k in L) L[k] = Math.round(num(p.look?.[k], 0, max[k] ?? (k === 'glow' ? 6 : 11)));
  return { id: String(p.id).slice(0, 60), name: text(p.name, 14) || 'Rider', bike: BIKES.some(b => b.id === p.bike) ? p.bike : 'alon', char: CHARS.some(c => c.id === p.char) ? p.char : 'kamote', look: L, pot: potIn(p.pot) };
}

const NAMES = ['Boy Singit', 'Aling Tulin', 'Kuya Preno', 'Totoy Bato', 'Neneng Ngarag', 'Mang Kanor', 'Jepoy Hataw', 'Inday Harurot', 'Dodong Liko', 'Pareng Overtake'];
// Usernames for the computer riders that fill an online race. The lobby and results show everyone the same way: name and bike.
// The races page says in one line that computer riders fill the grid (netOn, netOff in i18n.js). Keep that line.
const USERS = ['jepoy_rides07', 'mika.motmot', 'boss_dodong', 'xXsingitkingXx', 'aries_143', 'lodi_rhey', 'ynaaa.m', 'kuyajm_19', 'tirador125', 'zoey_vroom', 'nonoy.ph', 'papi_chulo88', 'rk_racing', 'inday_ngarag', 'bogz_moto', 'kamoteQ', 'jhaymz23', 'team_puyat', 'angkas_boy', 'eunice.rides', 'tatay_ben', 'markymark09', 'riderNiMama', 'dodong_tulin'];
// Bigger pots draw faster riders.
export function bots(n, taken = 0, online = false, pot = 0) {
  const names = [...(online ? USERS : NAMES)].sort(() => Math.random() - .5), who = CHARS.map(c => c.id).filter(id => id !== S.char).sort(() => Math.random() - .5);
  return Array.from({ length: n }, (_, i) => { const c = CONCEPTS[1 + Math.random() * 5 | 0], skill = [1.005, .965, .92][(i + taken) % 3] + Math.random() * .02 + [0, .02, .04, .06][POTS.indexOf(pot)], b = BIKES[Math.random() * 9 | 0]; return { id: 'ai' + i, name: names[i], bike: b.id, char: who[i], look: { ...(online && Math.random() < .4 ? b.look : c.look), paint: Math.random() * 12 | 0 }, ai: true, plain: online, skill }; });
}

// Find people for a few seconds, then fill the empty slots with AI.
export class Lobby {
  constructor(code, cb, mine, pot = 0) { this.pot = pot; this.mine = mine; this.code = code; this.cb = cb; this.seen = new Map([[S.id, this.me()]]); this.wait = code ? 300 : online() ? 10 : 5; this.go(); }
  me() { return { ...me(), pot: this.pot, owner: this.code && this.mine ? 1 : 0 }; } // the room owner sets the pot
  async go() {
    try { this.ch = await open(this.code ? 'room-' + this.code : 'lobby-' + this.pot, m => this.on(m)); } catch { if (!this.closed) this.finish('offline'); return; }
    if (this.closed) return this.ch.close(); this.t0 = Date.now(); this.iv = setInterval(() => this.beat(), 500); this.beat();
  }
  players() { return [...this.seen.values()].sort((a, b) => a.id < b.id ? -1 : 1).slice(0, 4); }
  isHost() { return this.code ? !!this.mine : this.players()[0].id === S.id; } // whoever made the room starts it
  beat() {
    const now = Date.now(); if (now - (this.told || 0) > 900) { this.told = now; this.ch.send({ k: 'here', p: this.me() }); } for (const [id, p] of this.seen) if (id !== S.id && now - p.at > 3500) this.seen.delete(id);
    const left = Math.max(0, Math.ceil(this.wait - (now - this.t0) / 1000)), n = this.seen.size; this.cb.update?.(this.players(), left, this.isHost());
    if (this.isHost() && (n >= 4 || left <= 0)) this.start(); else if (now - this.t0 > (this.wait + 6) * 1000) this.finish('alone');
  }
  start() { const ps = this.players(); if (ps.length < 2) return this.finish('alone'); const m = { k: 'start', pot: this.pot, seed: raceSeed(), ids: ps.map(p => p.id), fill: bots(4 - ps.length, ps.length - 1, true, this.pot).map(b => ({ ...b })) }; this.ch.send(m); this.begin(m); }
  on(m) {
    if (!m || this.closed) return;
    if (m.k === 'here' && m.p?.id && !this.seen.has(String(m.p.id))) this.told = 0; // someone new: answer on the next beat
    if (m.k === 'here' && m.p?.id && m.p.id !== S.id && (this.seen.size < 8 || this.seen.has(m.p.id))) this.seen.set(String(m.p.id), { ...clean(m.p), at: Date.now() });
    if (m.k === 'here' && this.code && !this.mine && m.p?.owner && this.pot !== potIn(m.p.pot)) { this.pot = potIn(m.p.pot); this.cb.pot?.(this.pot); if (this.closed) return; }
    if (m.k === 'start' && Array.isArray(m.ids) && m.ids.includes(S.id)) this.begin(m);
  }
  async begin(m) {
    if (this.closed) return; const pot = this.code && !this.mine ? potIn(m.pot) : this.pot, people = this.players().filter(p => p.id !== S.id && m.ids.includes(p.id)); this.close();
    const seed = Math.floor(num(m.seed, 1, 1e9)), fill = (Array.isArray(m.fill) ? m.fill : []).slice(0, 3 - people.length).map((b, i) => ({ ...clean(b), id: 'ai' + i, ai: true, plain: true, skill: num(b.skill, .85, 1.1) })); let net = null; const q = [];
    try { const ch = await open('race-' + seed, x => q.on ? q.on(x) : 0); net = { send: (k, x) => ch.send({ k, id: S.id, ...x }), listen: f => q.on = f, close: () => ch.close() }; } catch { /* race on with what we have */ }
    this.cb.ready(seed, [...people.map(p => ({ ...p, ai: false })), ...fill], net, 'people', pot);
  }
  finish(why) { this.close(); this.cb.ready(raceSeed(), bots(3, 0, true, this.pot), null, why, this.pot); }
  close() { this.closed = true; clearInterval(this.iv); this.ch?.close(); }
}
export const cleanPos = m => ({ t: num(m.t, 0, 600), d: num(m.d, 0, 3000), v: num(m.v, 0, 80), l: Math.round(num(m.l, 0, 3)), y: num(m.y, 0, 10), end: m.k === 'end' });

// What the referee sends: computer riders' positions, and the official order.
export const cleanBots = m => (Array.isArray(m.b) ? m.b : []).slice(0, 3).filter(Array.isArray).map(b => [String(b[0]).slice(0, 8), cleanPos({ d: b[1], v: b[2], l: b[3], y: b[4] })]);
export const cleanOrder = m => [...new Set((Array.isArray(m.o) ? m.o : []).slice(0, 4).map(x => String(x).slice(0, 60)))];

// The seed also carries the chosen route, so every racer lands on the same road.
export const raceMap = seed => seed % MAPS.length;
export const raceSeed = () => { const n = MAPS.length, s = 1e5 + Math.random() * 9e8 | 0, i = MAPS.findIndex(m => m.id === S.rmap); return i < 0 ? s : s - s % n + i; };
export const newCode = () => Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join(''); // no 0/O or 1/I/L mix-ups
// A trick thrown by another player: a peel on the road, or a slipper aimed at one rider.
export const cleanItem = m => ({ w: m.w === 'saging' ? 'saging' : 'tsinelas', to: String(m.to ?? '').slice(0, 60), d: num(m.d, 0, 1500), l: Math.round(num(m.l, 0, 3)) });
