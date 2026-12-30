import { S, save, look, missions, claimSet, baonReady, claimBaon } from './save.js';
import { PAINTS, BIKES, CONCEPTS, PARTS, COLOR_SLOTS, UPGRADES, GADGETS, MAPS, RACE_LENGTH, RACE_ITEMS, CHARS, POTS, FREE_POT, potOf, titleOf, AUTHOR, stockLook, gadgetTime } from './data.js';
import { loadChar, loadStand } from './people.js';
import { sfx, engine } from './audio.js';
import { roadBend } from './roads.js';
import { NARROW } from './maps.js';
import { t, tr, translatePage } from './i18n.js';
import { Lobby, bots, newCode, raceSeed, raceMap, online, topScores, submitScore, cleanPos, cleanItem, cleanBots, cleanOrder } from './net.js';
const $ = q => document.querySelector(q), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), num = n => Math.floor(n).toLocaleString('en-US'), peso = n => '₱' + num(n);
const TOUR = { id: 'tour' }, bikeOf = id => BIKES.find(b => b.id === id), charOf = id => CHARS.find(c => c.id === id) || CHARS[0], face = id => `<i class="face" style="background-image:url(img/char-${charOf(id).id}.jpg)"></i>`;
export const ui = {
  game: null, garage: null, tab: 'konsepto', view: 0,
  show(id) { $('#toast').className = ''; $('#stamp').className = ''; this.unask(); // A modal sits on top of the page it came from, which stays visible but cannot be tapped.
    const under = id === 'search' ? 'karera' : id && $('#' + id).classList.contains('modal') ? 'home' : null; for (const e of document.querySelectorAll('.scr')) { e.hidden = e.id !== id && e.id !== under; e.inert = e.id === under; } this.under = under; this.cur = id; if (['casa', 'tauhan', 'talyer'].includes(id)) this.last = id; document.body.dataset.scr = id || ''; (id && $('#' + id).querySelector('[data-focus]'))?.focus({ preventScroll: true }); },
  // ---- home ----
  // Money rolls up to its new value instead of jumping.
  roll(el, to) { const from = el.n ?? to; el.n = to; if (from === to) { el.textContent = peso(to); return; } const t0 = performance.now(), step = () => { const k = Math.min(1, (performance.now() - t0) / 700); if (el.n !== to) return; el.textContent = peso(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); }; step(); },
  shutter() { const e = $('#shutter'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up'); },
  home() { this.lobby?.close(); this.lobby = null; this.net?.close(); this.net = null; this.game.home(); this.show('home'); this.refresh(); },
  refresh() { this.roll($('#wallet'), S.coins); $('#best').textContent = S.best ? t('best', num(S.best)) : t('tag'); const d = missions().filter(m => m.done).length; $('#utosN').textContent = d === 3 ? t('mClaim') : t('mDone', d); $('#baon').hidden = !baonReady(); const M = MAPS.find(m => m.id === S.map); $('#placeN').textContent = M ? M.name : t('tour'); $('#placeS').textContent = M ? tr(M.sub) : t('tourSub', MAPS.length); this.thumb($('#placeT'), M || TOUR); },
  thumb(el, M) { el.style.backgroundImage = `url(img/${M.id}.jpg)`; },
  mapa() { this.show('mapa'); $('#maps').innerHTML = [...MAPS, TOUR].map(M => `<button class="map${S.map === M.id ? ' sel' : ''}" data-buy="map:${M.id}"><i></i><b>${M === TOUR ? t('tour') : M.name}</b><span>${M === TOUR ? t('tourSub', MAPS.length) : tr(M.sub)}</span></button>`).join(''); [...$('#maps').children].forEach((e, i) => this.thumb(e.firstChild, [...MAPS, TOUR][i])); },
  // ---- hud ----
  hud(g) { this.show('hud'); const race = g.mode === 'race'; $('#hud').dataset.mode = g.mode; $('#gads').innerHTML = ''; $('#viols').innerHTML = ''; $('#wrong').hidden = true; $('#helmetBtn').hidden = race || !S.helmets; $('#helmetN').textContent = S.helmets; $('#pausePane').hidden = true; g.paused = false; this.at = null; $('#lamps').hidden = !race; if (race) { this.rt = this.route(MAPS[g.track.map].id); $('#rmap').innerHTML = this.rt.svg; } if (race) $('#dots').innerHTML = [{ me: 1 }, ...g.rivals].map(v => `<i class="${v.me ? 'me' : ''}"></i>`).join(''); $('#boostBtn').hidden = !race; $('#itemBtn').hidden = $('#gap').hidden = true; $('#banter').className = ''; this.itemOn = null; this.gapT = 0; clearTimeout(this.tt); $('#toast').className = ''; if (race && S.races <= 4) setTimeout(() => g.count > .6 && this.toast(t('tapGreen')), 500); this.heatUp(0); if (race ? !S.taughtR : !S.taught) this.teach(race); },
  // The part of the screen no panel covers, in pixels, so the camera can put the bike right there.
  free() { const r = q => { const e = $(q); return e && !e.closest('[hidden]') && e.offsetParent !== null ? e.getBoundingClientRect() : null; }, h = innerHeight; if (this.cur === 'home' || this.under === 'home') { const a = r('#home h1'), b = r('#home nav'); return { a: a ? a.top + a.height * .8 : h * .2, b: b ? b.top : h * .6 }; } const p = r(this.cur === 'talyer' ? '.bench' : `#${this.cur} .spec`), t = r(`#${this.cur} .top`); return { a: t ? t.bottom : 60, b: p ? p.top : h * .6 }; },
  hideHud() { $('#hud').hidden = true; },
  tick(g) {
    if (g.mode === 'race') { const pl = g.place(); $('#score').textContent = pl + ['st', 'nd', 'rd', 'th'][pl - 1]; $('#scoreSub').textContent = t('toGo', Math.max(0, Math.ceil(RACE_LENGTH - g.track.dist))); const d = $('#dots').children, put = (e, x) => { const p = this.rt.at(x / RACE_LENGTH); e.style.left = p[0] + '%'; e.style.top = p[1] / 1.1 + '%'; }; put(d[0], g.track.dist); g.rivals.forEach((v, i) => put(d[i + 1], v.d)); this.raceTick(g); }
    else { $('#score').textContent = num(g.score); $('#scoreSub').textContent = 'x' + (g.mult() * (g.wrong ? 2 : 1)).toFixed(2).replace(/\.?0+$/, ''); $('#wrong').hidden = !g.wrong; const s = Math.floor(g.heat); if (s !== this.stars) this.heatUp(s); $('#edge').style.opacity = Math.max(g.near * .55, s >= 4 ? .3 : 0) * (.6 + .4 * Math.sin(g.time * 14)); }
    $('#money').textContent = peso(g.money); const at = g.track.stop(); if (at !== this.at) $('#where').textContent = this.at = at; const kph = g.count > .6 ? 0 : g.speed * 3.6; $('#kph').textContent = Math.round(kph); $('#needle').setAttribute('transform', `rotate(${-120 + Math.min(1, kph / 200) * 240} 60 60)`);
    for (const k in GADGETS) { let e = document.getElementById('g-' + k); if (g.g[k] > 0) { if (!e) { e = document.createElement('div'); e.id = 'g-' + k; e.className = 'gad'; e.innerHTML = `<span>${tr(GADGETS[k].name)}</span><b></b>`; $('#gads').append(e); } e.lastChild.style.transform = `scaleX(${g.g[k] / g.g['_' + k]})`; } else e?.remove(); }
  },
  raceTick(g) { // boost ring, held item, seconds to the nearest rival
    const T = g.thrill, B = $('#boostBtn'); B.style.setProperty('--g', T.gauge.toFixed(0)); B.classList.toggle('full', T.gauge >= 34); B.classList.toggle('on', T.boostT > 0);
    if (T.item !== this.itemOn) { this.itemOn = T.item; const e = $('#itemBtn'); e.hidden = !T.item; if (T.item) { e.querySelector('use').setAttribute('href', '#i-' + T.item); e.setAttribute('aria-label', tr(RACE_ITEMS[T.item].name)); } }
    if (g.count <= .6 && g.time > this.gapT) { this.gapT = g.time + .22; const q = T.gap(), e = $('#gap'); e.hidden = !q; if (q) { e.className = q.ahead ? 'ahead' : 'lead'; e.firstChild.textContent = q.name; e.lastChild.textContent = (q.ahead ? '+' : '-') + q.s.toFixed(1) + 's'; } }
  },
  pop(m) { const v = $('#viols'), e = document.createElement('p'); e.className = 'pop'; e.textContent = m; v.append(e); while (v.children.length > 2) v.firstChild.remove(); setTimeout(() => e.remove(), 1300); },
  banter(who, line) { const e = $('#banter'); e.firstChild.textContent = who; e.lastChild.textContent = line; e.className = 'show'; clearTimeout(this.bt); this.bt = setTimeout(() => e.className = '', 2900); },
  heatUp(n) { this.stars = n; $('#heat').innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join(''); $('#heat').setAttribute('aria-label', t('heat', n)); },
  violation([pair, f]) { const v = $('#viols'), last = v.lastChild, x = tr(pair).replace(/ \(.*/, ''); if (last?.t === x) { last.n++; last.lastChild.textContent = `x${last.n} +${peso(f * last.n)}`; clearTimeout(last.x); last.x = setTimeout(() => last.remove(), 1700); return; } const e = document.createElement('p'); e.innerHTML = `${esc(x)} <b>+${peso(f)}</b>`; v.append(e); while (v.children.length > 2) v.firstChild.remove(); e.t = x; e.n = 1; e.x = setTimeout(() => e.remove(), 1700); },
  toast(m, k = '') { const e = $('#toast'); e.textContent = m; e.className = 'show ' + k; clearTimeout(this.tt); this.tt = setTimeout(() => e.className = '', 2000); },
  gadget(k) { this.toast(tr(GADGETS[k].name) + '. ' + tr(GADGETS[k].what)); $('#helmetN').textContent = S.helmets; $('#helmetBtn').hidden = !S.helmets || this.game.mode === 'race'; },
  count(n) { const l = $('#lamps'); l.dataset.n = n; if (!n) setTimeout(() => l.hidden = true, 900); const e = $('#count'); e.textContent = n || t('go'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); },
  stamp(m) { const e = $('#stamp'); e.textContent = m; e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); },
  teach(race) { const e = $('#teach'), W = race ? [['', ''], ['r1', ''], ['r2', ''], ['r3', '']] : [['t1', '← →'], ['t2', '↑'], ['t3', '↓'], ['t4', '']]; W.forEach(([m, k], i) => setTimeout(() => { if (this.cur !== 'hud' || !m) return; e.innerHTML = `${esc(t(m))}${k ? `<kbd>${k}</kbd>` : ''}`; e.className = 'show'; }, 600 + i * 3600)); setTimeout(() => { e.className = ''; S[race ? 'taughtR' : 'taught'] = 1; save(); }, 600 + 4 * 3600); },
  pause(v) { const g = this.game; $('#pauseS').hidden = !(g.mode === 'race' && this.entry); $('#pauseS').textContent = t('quitLoses', peso(this.entry || 0)); if (g.mode !== 'run' && v) { if (g.mode === 'race') { $('#pausePane').hidden = false; $('#pauseT').textContent = t('racePause'); } return; } g.paused = v; $('#pauseT').textContent = t('paused'); $('#pausePane').hidden = !v; if (v) engine(0); },
  // ---- ticket ----
  ticket(R) {
    this.show('ticket'); const no = String(Date.now()).slice(-7), can = S.pleas > 0 && this.game.revives < 1, L = R.lines.sort((a, b) => b.sum - a.sum), top = L.slice(0, 6), rest = L.slice(6);
    if (rest.length) top.push({ text: t('other'), n: rest.reduce((a, l) => a + l.n, 0), sum: rest.reduce((a, l) => a + l.sum, 0) });
    $('#tkt').innerHTML = `<header><b>${t('ticket')}</b><span>${no}</span></header>
      <dl><div><dt>${t('name')}</dt><dd>${esc(S.name || t('noName'))}</dd></div><div><dt>${t('vehicle')}</dt><dd>${bikeOf(S.bike).name}</dd></div><div><dt>${t('where')}</dt><dd>${esc(R.place)}</dd></div><div><dt>${t('dist')}</dt><dd>${num(R.dist)}m</dd></div></dl>
      <ul>${top.map((l, i) => `<li style="--i:${i}"><span>${esc(l.text)}${l.n > 1 ? ` <em>x${l.n}</em>` : ''}</span><b>${peso(l.sum)}</b></li>`).join('')}</ul>
      <p class="tot"><span>${t('total')}</span><b>${peso(R.multa)}</b></p>${R.impound ? `<div class="imp">${t('impounded')}</div>` : ''}<footer>${t('safe')}</footer>`;
    $('#tScore').textContent = num(R.score); $('#tNew').hidden = !R.newBest || !R.score; $('#tMoney').textContent = t('money', peso(R.money), peso(R.bawas));
    $('#plea').hidden = !can; $('#pleaS').textContent = t('pleaSub', S.pleas); top.forEach((_, i) => setTimeout(() => this.cur === 'ticket' && sfx('pen'), 300 + i * 140)); if (R.impound) setTimeout(() => this.cur === 'ticket' && sfx('stamp'), 1300);
  },
  leaveTicket() { this.game.bank(); submitScore(); },
  // ---- racing ----
  // The real bends of the first 1,400 metres, drawn as a little road map. at(f) gives a rider's spot on it.
  route(id) {
    const n = 90, st = RACE_LENGTH / n, k = id === 'sipocot' ? 2.5 : id === 'lubak' || id === 'ilocos' ? 3.4 : 5; let h = 0, x = 0, y = 0; const P = [[0, 0]]; for (let i = 0; i < n; i++) { h += roadBend(id, i * st) * k * st; x += Math.sin(h); y -= Math.cos(h); P.push([x, y]); }
    const X = P.map(p => p[0]), Y = P.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), z = Math.min(72 / Math.max(1, x1 - x0), 88 / Math.max(1, y1 - y0)), Q = P.map(p => [50 + (p[0] - (x0 + x1) / 2) * z, 55 + (p[1] - (y0 + y1) / 2) * z]), d = L => 'M' + L.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L'), a = Math.floor(NARROW[0] / st), b = Math.ceil(Math.min(RACE_LENGTH, NARROW[1]) / st), end = Q[n];
    return { at: f => { const u = Math.max(0, Math.min(.9999, f)) * n, i = u | 0; return [Q[i][0] + (Q[i + 1][0] - Q[i][0]) * (u - i), Q[i][1] + (Q[i + 1][1] - Q[i][1]) * (u - i)]; }, svg: `<path d="${d(Q)}" class="r0"/><path d="${d(Q)}" class="r1"/>${id === 'sipocot' ? `<path d="${d(Q.slice(a, b))}" class="r2"/>` : ''}<circle cx="${Q[0][0]}" cy="${Q[0][1]}" r="4.500" class="rs"/><g transform="translate(${end[0] - 5} ${end[1] - 5})"><path d="M0 0h10v10H0z" fill="#fff"/><path d="M0 0h5v5H0zM5 5h5v5H5z" fill="#111"/></g>` };
  },
  routes() { $('#routes').innerHTML = [...MAPS, { id: 'any' }].map(M => `<button class="route${S.rmap === M.id ? ' sel' : ''}" data-act="route" data-v="${M.id}" aria-pressed="${S.rmap === M.id}"${M.id === 'any' ? '' : ` style="background-image:url(img/${M.id}.jpg)"`}>${M.id === 'any' ? '<em>?</em>' : `<svg viewBox="0 0 100 110">${this.route(M.id).svg}</svg>`}<b>${M.id === 'any' ? t('rnd') : M.name}</b></button>`).join(''); },
  karera() { this.show('karera'); $('#net').textContent = t(online() ? 'netOn' : 'netOff'); $('#nameIn').value = S.name; $('#recN').textContent = S.races ? t('rec', tr(titleOf(S.wins)), num(S.wins), num(S.races)) : t('rec0'); this.pots(); this.routes(); const e = $('#routes .sel'); if (e) $('#routes').scrollLeft = e.offsetLeft - 60; },
  pots() { if (S.coins < S.pot) S.pot = 0; $('#potSeg').innerHTML = POTS.map(p => `<button data-act="pot" data-v="${p}" aria-pressed="${S.pot === p}"${S.coins < p ? ' class="cant"' : ''}>${p ? peso(p) : t('potFree')}</button>`).join(''); $('#potN').textContent = S.pot ? t('potN', peso(S.pot), peso(potOf(S.pot))) : t('potFreeN', ...FREE_POT.slice(0, 3).map(peso)); },
  potLine(p) { $('#potLine').textContent = p ? t('potRoom', peso(p), peso(potOf(p))) : t('potRoomF', peso(potOf(0))); },
  search(code, mine) {
    this.show('search'); this.potLine(code && !mine ? 0 : S.pot); $('#potLine').hidden = !!(code && !mine); $('#roomCode').textContent = t(!code ? 'searching' : mine ? 'roomT' : 'roomIn'); $('#startNow').hidden = true; $('#codeBox').hidden = !code; $('#codeBig').textContent = code; $('#codeNote').textContent = t(!mine ? 'roomEmpty' : online() ? 'share' : 'roomLocal');
    const slot = (p, left) => p ? `<li>${face(p.char)}<b>${esc(p.name)}</b><span>${p.id === S.id ? t('you') : t('online')}</span></li>` : `<li class="open"><b>${t('open')}</b><span>${t('aiIn', left)}</span></li>`;
    this.lobby?.close(); this.lobby = new Lobby(code, { update: (ps, left, host) => { if (code && !mine) $('#codeNote').textContent = t(ps.length > 1 ? 'waitHost' : 'roomEmpty'); $('#slots').innerHTML = [0, 1, 2, 3].map(i => slot(ps[i], left)).join(''); $('#startNow').hidden = !(code && host); }, pot: p => { $('#potLine').hidden = false; this.potLine(p); if (S.coins < p) { this.lobby?.close(); this.lobby = null; this.karera(); sfx('no'); this.toast(t('potShort', peso(p)), 'bad'); } }, ready: (seed, rivals, net, why, pot) => { if (this.cur !== 'search') return net?.close(); this.lobby = null; this.lineup(seed, rivals, net, why, pot); } }, mine, code && !mine ? 0 : S.pot); $('#slots').innerHTML = [0, 1, 2, 3].map(() => slot(null, this.lobby.wait)).join('');
  },
  lineup(seed, rivals, net, why, pot) { // a moment to see who you are up against
    $('#roomCode').textContent = t(why === 'people' ? 'found' : why); $('#codeBox').hidden = $('#startNow').hidden = true; $('#slots').innerHTML = [{ name: S.name || t('you'), me: 1, bike: S.bike, char: S.char }, ...rivals].map(v => `<li class="${v.me ? 'me' : ''}">${face(v.char)}<b>${esc(v.name)}</b><span>${esc(bikeOf(v.bike).name)}</span></li>`).join(''); $('#potLine').hidden = false; this.potLine(pot); [...$('#slots').children].forEach((e, i) => { e.style.animationDelay = i * .28 + 's'; e.classList.add('in'); }); sfx('gadget'); const got = Promise.all([this.game.track.warm([raceMap(seed)]), ...rivals.map(v => loadChar(v.char))]);
    // Everyone starts on the same signal, so the finishing times can be compared.
    const go = () => { if (gone) return; gone = true; clearInterval(iv); if (this.cur === 'search') this.race(seed, rivals, net, pot); else net?.close(); }, ppl = rivals.filter(v => !v.ai).map(v => v.id), up = new Set(), boss = ppl.every(id => S.id < id), t0 = Date.now(); let gone = false, iv, ready = false, told = false;
    if (net) { net.listen(m => { if (m?.k === 'up' && ppl.includes(m.id)) up.add(m.id); if (m?.k === 'go' && ppl.includes(m.id)) told = true; }); iv = setInterval(() => { if (this.cur !== 'search') { gone = true; clearInterval(iv); return net.close(); } if (ready) net.send('up'); if (ready && told) go(); else if (boss && ready && (up.size === ppl.length || Date.now() - t0 > 12000)) { net.send('go'); net.send('go'); go(); } else if (ready && Date.now() - t0 > 16000) go(); }, 200); }
    setTimeout(async () => { await got; ready = true; if (!net) go(); }, 2400);
  },
  // The entry is paid the moment the race begins, never while waiting in the lobby.
  race(seed, rivals, net, pot = 0) {
    this.net?.close(); this.net = null; if (S.coins < pot) { net?.close(); this.karera(); return this.toast(t('potShort', peso(pot)), 'bad'); }
    this.net = net; this.entry = pot; S.coins -= pot; S.races++; save(); net?.listen(m => { if (!m || typeof m.id !== 'string') return; if (m.k === 'item') { if (this.game.mode === 'race') this.game.thrill.net(m.id, cleanItem(m)); return; } if (m.k === 'bots' || m.k === 'order') this.game.finish.heard(m.id); if (m.k === 'bots') return this.game.netBots(cleanBots(m)); if (m.k === 'order') return this.game.finish.hear(cleanOrder(m)); if (m.k !== 'pos' && m.k !== 'end') return; this.game.netPos(m.id, cleanPos(m.k === 'end' ? { ...m, d: RACE_LENGTH + 5, v: 12, l: 1 } : m)); }); this.game.startRace(seed, rivals, net, pot);
  },
  // Over the line. The place is shown once the order is official, which online takes about a second.
  judging() { if (this.game.net) this.stamp(t('judging')); },
  // pl: 1 to 4 from the official order, or 0 when no result came back. all: the full order, winner first.
  raceEnd(g, pl, all) {
    if (!pl) { S.coins += this.entry + g.money; S.races--; const e = this.entry; this.entry = 0; save(); this.karera(); return this.toast(t(e ? 'noResultPot' : 'noResult'), 'bad'); }
    g.placed = pl; const entry = this.entry, pot = potOf(entry), won = pl === 1, prize = entry ? (won ? pot : 0) : FREE_POT[pl - 1]; this.entry = 0; S.coins += prize + g.money; if (won) { S.wins++; S.run++; S.bestPot = Math.max(S.bestPot, pot); } else S.run = 0; S.hist = [pl, ...S.hist].slice(0, 10); save(); submitScore(); clearTimeout(this.tt); this.show('results');
    all = all.map(v => v.me ? { name: S.name || t('you'), me: 1, char: S.char } : v); const top = all[0]; sfx(won ? 'win' : 'horn');
    $('#rTitle').textContent = t('p' + pl); const P = $('#rPot'), paid = entry || won; P.className = won ? 'won' : ''; P.firstChild.textContent = won ? t('tookPot') : paid ? t('lostPot', top.name) : t('youGot'); const amount = won || entry ? pot : prize; P.lastChild.n = 0; this.roll(P.lastChild, amount); if (won) setTimeout(() => this.cur === 'results' && sfx('cash'), 420);
    $('#rSay').textContent = tr(charOf(top.char).lines.win[0]); $('#rPay').textContent = [!won && entry ? t('lostEntry', peso(entry)) : '', prize + g.money ? t('paid', peso(prize + g.money)) : '', won && S.run > 1 ? t('runN', S.run) : t('rec', tr(titleOf(S.wins)), num(S.wins), num(S.races))].filter(Boolean).join('. ') + '.';
    $('#rList').innerHTML = all.map((v, i) => `<li class="${v.me ? 'me' : ''}"><i>${i + 1}</i>${face(v.char)}<b>${esc(v.name)}</b><span>${v.me ? t('you') : esc(bikeOf(v.bike).name)}</span></li>`).join('');
  },
  // ---- leaderboard ----
  async board(kind = 'score') {
    this.show('board'); for (const b of document.querySelectorAll('[data-kind]')) b.setAttribute('aria-pressed', b.dataset.kind === kind); const W = kind === 'wins', v = r => W ? `${num(r.wins)} <small>${t('ofRaces', num(r.races))}</small>` : kind === 'multa' ? peso(r.multa) : num(r.score), mine = { name: S.name || t('you'), score: S.best, multa: S.bestMulta, wins: S.wins, races: S.races }, L = $('#rank'), note = $('#boardNote'), has = W ? S.races : S.best; $('#nameIn2').value = S.name;
    const row = (r, i, me) => `<li class="${me ? 'me' : ''}"><i>${i + 1}</i><b>${esc(r.name)}${W ? `<small>${tr(titleOf(r.wins))}</small>` : ''}</b><span>${v(r)}</span></li>`, H = $('#hist'); H.hidden = !W || !S.hist.length; H.innerHTML = `<span>${t('lastTen')}</span>` + S.hist.map(n => `<i class="n${n}">${n}</i>`).join(''); this.kind = kind;
    if (!online()) { L.innerHTML = has ? row(mine, 0, 1) : ''; note.textContent = t(has ? 'localOnly' : W ? 'raceEmpty' : 'empty'); return; }
    L.innerHTML = ''; note.textContent = t('fetching'); await submitScore(); try { const rows = await topScores(kind); if (this.cur !== 'board' || this.kind !== kind) return; L.innerHTML = rows.map((r, i) => row(r, i, r.me_id === S.id)).join(''); note.textContent = rows.length ? (S.name ? '' : t('needName')) : t('first'); } catch { note.textContent = t('noServer'); }
  },
  utos() { this.show('utos'); const q = missions(); $('#ulist').innerHTML = q.map(m => `<li class="${m.done ? 'done' : ''}"><span>${esc(tr(m.text))}</span><b>${m.done ? t('done') : `${m.at} / ${m.goal}`}</b><u style="width:${m.at / m.goal * 100}%"></u></li>`).join(''); $('#umult').textContent = t('mult', S.level, S.level + 1); $('#uclaim').hidden = !q.every(m => m.done); },
  settings() { this.show('settings'); $('#setL').innerHTML = `<fieldset><legend>${t('lang')}</legend><div class="seg"><button data-act="lang" data-v="en" aria-pressed="${S.lang === 'en'}">English</button><button data-act="lang" data-v="tl" aria-pressed="${S.lang === 'tl'}">Tagalog</button></div></fieldset>${['sound', 'music'].map(k => `<fieldset><legend>${t(k)}</legend><div class="seg"><button data-act="${k}" data-v="1" aria-pressed="${!!S[k]}">${t('on')}</button><button data-act="${k}" data-v="0" aria-pressed="${!S[k]}">${t('off')}</button></div></fieldset>`).join('')}<fieldset><legend>${t('gfx')}</legend><div class="seg three">${['gLow', 'gAuto', 'gHigh'].map((k, i) => `<button data-act="gfx" data-v="${i}" aria-pressed="${S.gfx === i}">${t(k)}</button>`).join('')}</div></fieldset><p class="credit">${esc(t('madeBy', AUTHOR))}</p>`; },
  // ---- bike shop ----
  casa(i) {
    if (this.cur === 'casa') i ??= this.view; else { this.show('casa'); i = BIKES.findIndex(b => b.id === S.bike); } this.view = i = (i + BIKES.length) % BIKES.length; const b = BIKES[i], own = S.bikes[b.id], on = S.bike === b.id; this.garage.open(b.id, true); this.roll($('#cwallet'), S.coins);
    $('#cName').textContent = b.name; $('#cKind').textContent = `${tr(b.kind)}, ${b.cc}cc`; $('#cNote').textContent = tr(b.note); $('#cBars').innerHTML = [['sTop', .3 + b.speed * 2.1], ['sGrip', .35 + b.grip * 3.6]].map(([k, v]) => `<div><span>${t(k)}</span><i><u style="width:${Math.min(100, v * 100)}%"></u></i></div>`).join('');
    const B = $('#cBuy'); B.disabled = on; B.dataset.buy = 'bike:' + b.id; this.cta(B, on, own, b.price); $('#cDots').innerHTML = BIKES.map((x, j) => `<i class="${j === i ? 'on' : S.bikes[x.id] ? 'own' : ''}"></i>`).join('');
  },
  // ---- riders ----
  async tauhan(i) {
    if (this.cur === 'tauhan') i ??= this.view; else { this.show('tauhan'); i = CHARS.findIndex(c => c.id === S.char); this.faceX = undefined; this.garage.empty(); } this.view = i = (i + CHARS.length) % CHARS.length; const c = CHARS[i], own = S.chars[c.id], on = S.char === c.id; this.roll($('#hwallet'), S.coins);
    $('#hName').textContent = c.name; $('#hNote').textContent = tr(c.note); const F = $('#faces'); F.innerHTML = CHARS.map((x, j) => `<button role="option" data-act="face" data-v="${j}" aria-selected="${j === i}" aria-label="${x.name}"${S.chars[x.id] ? '' : ' class="no"'} style="background-image:url(img/char-${x.id}.jpg)"></button>`).join('');
    const e = F.children[i], want = e.offsetLeft - (F.clientWidth - e.offsetWidth) / 2; if (this.faceX === undefined) F.scrollLeft = want; else { F.scrollLeft = this.faceX; F.scrollTo({ left: want, behavior: 'smooth' }); } this.faceX = want; const B = $('#hBuy'); B.dataset.buy = 'char:' + c.id; this.cta(B, on, own, c.price);
    await loadStand(c.id); if (this.cur === 'tauhan' && this.view === i && this.garage.who !== c.id) this.garage.person(c.id);
  },
  // The one button under a bike or a rider: Buy for a price, Use, or In use.
  cta(B, on, own, price) { B.disabled = on; B.className = own ? 'cta use' : 'cta'; B.textContent = on ? t('inUseC') : own ? t('useC') : t('buy', peso(price)); },
  async wear(id) { S.char = id; save(); this.tauhan(this.view); await loadChar(id); if (S.char === id) this.game.rebuild(); },
  // ---- garage ----
  // Tapping a part only tries it on. Money moves in one place: confirm() after the price is tapped.
  change(act) { // "concept:thai" or "color:paint:3" -> what the bike would look like, what it costs, what it is called
    const [k0, k, v] = act.split(':'), L = { ...look() };
    if (k0 === 'concept') { const c = CONCEPTS.find(x => x.id === k); return { look: { ...L, ...(c.look || stockLook(S.bike)) }, price: c.price && !S.own['c:' + k] ? c.price : 0, name: tr(c.name) }; }
    const i = +v, part = PARTS.find(x => x.key === k), slot = COLOR_SLOTS.find(x => x[0] === k); L[k] = i; return { look: L, price: this.has(k, i) ? 0 : k0 === 'color' ? 120 : part.opts[i][1], name: k0 === 'color' ? `${tr(slot[1])}: ${PAINTS[i][0]}` : `${tr(part.label)}: ${tr(part.opts[i][0])}` };
  },
  tryOn(act) { const c = this.change(act); sfx('tap'); if (!c.price) { this.trying = null; S.looks[S.bike] = c.look; save(); this.game.rebuild(); this.garage.rebuild(); } else { this.trying = this.trying === act ? null : act; this.garage.rebuild(this.trying && c.look); } this.keepScroll(() => this.talyer(), act); },
  keepScroll(f, act) { const y = $('#shelf').scrollTop; f(); $('#shelf').scrollTop = y; if (act) document.querySelector(`[data-try="${act}"]`)?.focus({ preventScroll: true }); },
  talyer(tab = this.tab) {
    if (this.cur !== 'talyer' || tab !== this.tab) { this.trying = null; const fresh = this.cur !== 'talyer'; this.tab = tab; if (fresh) this.show('talyer'); this.garage.open(S.bike, false); }
    this.roll($('#gwallet'), S.coins); for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', b.dataset.tab === tab);
    const L = look(), B = $('#shelf'), T = this.trying, price = (act, p) => `<button class="price" data-buy="${act}">${peso(p)}</button>`, lv = (l, n) => `<i class="lv">${Array.from({ length: n }, (_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</i>`, bar = $('#trybar');
    bar.hidden = !T; if (T) { const c = this.change(T); $('#tryN').textContent = t('trying', c.name); $('#tryB').dataset.buy = T; $('#tryB').textContent = peso(c.price); }
    if (tab === 'konsepto') B.innerHTML = CONCEPTS.map(c => { const act = 'concept:' + c.id, k = c.look || stockLook(S.bike), on = Object.keys(k).every(x => k[x] === L[x]), p = this.change(act).price; return `<div class="item${on ? ' sel' : ''}${T === act ? ' try' : ''}"><button class="go" data-try="${act}"><i class="sw">${['paint', 'accent', 'rim'].map(x => `<u style="background:${PAINTS[k[x]][1]}"></u>`).join('')}</i><b>${tr(c.name)}</b><span>${tr(c.place)}. ${tr(c.note)}</span></button>${on ? `<em class="on">${t('using')}</em>` : p ? price(act, p) : `<em class="own">${t('owned')}</em>`}</div>`; }).join('');
    if (tab === 'kulay') B.innerHTML = COLOR_SLOTS.map(([k, n]) => `<fieldset><legend>${tr(n)}</legend>${PAINTS.map(([nm, c], i) => { const act = `color:${k}:${i}`; return `<button class="dot${L[k] === i ? ' sel' : ''}${T === act ? ' try' : ''}" style="--c:${c}" data-try="${act}" aria-label="${tr(n)}: ${nm}${this.has(k, i) ? '' : ', ₱120'}">${this.has(k, i) || L[k] === i ? '' : '<s></s>'}</button>`; }).join('')}</fieldset>`).join('') + `<p class="hint">${t('colorHint')}</p>`;
    if (tab === 'piyesa') B.innerHTML = PARTS.map(p => `<fieldset><legend>${tr(p.label)}</legend>${p.opts.map(([n, c], i) => { if (c < 0) return ''; const act = `part:${p.key}:${i}`, own = this.has(p.key, i) || !c; return `<span class="chip${L[p.key] === i ? ' sel' : ''}${T === act ? ' try' : ''}"><button data-try="${act}">${tr(n)}</button>${own ? '' : price(act, c)}</span>`; }).join('')}</fieldset>`).join('');
    if (tab === 'lakas') B.innerHTML = UPGRADES.map(u => { const l = S.up[u.key] || 0; return `<div class="item"><div><b>${tr(u.name)}</b><span>${tr(u.what)}</span>${lv(l, 5)}</div>${l > 4 ? `<em class="own">${t('maxed')}</em>` : price('up:' + u.key, u.cost[l])}</div>`; }).join('');
    if (tab === 'gadget') B.innerHTML = [['stock:helmets', t('spare'), t('spareSub', S.helmets), 80], ['stock:pleas', t('pleaItem'), t('pleaItemSub', S.pleas), 250]].map(([a, n, d, p]) => `<div class="item"><div><b>${n}</b><span>${d}</span></div>${price(a, p)}</div>`).join('') + Object.entries(GADGETS).map(([k, g]) => { const l = S.gad[k] || 0; return `<div class="item"><div><b>${tr(g.name)}</b><span>${t('lasts', tr(g.what), Math.round(gadgetTime(k, l) * 10) / 10)}</span>${lv(l, 4)}</div>${l > 3 ? `<em class="own">${t('maxed')}</em>` : price('gad:' + k, g.cost[l])}</div>`; }).join('');
  },
  has(k, i) { return S.own[k + ':' + i] || stockLook(S.bike)[k] === i || CONCEPTS.some(c => c.look && S.own['c:' + c.id] && c.look[k] === i); },
  // What a purchase is, before anything is spent.
  offer(act) {
    const [k0, k] = act.split(':'); if (k0 === 'char') return { name: charOf(k).name, price: S.chars[k] ? 0 : charOf(k).price }; if (k0 === 'bike') return { name: bikeOf(k).name, price: S.bikes[k] ? 0 : bikeOf(k).price };
    if (k0 === 'up') { const u = UPGRADES.find(x => x.key === k), l = S.up[k] || 0; return { name: `${tr(u.name)} ${l + 1}`, price: u.cost[l] }; } if (k0 === 'gad') { const l = S.gad[k] || 0; return { name: `${tr(GADGETS[k].name)} ${l + 1}`, price: GADGETS[k].cost[l] }; }
    if (k0 === 'stock') return k === 'pleas' ? { name: t('pleaItem'), price: 250 } : { name: t('spare'), price: 80 }; const c = this.change(act); return { name: c.name, price: c.price };
  },
  buy(act) { // opens the question; nothing is bought yet
    const [k0, k] = act.split(':'); if (k0 === 'map') { S.map = k; save(); sfx('tap'); return this.home(); } const o = this.offer(act);
    if (!o.price) { if (k0 === 'char') { sfx('tap'); return this.wear(k); } if (k0 === 'bike') { sfx('tap'); S.bike = k; save(); this.game.rebuild(); this.casa(this.view); } return; }
    if (['concept', 'color', 'part'].includes(k0) && this.trying !== act) { this.trying = act; this.garage.rebuild(this.change(act).look); this.keepScroll(() => this.talyer()); }
    const ok = S.coins >= o.price; this.asking = act; sfx(ok ? 'tap' : 'no'); $('#askT').textContent = ok ? t('askT', o.name) : t('askShort'); $('#askP').textContent = peso(o.price); $('#askW').textContent = peso(S.coins); $('#askA').textContent = ok ? peso(S.coins - o.price) : t('short', peso(o.price - S.coins)); $('#askL').textContent = ok ? t('askAfter') : ''; $('#askYes').hidden = !ok; $('#askNo').textContent = t(ok ? 'cancel2' : 'close'); $('#ask').hidden = false; $(ok ? '#askNo' : '#askNo').focus({ preventScroll: true });
  },
  unask() { this.asking = null; $('#ask').hidden = true; },
  confirm() {
    const act = this.asking; if (!act) return; const o = this.offer(act), [k0, k, v] = act.split(':'); this.unask(); if (!o.price || S.coins < o.price) return; S.coins -= o.price; sfx('buy');
    if (k0 === 'char') { S.chars[k] = 1; this.wear(k); return this.toast(t('boughtC', charOf(k).name), 'good'); }
    if (k0 === 'bike') { S.bikes[k] = 1; S.bike = k; save(); this.game.rebuild(); this.casa(this.view); return this.toast(t('bought'), 'good'); }
    if (k0 === 'up') S.up[k] = (S.up[k] || 0) + 1; else if (k0 === 'gad') S.gad[k] = (S.gad[k] || 0) + 1; else if (k0 === 'stock') S[k]++; else { S.looks[S.bike] = this.change(act).look; S.own[k0 === 'concept' ? 'c:' + k : k + ':' + v] = 1; this.trying = null; }
    save(); this.game.rebuild(); this.garage.rebuild(); this.keepScroll(() => this.talyer()); this.toast(t('got', o.name), 'good');
  },
  setName(v) { S.name = v.replace(/[^\p{L}\p{N} ._-]/gu, '').trim().slice(0, 14); save(); },
  // Waits for a map's pictures before the ride starts. Shows a note only if that takes a moment.
  async enter(maps, start, riders = [], stands = []) { if (this.entering) return; this.entering = true; const w = $('#wait'), tm = setTimeout(() => { w.hidden = false; }, 160); await new Promise(r => setTimeout(r, 20)); try { await Promise.all([this.game.track.warm(maps), ...riders.map(v => loadChar(v.char)), ...stands.map(loadStand)]); } finally { clearTimeout(tm); w.hidden = true; this.entering = false; } start(); },
  // ---- every button on the page lands here ----
  act(a, el) {
    const g = this.game, set = (k, v) => { S[k] = v; save(); this.settings(); }; sfx('tap');
    ({
      run: () => this.enter(g.places(), () => g.startRun(), [], ['cops', S.char]), home: () => this.home(), karera: () => this.karera(), talyer: () => this.talyer(), casa: () => this.casa(), board: () => this.board(), utos: () => this.utos(), mapa: () => this.mapa(), settings: () => this.settings(), tauhan: () => this.tauhan(), face: () => this.tauhan(+el.dataset.v), garahe: () => { this.shutter(); this[this.last || 'tauhan'](); }, pot: () => { const p = +el.dataset.v; if (S.coins < p) { sfx('no'); return this.toast(t('potShort', peso(p)), 'bad'); } S.pot = p; save(); this.pots(); }, prev: () => this.casa(this.view - 1), next: () => this.casa(this.view + 1),
      baon: () => { const n = claimBaon(); if (n) { sfx('buy'); this.toast(t('dailyGot', peso(n), S.streak), 'good'); } this.refresh(); }, uclaim: () => { const n = claimSet(); this.utos(); if (n) { sfx('buy'); this.toast(t('claimed', peso(n), S.level), 'good'); } },
      again: () => this.enter(g.places(), () => { this.leaveTicket(); g.startRun(); }, [], ['cops', S.char]), bahay: () => { this.leaveTicket(); this.home(); }, plea: () => { g.revive(); this.toast(t('pleaOk'), 'good'); },
      online: () => { this.setName($('#nameIn').value); this.search(''); }, vsai: () => { this.setName($('#nameIn').value); const s = raceSeed(), b = bots(3, 0, false, S.pot); this.enter([raceMap(s)], () => this.race(s, b, null, S.pot), b); },
      leave: () => { this.lobby?.close(); this.lobby = null; this.net?.close(); this.net = null; this.karera(); }, route: () => { S.rmap = el.dataset.v; save(); const x = $('#routes').scrollLeft; this.routes(); $('#routes').scrollLeft = x; },
      create: () => { this.setName($('#nameIn').value); this.search(newCode(), true); }, copy: () => { navigator.clipboard?.writeText($('#codeBig').textContent).then(() => this.toast(t('copied'), 'good'), () => { }); },
      room: () => { const c = $('#codeIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); if (c.length < 4) { sfx('no'); this.toast(t('codeBad'), 'bad'); return $('#codeIn').focus(); } this.setName($('#nameIn').value); this.search(c); }, startNow: () => { if (this.lobby.seen.size < 2) this.lobby.finish('alone'); else this.lobby.start(); }, rematch: () => { this.net?.close(); this.net = null; g.home(); this.karera(); },
      pause: () => this.pause(true), resume: () => this.pause(false), quit: () => { this.pause(false); if (g.mode === 'race' || g.mode === 'coast') S.run = this.entry = 0; if (g.mode === 'run') { S.coins += g.money; S.best = Math.max(S.best, Math.floor(g.score)); S.bestDist = Math.max(S.bestDist, Math.floor(g.track.dist)); save(); } this.home(); },
      helmet: () => g.useHelmet(), lang: () => { S.lang = el.dataset.v; translatePage(); set('lang', S.lang); }, sound: () => set('sound', +el.dataset.v), music: () => set('music', +el.dataset.v), gfx: () => { const v = +el.dataset.v; if (v === S.gfx) return; S.gfx = v; save(); location.reload(); },
      askYes: () => this.confirm(), askNo: () => this.unask(), tryOff: () => { this.trying = null; this.garage.rebuild(); this.keepScroll(() => this.talyer()); },
      tab: () => { this.talyer(el.dataset.tab); $('#shelf').scrollTop = 0; }, kind: () => { this.setName($('#nameIn2').value); this.board(el.dataset.kind); }, saveName: () => { this.setName($('#nameIn2').value); this.board(this.kind); },
    })[a]?.();
  },
};
