import { paintSigns } from './paint.js';
import { S } from './save.js';
import { ready } from './tx.js';
import { loadChar, loadStand } from './people.js';
import { AUTHOR } from './data.js';
import { t, translatePage } from './i18n.js';
import { ui } from './ui.js';
import { Game } from './game.js';
import { Garage } from './garage.js';
import { unlock } from './audio.js';
const cv = document.getElementById('view');
// The loading wheel shows real progress: fonts, the rider, then every picture.
let shown = 0; const progress = k => { const n = shown = Math.max(shown, Math.round(k * 100)); document.querySelector('.arc .go').style.strokeDasharray = `${n} 100`; document.getElementById('loadN').textContent = n + '%'; document.getElementById('loader').setAttribute('aria-valuenow', n); };
async function boot() {
  translatePage(); progress(.08); document.getElementById('author').textContent = t('madeBy', AUTHOR);
  try { await Promise.all(['italic 900 34px Sansita', '800 34px Sansita', '700 15px Kalam', '700 20px BarlowSC'].map(f => document.fonts.load(f))); } catch { /* fall back to system fonts */ }
  progress(.15); await loadChar(S.char); await ready(k => progress(.15 + k * .4)); paintSigns(); let game; try { game = ui.game = new Game(cv, ui); } catch (e) { console.error(e); document.getElementById('loader').remove(); document.getElementById('loadT').textContent = t('no3d'); return; }
  const garage = ui.garage = new Garage(game); await ready(k => progress(.55 + k * .45)); progress(1); ui.home(); await new Promise(r => setTimeout(r, self.HULIKA_STEP ? 0 : 260)); document.getElementById('load').remove();
  setTimeout(() => { loadStand('cops'); loadStand(S.char); }, 1500); // so an early arrest does not have to wait
  let last = performance.now(), slow = 0, n = 0, sent = 0, fed = 0, moved = '', lastV = 0;
  const loop = now => {
    requestAnimationFrame(loop); if (document.hidden) return; const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw);
    garage.on = ['talyer', 'casa', 'tauhan'].includes(ui.cur); if (garage.on) garage.frame(dt); else game.frame(dt);
    // Free Realtime plans allow about 100 messages a second for the whole game, and count each one again for every rider who hears it.
    // So: a steady report three times a second, and an extra one at once when the rider changes lane, jumps, lands or crashes. Other phones fill the gaps from the speed.
    if (game.net && ['race', 'coast'].includes(game.mode)) {
      const p = game.p, move = p.lane + (p.y > .15 ? 'up' : ''), wait = now - sent, jolt = Math.abs(game.speed - lastV) > 5;
      if (wait > 330 || wait > 120 && (move !== moved || jolt)) { sent = now; moved = move; lastV = game.speed; game.net.send('pos', { d: +game.track.dist.toFixed(1), v: +(game.count > .6 ? 0 : game.speed).toFixed(1), l: p.lane, y: +p.y.toFixed(1) }); }
      if (now - fed > 360 && game.finish?.referee()) { fed = now; game.net.send('bots', { b: game.bots() }); }
    }
    // drop the resolution if the device is struggling
    if (raw < .2) { slow += raw; if (++n === 90) { if (S.gfx < 2 && slow / n > .028 && game.q <= 1 && game.track.sun.castShadow) game.track.sun.castShadow = false; if (S.gfx < 2 && slow / n > .026 && game.q > 1) { game.q = Math.max(1, game.q * .85); game.r.setPixelRatio(game.q); game.size(); } n = slow = 0; } }
  };
  if (!self.HULIKA_STEP) requestAnimationFrame(loop); self.HULIKA = { game, ui, garage };
}
boot();

// ---- input ----
// Tapping the dimmed area around a modal closes it, same as its X.
for (const e of document.querySelectorAll('.modal')) e.addEventListener('click', ev => { if (ev.target === e) e.querySelector('.x').click(); });
addEventListener('keydown', () => document.body.classList.add('kb'), true); addEventListener('pointerdown', () => document.body.classList.remove('kb'), true);
addEventListener('click', e => { const b = e.target.closest('[data-act],[data-buy],[data-try]'); if (!b) return; unlock(); b.dataset.try ? ui.tryOn(b.dataset.try) : b.dataset.buy ? ui.buy(b.dataset.buy) : ui.act(b.dataset.act, b); });
const KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ' ': 'up', ArrowDown: 'down', s: 'down' };
addEventListener('keydown', e => {
  if (ui.asking) { if (e.key === 'Escape') ui.unask(); return; } if (e.key === 'Escape' && ui.under) return document.querySelector(`#${ui.cur} .x`).click(); if (/INPUT/.test(e.target.tagName)) { if (e.key === 'Enter') e.target.blur(); return; } const g = ui.game; if (!g) return; if ((ui.cur === 'casa' || ui.cur === 'tauhan') && /^Arrow(Left|Right)$/.test(e.key)) return ui[ui.cur](ui.view + (e.key === 'ArrowLeft' ? -1 : 1)); if (e.key === 'Escape' || e.key === 'p') { if (ui.cur === 'hud') ui.pause(document.getElementById('pausePane').hidden); return; }
  const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (ui.cur === 'hud' && k && !g.paused) { e.preventDefault(); if (!e.repeat) g.dir(k); } else if (ui.cur === 'hud' && !e.repeat && !g.paused) { const c = e.key.toLowerCase(); if (g.mode === 'race') { if (c === 'x' || c === 'shift') g.thrill.boost(); if (c === 'c' || c === 'e') g.thrill.use(); } else if (c === 'h') g.useHelmet(); }
});
// Boost and tricks act the moment the finger lands.
for (const [id, f] of [['boostBtn', g => g.count > .6 || g.raceT < .35 && !g.thrill.launch ? g.thrill.tap() : g.thrill.boost()], ['itemBtn', g => g.thrill.use()]]) document.getElementById(id).addEventListener('pointerdown', e => { e.preventDefault(); unlock(); if (ui.game?.mode === 'race' && !ui.game.paused) f(ui.game); });
let sx, sy, used, tapT = 0;
cv.addEventListener('pointerdown', e => { unlock(); sx = e.clientX; sy = e.clientY; used = false; cv.setPointerCapture?.(e.pointerId); if (ui.game?.mode === 'caught' && ui.game.arrest?.t > 1.4) ui.game.arrest.finish(); });
cv.addEventListener('pointermove', e => { // act as soon as the swipe is clear, not when the finger lifts
  if (sx === undefined || used || ui.cur !== 'hud') return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return; used = true; ui.game.dir(Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up');
});
cv.addEventListener('pointerup', () => { if (!used && ui.cur === 'hud') { const n = performance.now(); if (ui.game.mode === 'race' && ui.game.raceT < .75) ui.game.thrill.tap(); else if (n - tapT < 300) ui.game.useHelmet(); tapT = n; } sx = undefined; });
document.addEventListener('visibilitychange', () => { if (document.hidden && ui.game?.mode === 'run' && ui.cur === 'hud') ui.pause(true); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && self.top === self) navigator.serviceWorker.register('sw.js').catch(() => { });
