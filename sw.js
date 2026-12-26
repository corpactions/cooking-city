/* Written by tools/build.py. Keeps the whole game on the iPad so it works without internet.
   A new version downloads quietly and is used the next time the game is opened. The save is not touched. */
const CACHE = 'cooking-city-228e3ef8421c';
const FILES = ["./", "index.html", "manifest.webmanifest", "css/style.css", "js/config.js", "js/text.js", "js/logic.js", "js/audio.js", "js/view.js", "js/main.js", "assets/banker.webp", "assets/banker_happy.webp", "assets/banker_impatient.webp", "assets/batter.webp", "assets/bg_wall.webp", "assets/bin.webp", "assets/boy.webp", "assets/boy_happy.webp", "assets/boy_impatient.webp", "assets/bubbles.webp", "assets/burnt.webp", "assets/cat.webp", "assets/cat_happy.webp", "assets/cat_impatient.webp", "assets/coin.webp", "assets/counter.webp", "assets/cream.webp", "assets/cushion.webp", "assets/dark.webp", "assets/girl.webp", "assets/girl_happy.webp", "assets/girl_impatient.webp", "assets/glass_empty.webp", "assets/grandma.webp", "assets/grandma_happy.webp", "assets/grandma_impatient.webp", "assets/griddle.webp", "assets/jug.webp", "assets/lemonade.webp", "assets/logo.webp", "assets/man.webp", "assets/man_happy.webp", "assets/man_impatient.webp", "assets/pancake.webp", "assets/pancake_plate.webp", "assets/plate_cream.webp", "assets/raw.webp", "assets/rosy.webp", "assets/rosy_cover.webp", "assets/rosy_happy.webp", "assets/rosy_nap.webp", "assets/rosy_perk.webp", "assets/woman.webp", "assets/woman_happy.webp", "assets/woman_impatient.webp", "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('cooking-city-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
