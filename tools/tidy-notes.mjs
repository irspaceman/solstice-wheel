// Brings notes saved by the first versions of the Solstice Wheel up to the current format.
//   node tools/tidy-notes.mjs "/path/to/vault"            shows what would change, and changes nothing
//   node tools/tidy-notes.mjs "/path/to/vault" --apply    copies the whole vault beside itself, then does it
// Only the properties, name and folder of a note change. Everything below the properties is kept as it is,
// apart from links to notes that were renamed.
import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import W from "./wheel.mjs";

const args=process.argv.slice(2), apply=args.includes("--apply"), root=args.find(a=>!a.startsWith("--"));
if(!root||!fs.existsSync(root)||!fs.statSync(root).isDirectory()){console.error('Usage: node tools/tidy-notes.mjs "/path/to/vault" [--apply]');process.exit(1)}
const vault=path.resolve(root), sep=p=>p.split(path.sep).join("/"), full=p=>path.join(vault,...p.split("/"));

// Node carries its own list of time zone rules, which can be out of date. Ask the operating system where possible.
function local(d){
  for(const a of [["-d",`@${Math.floor(d/1000)}`],["-r",String(Math.floor(d/1000))]]){
    const m=spawnSync("date",[...a,"+%z"],{encoding:"utf8"}).stdout?.match(/^([+-])(\d\d)(\d\d)\s*$/);
    if(m)return W.localTime(d,(m[1]+1)*(+m[2]*60+ +m[3]));
  }
  return W.localTime(d);
}
const files=[];
(function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  if(e.name.startsWith("."))continue;
  const p=path.join(dir,e.name);
  if(e.isDirectory())walk(p);else if(e.isFile()&&/\.(md|canvas)$/i.test(e.name))files.push(sep(path.relative(vault,p)));
}})(vault);
files.sort();
const utf8=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}), text={}, skipped=[], plans=[];let done=0,other=0;
for(const f of files)try{text[f]=utf8.decode(fs.readFileSync(full(f)))}catch(e){skipped.push([f,"it is not plain UTF-8 text"])}

/* ---------- what each note should become ---------- */

// the year and month a note is filed under, from the last two folders that look like them
function filed(f){
  const dirs=f.split("/").slice(0,-1);
  for(let i=dirs.length-2;i>=0;i--){
    if(!/^\d{4}$/.test(dirs[i]))continue;
    const m=dirs[i+1].match(/^(?:(\d{1,2})(?:\s*-\s*)?)?([a-z]+)?$/i); if(!m)continue;
    const byName=m[2]?W.MONTHS.findIndex(x=>x.toLowerCase()===m[2].toLowerCase())+1:0, n=byName||(m[2]?0:+m[1]);
    if(n>=1&&n<=12)return {before:dirs.slice(0,i),after:dirs.slice(i+2),year:dirs[i],month:String(n).padStart(2,"0"),style:m[1]&&m[2]?"both":m[2]?"name":"number"};
  }
  return null;
}
// a day for a note that has no time of its own: from its title, helped by its folder
function dayFrom(f,at){
  const t=path.posix.basename(f,".md"), iso=t.match(/\d{4}-\d\d-\d\d/), d=t.match(/^(\d{1,2})(?:st|nd|rd|th)?\b/i);
  const day=iso?iso[0]:at&&d?`${at.year}-${at.month}-${d[1].padStart(2,"0")}`:null;
  return day&&new Date(day+"T00:00:00Z").toJSON()?.startsWith(day)?day:null;
}
const taken=new Set(files.map(f=>f.toLowerCase()));
for(const f of files){
  if(!f.endsWith(".md")||text[f]===undefined)continue;
  let props=null;try{props=W.splitNote(text[f]).props}catch(e){}
  if(/^divination-/.test(props?.type)){done++;continue}
  if(!/Solstice Wheel cast|^\*\*Question:\*\*|wheel degree \d/m.test(text[f])){other++;continue}
  try{
    const at=filed(f), old=W.readOldNote(text[f],dayFrom(f,at),local), p=old.props, name=path.posix.basename(f,".md");
    p.id=createHash("sha256").update(JSON.stringify([p.cast_at,p.sun_longitude,p.moon_longitude])).digest("hex").slice(0,24);   // the same note always gets the same id
    const [y,m]=p.cast_at.split("-");
    let dir=f.split("/").slice(0,-1);
    if(at&&(at.year!==y||at.month!==m))dir=[...at.before,...W.noteFolders(p.cast_at,at.style),...at.after];
    const wanted=W.noteName({castAt:p.cast_at,question:p.question,sun:p.sun_longitude});
    let to=[...dir,wanted].join("/");taken.delete(f.toLowerCase());
    for(let i=2;taken.has(to.toLowerCase());i++)to=[...dir,wanted.replace(/\.md$/,` (${i}).md`)].join("/");
    taken.add(to.toLowerCase());
    if(to!==f&&path.posix.basename(to,".md")!==name)p.aliases=[...new Set([...[].concat(p.aliases??[]),name])];
    plans.push({from:f,to,props:p,out:W.yaml(p)+old.body});
  }catch(e){skipped.push([f,e.message])}
}

/* ---------- links to renamed notes ---------- */

const stem=p=>p.replace(/\.md$/i,""), moved=plans.filter(p=>p.from!==p.to), unclear=new Set, links=[];
const out=Object.fromEntries(plans.map(p=>[p.from,p.out]));
// finds which renamed note a link means, and gives its new address in the same style, long or short
function follow(target,from){
  const md=/\.md$/i.test(target);let t=stem(target.trim());
  if(/^\.\.?\//.test(t))t=path.posix.normalize(path.posix.join(path.posix.dirname(from),t));
  t=t.replace(/^\//,"").toLowerCase();if(!t)return null;
  const same=files.filter(f=>f.endsWith(".md")&&(stem(f).toLowerCase()===t||stem(f).toLowerCase().endsWith("/"+t)));
  const hit=moved.find(p=>p.from===(same.length===1?same[0]:same.find(f=>stem(f).toLowerCase()===t)));
  if(!hit){if(same.length>1&&same.some(f=>moved.some(p=>p.from===f)))unclear.add(`${from}: [[${target}]]`);return null}
  return (t.includes("/")?stem(hit.to):path.posix.basename(hit.to,".md"))+(md?".md":"");
}
for(const f of files){
  if(text[f]===undefined||!moved.length)continue;
  const was=out[f]??text[f];let n=0;
  const swap=(all,a,t,b)=>{const to=follow(t,f);if(to===null)return all;n++;return a+to+b};
  let now;
  if(f.endsWith(".canvas"))now=was.replace(/("file"\s*:\s*")((?:[^"\\]|\\.)*)(")/g,(all,a,t,b)=>{const to=moved.find(p=>p.from===JSON.parse(`"${t}"`));if(!to)return all;n++;return a+JSON.stringify(to.to).slice(1,-1)+b});
  else now=was.replace(/(\[\[)([^\[\]|#^\\\n]+)((?:\\?[|#^][^\]\n]*)?\]\])/g,swap)
    .replace(/(\]\()(<[^>\n]+>|[^)\s]+?)((?:#[^)\s]*)?(?:\s+"[^"\n]*")?\))/g,(all,a,t,b)=>{
      if(!/\.md>?$/i.test(t)||/^<?[a-z]+:/i.test(t))return all;
      let raw;try{raw=decodeURIComponent(t.replace(/^<|>$/g,""))}catch(e){return all}
      const to=follow(raw,f);if(to===null)return all;n++;return a+(t[0]==="<"?`<${to}>`:encodeURI(to))+b});
  if(n){out[f]=now;links.push([f,n])}
}

/* ---------- show it ---------- */

const s=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
for(const p of plans){
  console.log(`\n${p.from}`);
  if(p.to!==p.from)console.log(path.posix.dirname(p.to)===path.posix.dirname(p.from)?`  rename to  ${path.posix.basename(p.to)}`:`  MOVE to    ${p.to}`);
  const before=W.splitNote(text[p.from]).props||{}, plain=v=>JSON.stringify(v);
  for(const k of Object.keys(before))if(!(k in p.props))console.log(`  - ${k}: ${plain(before[k])}`);
  for(const [k,v] of Object.entries(p.props))if(plain(before[k])!==plain(v))console.log(`  ${k in before?"~":"+"} ${k}: ${plain(v)}`);
}
if(links.length)console.log("\nLinks to update:\n"+links.map(([f,n])=>`  ${f}: ${s(n,"link")}`).join("\n"));
if(unclear.size)console.log("\nLinks left alone, because several notes share that name:\n"+[...unclear].map(x=>"  "+x).join("\n"));
if(skipped.length)console.log("\nLeft untouched, because they could not be read with certainty:\n"+skipped.map(([f,why])=>`  ${f}: ${why}`).join("\n"));
console.log(`\n${s(plans.length,"note")} to update, ${done} already up to date, ${s(other,"unrelated note")}, ${skipped.length} left untouched.`);

/* ---------- do it ---------- */

if(!plans.length)process.exit(0);
if(!apply){console.log("Nothing has been changed. Close Obsidian, then run this again with --apply to go ahead.");process.exit(0)}
const d=new Date, stamp=W.localTime(d).slice(0,19).replace("T"," ").replace(/:/g,"");
const backup=`${vault} backup ${stamp}`;
fs.cpSync(vault,backup,{recursive:true,errorOnExist:true,force:false,preserveTimestamps:true,verbatimSymlinks:true});
for(const f of files)if(!fs.readFileSync(full(f)).equals(fs.readFileSync(path.join(backup,...f.split("/"))))){console.error(`The backup of ${f} does not match. Nothing has been changed.`);process.exit(1)}
console.log(`\nBackup: ${backup}`);
const target=Object.fromEntries(moved.map(p=>[p.from,p.to]));
for(const [f,body] of Object.entries(out)){
  const to=target[f]??f, {atime,mtime}=fs.statSync(full(f)), tmp=full(to)+".tidying";
  fs.mkdirSync(path.dirname(full(to)),{recursive:true});
  fs.writeFileSync(tmp,body,{flag:"wx"});fs.utimesSync(tmp,atime,mtime);      // write beside it, then swap, so a note is never half written
  if(to===f)fs.renameSync(tmp,full(f));
  else{fs.linkSync(tmp,full(to));fs.unlinkSync(tmp);fs.unlinkSync(full(f))}     // linking fails rather than replace an existing note
}
console.log("Done.");
