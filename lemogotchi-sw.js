const CACHE='lemogotchi-v1.3.1-everyday-rc7';
const game=new URL('./lemogotchi.html',self.location.href).href;
const assets=['lemogotchi.html','lemogotchi.webmanifest','lemogotchi-icon-192.png','lemogotchi-icon-512.png','lemogotchi-apple-180.png','lemogotchi-touch-v117.png'].map(x=>new URL(x,self.location.href).href);
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lemogotchi-v')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;if(event.request.mode==='navigate'&&url.pathname===new URL(game).pathname){event.respondWith(caches.open(CACHE).then(cache=>cache.match(game).then(response=>response||fetch(event.request))));return;}if(assets.includes(url.href))event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.href)).then(response=>response||fetch(event.request)));});
