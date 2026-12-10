const V="petcare-v6",IMG="petcare-img-v1",SHELL=["./","manifest.json","icon-192.png","icon-512.png","apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x!==IMG).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET")return;
  // Pexels photos: cache-first + background refresh (fast repeat visits, works offline)
  if(u.hostname==="images.pexels.com"){
    e.respondWith(caches.open(IMG).then(c=>c.match(r).then(hit=>{
      const net=fetch(r).then(x=>{if(x.ok||x.type==="opaque")c.put(r,x.clone());return x}).catch(()=>hit||Response.error());
      return hit||net;
    })));
    return;
  }
  // never touch n8n/webhook calls or anything else cross-origin
  if(u.origin!==location.origin)return;
  if(/(config\.js|extra\.js)$/.test(u.pathname))return;
  if(r.mode==="navigate"){
    e.respondWith(fetch(r).then(x=>{const c=x.clone();caches.open(V).then(h=>h.put("./",c));return x}).catch(()=>caches.match("./")));
    return;
  }
  e.respondWith(caches.match(r).then(c=>c||fetch(r).then(x=>{if(x.ok){const c2=x.clone();caches.open(V).then(h=>h.put(r,c2))}return x})));
});
