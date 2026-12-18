/* Garde l'appli en mémoire pour le terrain : réseau d'abord, copie locale s'il n'y en a pas.
   Changer CACHE et les ?v= à chaque nouvelle version. */
const CACHE = 'orientation-v7';
const FICHIERS = ['./', 'index.html', 'css/style.css?v=7', 'lib/jsQR.js', 'lib/lilita-one.woff2', 'js/plots.js?v=7', 'js/parcours.js?v=7', 'js/symboles.js?v=7',
  'js/contenu.js?v=7', 'js/outils.js?v=7', 'js/decor.js?v=7', 'js/qr.js?v=7', 'js/capteurs.js?v=7', 'js/eleve.js?v=7', 'js/prof.js?v=7', 'js/app.js?v=7', 'qrcodes-plots.pdf'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('orientation-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), copie = await c.match(e.request);
    const reseau = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (!copie) return reseau;
    // Réseau trop lent (bord de terrain) : la copie locale au bout de 2 s.
    return Promise.race([reseau.catch(() => copie), new Promise(ok => setTimeout(() => ok(copie), 2000))]);
  })());
});
