/* Calculadora Equiper — service worker: deixa a calculadora instalável e abrindo sem internet.
   Abre com a versão guardada no aparelho e, ao mesmo tempo, baixa a nova por trás (vale na próxima abertura).
   Só mexe nos guardados que começam com "calc-equiper-" (o ERP, no mesmo site, tem os dele, que começam com "erp-"). */
const GUARDA = 'calc-equiper-1';
const ARQ = ['./', './manifest.webmanifest', './icones/icon-192.png', './icones/icon-512.png', './icones/apple-touch-icon.png', './icones/favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(GUARDA).then(c => c.addAll(ARQ)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('calc-equiper-') && k !== GUARDA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(GUARDA).then(c => c.match(e.request, { ignoreSearch: true }).then(guardado => {
    const rede = fetch(e.request, { cache: 'no-cache' }).then(r => { if(r.ok) c.put(e.request, r.clone()); return r; });
    if(guardado){ e.waitUntil(rede.catch(() => {})); return guardado; }
    return rede.catch(() => c.match('./'));
  })));
});
