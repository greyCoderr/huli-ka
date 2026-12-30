// Signs are painted here in code. Everything else is a finished picture from tx/.
import { THREE, bendy, rng } from './kit.js';
import { grain, picture, HI, LIGHT } from './tx.js';
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LIGHT ? 1 : 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
function speckle(x, X, Y, W, H, n, r, dark = '0,0,0', light = '255,255,255', a = .09) { for (let i = 0; i < n * HI; i++) { x.fillStyle = `rgba(${r() > .5 ? dark : light},${r() * a})`; const s = (1 + r() * 2.5) / HI; x.fillRect(X + r() * W, Y + r() * H, s, s); } }

// ---- Hand-painted signs ----------------------------------------------------
const SIGNS = [
  ['CUBAO', '#fff', '#c8201c', 'via EDSA'], ['QUIAPO', '#ffd21f', '#123f94', 'via España'], ['BACLARAN', '#fff', '#0d6b3f', 'via Taft'], ['DIVISORIA', '#ffe14d', '#b3161a', 'via Recto'],
  ['VULCANIZING', '#c8201c', '#fff', 'open 24 hrs'], ['LUGAWAN', '#ffd21f', '#8a1512', 'ni Aling Nena'], ['SARI-SARI', '#123f94', '#fff', 'Load, yelo, itlog'], ['TALYER', '#efe9d8', '#1b1b1d', 'Change oil, tune up'],
  ['UKAY-UKAY', '#e3417b', '#fff', '₱35 pataas'], ['BARBERO', '#fff', '#123f94', 'Gupit pogi'], ['PISONET', '#1b1b1d', '#5fe08a', '5 mins ₱1'], ['LECHON MANOK', '#f07f13', '#fff', 'Bagong ihaw'],
  ['ISAW BBQ', '#8a1512', '#ffd21f', 'Betamax, Adidas'], ['BOTIKA', '#0d6b3f', '#fff', 'Generics'], ['BUKO JUICE', '#cfe8c8', '#0d4f2d', 'Fresh'], ['CARWASH', '#2d8fd1', '#fff', 'Motor ₱60'],
  ['BAWAL TUMAWID', '#d92fa0', '#fff', 'Nakamamatay'], ['HAPPY FIESTA', '#ffd21f', '#c8201c', 'Viva San Juan!'], ['CHECKPOINT', '#fff', '#c8201c', 'Hinto. Dahan-dahan'], ['DAAN SARADO', '#f07f13', '#1b1b1d', 'Road works ahead'],
  ['PULIS', '#1c3f8f', '#fff', ''], ['BASTA DRIVER', '#1b1b1d', '#ffd21f', 'sweet lover'], ['GOD BLESS', '#c8201c', '#fff', 'our trip'], ['KATAS NG SAUDI', '#0d6b3f', '#ffe14d', ''],
  ['TAXI', '#fff', '#1b1b1d', ''], ['BAYAN EXPRESS', '#ffd21f', '#123f94', 'Aircon bus'], ['HAKOT TRUCKING', '#b3161a', '#fff', 'Bulacan'], ['TODA 143', '#2d8fd1', '#fff', 'Bawal ang utang'],
  ['BARYA LANG', '#fff', '#c8201c', 'po sa umaga'], ['SKYWAY', '#0d6b3f', '#fff', 'Keep left'], ['BIGASAN', '#e9e4d6', '#0d6b3f', 'Bigas ₱45'], ['TERMINAL', '#123f94', '#ffd21f', 'Pila po tayo'],
  ['CALAUAG', '#0b6e3f', '#fff', 'Quezon'], ['GUINAYANGAN', '#0b6e3f', '#fff', 'Quezon'], ['TAGKAWAYAN', '#0b6e3f', '#fff', 'Quezon'], ['DEL GALLEGO', '#0b6e3f', '#fff', 'Camarines Sur'],
  ['RAGAY', '#0b6e3f', '#fff', 'Camarines Sur'], ['LUPI', '#0b6e3f', '#fff', 'Camarines Sur'], ['SIPOCOT', '#0b6e3f', '#fff', 'Camarines Sur'], ['NAGA', '#0b6e3f', '#fff', 'Camarines Sur'],
  ['WELCOME TO SIPOCOT', '#123f94', '#ffe14d', 'Marhay na pag-abot!'], ['SIPOCOT STATION', '#fff', '#123f94', 'since 1930'], ['PLAZA RIZAL', '#efe9d8', '#0d4f2d', 'Sipocot'], ['EGG BASKET', '#ffe9a8', '#8a4a12', 'of Camarines Sur'],
  ['NATIVE MANOK', '#c8201c', '#ffe14d', 'Itlog at manok'], ['HUNDRED STEPS', '#0d6b3f', '#fff', 'Brgy. Impig'], ['POLICE STATION', '#1c3f8f', '#fff', 'Sipocot'], ['PUBLIC MARKET', '#2d8fd1', '#fff', 'Isda, gulay, karne'],
  ['LUBAK AHEAD', '#ffc21a', '#1b1b1d', 'Dahan-dahan'], ['ONE LANE', '#f07f13', '#1b1b1d', 'Stop and go'], ['PILI NUTS', '#0d6b3f', '#ffe14d', 'Pasalubong'], ['PINANGAT', '#8a4a12', '#fff', 'Bicol Express'],
  ['AYALA AVE', '#0b6e3f', '#fff', 'Makati'], ['EDSA', '#0b6e3f', '#fff', 'Quezon City'], ['BGC', '#0b6e3f', '#fff', 'Taguig'], ['ALABANG', '#0b6e3f', '#fff', 'Muntinlupa'],
  ['QUEZON AVE', '#0b6e3f', '#fff', 'Station'], ['KAPE', '#3b2417', '#f3dfc0', 'Barako at tsaa'], ['MILK TEA', '#e8b7c8', '#5b2333', 'Buy 1 take 1'], ['CONDO FOR SALE', '#fff', '#123f94', 'No down payment'],
  ['TAPSILOG', '#ffd21f', '#c8201c', 'Unli rice'], ['MOTOPARTS', '#1b1b1d', '#ff7a1a', 'Gulong at langis'], ['PANADERYA', '#f0c98a', '#6b2d0e', 'Pandesal'], ['TINAPA', '#6b2d0e', '#ffe14d', 'Tuyo, daing'],
  ['SANTA ELENA', '#0b6e3f', '#fff', 'Camarines Norte'], ['SIPOCOT NATL HIGH SCHOOL', '#0b7a47', '#fff', 'Brgy. Tara'], ['MUNICIPAL HALL', '#f3efe4', '#123f94', 'Bayan ng Sipocot'], ['ST. THERESE PARISH', '#f3efe4', '#8a1512', 'Brgy. Tara'],
  ['TARA', '#0b6e3f', '#fff', 'Sipocot'], ['SIPOCOT BRIDGE', '#0b6e3f', '#fff', 'Dahan-dahan'], ['SAN JUAN AVE', '#0b6e3f', '#fff', 'Centro'], ['SOUTH CENTRO', '#0b6e3f', '#fff', 'Sipocot'],
  ['NORTH CENTRO', '#0b6e3f', '#fff', 'Sipocot'], ['IMPIG', '#0b6e3f', '#fff', 'Sipocot'], ['GASOLINAHAN', '#fff', '#c8201c', 'Full tank po?'], ['BANGKO', '#0b7a47', '#fff', 'ATM'],
  ['JOLLY BIDA', '#d8161c', '#fff', 'Bida ang saya'], ['MCDOY', '#b3141a', '#ffc91f', 'Drive-thru'], ['CHOW HARI', '#c8161a', '#fff', 'Pancit at siomai'], ['BIGGZ DINER', '#0b6e3f', '#ffd21f', 'Since dati pa'],
  ['CBSUA SIPOCOT', '#0b7a47', '#ffe14d', 'Central Bicol State University of Agriculture'], ['CBSUA NAME', '', '', '', 'cbsua'], ['ALTEZA', '#0b6e3f', '#fff', 'Sipocot'], ['BOLO SUR', '#0b6e3f', '#fff', 'Sipocot'],
  ['BOLO NORTE', '#0b6e3f', '#fff', 'Sipocot'], ['CALAGBANGAN', '#0b6e3f', '#fff', 'Sipocot'], ['SOUTH VILLAZAR', '#0b6e3f', '#fff', 'Sipocot'], ['BANGUI', '#0b6e3f', '#fff', 'Ilocos Norte'],
  ['SOUVENIRS', '#ffd21f', '#123f94', 'Windmill keychain'], ['KAPURPURAWAN', '#6b4a2a', '#fff', 'Rock formation'], ['PAROLA', '#6b4a2a', '#fff', 'Burgos'], ['EMPANADA', '#f07f13', '#fff', 'Batac style'],
  ['BAGNET', '#8a1512', '#ffd21f', 'Longganisa'], ['VAN TERMINAL', '#123f94', '#fff', 'Naga, Daet'], ['CENTRAL SCHOOL', '#0b7a47', '#fff', 'Sipocot'], ['NORTH VILLAZAR', '#0b6e3f', '#fff', 'Sipocot'], ['MANILA', '#0b6e3f', '#fff', 'Andaya Highway, kaliwa'],
  ['WATZONS', '#0a7f86', '#fff', 'parmasya'], ['SOWTSTAR', '#1273c8', '#fff', 'botika'], ['PINTURA', '#ffd21f', '#c8201c', 'Paint and hardware'], ['HOTEL', '#17181b', '#ffd21f', 'Bukas 24 hours'],
  ['STODA', '#e8641b', '#fff', 'Sipocot'], ['CULTURAL HALL', '#0b7a47', '#ffe14d', 'CBSUA Sipocot'], ['NATL HIGH', '#0b7a47', '#fff', 'Sipocot'], ['MERKADO', '#c8201c', '#fff', 'North Centro'],
  ['BARANGAY HALL', '#f3efe4', '#0b6e3f', 'Sipocot, Camarines Sur'], ['BOLO NORTE HS', '#0b7a47', '#fff', 'High School'], ['SACRED HEART HS', '#7a1f33', '#fff', 'Calagbangan'], ['VILLAZAR NHS', '#0b7a47', '#fff', 'National High School'],
  ['ALFELOR COLLEGE', '#123f94', '#fff', 'South Centro'], ['WAITING SHED', '#ffd21f', '#123f94', 'Proyekto ng barangay'], ['DISTRICT HOSPITAL', '#f3f6f4', '#0b6e3f', 'Sipocot'], ['ITLOG', '#ffd21f', '#8a1512', 'Fresh, per tray'],
  // Sipocot shops in their real order. Sound-alike names, no real logos.
  ['PALAWIN SANGLAAN', '#f7d21e', '#c8161a', 'Padala, sangla'], ['SEBUWANA', '#1448b8', '#ffd21f', 'Sanglaan at padala'], ['EM LULYER', '#c8161a', '#fff', 'Kwarta padala'], ['TAMBUNTINGGA', '#8a1512', '#ffe14d', 'Pawnshop'],
  ['GINTO NG BAYAN', '#0d6b3f', '#ffd21f', 'Pawnshop'], ['LUPA BANGKO', '#0b7a47', '#fff', 'ATM'], ['PAMPLONA BANGKO', '#123f94', '#fff', 'Rural bank'], ['KARD BANGKO', '#1273c8', '#fff', 'ATM'],
  ['POST OFFICE', '#c8161a', '#fff', 'Sipocot 4408'], ['7-ILEBEN', '#f3f6f4', '#0b7a47', 'Bukas 24 hours'], ['TITO ELOY STORE', '#f07f13', '#fff', 'Convenience store'], ['BAGONG BOTIKA', '#0a7f86', '#fff', 'Sipocot'],
  ['TJP BOTIKA', '#c8161a', '#fff', 'Generics'], ['INTERNET CAFE', '#17181b', '#5fe08a', 'Print, scan, laro'], ['KOBYAN GAS', '#0d6b3f', '#ffe14d', 'Diesel, unleaded'], ['KEYGAS', '#f07f13', '#fff', 'Full tank po?'],
  ['SHELA GAS', '#ffd21f', '#c8161a', 'Full tank po?'], ['PITRONG GAS', '#123f94', '#fff', 'Full tank po?'], ['MILYAHE GAS', '#1b1b1d', '#ffd21f', 'Full tank po?'], ['TARA ELEM SCHOOL', '#0b7a47', '#fff', 'Brgy. Tara'],
  ['SUNDALO', '#4b5a34', '#fff', 'Kampo'], ['BUS STOP', '#1448b8', '#fff', 'Sakayan'],
  // cut-outs: anything not painted is see-through
  ['HALL NAME', '', '', '', 'hall'], ['PARK NAME', '', '', '', 'park'], ['LATTICE', '', '', '', 'lattice'], ['RAILS', '', '', '', 'rails'],
  ['START', '', '', '', 'start'], ['FINISH', '', '', '', 'finish'], ['CHEVRON', '', '', '', 'chevron'], ['SEAL', '', '', '', 'seal'], ['WATAWAT', '', '', '', 'flag'], ['WATAWAT B', '', '', '', 'flagB'],
];
export const signId = n => Math.max(0, SIGNS.findIndex(s => s[0] === n));
const SG = HI > 1 ? 1.5 : 1, [sg, sx] = mk(1024 * SG, 2560 * SG); sx.scale(SG, SG); const sgT = tex(sg);
export const signs = { cols: 4, rows: 40, pad: .0012, mat: bendy(new THREE.MeshLambertMaterial({ map: sgT, alphaTest: .5, side: THREE.DoubleSide })) };
const word = (x, t, px, X, Y, max, font = 'BarlowSC', w = 700) => { x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${w} ${px}px ${font}, serif`; const m = x.measureText(t).width; if (m > max) x.font = `${w} ${px * max / m}px ${font}, serif`; x.fillText(t, X, Y); };
// The Philippine flag: white triangle at the pole side with three stars and the eight-rayed sun, blue above, red below
const flagArt = (x, back) => { x.save(); if (back) { x.translate(256, 0); x.scale(-1, 1); } x.scale(2, 1); x.fillStyle = '#0038a8'; x.fillRect(0, 0, 128, 32); x.fillStyle = '#ce1126'; x.fillRect(0, 32, 128, 32); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 0); x.lineTo(55.4, 32); x.lineTo(0, 64); x.fill(); x.fillStyle = '#fcd116';
  const cx = 18.5; x.beginPath(); x.arc(cx, 32, 6.4, 0, 7); x.fill(); for (let i = 0; i < 8; i++) for (const [o, l] of [[-.17, 11.2], [0, 12.6], [.17, 11.2]]) { const a = i * .7854 + o, c = Math.cos(a), s = Math.sin(a); x.beginPath(); x.moveTo(cx + c * l, 32 + s * l); x.lineTo(cx + c * 6 - s * 1.2, 32 + s * 6 + c * 1.2); x.lineTo(cx + c * 6 + s * 1.2, 32 + s * 6 - c * 1.2); x.fill(); }
  for (const [sx_, sy, ro] of [[5.6, 9.6, .5], [5.6, 54.4, -.5], [46.6, 32, 1.571]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = ro - 1.571 + i * .6283, q = i % 2 ? 1.7 : 4.3; x[i ? 'lineTo' : 'moveTo'](sx_ + Math.cos(a) * q, sy + Math.sin(a) * q); } x.fill(); } x.restore(); };
const ART = {
  flag(x) { flagArt(x); }, flagB(x) { flagArt(x, 1); },
  hall(x) { x.fillStyle = '#7a1f33'; word(x, 'PAMAHALAANG BAYAN NG', 14, 128, 9, 190); x.font = '900 34px Georgia, serif'; word(x, 'SIPOCOT', 34, 128, 33, 200, 'Georgia', 900); word(x, 'CAM. SUR', 13, 128, 56, 120, 'Georgia', 700); },
  cbsua(x) { x.fillStyle = '#26343a'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['CENTRAL BICOL STATE', 'UNIVERSITY OF', 'AGRICULTURE', 'SIPOCOT CAMPUS'].forEach((t, i) => { x.save(); x.font = '700 15px BarlowSC, sans-serif'; const w = x.measureText(t).width; x.translate(128, 8.6 + i * 16); x.scale(246 / w, 1); x.fillText(t, 0, 0); x.restore(); }); },
  park(x) { x.fillStyle = '#f4f4f0'; word(x, 'SIPOCOT PARK', 52, 128, 34, 246, 'Georgia', 900); },
  lattice(x) { x.strokeStyle = '#efeee8'; x.lineWidth = 5; for (let i = 0; i < 8; i++) { const c = i * 32 + 16; x.strokeRect(c - 14, 4, 28, 56); x.beginPath(); x.arc(c, 32, 11, 0, 7); x.moveTo(c - 14, 4); x.lineTo(c + 14, 60); x.moveTo(c + 14, 4); x.lineTo(c - 14, 60); x.stroke(); } x.fillStyle = '#f3f2ec'; x.fillRect(0, 0, 256, 5); x.fillRect(0, 58, 256, 6); },
  rails(x) { x.fillStyle = '#8b8377'; for (let i = 0; i < 6; i++) x.fillRect(0, 4 + i * 11, 256, 4.5); x.fillRect(0, 0, 7, 64); x.fillRect(249, 0, 7, 64); },
  start(x) { x.fillStyle = '#c8161a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; word(x, 'SIMULA', 46, 128, 35, 220, 'Sansita', 900); },
  finish(x) { for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); } x.fillStyle = '#f5b80f'; x.fillRect(44, 10, 168, 44); x.fillStyle = '#111'; word(x, 'FINISH', 40, 128, 34, 150, 'Sansita', 900); },
  chevron(x) { x.fillStyle = '#c8161a'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(i * 52 + 8, 0); x.lineTo(i * 52 + 32, 0); x.lineTo(i * 52 + 58, 32); x.lineTo(i * 52 + 32, 64); x.lineTo(i * 52 + 8, 64); x.lineTo(i * 52 + 34, 32); x.fill(); } },
  seal(x) { x.fillStyle = '#efeee8'; x.beginPath(); x.arc(128, 32, 31, 0, 7); x.fill(); x.strokeStyle = '#8f8a78'; x.lineWidth = 2.5; for (const q of [29, 19]) { x.beginPath(); x.arc(128, 32, q, 0, 7); x.stroke(); } x.fillStyle = '#9a917a'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.fillRect(127 + Math.cos(a) * 24, 31 + Math.sin(a) * 24, 2.4, 2.4); } x.beginPath(); x.moveTo(128, 18); x.lineTo(138, 42); x.lineTo(118, 42); x.fill(); },
};
export function paintSigns() {
  const r = rng(9), W = 256, H = 64; SIGNS.forEach(([t, bg, fg, sub, art], i) => {
    const x = i % 4 * W, y = (i / 4 | 0) * H; if (art) { sx.save(); sx.beginPath(); sx.rect(x, y, W, H); sx.clip(); sx.translate(x, y); ART[art](sx); sx.restore(); return; } sx.save(); sx.beginPath(); sx.rect(x, y, W, H); sx.clip(); sx.fillStyle = bg; sx.fillRect(x, y, W, H); speckle(sx, x, y, W, H, 160, r, '0,0,0', '255,255,255', .12); grain(sx, x, y, W, H, 200, .22);
    sx.strokeStyle = fg; sx.lineWidth = 2; sx.beginPath(); sx.roundRect(x + 5, y + 5, W - 10, H - 10, 7); sx.stroke(); sx.fillStyle = fg; sx.textAlign = 'center'; sx.textBaseline = 'middle';
    let s = sub ? 35 : 43; sx.font = `italic 900 ${s}px Sansita, serif`; const w = sx.measureText(t).width; if (w > W - 30) s *= (W - 30) / w; sx.font = `italic 900 ${s}px Sansita, serif`; sx.fillText(t, x + W / 2, y + (sub ? 27 : 34));
    if (sub) { let k = 15; sx.font = `700 ${k}px Kalam, cursive`; const sw = sx.measureText(sub).width; if (sw > W - 22) k *= (W - 22) / sw; sx.font = `700 ${k}px Kalam, cursive`; sx.fillText(sub, x + W / 2, y + 51); } { const g = sx.createLinearGradient(0, y, 0, y + H); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,20,10,.22)'); sx.fillStyle = g; sx.fillRect(x, y, W, H); for (let j = 0; j < 5; j++) { const rx = x + r() * W; sx.fillStyle = `rgba(70,40,20,${.05 + r() * .1})`; sx.fillRect(rx, y + H - 8 - r() * 26, 1.5, 34); } } sx.restore();
  }); sgT.needsUpdate = true;
}

// ---- Building fronts -------------------------------------------------------------
// tx/fronts.webp: one modelled wall per cell. tx/lights.webp: the same walls with only the lamps on, for night maps.
// The see-through channel marks bare plaster, so one picture can be painted any colour (see `tint`).
export const F = { flat: 0, shop: 1, shutter: 2, wall: 3, glass: 4, grid: 5, condo: 6, bgc: 7, house: 8, wood: 9, mall: 10, church: 11, roof: 12, cafe: 13, school: 14, station: 15, hall: 16, diner: 17, raw: 18, tin: 19, hallN: 20, botika: 21, roofT: 22, court: 23, nipa: 24, flat2: 25, eatery: 26, capiz: 27 };
// Real size of each cell in metres, and how many bays and floors it can be cut into.
export const SIZE = { [F.flat]: [9, 9, 3, 3], [F.shop]: [6, 3.1, 1, 1], [F.shutter]: [6, 3.1, 1, 1], [F.wall]: [7, 6, 1, 2], [F.glass]: [13, 13, 8, 8], [F.grid]: [13, 13, 6, 8], [F.condo]: [13, 12.8, 4, 4], [F.bgc]: [13, 13, 4, 4], [F.house]: [8, 3.2, 1, 1], [F.wood]: [5.4, 3, 1, 1], [F.mall]: [14, 14, 1, 1], [F.church]: [8, 6, 2, 2], [F.roof]: [6, 6, 3, 3], [F.cafe]: [8, 3.4, 1, 1], [F.school]: [10, 7, 4, 2], [F.station]: [14, 3.4, 6, 1], [F.hall]: [12, 8, 4, 2], [F.diner]: [9, 3.4, 1, 1], [F.raw]: [6, 6, 2, 2], [F.tin]: [4, 2.5, 1, 1], [F.hallN]: [12.7, 10.2, 1, 1], [F.botika]: [7, 3.4, 1, 1], [F.roofT]: [6, 6, 2, 2], [F.court]: [26, 6.6, 1, 1], [F.nipa]: [5, 4, 2, 2], [F.flat2]: [9, 9, 2, 3], [F.eatery]: [7, 3.3, 1, 1], [F.capiz]: [7, 3.4, 1, 1] };
const wallMat = bendy(new THREE.MeshLambertMaterial({ map: picture('fronts.webp', { aniso: 2 }), side: THREE.DoubleSide }));
// Lamps behind the windows. The extra picture is only read on night maps.
export function nightWalls(on) { const m = on ? picture('lights.webp') : null; if (wallMat.emissiveMap === m) return; wallMat.emissiveMap = m; wallMat.emissive.set(on ? '#ffffff' : '#000000'); wallMat.needsUpdate = true; }
{ const f = wallMat.onBeforeCompile; wallMat.customProgramCacheKey = () => 'wall'; wallMat.onBeforeCompile = s => { f(s); s.vertexShader = 'attribute vec3 tint; varying vec3 vTint;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTint = tint;'); s.fragmentShader = 'varying vec3 vTint;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(vec3(1.), vTint, clamp((1. - diffuseColor.a) * 2., 0., 1.)); diffuseColor.a = 1.;'); }; }
export const fronts = { cols: 4, rows: 7, pad: .0008, tint: true, mat: wallMat };

// ---- Plants and people: cut-out pictures ---------------------------------------------
export const G = { palm: 0, palm2: 1, mango: 2, acacia: 3, banana: 4, bamboo: 5, grass: 6, rice: 7, bush: 8, bougain: 9, pandan: 10, hedge: 11 };
export const WIDE = [.725, .72, 1.35, 1.66, 1.11, 1.14, 2.0, 4.1, 1.68, 1.68, 1.82, 5.1]; // width for one metre of height
const leaf = bendy(new THREE.MeshLambertMaterial({ map: picture('plants.webp', { aniso: 2 }), alphaTest: .42, side: THREE.DoubleSide }), false, true);
{ const f = leaf.onBeforeCompile; leaf.onBeforeCompile = s => { f(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'vec2 lod = fwidth(vMapUv) * 2048.; diffuseColor.a *= 1. + .3 * max(0., log2(max(lod.x, lod.y)));\n#include <alphatest_fragment>'); }; } // keeps thin leaves from vanishing far away
export const plants = { cols: 4, rows: 4, pad: .0012, mat: leaf };
// Eight people share the bottom row, two to a cell. n picks one.
export const person = (q, n, x, z, h = 1.8, ry = 0, y = 0) => q.add(12 + (n >> 1), h / 2, h, x, y + h / 2 - .02, z, ry, 0, [0, .8, .6], { sub: [n % 2 / 2, 0, n % 2 / 2 + .5, 1] });

// ---- Road, ground and sky ---------------------------------------------------------------
export const roadMat = kind => bendy(new THREE.MeshLambertMaterial({ map: picture(`road-${kind}.webp`, { repeat: true, aniso: 4 }) })); // one picture covers 10.8m x 20m, lane paint included
export const groundMat = kind => bendy(new THREE.MeshLambertMaterial({ map: picture(`g-${kind}.webp`, { repeat: true, aniso: 4 }), side: THREE.DoubleSide }));
export const skyTexture = M => picture(`sky-${M.id}.webp`, { soft: true });
