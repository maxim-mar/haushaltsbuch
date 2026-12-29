/* Rechenkern ohne Oberfläche: Kategorien, Beträge (Tausendstel Euro), Auswertung, Sicherungsdatei. Läuft im Browser und in Node. */
const KERN=(()=>{
"use strict";
/* Name, Farbe, Symbol, Unterkategorien, Art. Schlüssel einer Unterkategorie ist ihr erster Name, Umbenennen ändert nur die Anzeige. */
const GRUND=[
["Lebenshaltung","essen","korb",["Lebensmittel & Getränke","Bäcker","Kantine","Drogerie","Haushaltsbedarf","Internet & Rundfunk","Handy","Haustier"]],
["Wohnen","wohnen","haus",["Kreditzinsen","Miete & Wohngeld","Strom","Gas & Heizung","Wasser & Abgaben","Möbel & Haushaltsgeräte","Heimwerken & Garten","Wartung & Reparatur","Haushaltshilfe","Sonstige Hauskosten"]],
["Mobilität","mob","auto",["Tanken & Laden","Kfz-Versicherung","Kfz-Kredit & Leasing","Werkstatt & Kfz-Kosten","Parken","Bahn & ÖPNV","Taxi & Sharing","Fahrrad"]],
["Versicherung","vers","schild",["Krankenversicherung","Krankenzusatz","Berufsunfähigkeit","Wohngebäude","Hausrat","Haftpflicht","Rechtsschutz","Unfall","Sonstige Versicherung"]],
["Gesundheit & Wellness","ges","herz",["Arzt & Krankenhaus","Apotheke & Arznei","Friseur & Kosmetik","Wellness & Massage"]],
["Freizeit & Soziales","frei","glas",["Restaurant & Café","Sport & Fitness","Events & Ausflüge","Hobby & Foto","Bildung & Kurse","Geschenke","Spenden"]],
["Shopping & Unterhaltung","shop","tasche",["Bekleidung & Schuhe","Schmuck & Accessoires","Elektronik","Apps & Software","TV, Video & Musik","Spiele","Bücher & Zeitschriften","Bürobedarf","Online-Einkauf"]],
["Reisen","reisen","flug",["Flug & Transport","Hotel & Unterkunft","Pauschalreise","Essen auf Reisen","Aktivitäten & Eintritt","Einkäufe auf Reisen","Anteile Mitreisender","Sonstige Reisekosten"]],
["Bank & Gebühren","bar","bank",["Barauszahlung","Bankgebühren","Ämter & Bußgelder"]],
["Auslagen","ausl","tausch",["Dienstreisen","Eltern","Freunde & Familie"]],
["Unklar","unk","frage",["Offen"]],
["Einnahmen","ein","eingang",["Gehalt","Steuererstattung","Zinsen & Kapitalerträge","Verkäufe","Staatliche Leistungen","Mieteinnahmen","Geldgeschenke","Sonstiger Eingang"],"ein"],
["Sparen","spar","spar",["Wertpapiere & ETF","Kredittilgung","Tagesgeld & Festgeld","Altersvorsorge","Bausparen"],"spar"]];
/* Stufe 1 -> 2: alte Gruppen und Unterkategorien. Die erste neue gilt, die weiteren nur, wenn ein Händlermuster dafür spricht */
const GRUPPE_ALT={"Essen & Trinken":"Lebenshaltung",Versicherungen:"Versicherung","Gesundheit & Pflege":"Gesundheit & Wellness",Freizeit:"Freizeit & Soziales",Shopping:"Shopping & Unterhaltung","Abos & Handy":"Shopping & Unterhaltung",Bargeld:"Bank & Gebühren"};
const REISEN=["Sonstige Reisekosten","Flug & Transport","Hotel & Unterkunft","Essen auf Reisen","Aktivitäten & Eintritt","Einkäufe auf Reisen"];
const ALT={Supermarkt:["Lebensmittel & Getränke"],Energie:["Strom","Gas & Heizung"],Hausversicherung:["Wohngebäude","Hausrat","Haftpflicht"],"Einrichtung & Garten":["Möbel & Haushaltsgeräte","Heimwerken & Garten"],PKV:["Krankenversicherung"],Sonstige:["Sonstige Versicherung","Krankenzusatz","Haftpflicht","Rechtsschutz","Unfall","Kfz-Versicherung"],
 "Arzt & Apotheke":["Arzt & Krankenhaus","Apotheke & Arznei"],"Friseur & Pflege":["Friseur & Kosmetik","Wellness & Massage"],"Sonstige Reisen":REISEN,Sport:["Sport & Fitness"],"Events & Spiele":["Events & Ausflüge","Spiele"],"Bildung & Bücher":["Bildung & Kurse","Bücher & Zeitschriften"],"Elektronik & Foto":["Elektronik","Hobby & Foto"],Kleidung:["Bekleidung & Schuhe"],
 "Streaming & Apps":["Apps & Software","TV, Video & Musik"],Tanken:["Tanken & Laden"],Bahn:["Bahn & ÖPNV"],Auto:["Werkstatt & Kfz-Kosten","Kfz-Versicherung","Kfz-Kredit & Leasing"],"Nicht zugeordnet":["Barauszahlung"],"Zinsen & Bonus":["Zinsen & Kapitalerträge"],"ETF-Sparplan":["Wertpapiere & ETF"]};
/* Allgemein bekannte Händler und Wörter, auf norm(text). Der erste Treffer gilt. Auch für neue Kontoauszüge */
const HAENDLER=[
[/zahnzusatz|krankenzusatz|auslandsreisekranken|ausl\.? ?kv/,"Krankenzusatz"],[/hausr(at|\b)/,"Hausrat"],[/haftpflicht/,"Haftpflicht"],[/rechtsschutz/,"Rechtsschutz"],[/unfallvers/,"Unfall"],[/kfz-?vers|autovers/,"Kfz-Versicherung"],[/wohngeb(au|aeu)de/,"Wohngebäude"],[/berufsunf/,"Berufsunfähigkeit"],[/krankenvers/,"Krankenversicherung"],
[/\b(netflix|spotify|disney|dazn|rtl|sky|wow|paramount|deezer|apple music|youtube|joyn|audible|waipu|zattoo)\b/,"TV, Video & Musik"],[/\b(playstation|nintendo|steam|steampowered|xbox|epic games|gamestop)\b/,"Spiele"],[/\b(github|google|apple|itunes|icloud|microsoft|adobe|dropbox|surfshark|nordvpn|openai|anthropic)\b/,"Apps & Software"],
[/\b(about you|zalando|snocks|c&a|peek|uniqlo|asos|deichmann|primark|esprit|breuninger|bonprix|tk maxx|zara|kik|new yorker|s\.? ?oliver|ernstings?( family)?|galeria|karstadt|reno|snipes|jack ?& ?jones|vero moda|mango|hunkemoller|calzedonia|intimissimi|vinted|orsay|takko|adler mode\w*|van graaf|mister spex)\b|\bh ?& ?m\b/,"Bekleidung & Schuhe"],[/\b(media ?markt|saturn|mms e-commerce|expert|euronics|medimax|coolblue|cyberport|notebooksbilliger|alternate|conrad electronic)\b/,"Elektronik"],[/\bfoto|calumet|\bkamera/,"Hobby & Foto"],
[/\b(bauhaus|obi|hornbach|toom|hagebau\w*|dehner|raiffeisenmarkt|hellweg|globus baumarkt|pflanzen kolle)\b|baumarkt|garten-?center/,"Heimwerken & Garten"],[/\b(ikea|xxxlutz|hoffner|segmuller|poco|jysk|westwing|roller|momax|home24|wayfair|butlers|nanu nana|miele|s(o|oe)strene)\b|\bmobel/,"Möbel & Haushaltsgeräte"],[/\b(thalia|hugendubel|osiander|weltbild|readly)\b|buchhand|bucher(ei)?\b|zeitung/,"Bücher & Zeitschriften"],
[/apotheke|docmorris|shop apotheke|medpex/,"Apotheke & Arznei"],[/\bpraxis\b|zahnarzt|\barzt|krankenhaus|\bklinik/,"Arzt & Krankenhaus"],[/friseur|coiffeur|\bbarber|kosmetik|nagelstudio|\b(douglas|rituals|flaconi|sephora)\b/,"Friseur & Kosmetik"],[/massage|\btherme|\bsauna/,"Wellness & Massage"],
[/\b(action|tedi|woolworth|euroshop|nespresso|pfennigpfeiffer|maci?geiz)\b/,"Haushaltsbedarf"],[/\b(rossmann|drogerie|dm[- ](drogerie|markt|fil\w*)|muller (drogerie|handels|ltd))/,"Drogerie"],[/\b(fressnapf|zooplus|futterhaus)\b/,"Haustier"],[/\b(rewe|edeka|aldi|lidl|penny|netto|kaufland|tegut|supermarkt|norma|nahkauf|hit markt|globus|alnatura|denn ?s biomarkt|denns|bio company|marktkauf|famila|combi|flink|hellofresh|getranke\w*|trinkgut|metzgerei|fleischerei|eismann|bofrost)\b/,"Lebensmittel & Getränke"],[/back(erei|haus|stube|werk|factory)|baecker|\bbacker|konditorei|\b(kamps|ditsch|le crobag)\b/,"Bäcker"],
[/\b(aral|shell|esso|totalenergies|tankstelle|ionity|jet|agip|eni|hem|avia|star tank\w*|enbw mobility|ewe go|fastned|orlen)\b/,"Tanken & Laden"],[/parkhaus|\bparken|parkplatz|\b(easypark|parkster|paybyphone|apcoa|contipark|q-?park|parkraum\w*|parkgarage)\b/,"Parken"],[/deutsche bahn|\bdb vertrieb|\bbahnhof|flixbus|verkehrsverbund|\bdb fernverkehr|deutschlandticket|\b(rmv|bvg|mvg|hvv|vrr|vvs|kvb|vgn|mvv)\b/,"Bahn & ÖPNV"],[/\btaxi\b|\buber (trip|bv)|nextbike|\b(free ?now|bolt|lime|tier mobility|miles mobility|share now|flinkster|voi)\b/,"Taxi & Sharing"],[/fahrrad|\b(bike24|rose bikes|bike components|lucky bike)\b/,"Fahrrad"],[/\b(a\.?t\.?u|adac|vergolst|euromaster|dekra|tuv)\b|waschstrasse|autowasch|autohaus|kfz-?werk/,"Werkstatt & Kfz-Kosten"],
[/fitness|\b(decathlon|fitx|mcfit|urban sports|intersport|sportscheck|wellpass|clever fit|john reed)\b/,"Sport & Fitness"],[/eventim|cinestar|cinemaxx|\bkino\b|\b(uci|kinopolis|reservix|ticketmaster)\b|schwimmbad|freibad/,"Events & Ausflüge"],[/\b(lufthansa|ryanair|eurowings|easyjet|condor)\b|\bairlines?\b/,"Flug & Transport"],[/\bhotel|\bbooking\.com|\bairbnb|\bhostel/,"Hotel & Unterkunft"],
[/restaurant|\bcafe\b|pizzeria|gasthaus|lieferando|uber ?eats|wolt|bistro|imbiss|doner|eiscafe|trattoria|ristorante|\bsushi|brauhaus|\b(mcdonalds?|burger king|kfc|subway|starbucks|vapiano|l ?osteria|nordsee|domino ?s|dunkin|five guys|hans im gluck|backyard burger|dean david|too good to go)\b/,"Restaurant & Café"],[/\b(tibber|ostrom)\b|\bstrom\b/,"Strom"],[/\b(erd)?gas\b|fernwarme|\bheizol/,"Gas & Heizung"],[/rundfunk|\b(1&1|unitymedia|pyur|deutsche glasfaser|m-?net|netcologne)\b|festnetz/,"Internet & Rundfunk"],[/\b(congstar|telefonica|o2|aldi talk|vodafone|drillisch|winsim|freenet|klarmobil|blau mobilfunk|fraenk|simyo)\b/,"Handy"],[/\b(fleurop|blume ?2000|mydays|jochen schweizer)\b|blumen/,"Geschenke"],[/\b(unicef|caritas|rotes kreuz|arzte ohne grenzen|wwf|greenpeace)\b|\bspende/,"Spenden"],[/kreditkartengebuhr|kontofuhrung|entgeltabschluss/,"Bankgebühren"]];
const UNTERWEGS=[[/hotel|booking|airbnb|hostel|resort|expedia|\binn\b/,"Hotel & Unterkunft"],[/airlines?|lufthansa|ryanair|eurowings|easyjet|condor|\bflug|scoot|mietwagen|\btaxi|\buber\b|\bbahn|parken|\b(sixt|europcar|hertz|aral|shell|esso)\b/,"Flug & Transport"],[/museum|ticket|\bspa\b|\btour|eintritt/,"Aktivitäten & Eintritt"],
[/coffee|caff?e|kaffee|restaurant|ristorante|\bbar\b|wirtshaus|gasthaus|sushi|pizz|gelato|helado|panader|baecker|backer/,"Essen auf Reisen"],[/\b(lidl|aldi|rewe|edeka|mercadona|delhaize|7-eleven)\b|supermer|duty free|\bshop\b/,"Einkäufe auf Reisen"]];
/* wählbar für Gruppen; Pfade der Symbole stehen in ui.js, Farben in index.html */
const FARBEN={essen:"Grün",lim:"Limette",abo:"Gelb",frei:"Orange",shop:"Koralle",rot:"Rot",ges:"Pink",beere:"Beere",wohnen:"Violett",vers:"Blau",reisen:"Hellblau",bar:"Türkis",mob:"Schiefer",ausl:"Sand"};
const SYMBOLE={besteck:"Besteck",korb:"Einkaufswagen",brot:"Brot",cafe:"Tasse",haus:"Haus",werkzeug:"Werkzeug",pflanze:"Pflanze",schild:"Schild",herz:"Herz",kind:"Kind",pfote:"Haustier",flug:"Reise",auto:"Auto",rad:"Fahrrad",ball:"Sport",kamera:"Kamera",musik:"Musik",buch:"Buch",tasche:"Tasche",geschenk:"Geschenk",handy:"Handy",schein:"Geld",tausch:"Tausch",stern:"Stern",glas:"Glas",bank:"Bank"};
/* Gehalt trägt die Sparquoten, Offen die Prüfliste */
const FEST=new Set(["Gehalt","Offen"]),SCHNELLMAX=7;
const EINST0={auszug:{},neu:[],gruppen:[],ort:{},folge:{},aussehen:{},stufe:2,schnell:["Kantine","Bäcker","Lebensmittel & Getränke","Restaurant & Café","Drogerie","Parken","Geschenke"],namen:{},aus:[],konten:["Bar","Karte","Giro"],anteile:[],sich:"",sichOrt:"",stand:"",kredite:null};
const FORMAT="haushaltsbuch",VERSION=1;
class Fehler extends Error{}
const sum=l=>l.reduce((a,x)=>a+x,0),kopie=x=>JSON.parse(JSON.stringify(x));

const norm=t=>String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/(\w) (ffi|ffl|fft|fl|fi|ff|ft|tt) (?=\w)/g,"$1$2");
const passt=(l,t,nur)=>l.find(([re,u])=>(!nur||nur.includes(u))&&re.test(t))?.[1];

const nachFolge=(l,f=[])=>[...f.filter((x,i)=>l.includes(x)&&f.indexOf(x)===i),...l.filter(x=>!f.includes(x))];
/* Grundbestand plus eigene Gruppen, Umzüge, Reihenfolge und Aussehen */
function baum(einst){
 const e={...EINST0,...einst},aus=new Set(e.aus),K=new Map(),U=new Map(),roh=new Map(),i=GRUND.findIndex(g=>g[0]==="Unklar"),da=new Set(GRUND.map(g=>g[0]));
 const eigen=[...new Set(e.gruppen)].filter(h=>!da.has(h)).map(h=>[h,"mob","stern",[],"aus",true]);
 const frei=[...GRUND.slice(0,i),...eigen],ord=nachFolge(frei.map(g=>g[0]),e.folge["*"]);
 for(const[h,f,ic,,art="aus",eg=false]of[...ord.map(h=>frei.find(g=>g[0]===h)),...GRUND.slice(i)]){const l=e.aussehen[h]||{};K.set(h,{h,name:e.namen[h]||h,f:FARBEN[l.f]?l.f:f,ic:SYMBOLE[l.ic]?l.ic:ic,art,eigen:eg,fest:h==="Unklar",unter:[]})}
 for(const[h,,,us]of GRUND)for(const u of us)roh.set(u,[h,false]);for(const n of e.neu)if(!roh.has(n.u)&&K.has(n.h))roh.set(n.u,[n.h,true]);
 const je=new Map([...K.keys()].map(h=>[h,[]]));for(const[u,[h]]of roh){const z=K.get(e.ort[u]);je.get(z&&!z.fest&&!FEST.has(u)&&z.art===K.get(h).art?z.h:h).push(u)}
 for(const[h,l]of je)for(const u of nachFolge(l,e.folge[h])){const g=K.get(h),x={u,h,name:e.namen[u]||u,art:g.art,aus:aus.has(u),eigen:roh.get(u)[1],fest:FEST.has(u)};U.set(u,x);g.unter.push(x)}
 return{K,U};
}
/* Kategorien ändern: liefert neue Einstellungen, wirft Fehler mit Text für den Nutzer */
const name=t=>{const n=String(t).trim().replace(/\s+/g," ");if(!n)throw new Fehler("Bitte einen Namen eingeben");if(n.length>40)throw new Fehler("Der Name ist zu lang");return n};
const dopp=(l,n,k)=>{if([...l.values()].some(x=>(x.u??x.h)!==k&&x.name.toLowerCase()===n.toLowerCase()))throw new Fehler(`„${n}“ gibt es schon`)};
const schluessel=(T,n)=>{let k=n,i=2;while(T.K.has(k)||T.U.has(k)||k==="*")k=`${n} #${i++}`;return k};
const benannt=(e,k,n)=>{n===k?delete e.namen[k]:e.namen[k]=n};
const muss=(m,k)=>{const x=m.get(k);if(!x)throw new Fehler("Diese Kategorie gibt es nicht mehr");return x};
const ganz=e=>({...kopie(EINST0),...kopie(e)});
function legeAn(einst,h,t){const T=baum(einst),n=name(t),g=muss(T.K,h),e=ganz(einst);if(g.fest)throw new Fehler("Hier geht keine neue Kategorie");dopp(T.U,n);const u=schluessel(T,n);e.neu.push({u,h});benannt(e,u,n);return{einst:e,u}}
function legeGruppe(einst,t,f,ic){const T=baum(einst),n=name(t),e=ganz(einst);dopp(T.K,n);const h=schluessel(T,n);e.gruppen.push(h);e.aussehen[h]={f,ic};benannt(e,h,n);return{einst:e,h}}
function benenne(einst,k,t){const T=baum(einst),n=name(t),e=ganz(einst);T.K.has(k)?dopp(T.K,n,k):(muss(T.U,k),dopp(T.U,n,k));benannt(e,k,n);return e}
function verschiebe(einst,u,h){const T=baum(einst),x=muss(T.U,u),g=muss(T.K,h),e=ganz(einst);if(x.h===h)return e;
 if(x.fest||g.fest||g.art!==x.art)throw new Fehler("Dorthin lässt sich diese Kategorie nicht verschieben, sonst ändern sich die Summen");
 delete e.ort[u];const n=e.neu.find(y=>y.u===u);if(n)n.h=h;else if(GRUND.find(y=>y[0]===h)?.[3].includes(u)!==true)e.ort[u]=h;return e}
/* k: Unterkategorie oder Gruppe, d: -1 nach oben, 1 nach unten */
function sortiere(einst,k,d){const T=baum(einst),e=ganz(einst),x=T.U.get(k),f=x?x.h:"*",l=x?T.K.get(x.h).unter.map(y=>y.u):[...T.K.values()].filter(g=>g.art==="aus"&&!g.fest).map(g=>g.h),i=l.indexOf(k),j=i+d;if(i<0||j<0||j>=l.length)return e;[l[i],l[j]]=[l[j],l[i]];e.folge[f]=l;return e}
const weg=(e,k)=>{e.neu=e.neu.filter(n=>n.u!==k);e.gruppen=e.gruppen.filter(h=>h!==k);e.aus=e.aus.filter(u=>u!==k);e.schnell=e.schnell.filter(u=>u!==k);for(const f of["namen","ort","aussehen","folge"])delete e[f][k];for(const f in e.folge)e.folge[f]=e.folge[f].filter(x=>x!==k)};
/* eigene Kategorie verschwindet danach, eine vorgegebene wird ausgeblendet */
function fuehreZusammen(einst,bs,von,nach){const T=baum(einst),a=muss(T.U,von),b=muss(T.U,nach),e=ganz(einst);
 if(von===nach||a.fest||b.fest||a.art!==b.art)throw new Fehler("Diese beiden Kategorien lassen sich nicht zusammenführen");
 if(a.eigen)weg(e,von);else{if(!e.aus.includes(von))e.aus.push(von);e.schnell=e.schnell.filter(u=>u!==von)}
 return{einst:e,paare:bs.filter(x=>x.u===von).map(x=>[x,{...x,u:nach}])}}
function loesche(einst,bs,k){const T=baum(einst),e=ganz(einst),x=T.U.get(k)||muss(T.K,k);
 if(!x.eigen)throw new Fehler("Vorgegebene Kategorien lassen sich nur ausblenden");
 if(x.unter?.length)throw new Fehler("Die Gruppe ist noch nicht leer");if(bs.some(b=>b.u===k))throw new Fehler("Es gibt noch Buchungen in dieser Kategorie");weg(e,k);return e}
/* auch für Kategorien, die (noch) nicht bekannt sind, z. B. weil ein anderes Gerät sie gerade angelegt hat */
const unter=(B,u)=>B.U.get(u)||{u,h:"Unklar",name:u,art:"aus"};

/* Alter Stand (stufe unter 2) auf den neuen Baum: Einstellungen und Buchungen. Eigene Kategorien unter Reisen waren einzelne Reisen und werden zu Tags.
   Beträge, Datum, Anteil und Art bleiben unberührt, ein zweiter Lauf ändert nichts */
function hebe(einst,bs){const e={...ganz(einst),stufe:einst.stufe||1};if(e.stufe>=2)return{einst:e,buchungen:bs};
 const G=h=>GRUPPE_ALT[h]||h,V=u=>ALT[u]?.[0]||u,ort=new Map(GRUND.flatMap(([h,,,us,art="aus"])=>us.map(u=>[u,{h,art}]))),artVon=h=>GRUND.find(g=>g[0]===h)?.[4]||"aus",paar=(o,k,v)=>{const n={};for(const x in o)if(!(k(x)in n))n[k(x)]=v(o[x]);return n};
 const reise=new Map(e.neu.filter(n=>n.h==="Reisen"&&!ort.has(n.u)).map(n=>[n.u,tags([e.namen[n.u]||n.u])]));
 const umzug=paar(e.ort,V,G),neu=[];for(const n of e.neu){if(reise.has(n.u))continue;const h=G(n.h),fest=ort.get(n.u);if(!fest)neu.push({u:n.u,h});else if(fest.h!==h)umzug[n.u]=h}
 for(const[u,h]of Object.entries(umzug)){const z=ort.get(u);if(!z||z.h===h||z.art!==artVon(h))delete umzug[u]}
 const weg=u=>!reise.has(u),liste=l=>[...new Set(l.filter(weg).map(V))],namen={};
 for(const[k,n]of Object.entries(e.namen)){const z=V(G(k));if(weg(k)&&!(z in namen)&&![...ort.keys()].some(u=>u!==z&&u.toLowerCase()===n.toLowerCase()))namen[z]=n}
 const folge={};for(const[k,l]of Object.entries(e.folge)){const z=k==="*"?k:G(k);folge[z]??=[...new Set(l.filter(weg).map(u=>k==="*"?G(u):V(u)))]}
 const x={...e,stufe:2,neu,namen,ort:umzug,folge,aussehen:paar(e.aussehen,G,a=>a),aus:liste(e.aus),schnell:liste(e.schnell)};
 return{einst:x,buchungen:bs.map(b=>{const t=norm(b.t),r=reise.get(b.u);if(r)return{...b,u:passt(UNTERWEGS,t)||(b.g<0?"Anteile Mitreisender":REISEN[0]),tags:tags([...(b.tags||[]),...r])};const z=ALT[b.u];return z?{...b,u:z.length>1&&passt(z===REISEN?UNTERWEGS:HAENDLER,t,z)||z[0]}:b})}}
/* Tags: freie Stichworte, z. B. für eine Reise */
const tags=l=>{const r=[];for(const x of Array.isArray(l)?l:[]){const t=sauber(typeof x==="string"?x:"").replace(/^#+\s*/,"").slice(0,30).trim();if(t&&!r.some(y=>y.toLowerCase()===t.toLowerCase()))r.push(t)}return r.slice(0,8)};
/* je Tag: Anzahl, Ausgaben, Zeitraum und Aufteilung; neueste zuerst */
function tagliste(B,bs){const m=new Map();for(const x of bs)for(const t of x.tags||[]){const z=m.get(t)||{t,n:0,s:0,von:x.d,bis:x.d,u:{}};z.n++;if(x.d<z.von)z.von=x.d;if(x.d>z.bis)z.bis=x.d;if(unter(B,x.u).art==="aus"){const v=mein(x);z.s+=v;z.u[x.u]=(z.u[x.u]||0)+v}m.set(t,z)}return[...m.values()].sort((a,b)=>a.bis<b.bis?1:a.bis>b.bis?-1:a.t<b.t?-1:1)}
/* Tag umbenennen (nach leer: entfernen); Paare zum Schreiben */
const tagAendern=(bs,von,nach)=>bs.filter(x=>x.tags?.includes(von)).map(x=>[x,{...x,tags:tags(x.tags.flatMap(t=>t===von?nach?[nach]:[]:[t]))}]);
/* Zuordnungsdatei: {Kennung: [bisher, neu]}. Ändert nur Buchungen, die noch in der erwarteten Kategorie stehen */
const ZUORD="haushaltsbuch-zuordnung";
function liesZuordnung(text){let j;try{j=JSON.parse(text)}catch{return null}if(j?.format!==ZUORD)return null;
 const l=j.z&&typeof j.z==="object"&&!Array.isArray(j.z)?Object.entries(j.z):[];if(!l.length||!l.every(([,p])=>Array.isArray(p)&&p.length===2&&p.every(u=>typeof u==="string")))throw new Fehler("Die Zuordnungsdatei ist beschädigt.");return new Map(l)}
const ordneZu=(B,bs,z)=>bs.filter(x=>{const p=z.get(x.id);return p&&p[0]===x.u&&p[1]!==x.u&&B.U.get(p[1])?.art===unter(B,x.u).art}).map(x=>[x,{...x,u:z.get(x.id)[1]}]);

/* halbe Werte zur geraden Zahl, wie in Python */
const teil=(g,q)=>{const p=g*q,r=Math.floor(p/100),z=p-r*100;return r+(z>50||(z===50&&r%2!==0)?1:0)};
const mein=x=>x.q===100?x.g:teil(x.g,x.q);
/* Eingabe wie 12,50 oder -1.234,5 oder 12.50; null, wenn ungültig */
function betrag(t){
 const s=String(t).replace(/[\s\u00a0€]/g,"").replace(/^[−–]/,"-");
 let m=s.match(/^(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/)||s.match(/^(-?)(\d+)\.(\d{1,2})$/);if(!m)return null;
 const g=(+m[2].replace(/\./g,"")*100+ +((m[3]||"")+"00").slice(0,2))*10;return Number.isSafeInteger(g)&&g<=1e10?(m[1]&&g?-g:g):null;
}
const anteil=(einst,k,d)=>{let p=100;for(const a of[...(einst.anteile||[])].sort((a,b)=>a.ab<b.ab?-1:1))if(a.konto===k&&a.ab<=d)p=a.prozent;return p};
const neueId=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,"0")).join("");
const istTag=d=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return false;const t=new Date(d+"T12:00:00Z");return!isNaN(t)&&t.toISOString().slice(0,10)===d};
const tag=(t=new Date())=>`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`;
const tageSeit=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
/* IBAN, Karten-, Kunden- und Vertragsnummern entfernen, wie sauber() in finanz/modell.py */
const sauber=t=>String(t).replace(/\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}(?:\s?[A-Z0-9]{1,3})?\b/g," ").replace(/\b(?:\d{4}[ -]){3}\d{1,4}\b/g," ").replace(/\b\d{3}\.\d{3}\.\d{3}-\d\b/g," ").replace(/\b\d{7,}\b/g," ").replace(/\s+/g," ").trim();

/* kr: Kredit, den diese Zahlung als Sondertilgung senkt (kredit.js), sonst leer */
const TILG="Kredittilgung";
/* immer alle Felder, damit beim Zusammenführen in der Datenbank nichts Altes stehen bleibt */
function buchung(x){
 const b={id:String(x.id||""),d:String(x.d||""),t:sauber(x.t||"").slice(0,200),u:String(x.u||""),g:x.g,q:x.q??100,k:String(x.k||""),n:sauber(x.n||"").slice(0,200),o:!!x.o,hand:!!x.hand,a:String(x.a||""),tags:tags(x.tags),kr:x.u===TILG&&/^[\w-]{1,20}$/.test(x.kr||"")?x.kr:""};
 if(!/^[\w-]{4,40}$/.test(b.id))throw new Fehler("Buchung ohne gültige Kennung");
 if(!istTag(b.d))throw new Fehler(`Ungültiges Datum: ${b.d}`);
 if(!Number.isSafeInteger(b.g))throw new Fehler(`Ungültiger Betrag am ${b.d}`);
 if(!Number.isInteger(b.q)||b.q<0||b.q>100)throw new Fehler(`Ungültiger Anteil am ${b.d}`);
 if(!b.u)throw new Fehler(`Buchung ohne Kategorie am ${b.d}`);
 return b;
}
const gleich=(a,b)=>["d","t","u","g","q","k","n","o","hand"].every(f=>a[f]===b[f])&&(a.tags||[]).join("\n")===(b.tags||[]).join("\n")&&(a.kr||"")===(b.kr||"");

/* p: "2026" oder "2026-11" */
const imZeitraum=(bs,p)=>bs.filter(x=>x.d.startsWith(p));
function monate(p,erster,heute){const a=p.length===7?[p]:Array.from({length:12},(_,i)=>`${p}-${String(i+1).padStart(2,"0")}`);return a.filter(m=>m>=erster&&m<=heute.slice(0,7))}
function periode(B,bs,p,heute){
 const ein={},spar={},kat={};let E=0,A=0,S=0;const erster=bs.length?bs.reduce((a,x)=>x.d<a?x.d:a,"9999").slice(0,7):heute.slice(0,7),mit=new Set();
 for(const x of imZeitraum(bs,p)){const c=unter(B,x.u),b=mein(x);
  if(c.art==="ein"){E+=b;ein[x.u]=(ein[x.u]||0)+b;if(x.u==="Gehalt")mit.add(x.d.slice(0,7))}
  else if(c.art==="spar"){S+=b;spar[x.u]=(spar[x.u]||0)+b}
  else{A+=b;const k=kat[c.h]??={s:0,u:{}};k.s+=b;k.u[x.u]=(k.u[x.u]||0)+b}}
 const ms=monate(p,erster,heute),fehlt=ms.filter(m=>!mit.has(m)),ok=E>0&&fehlt.length<ms.length;
 return{E,A,S,rest:E-A-S,ein,spar,kat:Object.entries(kat).sort((a,b)=>b[1].s-a[1].s),fehlt,vsq:ok?S/E:null,gsq:ok?(E-A)/E:null};
}
/* Zusammenfassung für das iPhone-Widget: nur Monatssumme und Gruppen in ganzen Euro, nie einzelne Buchungen */
const GRUPPENMAX=14;
function kurzstand(B,bs,heute){
 const p=periode(B,bs,heute.slice(0,7),heute),eu=v=>Math.round(v/1000)||0,l=p.kat.filter(([,x])=>eu(x.s)>0),g=(l.length>GRUPPENMAX?l.slice(0,GRUPPENMAX-1):l).map(([h,x])=>{const k=B.K.get(h);return{name:k.name.length>20?k.name.slice(0,19).trim()+"…":k.name,farbe:k.f,betrag:eu(x.s)}});
 if(l.length>GRUPPENMAX)g.push({name:"Übrige",farbe:"unk",betrag:eu(sum(l.slice(GRUPPENMAX-1).map(([,x])=>x.s)))});
 return{stand:heute,summe:eu(p.A),gruppen:g};
}
/* Geldfluss: links Zuflüsse, rechts Verwendung, beide Seiten gleich groß */
function fluss(B,p){
 const li=[],re=[],n=u=>unter(B,u).name;
 for(const[u,v]of Object.entries(p.ein))(v>=0?li:re).push([n(u),Math.abs(v),"ein"]);
 let sp=0;for(const[u,v]of Object.entries(p.spar))v>=0?sp+=v:li.push([n(u),-v,"spar"]);
 for(const[h,x]of p.kat)(x.s>=0?re:li).push([B.K.get(h).name,Math.abs(x.s),B.K.get(h).f]);
 if(sp)re.push([B.K.get("Sparen").name,sp,"spar"]);
 if(p.rest>0)re.push(["Übrig",p.rest,"rest"]);if(p.rest<0)li.push(["Rücklage",-p.rest,"rest"]);
 const o=l=>l.filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);return{li:o(li),re:o(re)};
}
/* Anteil einer neuen Buchung: folgt dem Konto bei Ausgaben und bei der Kredittilgung, sonst zählt der volle Betrag */
const anteilFuer=(einst,T,u,k,d)=>unter(T,u).art==="aus"||u===TILG?anteil(einst,k,d):100;
/* Sicherung */
const packe=(bs,einst,jetzt)=>JSON.stringify({format:FORMAT,version:VERSION,erstellt:jetzt,einst:{...EINST0,...einst},buchungen:[...bs].sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.id<b.id?-1:1)});
function lies(text){
 let j;try{j=JSON.parse(text)}catch{throw new Fehler("Das ist keine Sicherungsdatei dieser App.")}
 if(j?.format!==FORMAT||!Array.isArray(j.buchungen))throw new Fehler("Das ist keine Sicherungsdatei dieser App.");
 if(j.version!==VERSION)throw new Fehler("Diese Datei stammt aus einer anderen Version der App.");
 const e={...kopie(EINST0),stufe:1,...(j.einst||{})},ob=x=>x&&typeof x==="object"&&!Array.isArray(x),txt=l=>Array.isArray(l)&&l.every(x=>typeof x==="string");
 if(![e.gruppen,e.aus,e.schnell,e.konten].every(txt)||![e.ort,e.folge,e.aussehen,e.namen,e.auszug].every(ob)||!Object.values(e.auszug).every(x=>typeof x==="string")||!Object.values(e.folge).every(txt)||!Object.values(e.namen).every(x=>typeof x==="string")||!Array.isArray(e.anteile)||!Array.isArray(e.neu)||!e.neu.every(n=>typeof n?.u==="string"&&(GRUND.some(g=>g[0]===n.h)||GRUPPE_ALT[n.h]||e.gruppen.includes(n.h))))throw new Fehler("Die Einstellungen in der Datei sind beschädigt.");
 e.kredite=e.kredite&&typeof KREDIT!=="undefined"?KREDIT.pruefe(e.kredite):e.kredite||null;
 const H=hebe(e,j.buchungen.map(buchung)),B=baum(H.einst),bs=H.buchungen,ids=new Set(bs.map(x=>x.id));
 if(ids.size!==bs.length)throw new Fehler("Die Datei enthält doppelte Kennungen.");
 const x=bs.find(x=>!B.U.has(x.u));if(x)throw new Fehler(`Unbekannte Kategorie in der Datei: ${x.u}`);
 return{einst:H.einst,buchungen:bs,erstellt:String(j.erstellt||"")};
}
/* Änderungen als Paare [alt|null, neu|null] */
function vergleiche(ist,datei){const a=new Map(ist.map(x=>[x.id,x])),neu=[],anders=[],gl=[];for(const x of datei){const y=a.get(x.id);if(!y)neu.push([null,x]);else{gleich(x,y)?gl.push(x):anders.push([y,x]);a.delete(x.id)}}return{neu,anders,gleich:gl.length,nurApp:[...a.values()].map(y=>[y,null])}}
/* Paare -> je Monat {id: Buchung|null}; das Schreiben kommt vor dem Löschen im alten Monat */
function flicken(paare){const s={},l={};for(const[a,n]of paare){if(n)(s[n.d.slice(0,7)]??={})[n.id]=n;if(a&&(!n||n.d.slice(0,7)!==a.d.slice(0,7)))(l[a.d.slice(0,7)]??={})[a.id]=null}return[...Object.entries(s),...Object.entries(l)].map(([m,b])=>({m,b}))}
/* Kategorien der App bleiben; aus der Datei kommt nur, was fehlt. Eine noch unveränderte App übernimmt alles. */
function vereinige(ist,neu){const e=ganz(ist),leer=!e.neu.length&&!e.gruppen.length&&!Object.keys(e.ort).length&&!Object.keys(e.folge).length&&!Object.keys(e.namen).length&&!Object.keys(e.aussehen).length;
 if(leer)for(const f of["ort","folge","aussehen","schnell","namen","aus"])e[f]=kopie(neu[f]);
 for(const n of neu.neu)if(!e.neu.some(x=>x.u===n.u)){e.neu.push(n);if(neu.namen[n.u])e.namen[n.u]=neu.namen[n.u]}
 for(const h of neu.gruppen)if(!e.gruppen.includes(h)&&(leer||e.neu.some(n=>n.h===h))){e.gruppen.push(h);if(neu.aussehen[h])e.aussehen[h]=neu.aussehen[h];if(neu.namen[h])e.namen[h]=neu.namen[h]}
 for(const k of neu.konten)if(!e.konten.includes(k))e.konten.push(k);if(!e.anteile.length)e.anteile=neu.anteile;e.auszug={...neu.auszug,...e.auszug};if(!e.kredite)e.kredite=kopie(neu.kredite||null);return e}
return{GRUND,HAENDLER,norm,passt,hebe,tags,tagliste,tagAendern,liesZuordnung,ordneZu,EINST0,FARBEN,SYMBOLE,SCHNELLMAX,legeAn,legeGruppe,benenne,verschiebe,sortiere,fuehreZusammen,loesche,Fehler,sum,kopie,baum,unter,teil,mein,betrag,anteil,anteilFuer,neueId,istTag,tag,tageSeit,sauber,buchung,gleich,imZeitraum,periode,kurzstand,fluss,packe,lies,vergleiche,flicken,vereinige};
})();
if(typeof module!=="undefined")module.exports=KERN;
