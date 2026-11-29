/* RaveMap V32.1: public static fallback only */
const CACHE='ravemap-public-v321';
const base=new URL('./',self.location.href);
const paths=['offline.html','icons/ravemap.svg','icons/ravemap-mask.svg','manifest.webmanifest','icons/ravemap-180.png','icons/ravemap-192.png','icons/ravemap-512.png'];
const allow=new Set(paths.map(p=>new URL(p,base).href));
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(c=>c.addAll([...allow])));});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const k of await caches.keys()){if(k.startsWith('ravemap-public-')&&k!==CACHE)await caches.delete(k);}await self.clients.claim();})()));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==base.origin||!u.pathname.startsWith(base.pathname)||r.headers.has('authorization'))return;if(r.mode==='navigate'){if(u.pathname!==base.pathname&&u.pathname!==new URL('index.html',base).pathname)return;event.respondWith(fetch(r).catch(async()=>await caches.match(new URL('offline.html',base).href)||Response.error()));return;}if(allow.has(u.href)){event.respondWith(caches.match(r).then(hit=>hit||fetch(r)));}});
