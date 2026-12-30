// Every sound is synthesised, so there is nothing to download or license.
import { S } from './save.js';
let A, out, mus, eng, engG, sir, sirG, next = 0, step = 0, on = false, noiseBuf;
export function unlock() {
  if (A) { if (A.state === 'suspended') A.resume(); return; }
  const C = self.AudioContext || self.webkitAudioContext; if (!C) return;
  A = new C(); out = A.createDynamicsCompressor(); out.connect(A.destination); mus = A.createGain(); mus.gain.value = .32; mus.connect(out);
  noiseBuf = A.createBuffer(1, A.sampleRate * .5, A.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  eng = A.createOscillator(); eng.type = 'sawtooth'; const f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; engG = A.createGain(); engG.gain.value = 0; eng.connect(f).connect(engG).connect(out); eng.start();
  sir = A.createOscillator(); sir.type = 'triangle'; const l = A.createOscillator(), lg = A.createGain(); l.frequency.value = 1.6; lg.gain.value = 260; l.connect(lg).connect(sir.frequency); sir.frequency.value = 900; sirG = A.createGain(); sirG.gain.value = 0; sir.connect(sirG).connect(out); sir.start(); l.start();
}
const tone = (f, t, d, v = .2, type = 'square', to = f, dest = out) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d); };
const noise = (t, d, v, hz, dest = out, type = 'bandpass') => { const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = hz; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(f).connect(g).connect(dest); s.start(t); s.stop(t + d); };
const FX = {
  coin: t => { tone(1320, t, .06, .07, 'square'); tone(1980, t + .05, .1, .07, 'square'); }, jump: t => tone(220, t, .18, .12, 'triangle', 520), swipe: t => noise(t, .12, .1, 1400), duck: t => tone(420, t, .15, .1, 'triangle', 160),
  bump: t => { noise(t, .2, .5, 300); tone(120, t, .2, .3, 'square', 50); }, crash: t => { noise(t, .5, .8, 700); noise(t + .08, .4, .4, 2600); tone(90, t, .4, .4, 'square', 30); },
  horn: t => { tone(415, t, .13, .09); tone(523, t, .13, .09); tone(415, t + .17, .22, .09); tone(523, t + .17, .22, .09); }, gadget: t => [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * .06, .12, .1)), whistle: t => { tone(2300, t, .12, .12, 'sine', 2500); tone(2350, t + .16, .4, .12, 'sine', 2300); },
  boost: t => { noise(t, .7, .45, 900); tone(160, t, .7, .2, 'sawtooth', 720); }, throw: t => { noise(t, .22, .22, 1900); tone(300, t, .2, .1, 'triangle', 900); }, win: t => [523, 659, 784, 1046, 1318].forEach((f, i) => { tone(f, t + i * .11, .3, .12); tone(f / 2, t + i * .11, .3, .08, 'triangle'); }), cash: t => { for (let i = 0; i < 7; i++) tone(1500 + i * 130, t + i * .055, .07, .06); },
  stamp: t => { noise(t, .12, .7, 180, out, 'lowpass'); tone(80, t, .15, .5, 'sine', 40); }, tap: t => tone(660, t, .05, .06, 'triangle'), buy: t => { tone(880, t, .07, .1); tone(1320, t + .08, .16, .1); }, no: t => tone(180, t, .18, .12, 'square', 130), beep: t => tone(700, t, .16, .14, 'sine'), go: t => tone(1400, t, .4, .14, 'sine'), pen: t => noise(t, .07, .06, 3500),
};
export const sfx = n => { if (A && S.sound) FX[n](A.currentTime); };
export const engine = (v, hz = 80) => { if (!A) return; const t = A.currentTime; engG.gain.setTargetAtTime(S.sound ? v : 0, t, .08); eng.frequency.setTargetAtTime(hz, t, .06); };
export const siren = v => { if (A) sirG.gain.setTargetAtTime(S.sound ? v : 0, A.currentTime, .2); };
export const music = v => { on = v; if (A && v && next < A.currentTime) { next = A.currentTime + .05; step = 0; } };
// An original four-on-the-floor loop with a squeaky street-party lead.
const LEAD = [12, 0, 15, 12, 0, 12, 19, 0, 17, 0, 15, 12, 0, 10, 12, 0, 12, 0, 15, 12, 0, 12, 22, 0, 19, 17, 15, 0, 17, 15, 12, 0], BASS = [0, 0, 0, 3, 0, 0, -2, -2];
let pace = 1; export const tempo = v => { pace = v; }; // the last stretch of a race plays faster
export function tickMusic() {
  if (!A || !on || !S.music) return; const q = 60 / (140 * pace) / 4;
  while (next < A.currentTime + .15) {
    const t = next, i = step % 16, bar = step / 16 | 0, n = m => 110 * 2 ** (m / 12);
    if (i % 4 === 0) tone(150, t, .16, .9, 'sine', 42, mus); if (i % 4 === 2) noise(t, .05, .3, 8000, mus, 'highpass'); if (i === 4 || i === 12) noise(t, .13, .5, 1700, mus);
    if (i % 4 !== 0) tone(n(BASS[bar % 8] - 12), t, q * .9, .3, 'sawtooth', n(BASS[bar % 8] - 12), mus);
    const l = LEAD[step % 32]; if (l && bar % 8 > 1) tone(n(l + 24) * .97, t, q * 1.3, .13, 'square', n(l + 24), mus);
    if (bar % 4 === 3 && i > 11) tone(500 + i * 70, t, q * .7, .12, 'triangle', 900, mus);
    next += q; step++;
  }
}
