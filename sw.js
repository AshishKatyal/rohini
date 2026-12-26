// Keeps a copy of the app so it opens without internet. Online visitors always get the newest files.
const NAME='rohini-1',FILES=['./','style.css','astronomy.browser.min.js','web.js','data.js','hindi.js','engine.js','panchang.js','tarot.js','numbers.js','palm.js','more.js','app.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('rohini-')&&n!==NAME).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
const save=(q,r)=>{if(r.ok||r.type==='opaque'){const c=r.clone();return caches.open(NAME).then(k=>k.put(q,c)).catch(()=>{})}};
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname))e.respondWith(caches.match(q).then(h=>h||fetch(q).then(r=>{e.waitUntil(Promise.resolve(save(q,r)));return r})));
  else if(u.origin===location.origin)e.respondWith(fetch(q,{cache:'no-cache'}).then(r=>{e.waitUntil(Promise.resolve(save(q,r)));return r}).catch(async()=>await caches.match(q,{ignoreSearch:true})||(q.mode==='navigate'?await caches.match('./'):null)||Response.error()))});
