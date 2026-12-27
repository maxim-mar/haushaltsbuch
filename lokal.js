/* Eigenständige Web-App: bildet die Dienste nach, die sonst Claude liefert. Alles bleibt auf dem Gerät. Läuft vor den übrigen Dateien. */
(()=>{
"use strict";
const NAME="haushaltsbuch",TAFEL="dokumente",kl=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x)),ding=x=>x&&typeof x==="object"&&!Array.isArray(x);
const misch=(a,b)=>{const r={...a};for(const k in b)r[k]=ding(b[k])&&ding(r[k])?misch(r[k],b[k]):b[k];return r};
let offen=null;const hoerer=new Set(),kanal=self.BroadcastChannel?new BroadcastChannel(NAME):null,ruf=()=>{for(const h of[...hoerer])h()};if(kanal)kanal.onmessage=ruf;
const oeffne=()=>offen??=new Promise((ja,nein)=>{const a=indexedDB.open(NAME,1);a.onupgradeneeded=()=>a.result.createObjectStore(TAFEL);a.onblocked=()=>nein(a.error);a.onerror=()=>nein(a.error);
 a.onsuccess=()=>{const d=a.result;d.onclose=()=>{offen=null};d.onversionchange=()=>{d.close();offen=null};ja(d)}}).catch(f=>{offen=null;throw f});
/* erst fertig, wenn der ganze Vorgang auf dem Gerät steht; iOS trennt die Verbindung im Hintergrund, dann einmal neu öffnen */
async function vorgang(art,f){for(let n=0;;n++){try{const d=await oeffne();return await new Promise((ja,nein)=>{let r,eigen;const t=d.transaction(TAFEL,art,art==="readwrite"?{durability:"strict"}:undefined);t.oncomplete=()=>ja(r);t.onabort=()=>nein(eigen||t.error);f(t.objectStore(TAFEL),x=>{r=x},x=>{eigen=x;t.abort()})})}
 catch(e){if(e?.code==="invalid_argument")throw e;offen=null;if(n)throw{code:e?.name==="QuotaExceededError"?"quota_exceeded":"unavailable"}}}}
const schau=(p,d)=>({id:p.split("/").pop(),exists:d!==undefined,data:()=>kl(d),metadata:{fromCache:false,hasPendingWrites:false}});
const lies=p=>vorgang("readonly",(s,ja)=>{s.get(p).onsuccess=e=>ja(schau(p,e.target.result))});
const liste=c=>vorgang("readonly",(s,ja)=>{const l=[];s.openCursor(IDBKeyRange.bound(c+"/",c+"/\uffff")).onsuccess=e=>{const z=e.target.result;if(!z)return ja({docs:l,size:l.length,empty:!l.length,metadata:{fromCache:false}});if(!z.key.slice(c.length+1).includes("/"))l.push(schau(z.key,z.value));z.continue()}});
const aendere=async f=>{await vorgang("readwrite",f);ruf();kanal?.postMessage(1)};
/* Meldungen der Reihe nach, damit nie ein älterer Stand einen neueren überholt */
const lausche=(hol,neu,weg)=>{let an=true,kette=Promise.resolve();const h=()=>{kette=kette.then(async()=>{if(!an)return;const s=await hol();if(an)neu(s)}).catch(f=>an&&weg?.(f))};hoerer.add(h);h();return()=>{an=false;hoerer.delete(h)}};
const doc=p=>({id:p.split("/").pop(),path:p,get:()=>lies(p),set:d=>aendere(s=>s.put(kl(d),p)),delete:()=>aendere(s=>s.delete(p)),onSnapshot:(n,w)=>lausche(()=>lies(p),n,w),collection:c=>sammlung(p+"/"+c),
 update:d=>aendere((s,ja,nein)=>{s.get(p).onsuccess=e=>e.target.result===undefined?nein({code:"invalid_argument"}):s.put(misch(e.target.result,kl(d)),p)})});
const sammlung=p=>({path:p,doc:i=>doc(p+"/"+i),get:()=>liste(p),onSnapshot:(n,w)=>lausche(()=>liste(p),n,w)});
/* Teilen-Menü, am Rechner als Download */
async function save({filename,data}){const f=new File([data],filename,{type:"application/json"});
 if(navigator.maxTouchPoints&&navigator.canShare?.({files:[f]})){try{return await navigator.share({files:[f]})}catch(e){if(e?.name==="AbortError")throw{code:"declined"};throw{code:"das Teilen-Menü ging nicht auf"}}}
 const a=document.createElement("a"),u=URL.createObjectURL(f);a.href=u;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
self.claude={use:async n=>{if(n==="db"){await oeffne().catch(()=>oeffne());return{doc,collection:sammlung}}if(n==="user")return{id:async()=>"ich"};if(n==="downloads")return{save};return null}};
self.EIGEN={pdf:"pdf/"};
navigator.storage?.persist?.().catch(()=>{});
/* offline starten; neue Fassung wird im Hintergrund geladen und gilt ab dem nächsten Start */
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("dienst.js",{updateViaCache:"none"}).then(r=>document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")r.update().catch(()=>{})})).catch(()=>{}));
})();
