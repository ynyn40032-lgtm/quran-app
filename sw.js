/* مركز الأمين: تشغيل البرنامج من غير نت بعد أول فتح بالنت. */
const CACHE = 'qa-offline-v2';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(['./', 'index.html'].map(u => c.add(new Request(u, {cache: 'reload'})).catch(() => {})))));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k.indexOf('qa-offline-') === 0 && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return;
  if(url.pathname.endsWith('/sw.js')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, {ignoreSearch: true});
    const net = fetch(req, {cache: 'no-cache'}).then(r => {
      if(r && r.ok && r.type === 'basic'){ cache.put(new Request(url.origin + url.pathname), r.clone()).catch(() => {}); }
      return r;
    });
    /* التحميل يكمّل في الخلفية حتى لو النت بطيء، فالنسخة الجديدة تتحفظ للفتحة الجاية */
    try{ e.waitUntil(net.catch(() => {})); }catch(_){}
    if(!cached) return net;
    return Promise.race([net.catch(() => cached), new Promise(res => setTimeout(() => res(cached), 6000))]);
  })());
});
