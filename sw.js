// Service Worker: cache-first для app shell + версионируемый кэш.
// При смене версии старые кэши удаляются.
const VERSION='adhd-reader-v3';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];

self.addEventListener('install',e=>{
  e.waitUntil(
    caches.open(VERSION)
      // кэшируем то, что доступно; отсутствующий файл не ломает установку
      .then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{}))))
      .then(()=>self.skipWaiting())
  );
});

self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==VERSION).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  let url; try{ url=new URL(req.url); }catch(_){ return; }

  // Тот же origin: cache-first, при промахе — сеть, ответ сохраняем в кэш
  if(url.origin===self.location.origin){
    e.respondWith(
      caches.match(req).then(hit=>{
        if(hit) return hit;
        return fetch(req).then(res=>{
          if(res && res.ok){
            const clone=res.clone();
            e.waitUntil(caches.open(VERSION).then(c=>c.put(req,clone)).catch(()=>{}));
          }
          return res;
        }).catch(()=>{
          // навигация офлайн — отдаём app shell
          if(req.mode==='navigate') return caches.match('./index.html');
          return Response.error();
        });
      })
    );
    return;
  }

  // Google Fonts: cache-first (opaque-ответы тоже можно кэшировать)
  if(url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com'){
    e.respondWith(
      caches.match(req).then(hit=>{
        if(hit) return hit;
        return fetch(req).then(res=>{
          try{
            const clone=res.clone();
            e.waitUntil(caches.open(VERSION).then(c=>c.put(req,clone)).catch(()=>{}));
          }catch(_){}
          return res;
        }).catch(()=>new Response('',{status:504,statusText:'offline'}));
      })
    );
  }
});