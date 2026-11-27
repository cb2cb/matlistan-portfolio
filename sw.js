// Gör att Matlistan startar utan nät. Egna filer: nätet först, cachen som reserv (så att nya versioner kommer fram).
// Svarar inte nätet på 4 s används cachen (svag täckning). esm.sh och typsnitt har versionerade adresser: cachen först.
// esm.sh-modulerna läggs i cachen av index.html efter första besöket. Supabase går aldrig via cachen.
const CACHE = 'matlistan-v3'; // samma namn i index.html; byt i båda när importmap ändras
const CDN = ['esm.sh', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const HOME = new URL('./', location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', 'logic.js', 'icons.svg', 'manifest.webmanifest', 'icon-192.png'])));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Omdirigerade svar får inte användas för sidnavigering, så de sparas inte.
const put = (req, res) => { if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (url.origin === location.origin) {
    // Sidan kan öppnas med ?list=…, men cachas som ./ (och bara själva appen, inte andra sidor på samma adress).
    const nav = req.mode === 'navigate';
    const fallback = () => caches.match(req, { ignoreSearch: true }).then((r) => r || (nav ? caches.match('./') : undefined));
    const net = fetch(req).then((res) => (nav && url.pathname !== HOME ? res : put(nav ? './' : req, res)));
    // Efter 4 s: cachen om den har filen, annars väntar vi vidare på nätet.
    const slow = new Promise((r) => setTimeout(r, 4000)).then(() => fallback().then((r) => r || net));
    e.respondWith(Promise.race([net, slow]).catch(fallback));
  } else if (CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => put(req, res))));
  }
});
