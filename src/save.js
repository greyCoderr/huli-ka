import { MISSIONS, stockLook, BIKES, CHARS, POTS } from './data.js';
const KEY = 'hulika.v1', uid = () => (self.crypto?.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2) + Date.now().toString(36));
export const S = { id: uid(), secret: uid(), name: '', coins: 0, best: 0, bestMulta: 0, bestDist: 0, bike: 'alon', bikes: { alon: 1 }, looks: {}, own: {}, up: {}, gad: {}, helmets: 1, pleas: 1, level: 1, mis: null, day: '', streak: 0, sound: 1, music: 1, taught: 0, wins: 0, races: 0, bestPot: 0, run: 0, hist: [], pot: 0, char: 'kamote', chars: {}, lang: 'en', map: 'sipocot', rmap: 'sipocot', gfx: 1 };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* private mode: play without saving */ }
// Saves from the first version keep their money and swap to the new bikes.
for (const [a, b] of [['suki', 'alon'], ['tulin', 'asintado'], ['hari', 'sagad']]) if (S.bikes[a]) { S.bikes[b] = 1; if (S.bike === a) S.bike = b; delete S.bikes[a]; delete S.looks[a]; }
if (S.races < S.wins) S.races = S.wins; for (const c of CHARS) if (!c.price) S.chars[c.id] = 1; if (!S.chars[S.char] || !CHARS.some(c => c.id === S.char)) S.char = 'kamote'; if (!POTS.includes(S.pot)) S.pot = 0;
S.bikes.alon = 1; if (!BIKES.some(b => b.id === S.bike)) S.bike = 'alon';
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* ignore */ } };
export const look = (b = S.bike) => S.looks[b] ||= { ...stockLook(b) };

// Three missions at a time. Finish all three and your multiplier goes up for good.
export function missions() {
  if (!S.mis) { const tier = Math.min(3, (S.level - 1) / 3 | 0), n = MISSIONS.length, o = (S.level - 1) * 3; S.mis = [0, 1, 2].map(i => ({ i: (o + i) % n, tier, at: 0 })); save(); }
  return S.mis.map(m => { const [key, text, goals, single] = MISSIONS[m.i], goal = goals[m.tier]; return { m, key, goal, single, text: text(goal), at: Math.min(goal, Math.floor(m.at)), done: m.at >= goal }; });
}
export function progress(key, n) { let hit = null; for (const q of missions()) if (q.key === key && !q.done) { q.m.at = q.single ? Math.max(q.m.at, n) : q.m.at + n; if (q.m.at >= q.goal) hit = q.text; } return hit; }
export function claimSet() { if (!missions().every(q => q.done)) return 0; const pay = 150 + S.level * 50; S.level++; S.coins += pay; S.mis = null; missions(); save(); return pay; }
const dayStr = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
export const baonReady = () => S.day !== dayStr(new Date());
export function claimBaon() { if (!baonReady()) return 0; const y = new Date(); y.setDate(y.getDate() - 1); S.streak = S.day === dayStr(y) ? Math.min(7, S.streak + 1) : 1; S.day = dayStr(new Date()); const pay = 50 + S.streak * 50; S.coins += pay; save(); return pay; }
