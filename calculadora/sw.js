/* Calculadora Equiper — service worker: deixa a calculadora instalável e abrindo sem internet.
   13/12: a PÁGINA (a calculadora em si) vem da internet a cada abertura, e a guardada no aparelho só é usada sem internet (ou se a
   internet demorar mais de 4 s). Antes ela abria com a guardada e baixava a nova "por trás", mas no Chrome do Marcelo a guardada de
   10/12 nunca foi trocada (5 aberturas) e a calculadora instalada ficou desatualizada. Ícones e manifesto continuam do guardado.
   Só mexe nos guardados que começam com "calc-equiper-" (o ERP, no mesmo site, tem os dele, que começam com "erp-").
   Trocar GUARDA quando mudar este arquivo: o guardado antigo é apagado e tudo é baixado de novo. */
const GUARDA = 'calc-equiper-2';
const ARQ = ['./', './manifest.webmanifest', './icones/icon-192.png', './icones/icon-512.png', './icones/apple-touch-icon.png', './icones/favicon-32.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(GUARDA).then(c => c.addAll(ARQ.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('calc-equiper-') && k !== GUARDA).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const guardada = () => caches.open(GUARDA).then(c => c.match('./'));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if(e.request.method !== 'GET' || u.origin !== location.origin) return;
  if(e.request.mode === 'navigate' || /\/calculadora\/(index\.html)?$/.test(u.pathname)){
    // a página: da internet primeiro (pedido novo, sem herdar nada do pedido da navegação); guarda a que chegou para usar sem internet
    const rede = fetch(u.origin + u.pathname, { cache: 'no-cache' }).then(r => {
      if(!r.ok) throw new Error('HTTP ' + r.status);
      const h = new Headers(r.headers); h.delete('content-encoding'); h.delete('content-length');   // o corpo já vem descompactado
      const p = new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });   // resposta nova: nunca "redirecionada"
      const g = p.clone();
      return caches.open(GUARDA).then(c => c.put('./', g)).catch(() => {}).then(() => p);
    });
    e.waitUntil(rede.catch(() => {}));
    const demora = new Promise(ok => setTimeout(ok, 4000)).then(guardada).then(g => g || rede);
    e.respondWith(Promise.race([rede, demora]).catch(() => guardada().then(g => g || Response.error())));
    return;
  }
  // ícones e manifesto: abre com o guardado e atualiza por trás
  e.respondWith(caches.open(GUARDA).then(c => c.match(e.request, { ignoreSearch: true }).then(guardado => {
    const rede = fetch(e.request, { cache: 'no-cache' }).then(r => { if(r.ok) c.put(e.request, r.clone()); return r; });
    if(guardado){ e.waitUntil(rede.catch(() => {})); return guardado; }
    return rede.catch(() => c.match('./'));
  })));
});
