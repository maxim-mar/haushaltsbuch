/* Sicherung in iCloud Drive aus der Mac-App. Der Dateizugriff wird übergeben. Schreibt nur in den Ordner unten,
   überschreibt und löscht nichts. */
const MAC=(()=>{
"use strict";
const ICLOUD="~/Library/Mobile Documents/com~apple~CloudDocs",ORDNER=ICLOUD+"/Haushaltsbuch";
const grund=f=>{if(f instanceof KERN.Fehler)return f;const c=/^[A-Z]+/.exec(String(f?.message||f?.code||""))?.[0]||"unbekannt";
 return new KERN.Fehler({EPERM:"Der Zugriff auf iCloud Drive ist nicht erlaubt.",EACCES:"Der Zugriff auf iCloud Drive ist nicht erlaubt.",ENOSPC:"Auf dem Mac ist kein Speicherplatz frei.",ENOSYS:"Der Dateizugriff ist auf diesem Mac abgeschaltet."}[c]||`Die Datei ließ sich nicht schreiben (${c}).`)};
/* tag JJJJ-MM-TT, zeit HHMMSS; liefert den Dateinamen, wenn die Datei geprüft an ihrem Platz liegt */
async function sichere(fs,inhalt,buchungen,tag,zeit){
 if(!KERN.istTag(tag)||!/^\d{6}$/.test(zeit))throw new KERN.Fehler("Ungültiges Datum für die Sicherung.");
 const v=KERN.vergleiche(buchungen,KERN.lies(inhalt).buchungen);
 if(!buchungen.length||v.neu.length||v.anders.length||v.nurApp.length)throw new KERN.Fehler("Die Sicherung ist unvollständig.");
 try{
  if(!await fs.exists(ICLOUD))throw new KERN.Fehler("iCloud Drive ist auf diesem Mac nicht eingerichtet.");
  if(!await fs.exists(ORDNER))await fs.mkdir(ORDNER);
  const vorl=`${ORDNER}/unfertig-${tag}-${zeit}.json`;
  if(await fs.exists(vorl))throw new KERN.Fehler("Es läuft schon eine Sicherung.");
  await fs.writeFile(vorl,inhalt,"utf8");
  if(await fs.readFile(vorl,"utf8")!==inhalt)throw new KERN.Fehler("Die geschriebene Datei stimmt nicht mit der App überein.");
  let n=`haushaltsbuch-${tag}.json`;if(await fs.exists(ORDNER+"/"+n))n=`haushaltsbuch-${tag}-${zeit}.json`;
  if(await fs.exists(ORDNER+"/"+n))throw new KERN.Fehler("Diese Sicherung gibt es schon.");
  await fs.rename(vorl,ORDNER+"/"+n);
  if(!await fs.exists(ORDNER+"/"+n))throw new KERN.Fehler("Die Datei ist nicht in iCloud Drive angekommen.");
  return n;
 }catch(f){throw grund(f)}
}
return{ICLOUD,ORDNER,sichere}})();
if(typeof module!=="undefined")module.exports=MAC;
