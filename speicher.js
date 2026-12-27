/* Speicher: ein Dokument je Monat im privaten Bereich des Nutzers. Jede Änderung geht durch eine Warteschlange,
   wird nacheinander geschrieben und bleibt bei Funkloch oder Fehler auf dem Gerät, bis sie angekommen ist. */
const SPEICHER=(()=>{
"use strict";
const WOCHEN=4,STUECK=60000;
function speicher({db,uid,melde,merk=null,frist=20000}){
 const wurzel=db.doc(`data/users/${uid}/haushalt`),monate=wurzel.collection("monate"),staende=wurzel.collection("staende"),LS="haushaltsbuch-offen-"+uid;
 let M=new Map(),E=null,q=[],laeuft=false,fehler=null,mDa=false,eDa=false,tot=null,cache=null;
 try{q=JSON.parse(merk?.getItem(LS)||"[]");if(!Array.isArray(q))q=[]}catch{q=[]}
 const mit=p=>{let t;return Promise.race([p,new Promise((_,n)=>t=setTimeout(()=>n({code:"zeit"}),frist))]).finally(()=>clearTimeout(t))};
 const merke=()=>{try{q.length?merk?.setItem(LS,JSON.stringify(q)):merk?.removeItem(LS)}catch{}};
 const neu=()=>{cache=null;melde()};
 const aufMonat=(z,op)=>{z.set(op.m,{...(z.get(op.m)||{}),...op.b})};
 const sicht=()=>{if(cache)return cache;const z=new Map(M);let e=E;for(const op of q)op.e?e=op.e:aufMonat(z,op);
  const b=new Map();for(const m of z.values())for(const x of Object.values(m))if(x)b.set(x.id,x);
  return cache={buchungen:[...b.values()],einst:{...KERN.kopie(KERN.EINST0),...(e||b.size?{stufe:1}:{}),...(e||{})}}};
 async function schreib(op){
  if(op.e)return mit(wurzel.set(op.e));
  const d=monate.doc(op.m);
  try{await mit(d.update({b:op.b}))}catch(f){
   if(f?.code!=="invalid_argument")throw f;
   const s=await mit(d.get());if(s.exists||s.metadata?.fromCache)throw f;await mit(d.set({b:op.b}))}
 }
 async function leere(){
  if(laeuft||tot)return;laeuft=true;fehler=null;let nochmal=true;
  while(q.length){const op=q[0];try{await schreib(op);op.e?E=op.e:aufMonat(M,op);q.shift();merke();nochmal=true}catch(f){if(f?.code==="unavailable"&&nochmal){nochmal=false;await new Promise(r=>setTimeout(r,400+Math.random()*600));continue}fehler=f?.code||"unbekannt";break}}
  laeuft=false;neu();
 }
 const ab=[];let kz=null;
 return{
  start(){
   const weg=f=>{tot=f?.code||"unbekannt";neu()};
   ab.push(monate.onSnapshot(s=>{M=new Map(s.docs.map(d=>[d.id,{...(d.data()?.b||{})}]));if(!s.metadata.fromCache)mDa=true;neu()},weg));
   ab.push(wurzel.onSnapshot(s=>{E=s.exists?s.data():null;if(!s.metadata.fromCache)eDa=true;neu()},weg));
   if(q.length)leere();
  },
  get buchungen(){return sicht().buchungen},get einst(){return sicht().einst},
  /* geladen: Daten da. bereit: außerdem auf dem Stand der heutigen Kategorien */
  get geladen(){return mDa&&eDa},get bereit(){return mDa&&eDa&&sicht().einst.stufe>=2},get etwasDa(){return M.size>0||q.length>0},get offen(){return q.length},get fehler(){return tot||fehler},get tot(){return!!tot},get laeuft(){return laeuft},
  /* ops: {m,b} oder {e} */
  tue(ops){/* erste Buchung überhaupt: Merker für den Stand der Kategorien mitschreiben */if(mDa&&eDa&&!E&&!M.size&&!q.length&&!ops.some(o=>o.e))q.push({e:sicht().einst});q.push(...ops);merke();neu();return leere()},
  nochmal:leere,
  /* Zwischenstand in Stücken, weil ein Dokument höchstens 256 KiB fassen darf */
  async lege(id,text){const n=Math.ceil(text.length/STUECK);for(let i=0;i<n;i++)await mit(staende.doc(`${id}.${i}`).set({s:id,i,n,t:text.slice(i*STUECK,(i+1)*STUECK)}));
   const l=await this.liste();for(const alt of l.slice(WOCHEN))for(const d of alt.doks)await mit(staende.doc(d).delete())},
  async liste(){const r=await mit(staende.get()),g={};for(const d of r.docs){const x=d.data();if(x&&typeof x.s==="string")(g[x.s]??=[]).push({id:d.id,...x})}
   return Object.entries(g).sort((a,b)=>a[0]<b[0]?1:-1).map(([id,l])=>({id,doks:l.map(x=>x.id),teile:l}))},
  hole(st){const l=[...st.teile].sort((a,b)=>a.i-b.i),n=l[0].n,t=l.filter(x=>x.i<n);if(t.length!==n)throw new KERN.Fehler("Dieser Zwischenstand ist unvollständig.");return t.map(x=>x.t).join("")},
  /* Zusammenfassung fürs Widget, neben der Warteschlange: ein Fehler berührt die Buchungen nicht, der nächste Aufruf versucht es wieder */
  async kurz(k){const t=JSON.stringify(k);if(t===kz)return false;const vor=kz;kz=t;try{await mit(wurzel.collection("widget").doc("stand").set(k));return true}catch{if(kz===t)kz=vor;return false}},
  ende(){ab.forEach(f=>f())}
 };
}
return speicher})();
if(typeof module!=="undefined")module.exports=SPEICHER;
