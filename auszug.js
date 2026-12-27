/* Kontoauszug: Text mit Position -> Umsätze -> Vorschlag. Ohne Oberfläche, liest und speichert selbst nichts.
   seiten: je Seite [{s, x, y, w}], y wächst nach oben (wie pdf.js). */
const AUSZUG=(()=>{
"use strict";
const{Fehler,sauber}=KERN,NAH=3;
/* kurzer Prüfwert: zum Wiedererkennen genug, aus 6 Stellen lässt sich keine IBAN zurückrechnen */
const wert=(t,n=14)=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return((b>>>0).toString(16).padStart(8,"0")+(a>>>0).toString(16).padStart(8,"0")).slice(0,n)};
const isoTag=t=>{const m=/^(\d\d)\.(\d\d)\.(\d{4})$/.exec(t),d=m&&`${m[3]}-${m[2]}-${m[1]}`;return d&&KERN.istTag(d)?d:null};
const GELD=/^[-−+]?\d{1,3}(?:\.\d{3})*,\d\d$/;
/* Zeilen aus Stücken: Buchstabenpaare wie „ft“ liefert die Schrift einzeln, der Abstand entscheidet über das Leerzeichen */
function zeilen(st,nah=2){const l=[];for(const t of [...st].sort((a,b)=>b.y-a.y||a.x-b.x)){const z=l.at(-1);z&&Math.abs(z.y-t.y)<nah?z.t.push(t):l.push({y:t.y,t:[t]})}
 return l.map(z=>{let s="",e=null;for(const t of z.t.sort((a,b)=>a.x-b.x)){s+=(e!==null&&t.x-e>.8?" ":"")+t.s;e=t.x+t.w}return{y:z.y,x:z.t[0].x,s:s.replace(/\s+/g," ").trim()}})}
function liesDkb(seiten){
 const fremd=()=>new Fehler("Diese PDF kenne ich nicht. Es gehen Auszüge von DKB, Trade Republic, Scalable und easybank.");
 const S=seiten.map(p=>p.filter(t=>t.s.trim())),oben=(S[0]||[]).find(t=>t.s.trim()==="Datum")?.y??1e9,kopf=zeilen((S[0]||[]).filter(t=>t.y>oben+2)).map(z=>z.s),alles=kopf.join("\n");
 if(!S.some(p=>p.some(t=>/Deutsche Kreditbank/.test(t.s))))throw fremd();
 const n=/Anzahl der Transaktionen:\s*(\d+)/.exec(alles),zr=/Zeitraum:\s*(\S+)\s*[–-]\s*(\S+)/.exec(alles),ib=/\bDE\d{2}(?:\s?\d{4}){4}\s?\d{2}\b/.exec(alles);
 const von=zr&&isoTag(zr[1]),bis=zr&&isoTag(zr[2]);if(!n||!von||!bis||!ib)throw fremd();
 const ums=[];
 for(const p of S){
  const sp=w=>p.find(t=>t.s.trim()===w),d=sp("Datum"),e=sp("Erläuterung"),b=p.find(t=>/^Betrag/.test(t.s.trim()));if(!d||!e||!b)continue;
  const fuss=p.find(t=>/^Deutsche Kreditbank AG$/.test(t.s.trim())&&t.x<e.x),unten=fuss?fuss.y+4:0,f=p.filter(t=>t.y<d.y-2&&t.y>unten),
   betr=f.filter(t=>t.x>b.x-25&&GELD.test(t.s.trim())),neu=[];
  for(const t of f)if(t.x<e.x-20){const tag=isoTag(t.s.trim()),g=betr.find(q=>Math.abs(q.y-t.y)<2);if(!tag||!g)throw new Fehler("Eine Zeile im Auszug ist nicht lesbar. Es wurde nichts übernommen.");neu.push({d:tag,b:KERN.betrag(g.s.trim()),y:t.y,z:[]})}
  neu.sort((a,c)=>c.y-a.y);
  for(const z of zeilen(f.filter(t=>t.x>=e.x-20&&!betr.includes(t)))){const u=neu.filter(q=>q.y>z.y-2).at(-1)||ums.at(-1);if(u)u.z.push(z.s)}
  ums.push(...neu);
 }
 if(ums.length!==+n[1])throw new Fehler(`Im Auszug stehen ${n[1]} Umsätze, lesbar waren ${ums.length}. Es wurde nichts übernommen.`);
 if(ums.some(u=>u.d<von||u.d>bis||!u.z.length||u.b===null))throw new Fehler("Der Auszug ist nicht vollständig lesbar. Es wurde nichts übernommen.");
 /* Inhaber: Zeilen über der IBAN bis zur Straße (erste Ziffer) */
 const li=zeilen(S[0].filter(t=>t.x<300&&t.y>oben+2)).map(z=>z.s),inh=[];for(const z of li){if(/\d/.test(z)||/^Auszug/.test(z)){if(inh.length)break;continue}inh.push(...z.split(/\s+und\s+|\s*&\s*/))}
 const zahl=new Map(),kz=wert(ib[0].replace(/\s/g,""),6);
 return{kennung:kz,von,bis,inhaber:inh.map(t=>t.replace(/\b(?:Herrn?|Frau|Eheleute|Dr\.|Prof\.)\s*/g,"").trim()).filter(Boolean),
  ums:ums.map(({d,b,z})=>{const r=[kz,d,b,...z].join("|"),i=(zahl.get(r)||0)+1;zahl.set(r,i);return{id:wert(r+"|"+i),d,b,name:sauber(z[0]),zweck:z.slice(1).filter(q=>!/^(?:IBAN\b|[A-Z]{2}\d{2}[A-Z0-9]{8,})/.test(q)).join(" ")}})};
}
/* Trade Republic: Tag, Monat und Jahr stehen übereinander, Betrag und Saldo auf Höhe des Monats. Vorzeichen und Vollständigkeit kommen aus dem Saldo */
const MONATE=["jan","feb","mär|mar","apr","mai|may","jun","jul","aug","sep","okt|oct","nov","dez|dec"],TYP=/^(Kartentransaktion|Überweisung|Handel|Zinsen|Bonus|Erträge|Lastschrift|Empfehlung|Prämie|Gebühren?|Steuern?|Card Transaction|Transfer|Trade|Interest Payment|Interest|Reward)\b\s*/i;
const wortTag=t=>{const m=/^(\d\d?)\.? ([A-Za-zä]{3,9})\.? (\d{4})$/.exec(t.trim()),i=m?MONATE.findIndex(x=>new RegExp(`^(?:${x})`,"i").test(m[2])):-1,d=i>=0&&`${m[3]}-${String(i+1).padStart(2,"0")}-${m[1].padStart(2,"0")}`;return d&&KERN.istTag(d)?d:null};
function liesTr(seiten){
 const kaputt=()=>new Fehler("Der Auszug von Trade Republic ist nicht vollständig lesbar. Es wurde nichts übernommen."),S=seiten.map(p=>p.filter(t=>t.s.trim())),Z0=zeilen(S[0]||[]),E="(-?[\\d.]+,\\d\\d) €";
 const zr=/(\d\d? \S+ \d{4}) [–-] (\d\d? \S+ \d{4})/.exec(Z0.map(z=>z.s).join("\n")),von=zr&&wortTag(zr[1]),bis=zr&&wortTag(zr[2]),kto=Z0.map(z=>new RegExp(`^Cashkonto ${E} ${E} ${E} ${E}$`).exec(z.s)).find(Boolean);
 if(!von||!bis||!kto)throw new Fehler("Diese PDF ist kein Kontoauszug von Trade Republic mit deutschen Überschriften.");
 const[anf,ein,aus,end]=kto.slice(1).map(KERN.betrag),ums=[],zahl=new Map(),paar=new RegExp(`^(.*?)\\s*${E} ${E}$`);let saldo=anf,sEin=0,sAus=0;
 for(const p of S){const l=zeilen(p),k=l.find(z=>/BESCHREIBUNG.*SALDO/.test(z.s));if(!k)continue;const ende=l.find(z=>z.y<k.y&&/^BARMITTELÜBERSICHT/.test(z.s)),fuss=l.find(z=>z.y<k.y&&/^Trade Republic Bank GmbH/i.test(z.s)),unten=Math.max(ende?.y??0,fuss?.y??0)+2,f=p.filter(t=>t.y<k.y-2&&t.y>unten),links=f.filter(t=>t.x<95),
   T=zeilen(f.filter(t=>t.x>=95)).map(z=>({...z,m:paar.exec(z.s)})),A=T.filter(z=>z.m);
  if(links.length!==A.length*3)throw kaputt();
  for(const a of A){a.d=wortTag(links.filter(t=>Math.abs(t.y-a.y)<12).sort((x,y)=>y.y-x.y).map(t=>t.s.trim()).join(" "));a.typ=(TYP.exec(a.m[1])||[])[1]||"";a.z=[{y:a.y,s:a.m[1].replace(TYP,"")}];if(!a.d)throw kaputt()}
  for(const z of T)if(!z.m){const a=A.reduce((x,y)=>Math.abs(y.y-z.y)<Math.abs(x.y-z.y)?y:x,A[0]);if(!a)throw kaputt();a.z.push(z)}
  for(const a of A){const g=KERN.betrag(a.m[2]),neu=KERN.betrag(a.m[3]),b=neu-saldo;if(g===null||neu===null||Math.abs(b)!==Math.abs(g)||a.d<von||a.d>bis)throw kaputt();saldo=neu;b>0?sEin+=b:sAus-=b;
   const voll=a.z.sort((x,y)=>y.y-x.y).map(z=>z.s).filter(Boolean).join(" "),i=[a.d,b,a.typ,voll].join("|"),n=(zahl.get(i)||0)+1;zahl.set(i,n);
   const plan=/savings plan|sparplan/i.test(voll),zins=/^(Zinsen|Bonus|Interest|Reward)/i.test(a.typ),name=plan?"ETF-Sparplan":zins?"Zinsen & Bonus":voll.replace(/\s*\([^()]*\)\s*$/,"").replace(/^(?:Incoming transfer from|Outgoing transfer (?:for|to)|Eingehende Überweisung von|Ausgehende Überweisung an)\s+/i,"").replace(/,\s*exchange rate:.*$/i,"").replace(/\b[A-Z]{2}\d{2}[A-Z0-9]{8,}\b/g,"");
   ums.push({id:wert(`TR|${i}|${n}`),d:a.d,b,name:sauber(name)||a.typ||"Ohne Text",zweck:"",fest:plan&&b<0?"ETF-Sparplan":zins&&b>0?"Zinsen & Bonus":""})}}
 if(saldo!==end||sEin!==ein||sAus!==aus)throw new Fehler("Anfangssaldo, Umsätze und Endsaldo passen nicht zusammen. Es wurde nichts übernommen.");
 const y1=Z0.find(z=>/TRADE REPUBLIC BANK/i.test(z.s))?.y??1e9,inh=[];for(const z of zeilen(S[0].filter(t=>t.x<300&&t.y<y1-2))){if(/\d/.test(z.s))break;inh.push(...z.s.split(/\s+und\s+|\s*&\s*/))}
 return{konto:"Trade Republic",von,bis,inhaber:inh.map(t=>t.trim()).filter(Boolean),ums};
}
/* Kreditkarte easybank (früher Barclays): Beleg- und Buchungstag, Beschreibung, Betrag mit nachgestelltem Vorzeichen, Folgezeilen darunter */
const KARTENKONTO="easybank";
function liesKarte(seiten){
 const kaputt=()=>new Fehler("Der Kartenauszug ist nicht vollständig lesbar. Es wurde nichts übernommen."),S=seiten.map(p=>p.filter(t=>t.s.trim())),kopf=zeilen(S[0]||[]).map(z=>z.s).join("\n"),zr=/(\d\d\.\d\d\.\d{4}) [–-] (\d\d\.\d\d\.\d{4})/.exec(kopf),von=zr&&isoTag(zr[1]),bis=zr&&isoTag(zr[2]);
 const geld=t=>{const m=/^(\d{1,3}(?:\.\d{3})*,\d\d)\s*([+-]?)$/.exec(t.trim()),n=m?KERN.betrag(m[1]):null;return n===null||n&&!m[2]?null:m[2]==="-"?-n:n};
 let sp=null,alt=null,neu=null;const roh=[];
 for(const p of S){const f=w=>p.find(t=>t.s.trim()===w),b=f("Beschreibung"),g=p.find(t=>/^Betrag/.test(t.s.trim())&&b&&Math.abs(t.y-b.y)<2),k=p.find(t=>t.s.trim()==="Karte"&&b&&Math.abs(t.y-b.y)<2),oben=b&&g?b.y-2:1e9;if(b&&g)sp={b:b.x-5,k:(k?.x??g.x)-5,g:g.x-10};if(!sp||neu!==null)continue;
  const fuss=p.find(t=>/^Seite \d+ von \d+$/.test(t.s.trim()))?.y??66;
  const l=[];for(const t of p.filter(t=>t.y<oben&&t.y>fuss+2).sort((a,b)=>b.y-a.y||a.x-b.x)){const z=l.at(-1);z&&Math.abs(z.y-t.y)<2?z.t.push(t):l.push({y:t.y,t:[t]})}
  for(const{t}of l){if(neu!==null)break;const tage=t.filter(q=>q.x<sp.b).map(q=>q.s.trim()).join(" "),text=zeilen(t.filter(q=>q.x>=sp.b&&q.x<sp.k)).map(z=>z.s).join(" "),betr=t.filter(q=>q.x>=sp.g&&/\d,\d\d/.test(q.s)),v=betr.length?geld(betr.map(q=>q.s).join("")):null;
   if(betr.length&&v===null)throw kaputt();
   if(/^Alter Saldo\b/.test(text)){if(v===null||alt!==null)throw kaputt();alt=v}else if(/^Neuer Saldo\b/.test(text)){if(v===null)throw kaputt();neu=v}
   else if(/^\d\d\./.test(tage)){const d=isoTag(tage.slice(0,10));if(!d||v===null||!text)throw kaputt();roh.push({d,b:v,z:[text]})}
   else if(betr.length)throw kaputt();else if(text&&!/^(Beschreibung|Umsatzübersicht)/.test(text))roh.at(-1)?.z.push(text)}}
 if(!von||!bis||alt===null||neu===null)throw kaputt();
 if(alt+roh.reduce((n,u)=>n+u.b,0)!==neu)throw new Fehler("Alter Saldo, Umsätze und neuer Saldo der Karte passen nicht zusammen. Es wurde nichts übernommen.");
 const zahl=new Map();return{konto:KARTENKONTO,von,bis,inhaber:[],saldo:neu,ums:roh.map(({d,b,z})=>{const a=z.join(" "),i=[d,b,...z].join("|"),n=(zahl.get(i)||0)+1;zahl.set(i,n);
  const karte=/gebühr|sollzins|entgelt|jahresbeitrag/i.test(a)?"geb":b>0&&/lastschrift|\bzahlung\b|rückzahlung|überweisung|einzug/i.test(a)?"rueck":/barabhebung|bargeld|geldautomat|\batm\b/i.test(a)?"bar":"";
  return{id:wert(`EB|${i}|${n}`),d,b,name:sauber(z[0].replace(/^Gutschrift\s+/i,"").split(" ").filter(w=>!/^[A-Z]*\d{6,}$|^[A-Z]{2}\d{2}[A-Z0-9]{8,}$/.test(w)).join(" "))||"Ohne Text",zweck:"",karte}})};
}
/* Scalable Capital: Buchung, Wertstellung, Beschreibung, Betrag; unter Käufen und Verkäufen eine Zeile mit Stückzahl, Fonds und ISIN.
   Die Kontostände gelten nach Wertstellung: Nur Umsätze, deren Wertstellung im Zeitraum liegt, führen vom Anfangs- zum Endstand. */
const SCALABLE="Scalable",istSc=seiten=>{const l=zeilen(seiten[0]||[]).map(z=>z.s);return l.some(s=>/^Scalable Capital\b/.test(s))&&l.some(s=>/^Verrechnungskonto\b/.test(s))};
function liesSc(seiten){
 const kaputt=()=>new Fehler("Der Auszug von Scalable ist nicht vollständig lesbar. Es wurde nichts übernommen."),D="(\\d\\d\\.\\d\\d\\.\\d{4})",E="([+−–-]?\\s?[\\d.]+,\\d\\d) ?(?:EUR|€)",geld=t=>KERN.betrag(t.replace(/\s/g,"").replace(/[−–]/,"-").replace("+","")),
  REIHE=new RegExp(`^${D} ?${D} ?(.+?) ?${E}$`),ISIN=/\(?\b[A-Z]{2}[A-Z0-9]{9}\d\b\)?/;
 if(zeilen(seiten[0]||[]).some(z=>/^Rechnungsabschluss\b/.test(z.s)))throw new Fehler("Das ist der Rechnungsabschluss. Lies bitte den monatlichen Kontoauszug von Scalable ein.");
 const lies=nah=>{const S=seiten.map(p=>zeilen(p.filter(t=>t.s.trim()),nah).map(z=>z.s)),kopf=S[0]||[],finde=re=>kopf.map(s=>re.exec(s)).find(Boolean),zr=finde(new RegExp(`Zeitraum ${D} ?[–-] ?${D}`)),von=zr&&isoTag(zr[1]),bis=zr&&isoTag(zr[2]),
   st=kopf.map(s=>new RegExp(`^Kontostand am ${D} ${E}$`).exec(s)).filter(Boolean),stand=d=>{const m=st.find(m=>isoTag(m[1])===d);return m?geld(m[2]):null},R=[];
  if(!von||!bis||von>bis)throw kaputt();const anf=stand(von),end=von===bis&&st[1]?geld(st[1][2]):stand(bis);if(anf===null||end===null)throw kaputt();
  for(const l of S){let r=null;for(const s of l){
   if(new RegExp(`^${D} ?${D}`).test(s)){const m=REIHE.exec(s),d=m&&isoTag(m[1]),v=m&&isoTag(m[2]),b=m?geld(m[4]):null;if(!d||!v||b===null)throw kaputt();R.push(r={d,v,b,art:m[3].trim(),det:""})}
   else if(r&&!r.det&&/^[\d.,]+ ?Stk\b/.test(s))r.det=s;
   else if(r?.det&&!ISIN.test(r.det)&&ISIN.test(s)&&s.length<60)r.det+=" "+s;
   else r=null}}
  return{von,bis,R,diff:anf+R.reduce((n,r)=>n+(r.v>=von&&r.v<=bis?r.b:0),0)-end}};
 /* Spalten können in der Höhe leicht versetzt sein: genommen wird die Lesart, bei der der Kontostand aufgeht */
 let g=null;for(const nah of[2,4,7]){try{const x=lies(nah);if(!g||!x.diff)g=x;if(!x.diff)break}catch(f){if(!(f instanceof Fehler))throw f}}
 if(!g||g.diff&&!g.R.length)throw kaputt();
 const zahl=new Map(),ums=g.R.map(({d,v,b,art,det})=>{const i=[d,v,b,art,det].join("|"),n=(zahl.get(i)||0)+1;zahl.set(i,n);
  const kauf=/^(?:Kauf|Sparplan)/i.test(art),verk=/^Verkauf/i.test(art),steuer=/steuer|solidaritätszuschlag/i.test(art),zins=/zins|dividende|ausschüttung/i.test(art),fonds=det.replace(/^[\d.,]+ ?Stk\.?\s*/,"").replace(ISIN,"").trim();
  return{id:wert(`SC|${i}|${n}`),d,b,name:sauber(kauf||verk?`${kauf?"Kauf":"Verkauf"} ${fonds||"Wertpapier"}`:steuer?"Steuer auf Kapitalerträge":zins?`${art.replace(/^Erhaltene /,"")} Scalable`:art)||"Ohne Text",zweck:"",
   fest:kauf&&b<0||verk&&b>0?"ETF-Sparplan":steuer||zins&&b>0?"Zinsen & Bonus":"",pruef:verk?"Verkauf, zieht den Betrag beim Sparen ab":"",karte:/gebühr/i.test(art)?"geb":"",eigen:/^(?:Überweisung|Lastschrift|Neue Einzahlung|Einzahlung|Abhebung|Auszahlung)\b/i.test(art)}});
 return{konto:SCALABLE,von:g.von,bis:g.bis,inhaber:[],ums,warn:g.diff?"Der Kontostand geht nicht ganz auf. Vergleiche die Liste bitte mit deinem Auszug.":""};
}
/* Überschrift statt Bankname: der Name einer anderen Bank kann auch in einem Umsatz stehen */
const liesPdf=seiten=>{const hat=re=>(seiten[0]||[]).some(t=>re.test(t.s.trim()));return hat(/^Kontoauszug zu Ihrer .*Kreditkarte/)?liesKarte(seiten):hat(/^Cashkonto/)?liesTr(seiten):istSc(seiten)?liesSc(seiten):liesDkb(seiten)};
/* CSV mit Anführungszeichen: Zeilen aus Feldern */
function csv(t){const l=[[""]];let q=false;for(let i=0;i<t.length;i++){const c=t[i],z=l.at(-1);if(q){if(c!=='"')z[z.length-1]+=c;else if(t[i+1]==='"'){z[z.length-1]+=c;i++}else q=false}
 else if(c==='"')q=true;else if(c===",")z.push("");else if(c==="\n")l.push([""]);else if(c!=="\r")z[z.length-1]+=c}
 return l.filter(z=>z.length>1||z[0].trim())}
/* PayPal-Aktivitätsbericht. Zahlungen werden Umsätze, Bewegungen zwischen PayPal und Bank nur gezählt */
const SPALTEN=["Datum","Beschreibung","Währung","Netto","Guthaben","Transaktionscode","Name","Zugehöriger Transaktionscode"];
function liesPaypal(t){
 const l=csv(String(t).replace(/^\ufeff/,"")),kopf=(l.shift()||[]).map(k=>k.trim()),sp=SPALTEN.map(k=>kopf.indexOf(k)),kaputt=()=>new Fehler("Der PayPal-Bericht ist nicht vollständig lesbar. Es wurde nichts übernommen.");
 if(sp.includes(-1))throw new Fehler("Diese Datei ist kein PayPal-Bericht mit deutschen Spalten.");
 const Z=l.map(z=>{if(z.length!==kopf.length)throw kaputt();const[d,art,w,n,g,code,name,zu]=sp.map(i=>z[i].trim()),o={d:isoTag(d),art,w,b:KERN.betrag(n),g:KERN.betrag(g),code,name,zu};if(!o.d||o.b===null||o.g===null||!code||!w)throw kaputt();return o});
 if(!Z.length)throw new Fehler("Der PayPal-Bericht enthält keine Zeilen.");if(new Set(Z.map(z=>z.code)).size!==Z.length)throw kaputt();
 /* Kontrolle: Das Guthaben muss je Währung Zeile für Zeile aufgehen, in der einen oder anderen Reihenfolge */
 for(const w of new Set(Z.map(z=>z.w))){const k=Z.filter(z=>z.w===w),geht=k=>k.every((z,i)=>!i||k[i-1].g+z.b===z.g);if(!geht(k)&&!geht([...k].reverse()))throw new Fehler("Das Guthaben im PayPal-Bericht geht nicht auf, vermutlich fehlen Zeilen. Es wurde nichts übernommen.")}
 const INTERN=/interne kontobewegung|bankgutschrift|eingeleitete abbuchung|währungsumrechnung/i,ums=[];let intern=0;
 for(const z of Z){if(INTERN.test(z.art)||!z.b){intern++;continue}let b=z.b;
  if(z.w!=="EUR"){const u=Z.filter(y=>y.w==="EUR"&&/währungsumrechnung/i.test(y.art)&&(y.zu===z.code||z.zu&&y.zu===z.zu)&&Math.sign(y.b)===Math.sign(z.b));if(u.length!==1)throw new Fehler(`Für eine Zahlung in ${z.w.slice(0,3)} fehlt der Euro-Betrag. Es wurde nichts übernommen.`);b=u[0].b}
  ums.push({id:wert("PayPal|"+z.code),d:z.d,b,name:sauber(z.name||z.art),zweck:""})}
 const tage=Z.map(z=>z.d).sort();return{konto:"PayPal",von:tage[0],bis:tage.at(-1),inhaber:[],intern,ums};
}
/* Namensvergleich */
const FUELL=new Set("und gmbh mbh der die das von vom fur bei ihr ihre visa debit debitk debitkartenumsatz zahl system ecom eur www com deutschland niederlassung europe sarl cie sca kundennummer rechnung bit".split(" "));
const norm=t=>String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/(\w) (ffi|ffl|fft|fl|fi|ff|ft|tt) (?=\w)/g,"$1$2");
const worte=t=>new Set(norm(t).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!/\d{3}/.test(w)&&!/^\d+$/.test(w)&&!(w.length>7&&/\d/.test(w))&&!FUELL.has(w)));
const schnitt=(a,b)=>{let n=0;for(const w of a)if(b.has(w))n++;return n};
const KARTE=/visa debit|debitk\.|zahl\.system/i;
const text=u=>{const z=KARTE.test(u.zweck)?"":u.zweck.split(" ").filter(w=>!/\d(?:[.,-]?\d){3}|\d,\d\d/.test(w)&&!(w.length>7&&/\d/.test(w)&&/[A-Z]/.test(w))).join(" ");return sauber(`${u.name} ${z}`).slice(0,90).trim()};
/* allgemeine Muster, falls es noch keine passende frühere Buchung gibt */
const MUSTER=[[1,/\b(gehalt|lohn|bezuge|entgelt)/,"Gehalt"],[1,/\bzinsen\b/,"Zinsen & Bonus"],[1,/\bfinanzamt|steuererstattung/,"Steuererstattung"],[-1,/\b(rewe|edeka|aldi|lidl|penny|netto|kaufland|supermarkt)/,"Supermarkt"],[-1,/back(erei|haus|stube)|\bbacker/,"Bäcker"],[-1,/\b(rossmann|drogerie)/,"Drogerie"],[-1,/apotheke|\bpraxis\b|zahnarzt/,"Arzt & Apotheke"],[-1,/restaurant|\bcafe\b|pizzeria|gasthaus/,"Restaurant & Café"],[-1,/parkhaus|parken|parkplatz/,"Parken"],[-1,/rundfunk/,"Internet & Rundfunk"]];
const ONLINE=/\b(amazon|amzn|ebay|aliexpress|temu)/,KARTENBANK=/\b(easybank|bawag|barclays|barclaycard)\b/,BANK=/bank|sparkasse|\bvr\b/;

/* Teile von l, deren Beträge zusammen z ergeben (2 bis 4 Stück) */
function teile(l,z,wahl){for(let i=0;i<l.length;i++){const w=[...wahl,l[i]],r=z-l[i].b;if(r===0&&w.length>1)return w;if(w.length<4){const t=teile(l.slice(i+1),r,w);if(t)return t}}return null}
/* art: neu, pruefen, umbuchung, bekannt, info. an: wird übernommen. x: Buchung. alt: von Hand eingetragene Buchung, die ersetzt wird.
   doppel: gleicher Betrag von Hand unter einem anderen Konto; der Nutzer entscheidet (gleich, andere) */
function ordne(aus,bs,einst,konto){
 const T=KERN.baum(einst),kopf=new Map(bs.map(x=>[x.id,x])),R=bs.map(x=>({x,b:T.U.get(x.u)?.art==="ein"?x.g:-x.g,w:worte(x.t)})),frei=new Set(R.filter(r=>r.x.k===konto||(r.x.hand&&!r.x.k))),
  fremd=new Set(R.filter(r=>r.x.hand&&r.x.k&&r.x.k!==konto)),
  inh=aus.inhaber.map(n=>[...worte(n)]).filter(w=>w.length>1),nah=(a,b,n=NAH)=>Math.abs(KERN.tageSeit(a,b))<=n;
 /* Still als bekannt gilt nur, was im Zeitraum des Auszugs liegt und nicht selbst aus einem Auszug stammt (Kennung mit 14 Stellen, wird genau erkannt) */
 const ausAuszug=r=>/^[0-9a-f]{14}$/.test(r.x.id),drin=r=>r.x.d>=aus.von&&r.x.d<=aus.bis,still=r=>!ausAuszug(r)&&(drin(r)||r.x.hand);
 const E=aus.ums.map(u=>({u,b:u.b,w:worte(u.name+" "+(KARTE.test(u.zweck)?"":u.zweck)),art:null,an:false,hin:"",treff:[],alt:null,x:null}));
 const bekannt=(e,r)=>{e.art="bekannt";e.treff=r.map(q=>q.x);for(const q of r)frei.delete(q)};
 for(const e of E)if(e.b===0)e.art="info";else if(kopf.has(e.u.id))bekannt(e,R.filter(r=>r.x.id===e.u.id));
 /* Bekannte: nächstes Datum zuerst, dann Aufteilungen, dann von Hand Eingetragenes */
 const paare=[];for(const e of E)if(!e.art)for(const r of frei)if(still(r)&&r.b===e.b&&nah(r.x.d,e.u.d)&&schnitt(r.w,e.w))paare.push([Math.abs(KERN.tageSeit(r.x.d,e.u.d)),-schnitt(r.w,e.w),e,r]);
 for(const[,,e,r]of paare.sort((a,b)=>a[0]-b[0]||a[1]-b[1]))if(!e.art&&frei.has(r))bekannt(e,[r]);
 for(const e of E)if(!e.art){const je=new Map();for(const r of frei)if(still(r)&&r.b&&Math.sign(r.b)===Math.sign(e.b)&&Math.abs(r.b)<Math.abs(e.b)&&nah(r.x.d,e.u.d))je.set(r.x.d,[...(je.get(r.x.d)||[]),r]);
  for(const l of je.values()){const an=l.filter(r=>schnitt(r.w,e.w));for(const a of an){const t=teile(l.filter(r=>r!==a),e.b-a.b,[a]);if(t){bekannt(e,t);break}}if(e.art)break}}
 /* Kartenrechnung: ältere Rechnungen stehen als eine Summe „Kreditkarte: …“ beim Bankkonto */
 const KR=R.filter(r=>/^kreditkarte\b/i.test(r.x.t)&&r.x.k!==KARTENKONTO&&r.b<0);
 if(konto===KARTENKONTO&&aus.saldo<0){const r=KR.find(r=>r.b===aus.saldo&&r.x.d>=aus.bis&&KERN.tageSeit(aus.bis,r.x.d)<=45);if(r)for(const e of E)if(!e.art&&e.u.karte!=="rueck"){e.art="bekannt";e.treff=[r.x];e.hin="In der Kartenrechnung enthalten"}}
 if(konto!==KARTENKONTO)for(const e of E)if(!e.art&&e.b<0&&KARTENBANK.test(norm(e.u.name))){const r=KR.find(r=>frei.has(r)&&r.b===e.b&&nah(r.x.d,e.u.d));if(r)bekannt(e,[r])}
 /* Verkauf und Porto stehen in der App netto als eine Buchung ohne Konto */
 if(konto==="PayPal")for(const r of R)if(!r.x.k&&!r.x.hand&&drin(r)&&r.b){const l=E.filter(e=>!e.art&&nah(e.u.d,r.x.d));let t=l.filter(e=>e.b===r.b).slice(0,1);
  if(!t.length)for(const a of l)for(const c of l)if(!t.length&&a.b>0&&c.b<0&&a.b+c.b===r.b)t=[a,c];
  for(const e of t){e.art="bekannt";e.treff=[r.x];e.hin="Netto in einer Buchung enthalten"}}
 /* Zinsen und Sparplan stehen in älteren Daten als eine Summe je Monat ohne Konto. Sie decken alles bis zum letzten alten Eintrag dieses Kontos ab */
 const altBis=R.reduce((d,r)=>r.x.k===konto&&!r.x.hand&&!ausAuszug(r)&&r.x.d>d?r.x.d:d,"");
 for(const r of R)if(!r.x.k&&!r.x.hand&&altBis){const m=r.x.d.slice(0,7),l=E.filter(e=>!e.art&&e.u.fest===r.x.u&&e.u.d.startsWith(m)&&e.u.d<=altBis),s=l.reduce((n,e)=>n+e.b,0),ganz=aus.von<=m+"-01"&&aus.bis>=(altBis.startsWith(m)?altBis:m+"-28");
  for(const e of l){e.art="bekannt";e.treff=[r.x];e.fehlt=ganz&&s!==r.b;e.hin=e.fehlt?"Die Monatssumme in der App weicht ab":"In der Monatssumme enthalten"}}
 /* Vorschlag aus früheren Buchungen: ähnlichster Name, gleicher Betrag und gleiches Konto zählen mit */
 const lern=R.filter(r=>r.x.u!=="Offen"&&!r.x.o&&r.w.size&&T.U.has(r.x.u)&&!(r.x.hand&&r.x.k));
 const rate=e=>{const l=[];for(const r of lern)if(Math.sign(r.b)===Math.sign(e.b)){const n=schnitt(r.w,e.w);if(n&&n/Math.min(r.w.size,e.w.size)>=.5)l.push([n/(r.w.size+e.w.size-n)+(r.b===e.b?.3:0)+(r.x.k===konto?.1:0),r])}
  l.sort((a,b)=>b[0]-a[0]||(a[1].x.d<b[1].x.d?1:-1));if(!l.length||l[0][0]<.34)return null;const o=l.filter(q=>q[0]>l[0][0]-.05).slice(0,3);return{r:l[0][1],klar:o.every(q=>q[1].x.u===o[0][1].x.u)}};
 /* Ohne passenden Verwendungszweck zählt nur der Name. War er schon verschieden einsortiert, bleibt es ein Vorschlag, ebenso bei Reisen, Auslagen für andere und nicht Zugeordnetem */
 const eindeutig=(e,r)=>{const n=worte(e.u.name),zusatz=[...e.w].filter(w=>!n.has(w));if(!n.size||zusatz.some(w=>r.w.has(w)))return true;const l=lern.filter(q=>[...n].every(w=>q.w.has(w))),je={};for(const q of l)je[q.x.u]=(je[q.x.u]||0)+1;return!l.length||(je[r.x.u]||0)>=.8*l.length};
 for(const e of E){if(e.art==="info"||e.art==="bekannt")continue;
  const na=norm(e.u.name),nz=norm(e.u.zweck);let u="Offen",ok=false,t=text(e.u)||"Ohne Text";
  const v=rate(e);
  if(e.u.karte==="geb"&&konto!==SCALABLE)e.hin="Gebühr oder Zinsen der Karte";
  else if(e.u.fest&&T.U.has(e.u.fest)){u=e.u.fest;ok=!e.u.pruef;e.hin=e.u.pruef||""}
  else if(ONLINE.test(na)||v?.r.x.u==="Online-Einkauf")e.hin="Online-Kauf, bitte einsortieren";
  else if(v){u=v.r.x.u;ok=v.klar&&eindeutig(e,v.r)&&!["Reisen","Bargeld","Auslagen"].includes(T.U.get(u).h);if(schnitt(v.r.w,e.w)===v.r.w.size&&!/ (?:fl|fi|ff|ft|tt) /.test(v.r.x.t))t=v.r.x.t}
  else{const m=MUSTER.find(([s,re,k])=>s===Math.sign(e.b)&&re.test(na+" "+nz)&&T.U.has(k));if(m){u=m[2];ok=true}}
  e.t=t;setze(e,u,ok,T,einst,konto);
  const um=h=>{e.art="umbuchung";e.hin=h;e.t=e.x.t=text(e.u)||"Ohne Text";setze(e,"Offen",false,T,einst,konto)};
  const nw=worte(e.u.name),paypal=konto!=="PayPal"&&/\bpaypal\b/.test(na);
  if(paypal&&e.b<0){const da=R.some(r=>r.x.k==="PayPal"&&nah(r.x.d,e.u.d,7)&&(r.b===e.b||[...r.w].some(w=>w!=="paypal"&&e.w.has(w))));um(da?"Kauf steht beim Konto PayPal":"Kauf beim Konto PayPal nicht gefunden");e.fehlt=!da;const m=/ihr einkauf bei (.+)/i.exec(e.u.zweck);if(m)e.t=e.x.t=sauber("PayPal: "+m[1]).slice(0,90)}
  else if(paypal)um("Auszahlung von PayPal");
  else if(e.u.karte==="rueck")um("Rückzahlung der Kartenrechnung");
  else if(e.u.karte==="bar")um("Barabhebung, Bargeld trägst du einzeln ein");
  else if(konto!==KARTENKONTO&&e.b<0&&KARTENBANK.test(na)){const da=R.some(r=>r.x.k===KARTENKONTO&&r.x.d<=e.u.d&&KERN.tageSeit(r.x.d,e.u.d)<=75);um(da?"Kartenrechnung, Einkäufe stehen beim Konto easybank":"Kartenrechnung ohne Kartenauszug");e.fehlt=!da}
  else if(e.u.eigen)um("Umbuchung mit deinem Bankkonto");
  else if(konto!==SCALABLE&&/\bscalable\b/.test(na))um(R.some(r=>r.x.k===SCALABLE)?"Umbuchung mit Scalable, Käufe stehen dort":"Umbuchung mit Scalable, lies auch diesen Auszug ein");
  else if(inh.some(n=>n.every(w=>nw.has(w))))um("Eigenes Konto");
  else if(e.b>0&&KERN.anteil(einst,konto,e.u.d)<100&&inh.some(n=>nw.size>1&&nw.has(n.at(-1))))um("Beitrag zum Gemeinschaftskonto");
  else if(e.b<0&&/geldautomat|bargeldauszahlung|\batm\b/.test(na+" "+nz)||e.b<0&&BANK.test(na)&&KARTE.test(e.u.zweck))um("Barabhebung, Bargeld trägst du einzeln ein");
  else{e.an=true;const h=[...frei].filter(r=>r.b===e.b&&nah(r.x.d,e.u.d)&&(drin(r)||!ausAuszug(r))),hand=h.find(r=>r.x.hand);
   if(hand){frei.delete(hand);e.alt=hand.x;e.art="neu";e.hin="Mit deinem Eintrag zusammengeführt";e.x=KERN.buchung({...hand.x,id:e.u.id,k:konto,hand:false,t:hand.x.t===T.U.get(hand.x.u)?.name?e.t:hand.x.t})}
   else if(h.length){e.x.o=true;e.art="pruefen";e.hin=`Vielleicht schon da: ${h[0].x.t}`}
   else{e.art=e.x.o?"pruefen":"neu";const d=[...fremd].filter(r=>r.b===e.b&&nah(r.x.d,e.u.d)).sort((a,c)=>Math.abs(KERN.tageSeit(a.x.d,e.u.d))-Math.abs(KERN.tageSeit(c.x.d,e.u.d)))[0];
    if(d){fremd.delete(d);e.doppel=d.x;e.eigen=e.x;e.art="pruefen";e.an=false;e.hin=`Vielleicht dein Eintrag unter „${d.x.k}“`}}}
 }
 return E;
}
/* Kategorie setzen; bei Einnahmen zählt der Eingang positiv, bei allem anderen der Ausgang */
function setze(e,u,ok,T,einst,konto){const a=T.U.get(u).art;e.x=KERN.buchung({id:e.u.id,d:e.u.d,t:e.x?.t||e.t,u,g:a==="ein"?e.b:-e.b,q:a==="aus"?KERN.anteil(einst,konto,e.u.d):100,k:konto,n:e.x?.n||"",o:!ok,hand:false})}
/* Entscheidung bei doppel: dieselbe Buchung ersetzt den Eintrag von Hand und behält Kategorie, Datum und Notiz; der Anteil folgt dem Konto, wenn er nicht von Hand geändert war */
function gleich(e,T,einst,konto){const h=e.doppel,q=T.U.get(h.u).art==="aus"&&h.q===KERN.anteil(einst,h.k,h.d)?KERN.anteil(einst,konto,h.d):h.q;e.alt=h;e.an=true;e.hin="Mit deinem Eintrag zusammengeführt";e.x=KERN.buchung({...h,id:e.u.id,k:konto,q,hand:false,t:h.t===T.U.get(h.u).name?e.t:h.t})}
function andere(e){e.alt=null;e.an=true;e.hin="";e.x=e.eigen}
const paare=E=>E.filter(e=>e.an&&e.x).flatMap(e=>e.alt?[[e.alt,null],[null,e.x]]:[[null,e.x]]);
return{liesDkb,liesTr,liesSc,liesKarte,liesPdf,liesPaypal,ordne,setze,gleich,andere,paare,worte};
})();
if(typeof module!=="undefined")module.exports=AUSZUG;
