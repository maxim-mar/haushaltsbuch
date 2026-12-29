/* Service Worker: hält die App-Dateien für den Start ohne Netz bereit. Buchungen fasst er nie an. */
const FASSUNG="ba1cf07b51f1",DATEIEN=["auszug.js", "haus.png", "helfer.js", "index.html", "kern.js", "kredit.js", "lokal.js", "mac.js", "manifest.json", "pdf/pdf.min.js", "pdf/pdf.worker.min.js", "speicher.js", "ui.js"],VOR="haushaltsbuch-";
self.addEventListener("install",e=>e.waitUntil(caches.open(VOR+FASSUNG).then(c=>c.addAll(DATEIEN.map(d=>new Request(d,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(n=>n.startsWith(VOR)&&n!==VOR+FASSUNG).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(caches.open(VOR+FASSUNG).then(async c=>await c.match(r.mode==="navigate"?"index.html":r,{ignoreSearch:true})||fetch(r)))});
