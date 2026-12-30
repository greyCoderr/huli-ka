// All the numbers and names you will want to tweak live here.
// Text pairs are [English, Tagalog].
export const LANES = [-3.9, -1.3, 1.3, 3.9];   // lane 0 is the counterflow lane
export const RACE_LENGTH = 1400;

export const PAINTS = [
  ['Pula', '#c8161a'], ['Dilaw', '#f7b500'], ['Asul', '#1448b8'], ['Berde', '#0b7a47'], ['Puti', '#f1efe9'], ['Itim', '#1b1c20'],
  ['Pink', '#e8387a'], ['Kahel', '#f06a10'], ['Ube', '#5f35a0'], ['Mint', '#7fd0b8'], ['Krema', '#efdfb0'], ['Pilak', '#aab2ba'], ['Tanso', '#54402f'],
];
// Sound-alike names. Rename freely here; the ids stay the same.
// Who made this game. Shown on the loading screen and in Settings. Change it to your name.
export const AUTHOR = 'GENARD DEV';
// speed / grip feed the riding; cc is shown to the player. look = colours from the dealer.
const c = (paint, accent, rim = 11, seat = 5, livery = 4) => ({ paint, accent, rim, seat, tire: 1, drop: 1, pipe: 0, mirror: 1, box: 0, livery, glow: 0 });
export const BIKES = [
  { id: 'alon', name: 'Vave 125', kind: ['Underbone', 'Underbone'], cc: 125, price: 0, speed: 0, grip: .02, look: c(0, 5, 5, 5, 0), note: ['Sips fuel, starts every morning, carries the whole family.', 'Tipid sa gas, andar agad sa umaga, kasya ang buong pamilya.'] },
  { id: 'umaga', name: 'Jorno 125', kind: ['Classic scooter', 'Classic scooter'], cc: 125, price: 2500, speed: .02, grip: .03, look: c(10, 4, 11, 7, 5), note: ['Round, slow to anger, best with coffee.', 'Bilog, kalmado, bagay sa kape.'] },
  { id: 'pitik', name: 'Klik 125', kind: ['Scooter', 'Scooter'], cc: 125, price: 3000, speed: .03, grip: .05, look: c(4, 5, 12, 5, 0), note: ['One flick of the wrist and it goes.', 'Isang pitik lang ng pulso, alis na.'] },
  { id: 'kargador', name: 'Barakko 175', kind: ['Backbone', 'Backbone'], cc: 175, price: 4500, speed: .05, grip: 0, look: c(5, 0, 11, 5, 4), note: ['Built for sidecars, sacks of rice and uphill roads.', 'Pang-sidecar, pang-sako ng bigas, pang-ahon.'] },
  { id: 'panalo', name: 'Winnar X 150', kind: ['Sport underbone', 'Sport underbone'], cc: 150, price: 5000, speed: .07, grip: .1, look: c(0, 4, 5, 5, 2), note: ['Sharp, light, always in a hurry.', 'Matalas, magaan, laging nagmamadali.'] },
  { id: 'asintado', name: 'Snyper 155', kind: ['Sport underbone', 'Sport underbone'], cc: 155, price: 5500, speed: .08, grip: .12, look: c(2, 7, 5, 5, 0), note: ['Aims at gaps other riders do not see.', 'Asintado sa singitan na hindi nakikita ng iba.'] },
  { id: 'hangin', name: 'Airnox 155', kind: ['Sport scooter', 'Sport scooter'], cc: 155, price: 7000, speed: .1, grip: .07, look: c(5, 7, 7, 5, 2), note: ['Fast as wind. Its owner may also be mahangin.', 'Mabilis na parang hangin. Minsan mahangin din ang may-ari.'] },
  { id: 'sagad', name: 'Enmaxx 155', kind: ['Maxi scooter', 'Maxi scooter'], cc: 155, price: 8000, speed: .1, grip: .04, look: c(4, 5, 5, 5, 0), note: ['Sofa seat, wide shoulders, no worries.', 'Parang sofa ang upuan, malapad ang balikat.'] },
  { id: 'silangan', name: 'Zontez 368', kind: ['Big scooter', 'Big scooter'], cc: 368, price: 14000, speed: .16, grip: .05, look: c(3, 5, 1, 5, 4), note: ['Big scooter, expressway legal.', 'Malaking scooter, pwede sa expressway.'] },
  { id: 'anino', name: 'Ninjo 400', kind: ['Sport bike', 'Sport bike'], cc: 400, price: 18000, speed: .2, grip: .13, look: c(3, 5, 5, 5, 3), note: ['You hear it after it has passed.', 'Lumampas na bago mo pa marinig.'] },
  { id: 'una', name: 'Ar-Wan 1000', kind: ['Superbike', 'Superbike'], cc: 1000, price: 32000, speed: .27, grip: .16, look: c(2, 5, 2, 5, 0), note: ['First off the line. That is also the plan.', 'Una sa arangkada, una sa dulo.'] },
  { id: 'lawin', name: 'Hayabuza 1300', kind: ['Hyperbike', 'Hyperbike'], cc: 1300, price: 40000, speed: .32, grip: .1, look: c(5, 1, 1, 5, 5), note: ['Long, heavy, and nothing catches it.', 'Mahaba, mabigat, walang makahabol.'] },
];
// tire: 0 thin 1 stock 2 fat | drop: 0 lifted 1 stock 2 slammed | pipe: 0 stock 1 canister 2 open pipe
// mirror: 0 none 1 stock 2 plenty | box: 0 none 1 top box | livery: see makeBike in models.js
export const stockLook = id => (BIKES.find(b => b.id === id) || BIKES[0]).look;
export const CONCEPTS = [
  { id: 'stock', name: ['Dealer stock', 'Stock'], place: ['Dealer', 'Casa'], price: 0, note: ['As it left the shop.', 'Galing casa, walang galaw.'], look: null },
  { id: 'pinoy', name: ['King of the Road', 'Hari ng Kalsada'], place: ['Philippines', 'Pilipinas'], price: 1200, note: ['A jeepney on two wheels: stripes, top box, too many mirrors.', 'Jeepney sa dalawang gulong: guhit, top box, sandamakmak na salamin.'], look: { paint: 0, accent: 1, rim: 11, seat: 2, tire: 1, drop: 1, pipe: 0, mirror: 2, box: 1, livery: 1, glow: 0 } },
  { id: 'malaysia', name: ['Belang', 'Belang'], place: ['Malaysia', 'Malaysia'], price: 1500, note: ['Race stripes, canister pipe, always washed.', 'Guhit na pang-karera, canister pipe, laging malinis.'], look: { paint: 4, accent: 2, rim: 7, seat: 5, tire: 1, drop: 1, pipe: 1, mirror: 1, box: 0, livery: 2, glow: 0 } },
  { id: 'indo', name: ['Ceper', 'Ceper'], place: ['Indonesia', 'Indonesia'], price: 1800, note: ['Slammed to the ground, fat tires, candy paint.', 'Sayad sa semento, matabang gulong, kendi ang kulay.'], look: { paint: 8, accent: 9, rim: 1, seat: 5, tire: 2, drop: 2, pipe: 1, mirror: 0, box: 0, livery: 3, glow: 6 } },
  { id: 'thai', name: ['Thai Look', 'Thai Look'], place: ['Thailand', 'Thailand'], price: 1800, note: ['Skinny wire wheels, tall stance, loud rims.', 'Payat na gulong, mataas, matingkad ang mags.'], look: { paint: 9, accent: 6, rim: 6, seat: 10, tire: 0, drop: 0, pipe: 1, mirror: 0, box: 0, livery: 4, glow: 0 } },
  { id: 'viet', name: ['Saigon Retro', 'Saigon Retro'], place: ['Vietnam', 'Vietnam'], price: 1500, note: ['Two-tone, made for morning coffee.', 'Dalawang kulay, pang-kape sa umaga.'], look: { paint: 10, accent: 3, rim: 4, seat: 7, tire: 1, drop: 1, pipe: 0, mirror: 1, box: 0, livery: 5, glow: 0 } },
];
export const PARTS = [
  { key: 'tire', label: ['Tires', 'Gulong'], opts: [[['Skinny', 'Payat'], 350], [['Stock', 'Stock'], 0], [['Fat', 'Mataba'], 500]] },
  { key: 'drop', label: ['Ride height', 'Taas'], opts: [[['Lifted', 'Angat'], 300], [['Stock', 'Stock'], 0], [['Slammed', 'Sayad'], 600]] },
  { key: 'pipe', label: ['Exhaust', 'Tambutso'], opts: [[['Stock', 'Stock'], 0], [['Canister', 'Canister'], 700], [['Open pipe', 'Open pipe'], 900]] },
  { key: 'mirror', label: ['Mirrors', 'Salamin'], opts: [[['None', 'Wala'], 0], [['Stock', 'Stock'], 0], [['Plenty', 'Marami'], 400]] },
  { key: 'box', label: ['Rear', 'Likod'], opts: [[['None', 'Wala'], 0], [['Top box', 'Top box'], 650]] },
  { key: 'livery', label: ['Graphics', 'Guhit'], opts: [[['None', 'Wala'], 0], [['Jeepney', 'Jeepney'], 500], [['Race', 'Belang'], 500], [['Lightning', 'Kidlat'], 500], [['Pinstripe', 'Linis'], 500], [['Two-tone', 'Two-tone'], 500]] },
  { key: 'glow', label: ['Underglow', 'Ilaw sa ilalim'], opts: [[['None', 'Wala'], 0], [['Yellow', 'Dilaw'], 800], [['Blue', 'Asul'], 800], [['Green', 'Berde'], 800], [['White', 'Puti'], 800], [['', ''], -1], [['Pink', 'Pink'], 800]] },
];
export const COLOR_SLOTS = [['paint', ['Body', 'Katawan']], ['accent', ['Graphics', 'Guhit']], ['rim', ['Wheels', 'Mags']], ['seat', ['Seat', 'Upuan']]];
export const UPGRADES = [
  { key: 'makina', name: ['Engine', 'Makina'], what: ['Faster on the road and in races', 'Mas mabilis sa takbo at karera'], cost: [300, 700, 1500, 3000, 6000] },
  { key: 'gulong', name: ['Tires', 'Gulong'], what: ['Quicker lane changes', 'Mas mabilis lumipat ng lane'], cost: [250, 600, 1200, 2500, 5000] },
  { key: 'preno', name: ['Brakes', 'Preno'], what: ['Recover sooner after a bump', 'Mas mabilis makabawi pag nakabangga'], cost: [250, 600, 1200, 2500, 5000] },
  { key: 'shock', name: ['Suspension', 'Shock'], what: ['Jump higher', 'Mas mataas ang talon'], cost: [200, 500, 1000, 2000, 4000] },
];
export const GADGETS = {
  helmet: { name: ['Helmet', 'Helmet'], what: ['Takes one crash for you', 'Sasaluhin ang isang bangga'], base: 12, cost: [200, 500, 1000, 2000] },
  magnet: { name: ['Magnet', 'Magneto'], what: ['Pulls in coins', 'Hinihigop ang barya'], base: 8, cost: [200, 500, 1000, 2000] },
  kape: { name: ['Barako Coffee', 'Kapeng Barako'], what: ['Turbo. Everything moves', 'Turbo. Tabi lahat'], base: 4, cost: [300, 700, 1400, 2800] },
  wangwang: { name: ['Wang-wang', 'Wang-wang'], what: ['Traffic pulls aside', 'Tumatabi ang trapik'], base: 6, cost: [300, 700, 1400, 2800] },
  viral: { name: ['Viral', 'Viral'], what: ['Double score', 'Doble ang puntos'], base: 10, cost: [200, 500, 1000, 2000] },
  skyway: { name: ['Skyway', 'Skyway'], what: ['Free road up top', 'Libreng daan sa taas'], base: 6, cost: [300, 700, 1400, 2800] },
};
export const gadgetTime = (k, lv) => GADGETS[k].base * (1 + .2 * (lv || 0));

// ---- Racing ----------------------------------------------------------------------
// What each rider puts in. The winner takes all four shares. 0 is free: the pot is a small gift, with a little for second and third.
export const POTS = [0, 100, 500, 2000], FREE_POT = [300, 100, 50, 0];
export const potOf = entry => entry ? entry * 4 : FREE_POT[0];
// Tricks found on the road during a race.
export const RACE_ITEMS = {
  saging: { name: ['Banana peel', 'Balat ng saging'], what: ['Drops behind you', 'Ihuhulog sa likod mo'] },
  tsinelas: { name: ['Flying tsinelas', 'Lumilipad na tsinelas'], what: ['Hits the rider ahead', 'Tatama sa nauuna'] },
};
// Titles on the race ranking: [wins needed, title].
export const TITLES = [[0, ['Beginner', 'Baguhan']], [3, ['Street corner racer', 'Pangkanto']], [10, ['Barangay champ', 'Kampeon ng barangay']], [25, ['King of the highway', 'Hari ng highway']], [60, ['Legend', 'Alamat']]];
export const titleOf = wins => TITLES.filter(t => wins >= t[0]).pop()[1];

// ---- Characters ----------------------------------------------------------------------
// The first two are free. Folk-tale characters are old public-domain ones; nobody here is a real person.
// lines: pass = after overtaking, hurt = after getting hit, win = on the results page.
// hat = where a helmet sits: [up, back, size].
// Kerwin and Balagbag are based on real people, who approved this in writing (confirmed by the owner, 30 December 2026).
// Keep their approval on file. If either one changes his mind, set this to false: both disappear from the public website.
export const CREATORS_OK = true;
const CREATORS = ['kirwen', 'balagbag'], HOME = /^(localhost|127\.|10\.|192\.168\.|\[::1\]|$)|(^|\.)claude(usercontent)?\.(com|ai)$/.test(location.hostname);
export const CHARS = [
  { id: 'kamote', name: 'Boy Kamote', from: ['The original', 'Ang orihinal'], price: 0, note: ['Licence pending since 2019. Confidence fully approved.', 'Lisensya, pending mula pa 2019. Kumpiyansa, aprubado agad.'], lines: { pass: [['Excuse me, still learning!', 'Excuse me po, nag-aaral pa lang!'], ['The signal light is just a suggestion!', 'Suggestion lang ang signal light!'], ['Sorry, no brakes. Just prayers.', 'Sorry, walang preno. Dasal lang.']], hurt: [['Hey, that was my good side!', 'Uy, gwapo side ko yun!']], win: [['Mama, I am on the podium!', 'Ma, nasa podium ako!']] } },
  { id: 'inday', name: 'Inday Singit', from: ['The queen of tight gaps', 'Reyna ng masisikip'], price: 0, note: ['If a cat can fit, so can she.', 'Kung kasya ang pusa, kasya rin siya.'], lines: { pass: [['Coming through, love!', 'Paraan, mahal!'], ['Did you park, or is that your top speed?', 'Nakaparada ka ba, o yan na ang bilis mo?'], ['Sorry, I am late for lunch!', 'Sorry na, late na ako sa tanghalian!']], hurt: [['My hair! You will pay for this!', 'Ang buhok ko! Magbabayad ka!']], win: [['The crown was already on the shirt.', 'Nasa damit ko na ang korona, di ba?']] } },
  { id: 'vangie', name: 'Vangie Vlogs', from: ['Always recording', 'Laging naka-record'], price: 600, hat: [.128, -.004, 1.1], note: ['Crashed twice, uploaded three times.', 'Dalawang beses sumemplang, tatlong beses in-upload.'], lines: { pass: [['Say hi to the vlog!', 'Mag-hi ka sa vlog!'], ['This one is going in the thumbnail!', 'Pang-thumbnail ito!'], ['Smash the like button, not my bike!', 'I-smash ang like button, hindi ang motor ko!']], hurt: [['Cut! Cut! Do not post that!', 'Cut! Cut! Huwag i-post yan!']], win: [['Follow for part two.', 'I-follow para sa part two.']] } },
  { id: 'kirwen', name: 'Kerwin', from: ['Content creator', 'Content creator'], price: 700, hat: [.098, -.004, 1.04], note: ['Uncle of Rene, Brother of Rovelyn', 'Tiyo ni Rene, Kapatid ni Rovelyn'], lines: { pass: [['Thank you for the support!', 'Salamat sa suporta!'], ['Shout-out to the one I just passed!', 'Shout-out sa nilampasan ko!'], ['We are live, wave at the camera!', 'Naka-live tayo, kumaway ka!']], hurt: [['Still recording, still smiling.', 'Naka-record pa rin, nakangiti pa rin.']], win: [['This win is for everyone watching.', 'Para sa lahat ng nanonood ang panalong ito.']] } },
  { id: 'balagbag', name: 'Balagbag', from: ['Everything goes crosswise', 'Pahalang ang lahat'], price: 700, hat: [.098, -.004, 1.04], note: ['Asked to park straight. Still thinking about it.', 'Pinaayos ang parada. Pinag-iisipan pa.'], lines: { pass: [['Coming through sideways!', 'Balagbag na, dadaan pa!'], ['I take my half from the middle!', 'Sa gitna ang kalahati ko!'], ['Straight lines are for rulers!', 'Pang-ruler lang ang tuwid!']], hurt: [['Now even the bike is sideways.', 'Pati motor, balagbag na.']], win: [['Park the trophy sideways.', 'Ipahalang ang tropeo.']] } },
  { id: 'marites', name: 'Aling Marites', from: ['Knows everything', 'Alam ang lahat'], price: 800, hat: [.13, -.004, 1.02], note: ['Reached the finish line before the news did, because she is the news.', 'Mas nauna pa sa balita, kasi siya ang balita.'], lines: { pass: [['I heard you are slow. Now I have proof.', 'Nabalitaan kong mabagal ka. May ebidensya na.'], ['Do not tell anyone, but you are losing!', 'Secret lang natin ha, natatalo ka na!'], ['Your ex says hello!', 'Kumusta ka raw, sabi ng ex mo!']], hurt: [['The whole street will hear about this!', 'Malalaman ito ng buong kalye!']], win: [['Keep it a secret. I will tell only forty people.', 'Atin-atin lang ha. Apatnapu lang ang sasabihan ko.']] } },
  { id: 'tito', name: 'Tito Romy', from: ['Certified tito', 'Certified tito'], price: 1200, note: ['Belt bag, towel on the shoulder, home by nine.', 'Belt bag, bimpo sa balikat, uuwi bago mag-alas nuwebe.'], lines: { pass: [['In my time, there was no traffic!', 'Nung panahon namin, walang traffic!'], ['Tell your father I passed you!', 'Sabihin mo sa tatay mo, inunahan kita!'], ['My back hurts, but not my speed!', 'Masakit ang likod, hindi ang bilis!']], hurt: [['Careful, my maintenance meds are in there!', 'Dahan-dahan, nandyan ang maintenance ko!']], win: [['Drinks are on me. One bottle, five straws.', 'Libre ko kayo. Isang bote, limang straw.']] } },
  { id: 'juan', name: 'Juan Tamad', from: ['Folk tale', 'Kuwentong-bayan'], price: 1500, hat: [.27, -.004, .95], note: ['Waited under a guava tree for the race to come to him.', 'Naghintay sa ilalim ng bayabas para lumapit ang karera.'], lines: { pass: [['I am not even trying!', 'Hindi pa ako gumagalaw niyan!'], ['Wake me at the finish line!', 'Gisingin mo ako sa finish line!'], ['Too tired to use the brakes.', 'Tinatamad akong magpreno.']], hurt: [['Great, now I have to move.', 'Hay naku, gagalaw pa tuloy ako.']], win: [['Can someone carry the prize for me?', 'Pakibuhat naman ng premyo, o.']] } },
  { id: 'clara', name: 'Maria Clara', from: ['From the old novel', 'Mula sa nobela'], price: 2500, hat: [.115, .002, 1.08], note: ['Fainted in the novel. Not today.', 'Nahimatay sa nobela. Hindi ngayon.'], lines: { pass: [['Pardon me, good sir. Move.', 'Paumanhin, ginoo. Tabi.'], ['Modest in dress, not in speed!', 'Mahinhin ang damit, hindi ang takbo!'], ['Kindly eat my dust, if it pleases you.', 'Kumain po kayo ng alikabok, kung inyong mamarapatin.']], hurt: [['How dare you, scoundrel!', 'Walang modo! Lapastangan!']], win: [['Do not touch me. I am a champion.', 'Huwag ninyo akong salingin. Kampeon ako.']] } },
  { id: 'whitelady', name: 'White Lady', from: ['Balete Drive', 'Balete Drive'], price: 3500, note: ['Tired of the back seat. She drives now.', 'Sawa na sa back seat. Siya na ang nagmamaneho.'], lines: { pass: [['Check your mirror. Now check again.', 'Tingin ka sa salamin. Tingin ulit.'], ['I was behind you for ten kilometres.', 'Sampung kilometro na akong nasa likod mo.'], ['You look like you have seen a ghost!', 'Bakit parang nakakita ka ng multo?']], hurt: [['That went right through me. Rude.', 'Tumagos lang. Bastos ka ha.']], win: [['I have been dying to win.', 'Patay na patay akong manalo.']] } },
  { id: 'kapre', name: 'Kapre', from: ['Lives in the balete tree', 'Nakatira sa balete'], price: 5000, hat: [.150, -.006, 1.48], note: ['Two and a half metres tall. The bike begged for mercy.', 'Dalawa at kalahating metro ang tangkad. Nagmakaawa ang motor.'], lines: { pass: [['Small rider, big problem!', 'Maliit na rider, malaking problema!'], ['Say excuse me when you pass my tree!', 'Mag-tabi-tabi po ka sa puno ko!'], ['I left my tree for this?', 'Iniwan ko ang puno ko para dito?']], hurt: [['Was that a mosquito?', 'Lamok ba yun?']], win: [['The trophy goes on the top branch.', 'Sa pinakamataas na sanga ang tropeo.']] } },
  { id: 'tikbalang', name: 'Tikbalang', from: ['Half horse, all gas', 'Kalahating kabayo, buong gas'], price: 8000, hat: [.2, -.02, 1.05], note: ['One horsepower was not enough, so he bought a motorcycle.', 'Kulang ang one horsepower, kaya bumili ng motor.'], lines: { pass: [['One horsepower beats yours!', 'Isang kabayo lang, talo ka na!'], ['Lost? I can help you stay lost!', 'Naliligaw ka? Tutulungan kitang maligaw pa!'], ['Turn your shirt inside out next time!', 'Baligtarin mo ang damit mo sa susunod!']], hurt: [['Neigh! I mean, ouch!', 'Hiiiii! Este, aray!']], win: [['Hold your horses. Actually, hold my trophy.', 'Hawakan mo muna ang tropeo ko, kabayan.']] } },
].filter(c => CREATORS_OK || HOME || !CREATORS.includes(c.id));

// Fines are game numbers, not the real LTO schedule.
export const VIOLATIONS = {
  nohelmet: [['No helmet (hanging on elbow)', 'Walang helmet (nasa siko lang)'], 1500], tsinelas: [['Riding in slippers', 'Naka-tsinelas habang nagmamaneho'], 500],
  singit: [['Squeezing through traffic', 'Singit nang singit'], 200], counter: [['Counterflow', 'Counterflow'], 1000], red: [['Beating the red light', 'Beating the red light'], 1000], bangga: [['Hitting parked things', 'Nakabangga ng nakaparada'], 800],
  bubong: [['Used a truck as a flyover', 'Ginawang flyover ang truck'], 2000], check: [['Ran the checkpoint', 'Tinakbuhan ang checkpoint'], 2500], pipe: [['Open pipe, woke the barangay', 'Open pipe, gising ang barangay'], 1000], salamin: [['No side mirrors', 'Walang side mirror'], 500], wangwang: [['Unauthorised siren', 'Wang-wang na hindi awtorisado'], 1500],
};
export const MISSIONS = [
  ['coins', n => [`Collect ₱${n}`, `Kumita ng ₱${n} sa byahe`], [80, 200, 450, 900]], ['singit', n => [`Squeeze past traffic ${n} times`, `Sumingit nang ${n} beses`], [8, 25, 60, 120]],
  ['dist', n => [`Reach ${n}m in one ride`, `Umabot ng ${n}m sa isang takbo`], [500, 1200, 2200, 4000], 1], ['counter', n => [`Ride counterflow for ${n} seconds`, `Mag-counterflow nang ${n} segundo`], [5, 20, 45, 90]],
  ['jump', n => [`Jump ${n} times`, `Tumalon nang ${n} beses`], [10, 30, 70, 150]], ['duck', n => [`Duck ${n} times`, `Yumuko nang ${n} beses`], [5, 15, 40, 80]],
  ['bubong', n => [`Ride onto a truck ${n} times`, `Sumampa sa truck nang ${n} beses`], [1, 4, 10, 20]], ['red', n => [`Run ${n} red lights`, `Takbuhan ang ${n} red light`], [2, 6, 15, 30]],
  ['race', n => [`Finish ${n} races`, `Tapusin ang ${n} karera`], [1, 3, 8, 15]], ['gadget', n => [`Pick up ${n} gadgets`, `Pumulot ng ${n} gadget`], [3, 10, 25, 50]],
  ['overtake', n => [`Overtake ${n} rivals in races`, `Unahan ang ${n} kalaban sa karera`], [3, 10, 25, 60]], ['tsinelas', n => [`Hit ${n} rivals with a tsinelas`, `Tamaan ng tsinelas ang ${n} kalaban`], [1, 4, 10, 25]], ['boost', n => [`Use boost ${n} times in races`, `Mag-hataw nang ${n} beses sa karera`], [5, 15, 40, 90]],
];
// ---- Places. road: asphalt | concrete | lubak. Order here is the order of the long tour.
export const MAPS = [
  { id: 'ilocos', name: 'Ilocos Norte', sub: ['Bangui windmills by the sea', 'Mga windmill ng Bangui, tabing-dagat'], fog: '#c6e0ec', sun: '#fff4e0', amb: 1.25, dir: 3.1, road: 'concrete', walk: 'gravel', far: 'grass' },
  { id: 'qc', name: 'Quezon City', sub: ['EDSA under the train line', 'EDSA, sa ilalim ng tren'], fog: '#d8dcd8', sun: '#fff0d8', amb: 1.25, dir: 2.8, road: 'asphalt', walk: 'walk', far: 'soil' },
  { id: 'makati', name: 'Makati', sub: ['Ayala Avenue at office hours', 'Ayala Avenue, oras ng opisina'], fog: '#d2e0e6', sun: '#fff6e8', amb: 1.3, dir: 2.7, road: 'asphalt', walk: 'brick', far: 'walk' },
  { id: 'taguig', name: 'Taguig', sub: ['BGC after dark', 'BGC sa gabi'], fog: '#5a4470', sun: '#ffd2a0', amb: 1.75, dir: 1.5, night: true, road: 'asphalt', walk: 'walk', far: 'walk' },
  { id: 'alabang', name: 'Alabang', sub: ['Under the Skyway at sundown', 'Sa ilalim ng Skyway, papalubog ang araw'], fog: '#dba287', sun: '#ffbd8a', amb: 1.6, dir: 3.1, low: true, road: 'concrete', walk: 'walk', far: 'grass' },
  { id: 'lubak', name: 'Lubak Way', sub: ['Maharlika and Andaya Highway, Calauag to Sipocot', 'Maharlika at Andaya Highway, Calauag hanggang Sipocot'], fog: '#c6cecb', sun: '#fff3dc', amb: 1.5, dir: 1.5, road: 'lubak', walk: 'gravel', far: 'grass', lubak: 1 },
  { id: 'sipocot', name: 'Sipocot', sub: ['Tara, the centro, Impig, up to North Villazar', 'Tara, centro, Impig, hanggang North Villazar'], fog: '#c4dbe6', sun: '#fff2da', amb: 1.25, dir: 3.1, road: 'concrete', walk: 'walk', far: 'grass', lubak: .3 },
];
export const placeLen = id => id === 'sipocot' ? 3600 : 900;   // metres of each place in the Long Tour
