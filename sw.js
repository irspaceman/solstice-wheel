// Keeps a copy of the page for when there is no connection. Online, the newest version always wins.
const CACHE="solstice-wheel";
const FILES=["solstice-wheel.html","manifest.webmanifest","icons/180.png","icons/192.png","icons/512.png"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)))});
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{const fresh=await fetch(r);if(fresh.ok)e.waitUntil(cache.put(r,fresh.clone()));return fresh}
    catch(err){return await cache.match(r)||(r.mode==="navigate"&&await cache.match("solstice-wheel.html"))||Response.error()}
  })());
});
