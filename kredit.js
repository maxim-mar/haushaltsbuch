/* Kredite: Stand, Prognose, Vergleich. Nur Berechnung, Beträge in Tausendstel Euro, Zins in Prozent pro Jahr, Monate als "2026-11".
   K = {l:[Kredit], ver:[[Tag, Kredit, Art, Zins, Tilgung]], ab:[[Monat, Kredit, Restschuld]], fremd:[{id,d,kr,g,n}], anschluss}
   Kredit = {id, name, summe, m, bis, plan, max, geprueft, kond:[{ab, rate, zins}]}
   m: letzter Monat, den der Verlauf abdeckt. bis: Monat, in dem die Zinsbindung endet, oder "". max: Sondertilgung pro Jahr, null = unbegrenzt, 0 = keine.
   Raten rechnet die App ab m selbst. Sondertilgungen sind Buchungen mit kr (Kategorie Kredittilgung) oder Einträge in fremd. */
const KREDIT=(()=>{
"use strict";
const FORMAT="haushaltsbuch-kredit",UTILG="Kredittilgung",ARTEN=["rate","sonder","zuschuss","abgleich","alt"],LAENGE=720;
const cent=v=>Math.round(v/10)*10,plus=(m,n)=>{const[j,i]=m.split("-").map(Number),z=j*12+i-1+n;return`${Math.floor(z/12)}-${String(z%12+1).padStart(2,"0")}`},abstand=(a,b)=>{const z=m=>+m.slice(0,4)*12+ +m.slice(5,7);return z(b)-z(a)};
const ultimo=m=>{const[j,i]=m.split("-").map(Number);return`${m}-${String(new Date(Date.UTC(j,i,0)).getUTCDate()).padStart(2,"0")}`};
const istMonat=m=>typeof m==="string"&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m),ganz=(v,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=1e11,proz=v=>typeof v==="number"&&v>=0&&v<=30;
/* letzter Monat, dessen Rate schon fällig war: am Monatsletzten zählt er mit */
const letzter=heute=>heute===ultimo(heute.slice(0,7))?heute.slice(0,7):plus(heute.slice(0,7),-1);
function pruefe(K){
 const kaputt=()=>{throw new KERN.Fehler("Die Kreditdaten in der Datei sind beschädigt.")},text=t=>typeof t==="string"&&t.length<=60;
 if(!K||typeof K!=="object"||![K.l,K.ver,K.ab,K.fremd].every(Array.isArray)||!proz(K.anschluss)||!K.l.length||K.l.length>9)kaputt();
 const ids=new Set();for(const l of K.l){if(!/^[\w-]{1,20}$/.test(l?.id)||ids.has(l.id)||!text(l.name)||!l.name||!ganz(l.summe,1)||!istMonat(l.m)||!(l.bis===""||istMonat(l.bis))||!["abloesen","verlaengern"].includes(l.plan)||!(l.max===null||ganz(l.max))||!Array.isArray(l.kond)||!l.kond.length||!l.kond.every(k=>istMonat(k?.ab)&&ganz(k.rate,1)&&proz(k.zins)))kaputt();ids.add(l.id)}
 if(!K.ver.every(v=>Array.isArray(v)&&KERN.istTag(v[0])&&ids.has(v[1])&&ARTEN.includes(v[2])&&ganz(v[3])&&Number.isSafeInteger(v[4]))||!K.ab.every(a=>Array.isArray(a)&&istMonat(a[0])&&ids.has(a[1])&&ganz(a[2]))||!K.fremd.every(f=>/^[\w-]{4,40}$/.test(f?.id)&&KERN.istTag(f.d)&&ids.has(f.kr)&&ganz(f.g,1)&&typeof f.n==="string"))kaputt();
 return K}
function liesDatei(t){let j;try{j=JSON.parse(t)}catch{return null}if(j?.format!==FORMAT)return null;if(j.version!==1)throw new KERN.Fehler("Diese Datei stammt aus einer anderen Version der App.");return pruefe(j.kredite)}
const kond=(l,m)=>{let k=l.kond[0];for(const x of l.kond)if(x.ab<=m&&x.ab>=k.ab)k=x;return k};
/* nach der Zinsbindung gilt der Anschlusszins, außer es ist schon ein neuer Zins eingetragen */
const zinsAm=(K,l,m,anschluss=K.anschluss)=>{const k=kond(l,m);return l.bis&&m>l.bis&&k.ab<=l.bis?anschluss:k.zins};
/* Sondertilgungen nach dem Verlauf: eigene Buchungen und fremde Zahlungen */
function sonder(K,bs){const m=new Map(K.l.map(l=>[l.id,l.m])),r=[];
 for(const x of bs)if(x.kr&&x.u===UTILG&&m.has(x.kr)&&x.d.slice(0,7)>m.get(x.kr))r.push({d:x.d,kr:x.kr,g:x.g,x});
 for(const f of K.fremd)if(f.d.slice(0,7)>m.get(f.kr))r.push({d:f.d,kr:f.kr,g:f.g,f});
 return r.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0)}
/* Eine Sondertilgung am Tag t mindert den Zins des Monats nur für die restlichen Tage (30 Tage je Monat, wie die Bank rechnet).
   teil: [[Tag, Betrag]], rest ist schon um sie gemindert */
const zinsMonat=(rest,p,teil=[])=>cent((rest+teil.reduce((n,[t,g])=>n+g*Math.min(t,30)/30,0))*p/1200);
/* Stand heute. je[id] = {rest, sonder, zuschuss, zins, eigen}; pkt: Restschuld je Monatsende; teil: Sondertilgungen im laufenden Monat */
function ist(K,bs,heute){
 const je={},pkt=[],ziel=letzter(heute),S=sonder(K,bs).filter(s=>s.d<=heute),teil={};
 for(const l of K.l)je[l.id]={rest:l.summe,sonder:0,zuschuss:0,zins:0,zuviel:0};
 const V=[...K.ver].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0),erst=V.length?V[0][0].slice(0,7):K.l.map(l=>l.m).sort()[0];let i=0;
 const zahl=(j,s)=>{const g=Math.min(s.g,j.rest);j.zuviel+=s.g-g;j.rest-=g;j.sonder+=g;return[+s.d.slice(8),g]};
 for(let m=erst;m<=ziel;m=plus(m,1)){
  for(;i<V.length&&V[i][0].slice(0,7)<=m;i++){const[,id,art,z,t]=V[i],j=je[id];j.rest-=t;j.zins+=z;if(art==="sonder")j.sonder+=t;if(art==="zuschuss")j.zuschuss+=t}
  for(const l of K.l){const j=je[l.id];if(m>l.m){const t=S.filter(s=>s.kr===l.id&&s.d.slice(0,7)===m).map(s=>zahl(j,s)),z=zinsMonat(j.rest,zinsAm(K,l,m),t);if(j.rest>0||t.length){j.zins+=z;j.rest-=Math.max(0,Math.min(kond(l,m).rate-z,j.rest))}}
   const a=K.ab.find(a=>a[0]===m&&a[1]===l.id);if(a&&m>=l.m)j.rest=a[2]}
  pkt.push({m,r:Object.fromEntries(K.l.map(l=>[l.id,je[l.id].rest]))})}
 for(;i<V.length;i++)if(V[i][0]<=heute){const[,id,art,z,t]=V[i],j=je[id];j.rest-=t;j.zins+=z;if(art==="sonder")j.sonder+=t;if(art==="zuschuss")j.zuschuss+=t}
 for(const l of K.l)teil[l.id]=S.filter(s=>s.kr===l.id&&s.d.slice(0,7)>ziel&&s.d.slice(0,7)>l.m).map(s=>zahl(je[l.id],s));
 for(const l of K.l)je[l.id].eigen=l.summe-je[l.id].rest-je[l.id].zuschuss;
 const j0=heute.slice(0,4),sj=Object.fromEntries(K.l.map(l=>[l.id,imJahr(K,bs.filter(x=>x.d<=heute),l.id,j0)])),sum=f=>K.l.reduce((n,l)=>n+je[l.id][f],0),r={je,pkt,teil,sj,m:ziel};for(const f of["rest","sonder","zuschuss","zins","eigen"])r[f]=sum(f);r.summe=K.l.reduce((n,l)=>n+l.summe,0);return r}
/* Kredit, in den Sondertilgung und höhere Rate fließen: der größte offene, bei dem Sondertilgung erlaubt ist */
const haupt=(K,I)=>[...K.l].filter(l=>l.max!==0&&(!I||I.je[l.id].rest>0)).sort((a,b)=>(I?I.je[b.id].rest-I.je[a.id].rest:b.summe-a.summe))[0]||null;
/* Prognose ab dem nächsten Monat. w = {rate, jahr, einmal, einmalm, anschluss, plan:{id:…}}; jahr fließt jeden Dezember, der noch ganz vor uns liegt.
   Wird ein Kredit fertig oder abgelöst, geht seine Rate in den verbliebenen mit dem höchsten Zins */
function prognose(K,I,w={}){
 const an=w.anschluss??K.anschluss,plan=l=>w.plan?.[l.id]||l.plan,rest={},mehr={},fertig={},pkt=[],abl=[],ueber=new Set(),sj={...I.sj},H0=haupt(K,I);let zins=0,frei=I.rest>0?null:I.m,m=I.m,einmal=w.einmal||0;
 for(const l of K.l){rest[l.id]=I.je[l.id].rest;mehr[l.id]=H0?.id===l.id?w.rate||0:0;fertig[l.id]=rest[l.id]<=0}
 for(let n=0;n<LAENGE&&frei===null;n++){
  m=plus(m,1);const teil=Object.fromEntries(K.l.map(l=>[l.id,n?[]:[...I.teil[l.id]]])),z=l=>zinsAm(K,l,m,an);
  if(m.endsWith("-01"))for(const k in sj)sj[k]=0;let topf=n&&m.endsWith("-12")?w.jahr||0:0;if(einmal&&m>=(w.einmalm||m)){topf+=einmal;einmal=0}
  for(const l of K.l.filter(l=>l.max!==0&&rest[l.id]>0).sort((a,b)=>z(b)-z(a))){const g=Math.min(topf,rest[l.id]);if(!g)continue;rest[l.id]-=g;topf-=g;teil[l.id].push([1,g]);sj[l.id]+=g;if(l.max!==null&&sj[l.id]>l.max)ueber.add(l.id)}
  const zuletzt={};
  for(const l of K.l){if(fertig[l.id])continue;const zi=zinsMonat(rest[l.id],z(l),teil[l.id]),r=Math.max(0,kond(l,m).rate+mehr[l.id]);zins+=zi;zuletzt[l.id]=r;rest[l.id]-=Math.max(0,Math.min(r-zi,rest[l.id]));
   if(rest[l.id]>0&&l.bis&&m>=l.bis&&plan(l)==="abloesen"){abl.push({id:l.id,m,g:rest[l.id]});rest[l.id]=0}}
  for(const l of K.l)if(!fertig[l.id]&&rest[l.id]<=0){fertig[l.id]=m;const o=K.l.filter(o=>rest[o.id]>0).sort((a,b)=>z(b)-z(a))[0];if(o)mehr[o.id]+=zuletzt[l.id]}
  pkt.push({m,r:{...rest}});if(K.l.every(l=>rest[l.id]<=0))frei=m}
 return{pkt,abl,zins,frei,fertig,ueber:[...ueber]}}
const restAm=(I,P,id,m)=>{const p=P.pkt.find(p=>p.m===m)||I.pkt.find(p=>p.m===m);return p?p.r[id]:m>I.m?0:null};
/* Was am Ende jeder noch laufenden Zinsbindung offen ist: Ablösung oder Restschuld für die Verlängerung */
const enden=(K,I,P)=>K.l.filter(l=>l.bis&&l.bis>I.m&&I.je[l.id].rest>0).map(l=>{const a=P.abl.find(a=>a.id===l.id);return{l,m:l.bis,abl:!!a,g:a?a.g:restAm(I,P,l.id,l.bis)}}).sort((a,b)=>a.m<b.m?-1:1);
/* Sondertilgung eines Kalenderjahres, mit Verlauf */
const imJahr=(K,bs,id,j,ohne)=>K.ver.filter(v=>v[1]===id&&v[2]==="sonder"&&v[0].startsWith(j)).reduce((n,v)=>n+v[4],0)+sonder(K,bs).filter(s=>s.kr===id&&s.d.startsWith(j)&&(s.x||s.f).id!==ohne).reduce((n,s)=>n+s.g,0);
/* Kredit für eine Sondertilgung aus dem Kontoauszug; leer, wenn sie schon als Zahlung von jemand anderem eingetragen ist */
const erkenne=(K,d,text,g)=>{if(!K||!/sondertilgung/i.test(text)||K.fremd.some(f=>f.g===g&&Math.abs(KERN.tageSeit(f.d,d))<=7))return"";const l=haupt(K);return l&&d.slice(0,7)>l.m?l.id:""};
return{FORMAT,UTILG,pruefe,liesDatei,ist,prognose,enden,restAm,sonder,imJahr,haupt,erkenne,kond,zinsAm,letzter,ultimo,plus,abstand};
})();
if(typeof module!=="undefined")module.exports=KREDIT;
