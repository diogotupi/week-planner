const cacheName='tupi-agenda-shell-v1';
const shell=['./agenda.html','./agenda.css','./agenda.js','./agenda.webmanifest','./agenda-192.png','./agenda-512.png'];
const urls=new Set(shell.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(shell)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([self.clients.claim(),caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tupi-agenda-shell-')&&key!==cacheName).map(key=>caches.delete(key))))]));
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!urls.has(event.request.url)) return;
  event.respondWith(fetch(event.request).then(response=>{
    if(response.ok){const copy=response.clone();event.waitUntil(caches.open(cacheName).then(cache=>cache.put(event.request,copy)));}
    return response;
  }).catch(()=>caches.match(event.request)));
});
