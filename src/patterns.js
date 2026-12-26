// Reads a folder of saved notes and counts what recurs in them. Touches nothing on the page and writes nothing.
// Only addHindsight makes new text, and it only ever adds.

/* ---------- gathering ---------- */

const degreeOk=d=>typeof d==="number"&&d>=0&&d<360;
function castFrom(n,path){
  const [one,two]=n.first==="yin"?[n.moon,n.sun]:[n.sun,n.moon];
  if(!degreeOk(one)||two!=null&&!degreeOk(two))throw new Error("its degrees are missing or out of range");
  const time=new Date(n.castAt);
  if(typeof n.castAt!=="string"||!/^\d{4}-\d\d-\d\d/.test(n.castAt)||isNaN(time))throw new Error("its cast_at is not a date");
  const p=n.props, half=(who,d)=>{
    if(d==null)return null;
    const r=derived(d), given=p[who+"_changing_lines"], lines=[...new Set(Array.isArray(given)?given:[])].filter(l=>Number.isInteger(l)&&l>=1&&l<=6).sort();
    return {who:who==="sun"?"Yang":"Yin",d,sign:r.s,decan:Math.floor(d/10),card:r.card,major:r.major,now:r.now.n,lines,next:lines.length?turned(r.now,lines).n:null};
  };
  const both=[half("sun",n.sun),half("moon",n.moon)], parts=(n.first==="yin"?both.reverse():both).filter(Boolean);      // in the order they were cast
  // the recorded aspect is kept where there is one: older notes only know whole degrees
  const names=["conjunction","sextile","square","trine","opposition","none"];
  return {path,id:n.id==null?null:String(n.id),castAt:n.castAt,day:n.castAt.slice(0,10),time:+time,timed:n.castAt.length>10,question:String(n.question??""),parts,
    aspect:two==null?null:names.includes(p.sun_moon_aspect)?p.sun_moon_aspect:aspect(n.sun,n.moon).name,rule:p.line_rule==="degree"||Object.hasOwn(RULES,p.line_rule)?p.line_rule:"sky",coarse:!!p.degree_precision,sky:n.sky,
    journal:n.journal,hindsight:n.hindsight};
}
// files: [{path, text}], text null when it was not plain UTF-8
function gather(files){
  const casts=[],brought=[],skipped=[];let unrelated=0,copies=0;
  for(const {path,text} of files){
    if(text==null){skipped.push({path,why:"it is not plain UTF-8 text"});continue}
    try{
      let props=null,broken=null;try{props=splitNote(text).props}catch(e){broken=e}
      const type=props?.type;
      if(type==="divination-cast")casts.push(castFrom(readNote(text),path));
      else if(type==="divination-expansion"){
        const n=readExpansion(text), at=degreeOk(n.chosen)?n.chosen:degreeOk(n.props.wheel_degree)?n.props.wheel_degree:null;
        if(typeof n.castAt!=="string"||isNaN(new Date(n.castAt)))throw new Error("its read_at is not a date");
        brought.push({path,id:n.id==null?null:String(n.id),castAt:n.castAt,day:n.castAt.slice(0,10),time:+new Date(n.castAt),question:String(n.question),original:String(n.original??""),hexagram:n.props.original_hexagram??null,lines:n.lines,at,journal:n.journal,hindsight:n.hindsight});
      }else if(/^# Solstice Wheel cast\s*$/m.test(text)){
        const old=readOldNote(text),p=old.props;
        casts.push(castFrom({props:p,id:null,castAt:p.cast_at,question:p.question,sun:p.sun_longitude,moon:p.moon_longitude,sky:null,...ownWords(old.body)},path));
      }else if(broken&&/divination-/.test(text.slice(0,2000)))throw new Error("its properties cannot be read");
      else unrelated++;
    }catch(e){skipped.push({path,why:e.message.split("\n")[0]})}
  }
  // One cast can have several files: saved twice, saved again with its second cast, or an older copy. Keep the fullest.
  // Ids decide; time and degree are only used to pair a note that has an id with an older copy that has none.
  const once=(list,mark)=>{
    const kept=[],ids=new Map,loose=new Map,all=new Map;
    const full=c=>[c.parts?c.parts.length:0,(c.hindsight||"").length,(c.journal||"").length], better=(a,b)=>{const x=full(a),y=full(b),i=x.findIndex((v,k)=>v!==y[k]);return i>=0&&x[i]>y[i]};
    for(const c of list){
      const m=mark(c); let at=c.id===null?all.get(m):ids.get(c.id)??loose.get(m);
      if(at===undefined){at=kept.length;kept.push(c)}else{copies++;if(better(c,kept[at]))kept[at]=c}
      if(c.id===null)loose.set(m,at);else ids.set(c.id,at);
      if(!all.has(m))all.set(m,at);
    }
    return kept.sort((a,b)=>a.time-b.time);
  };
  return {casts:once(casts,c=>`${Math.floor(c.time/1000)} ${Math.floor(c.parts[0].d)}`),brought:once(brought,b=>b.path),skipped,unrelated,copies};
}

/* ---------- choosing ---------- */

const noAccent=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const chosen=(list,{from="",to="",text=""}={})=>list.filter(c=>(!from||c.day>=from)&&(!to||c.day<=to)&&(!text||noAccent(c.question).includes(noAccent(text.trim()))));
const sides=(c,who)=>c.parts.filter(p=>who==="both"||p.who===who);

/* ---------- counting ---------- */

// How much of the wheel would have had each line moved, under a given sky. Between one cut and the next nothing changes,
// so one look at the middle of each piece is enough. The goddesses also need a cut halfway between their neighbouring places.
function lineChance(now){
  const cuts=[0,360], sum=[0,0,0,0,0,0], places=b=>now[b]==null?[]:[0,60,90,120,180,240,270,300].map(a=>mod(now[b]+a));
  for(const b of bodies)for(const x of places(b))cuts.push(mod(x-lineOrb(b)),mod(x+lineOrb(b)));
  const g=goddesses.flatMap(places).sort((a,b)=>a-b);
  g.forEach((x,i)=>cuts.push(mod(x+mod(g[(i+1)%g.length]-x)/2)));
  cuts.sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){const wide=cuts[i]-cuts[i-1];if(wide>1e-9)for(const l of new Set(movers(cuts[i-1]+wide/2,now).map(m=>m.line)))sum[l-1]+=wide/360}
  return sum;
}
const ASPECT_CHANCE={conjunction:12/360,sextile:24/360,square:24/360,trine:24/360,opposition:12/360,none:264/360};
// chance of seeing this many or more when the average is `mean`
function rarity(count,mean){let p=Math.exp(-mean),sum=0;for(let k=0;k<count;k++){sum+=p;p*=mean/(k+1)}return Math.max(0,1-sum)}

const KINDS={sign:"Signs",decan:"Decan cards",hexagram:"Hexagrams",line:"Changing lines",aspect:"Yin-Yang aspects"};
const symbolName=(kind,v)=>kind==="sign"?`${signs[v]}, ${withPlanet(majors[v])}`:kind==="decan"?`${withPlanet(decans[v].card)}, ${signs[Math.floor(v/3)]}`:kind==="hexagram"?`${v}, ${names[v-1]}`:kind==="line"?`Line ${v}`:v==="none"?"No major aspect":v[0].toUpperCase()+v.slice(1);
// {total: degrees counted, casts, kinds: {sign: [{v, count, expected, rare}], ...}}
function tally(casts,who="both"){
  const all=casts.flatMap(c=>sides(c,who).map(p=>({...p,c}))), n=all.length, pairs=casts.filter(c=>c.aspect);
  const count=(values,items)=>values.map(v=>({v,count:items.filter(x=>x===v).length}));
  const line=[0,0,0,0,0,0], skies=new Map;
  for(const p of all){
    if(p.c.rule==="degree"){for(let i=0;i<6;i++)line[i]+=1/6;continue}
    if(!skies.has(p.c)){
      const who=RULES[p.c.rule], now=p.c.sky&&who.every(b=>degreeOk(p.c.sky[b]))?p.c.sky:sky(new Date(p.c.time));
      skies.set(p.c,lineChance(Object.fromEntries(who.map(b=>[b,now[b]]))));          // older notes knew fewer bodies
    }
    skies.get(p.c).forEach((x,i)=>line[i]+=x);
  }
  const range=k=>Array.from({length:k},(_,i)=>i), done=(list,expected)=>list.map((x,i)=>({...x,expected:expected(x.v,i)})).filter(x=>x.count).map(x=>({...x,rare:rarity(x.count,x.expected)})).sort((a,b)=>b.count-a.count||a.rare-b.rare);
  return {total:n,casts:casts.length,pairs:pairs.length,kinds:{
    sign:done(count(range(12),all.map(p=>p.sign)),()=>n/12),decan:done(count(range(36),all.map(p=>p.decan)),()=>n/36),
    hexagram:done(count(range(64).map(i=>i+1),all.map(p=>p.now)),()=>n/64),line:done(count([1,2,3,4,5,6],all.flatMap(p=>p.lines)),(_,i)=>line[i]),
    aspect:done(count(Object.keys(ASPECT_CHANCE),pairs.map(c=>c.aspect)),v=>pairs.length*ASPECT_CHANCE[v])}};
}
// Across every kind, what came up more than chance would suggest, rarest first, so common things do not crowd out rare ones.
const standsOut=t=>Object.entries(t.kinds).flatMap(([kind,list])=>list.map(x=>({kind,...x}))).filter(x=>x.count>=2&&x.count>x.expected&&x.rare<.1&&!(x.kind==="aspect"&&x.v==="none")).sort((a,b)=>a.rare-b.rare).slice(0,5);

// where a symbol appears in a cast: ["Yang", "Yin, becoming"]
function where(c,kind,v,who="both"){
  if(kind==="aspect")return c.aspect===v?["between Yin and Yang"]:[];
  return sides(c,who).flatMap(p=>kind==="sign"?p.sign===v?[p.who]:[]:kind==="decan"?p.decan===v?[p.who]:[]:kind==="line"?p.lines.includes(v)?[p.who]:[]
    :[...(p.now===v?[p.who]:[]),...(p.next===v?[p.who+", becoming"]:[])]);
}
// readings from elsewhere match only on what was given, or on one exact degree, never on a wide span
function broughtMatch(b,kind,v){
  const r=b.at==null?null:derived(b.at);
  return kind==="hexagram"?b.hexagram===v||r?.now.n===v:kind==="line"?b.lines.includes(v):kind==="decan"?b.original===decans[v].card||!!r&&Math.floor(b.at/10)===v:kind==="sign"?b.original===majors[v]||r?.s===v:false;
}
const DAY=864e5, waiting=(casts,days,now=Date.now())=>casts.filter(c=>!c.hindsight.trim()&&now-c.time>=days*DAY);
const excerpt=(t,n=220)=>{const s=t.replace(/\s+/g," ").trim(),a=[...s];return a.length>n?a.slice(0,n).join("").replace(/\s\S*$/,"")+"…":s};

/* ---------- the same degrees under another sky ---------- */

// What each degree of an older cast does under the sky of `now`, beside the lines recorded at the time.
function revisit(c,now){
  const full=c.sky&&bodies.every(b=>degreeOk(c.sky[b]))?c.sky:{...sky(new Date(c.time)),...c.sky};
  return {then:full,parts:c.parts.map(p=>{
    const r=reading(p.d,now), kept=r.lines.filter(l=>p.lines.includes(l)), fresh=r.lines.filter(l=>!p.lines.includes(l)), gone=p.lines.filter(l=>!r.lines.includes(l));
    const why=l=>changes(r)[r.lines.indexOf(l)].replace(/^Line \d moves: /,""), name=n=>`${n}, ${names[n-1]}`, next=r.next&&r.next.n;
    const lines=[...kept.map(l=>`Line ${l} moves again: ${why(l)}`),...fresh.map(l=>`Line ${l} moves now, and did not then: ${why(l)}`),...gone.map(l=>`Line ${l} moved then, and is quiet now`)];
    if(!lines.length)lines.push("It was still then, and it is still now");
    else lines.push(next===p.next?`It becomes ${name(next)}, as it did then`:`${p.next?`It became ${name(p.next)}`:"It was still"}${next?`. Now it becomes ${name(next)}`:". Now it is still"}`);
    return {who:p.who,d:p.d,was:p.lines,wasNext:p.next,r,kept,fresh,gone,lines};
  })};
}
const revisitCaveat=c=>[c.rule==="degree"?"This cast is from the first version, which always moved one line by its degree and not by the sky, so its lines then and now follow different rules."
  :c.rule==="sky"?"This cast was read before Chiron, the asteroids, Lilith and the lunar nodes were added, so lines they move now could not have moved then."
  :c.rule!==LINE_RULE?`This cast was read before ${c.rule==="sky-asteroids"?"Lilith and the lunar nodes":"the lunar nodes"} were added, so a line they move now could not have moved then.`:"",
  c.coarse?"Its note recorded whole degrees, so an aspect near its limit may differ.":""].filter(Boolean);
// the comparison as text, to keep with a hindsight entry. at: when the new sky was, in words
const revisitText=(c,now,at,h)=>`Read again under the sky of ${at}, in the ${season(now.Sun,h).title.toLowerCase()}.\n\n${revisit(c,now).parts.map(p=>`**${p.who}, ${place(p.d)}°: ${p.r.now.n}, ${names[p.r.now.n-1]}**\n\n${[...p.lines,...patternLines(p.d,now)].map(t=>"- "+t).join("\n")}`).join("\n\n")}${revisitCaveat(c).map(t=>"\n\n"+t).join("")}`;

/* ---------- hindsight ---------- */

// the entry itself; headings typed by the person are escaped so they cannot split the note
const hindsightEntry=(text,day)=>`### ${day}\n\n${text.replace(/\r\n?/g,"\n").trim().replace(/^(#{1,2}[ \t])/gm,"\\$1")}\n`;
// where it goes: at the end of the Hindsight section, which is made if there is none. Everything else stays as it is.
function addHindsight(note,text,day){
  if(!text.trim())throw new Error("There is nothing to add.");
  const nl=/\r\n/.test(note)?"\r\n":"\n", body=note.match(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/)?.[0].length??0;
  const heads=[...note.slice(body).matchAll(/^## .*$/gm)].map(m=>({at:body+m.index,name:m[0].slice(3).trim()})), last=heads.findLastIndex(h=>h.name==="Hindsight");
  let at=last>=0&&heads[last+1]?heads[last+1].at:note.length;
  const before=note.slice(0,at), gap=/\n\r?\n$/.test(before)?"":before.endsWith("\n")?nl:nl+nl;
  const added=gap+(last<0?`## Hindsight${nl}${nl}`:"")+hindsightEntry(text,day).replace(/\n/g,nl)+(at<note.length?nl:"");
  return {text:before+added+note.slice(at),added,at,hasHeading:last>=0,atEnd:at===note.length};
}
