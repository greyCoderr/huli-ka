// Network first, so your latest edits always show; the saved copy is for offline play.
const V = 'hulika-21';
const WHO = ['cops', 'kamote', 'inday', 'vangie', 'kirwen', 'balagbag', 'marites', 'tito', 'juan', 'clara', 'whitelady', 'kapre', 'tikbalang'], BODY = WHO.flatMap(n => [n, n + '-stand']);
const FILES = ['./', 'style.css', 'manifest.webmanifest', 'vendor/three.module.min.js', 'fonts/sansita-900i.woff2', 'fonts/sansita-800.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-700.woff2', 'fonts/kalam.woff2', 'icons/icon-192.png', 'icons/icon-512.png', 'tx/env.jpg', ...['grain', 'grime', 'fronts', 'lights', 'plants', ...BODY.map(n => 'people-' + n), 'holes', ...['asphalt', 'concrete', 'lubak', 'centro'].map(n => 'road-' + n), ...['grass', 'paddy', 'soil', 'gravel', 'sand', 'walk', 'brick', 'water', 'sea', 'rock'].map(n => 'g-' + n), ...['ilocos', 'qc', 'makati', 'taguig', 'alabang', 'lubak', 'sipocot'].map(n => 'sky-' + n)].map(n => `tx/${n}.webp`), ...['ilocos', 'qc', 'makati', 'taguig', 'alabang', 'lubak', 'sipocot', 'tour', ...WHO.slice(1).map(n => 'char-' + n)].map(n => `img/${n}.jpg`),
  ...['main', 'kit', 'people', ...BODY.map(n => 'people/' + n), 'race', 'finish', 'data', 'models', 'paint', 'maps', 'roads', 'i18n', 'track', 'game', 'scenes', 'garage', 'ui', 'net', 'online-config', 'audio', 'save', 'tx'].map(f => `src/${f}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
