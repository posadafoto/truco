/* Primero la red (así siempre llega la última versión) y, si no hay señal o tarda, lo guardado. */
const C='truco-v2',SHELL=['./','app.css','core.js','play.js','group.js','icono-180.png','icono-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('truco-v')&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  const mine=u.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(u.host);if(!mine&&!font)return;
  e.respondWith((async()=>{const c=await caches.open(C),hit=await c.match(r,{ignoreSearch:mine});
    const net=fetch(mine?new Request(r.url,{cache:'no-cache'}):r).then(x=>{if(x.ok||x.type==='opaque')c.put(mine?u.origin+u.pathname:r,x.clone());return x});
    if(!hit)return net;if(font){net.catch(()=>{});return hit}
    return Promise.race([net,new Promise(k=>setTimeout(k,2500,hit))]).catch(()=>hit)})())});
