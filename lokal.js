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

/* Erfundene Buchungen zum Ausprobieren: zwölf Monate bis heute */
function beispiel(heute){const l=[],[J,M]=heute.split("-").map(Number);let z=7;const wuerfel=n=>(z=(z*1103515245+12345)%2147483648)/2147483648*n|0,b=(d,t,u,g,k="DKB",o={})=>{if(d<=heute)l.push(KERN.buchung({id:KERN.neueId(),d,t,u,g,k,...o}))};
 for(let n=11;n>=0;n--){const e=new Date(J,M-1-n,1,12),p=t=>KERN.tag(new Date(e.getFullYear(),e.getMonth(),t,12));
  b(p(1),"Musterfirma","Gehalt",3400000);b(p(2),"Beispielbank Kredit","Kreditzinsen",420000);b(p(2),"Beispielbank Tilgung","Kredittilgung",380000);b(p(3),"Weltfonds","ETF-Sparplan",300000);b(p(4),"Stadtwerke Beispiel","Energie",145000);b(p(5),"Funknetz","Handy",19990);b(p(6),"Filmdienst","Streaming & Apps",12990);
  for(let t=2;t<29;t+=2+wuerfel(3))b(p(t),["Frischmarkt","Kaufladen","Biohof"][wuerfel(3)],"Supermarkt",18000+wuerfel(6200)*10);
  for(let t=1;t<29;t+=3)b(p(t),"Kantine","Kantine",5200+wuerfel(40)*50,"Bar");
  for(let t=5;t<29;t+=9)b(p(t),"Bäckerei Korn","Bäcker",3500+wuerfel(50)*50,"Bar");
  b(p(9+wuerfel(9)),"Tankstelle Süd","Tanken",52000+wuerfel(2500)*10);b(p(12+wuerfel(9)),"Trattoria Luna","Restaurant & Café",38000+wuerfel(4000)*10);
  if(n%3===1)b(p(17),"Sportladen","Sport",64900);if(n===5)b(p(14),"Berghütte","Sonstige Reisen",486000);if(n%4===2)b(p(20),"Apotheke am Markt","Arzt & Apotheke",17450)}
 const t=n=>{const[a,c,d]=heute.split("-").map(Number);return KERN.tag(new Date(a,c-1,d-n,12))};
 b(t(1),"Marktplatz Online","Offen",34990,"DKB",{o:true});b(t(3),"Kartenzahlung Zentrum","Offen",12500,"DKB",{o:true});b(t(4),"Buchhandlung Blatt","Bildung & Bücher",22000,"DKB",{o:true});return l}
self.EIGEN={pdf:"pdf/",probe:true,beispiel};
navigator.storage?.persist?.().catch(()=>{});
/* offline starten; neue Fassung wird im Hintergrund geladen und gilt ab dem nächsten Start */
if("serviceWorker"in navigator)addEventListener("load",()=>navigator.serviceWorker.register("dienst.js",{updateViaCache:"none"}).then(r=>document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")r.update().catch(()=>{})})).catch(()=>{}));
})();
