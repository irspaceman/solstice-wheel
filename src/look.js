// "Look back": the vault reader. Opens saved notes on this device and shows what recurs in them.
// All counting is in patterns.js. The only thing it can write is a hindsight entry, when asked.
let looking=false,look=null;   // look: {files, dir, data, tab, symbol, days}
const utf8=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true});
const noteText=async file=>{try{return utf8.decode(await file.arrayBuffer())}catch(e){if(e instanceof TypeError)return null;throw e}};
const wanted=path=>/\.md$/i.test(path)&&!path.split("/").some(p=>p.startsWith("."));

async function readAll(list,dir=null){            // list: [{path, get}], get() gives a File
  const files=[],lost=[],tell=t=>$("lookmsg").textContent=t;
  for(const [i,f] of list.entries()){
    if(i%100===0){tell(`Reading ${i} of ${list.length} notes`);await new Promise(r=>setTimeout(r))}
    try{const file=await f.get();if(file.size>4e6)lost.push({path:f.path,why:"it is larger than any note from this wheel"});else files.push({...f,text:await noteText(file)})}
    catch(e){lost.push({path:f.path,why:"it could not be opened"})}
  }
  tell(list.length?"":"No Markdown notes were found there.");
  if(!list.length)return;
  look={files,lost,dir,tab:"patterns",symbol:null,days:30,from:"",to:"",who:"both",text:""};
  sortNotes();showLook();menu("close");goTo($("sheet"));
}
const sortNotes=()=>{look.data=gather(look.files);look.data.skipped.push(...look.lost)};
async function openFolder(){
  const dir=await showDirectoryPicker(), list=[];
  await (async function walk(d,at){for await(const e of d.values()){const path=at+e.name;if(e.name.startsWith("."))continue;if(e.kind==="directory")await walk(e,path+"/");else if(wanted(path))list.push({path,handle:e,get:()=>e.getFile()})}})(dir,"");
  await readAll(list.sort((a,b)=>a.path<b.path?-1:1),dir);
}
addEventListener("DOMContentLoaded",()=>{
  const canPick=!!window.showDirectoryPicker, fail=e=>{if(e.name!=="AbortError")$("lookmsg").textContent=`Could not read that folder: ${e.message}`};
  $("lookfolder").hidden=!canPick&&!("webkitdirectory" in $("dirin"));
  $("lookfolder").onclick=()=>canPick?openFolder().catch(fail):$("dirin").click();
  $("lookfiles").onclick=()=>$("filesin").click();
  for(const id of ["dirin","filesin"])$(id).onchange=e=>{
    // drop the chosen folder's own name, so paths start inside it
    const list=[...e.target.files].map(f=>({path:(f.webkitRelativePath||f.name).split("/").slice(f.webkitRelativePath?1:0).join("/"),get:async()=>f})).filter(f=>wanted(f.path));
    e.target.value="";readAll(list).catch(fail);
  };
});

/* ---------- showing ---------- */

const plural=(n,w)=>`${n} ${w}${n===1?"":"s"}`;
const num=x=>x<.05?"under 0.1":x.toFixed(1);
const when=c=>c.timed===false?c.day:`${c.day} ${c.castAt.slice(11,16)}`;
const degreeWords=p=>`${p.who} ${signs[p.sign]} ${Math.floor(p.d%30)+1}°`;
const symbolButton=(kind,v)=>`<button type="button" class="link" data-kind="${kind}" data-v="${v}">${symbolName(kind,v)}</button>`;

function showLook(){
  looking=true;$("journalbox").hidden=true;$("asked").hidden=true;$("sheet").hidden=false;document.body.classList.add("read");
  const {casts,brought:b,skipped,unrelated,copies}=look.data;
  $("out").innerHTML=`<section class="look"><h2>Looking back</h2>
    <p>${plural(casts.length,"cast")}${b.length?` and ${plural(b.length,"reading")} brought from elsewhere`:""}${casts.length?`, from ${casts[0].day} to ${casts.at(-1).day}`:""}.</p>
    ${skipped.length||unrelated||copies?`<details><summary>What was left out</summary><ul class="plain">${unrelated?`<li>${plural(unrelated,"other note")}, not from this wheel</li>`:""}${copies?`<li>${copies} further ${copies===1?"copy":"copies"} of the same casts</li>`:""}${skipped.map(s=>`<li>${esc(s.path)}: ${esc(s.why)}</li>`).join("")}</ul></details>`:""}
    ${moon!=null||brought?'<button type="button" class="quiet" id="lookout">Back to your reading</button>':""}
    <form id="sift"><div class="pair"><label>From<input type="date" name="from" value="${look.from}"></label><label>To<input type="date" name="to" value="${look.to}"></label></div>
      <div class="pair"><label>Degrees<select name="who"><option value="both">Yin and Yang</option><option>Yin</option><option>Yang</option></select></label><label>Question contains<input name="text" value="${esc(look.text)}" autocomplete="off"></label></div></form>
    <div class="tabs" role="group" aria-label="View">${Object.entries({patterns:"Patterns",wheel:"Wheel",thread:"Thread",revisit:"Revisit",hindsight:"Hindsight"}).map(([k,t])=>`<button type="button" class="quiet" data-tab="${k}">${t}</button>`).join("")}</div></section>
    <div id="lookat"></div>`;
  const form=$("sift");form.who.value=look.who;form.onsubmit=e=>e.preventDefault();
  form.oninput=()=>{for(const k of ["from","to","who","text"])look[k]=form[k].value;lookAt()};
  if($("lookout"))$("lookout").onclick=()=>{looking=false;again()};
  $("status").textContent=`Looking back over ${plural(casts.length,"cast")}.`;
  lookAt();
}
// put the page back to showing a reading
function endLook(){unstage();looking=false;$("journalbox").hidden=false}
// take a revisited cast off the wheel and put back whatever was there
function unstage(){if(!staged)return;staged=shape=null;if(!window.World)return;moon!=null?World.cast(sun,moon,true):World.clear()}

function lookAt(){
  document.querySelectorAll("[data-tab]").forEach(b=>{b.setAttribute("aria-pressed",b.dataset.tab===look.tab);b.onclick=()=>{look.tab=b.dataset.tab;lookAt()}});
  const casts=chosen(look.data.casts,look), others=chosen(look.data.brought,look);
  $("lookat").innerHTML=!look.data.casts.length&&look.tab!=="thread"?"<section><p>There are no casts from this wheel here yet.</p></section>":{patterns:patternsPart,wheel:wheelPart,thread:threadPart,revisit:revisitPart,hindsight:hindsightPart}[look.tab](casts,others);
  if(look.tab!=="revisit")unstage();
  // between a phone and a wide screen there is no room for a wheel beside the reading, so it goes at the top
  if(!window.World&&!$("lookat").querySelector("svg.flat"))$("lookat").insertAdjacentHTML("afterbegin",`<div class="medium">${flatWheel(null,null)}</div>`);
  dress();bindRevisit();
  $("lookat").querySelectorAll("[data-revisit]").forEach(b=>b.onclick=()=>{look.again={path:b.dataset.revisit,when:"",then:false};look.tab="revisit";lookAt();goTo($("lookat"));$("recast").focus({preventScroll:true})});
  $("lookat").querySelectorAll("[data-kind]").forEach(b=>b.onclick=()=>{look.symbol=[b.dataset.kind,b.dataset.kind==="aspect"?b.dataset.v:+b.dataset.v];look.tab="thread";lookAt();$("symbol").focus({preventScroll:true})});
  if($("symbol"))$("symbol").onchange=e=>{const [k,v]=e.target.value.split(":");look.symbol=[k,k==="aspect"?v:+v];lookAt();$("symbol").focus({preventScroll:true})};
  if($("days"))$("days").onchange=e=>{const n=Math.floor(+e.target.value);look.days=n>=0?n:30;lookAt();$("days").focus({preventScroll:true})};
  $("lookat").querySelectorAll("form.later").forEach(f=>f.onsubmit=e=>{e.preventDefault();keep(f,e.submitter?.value||"note").catch(x=>f.querySelector("output").textContent=`Nothing was added: ${x.message}`)});
}
function patternsPart(casts){
  const t=tally(casts,look.who);if(!t.total)return "<section><p>No casts match these filters.</p></section>";
  const table=(kind,rows)=>`<table><thead><tr><th>${KINDS[kind]}</th><th>Seen</th><th>Expected</th></tr></thead><tbody>${rows.map(x=>`<tr><td>${symbolButton(kind,x.v)}</td><td>${x.count}</td><td>${num(x.expected)}</td></tr>`).join("")}</tbody></table>`;
  const out=standsOut(t);
  return `<section><p>Counted from ${plural(t.total,"degree")} in ${plural(t.casts,"cast")}. “Expected” is the average count if every degree fell at random.</p>
    ${t.casts<30?`<p class="early"><b>Early patterns.</b> With fewer than 30 casts, most of what repeats here is chance.</p>`:""}
    ${out.length?`<h2>Furthest from chance</h2><ul class="plain">${out.map(x=>`<li>${symbolButton(x.kind,x.v)} <span>seen ${x.count}, expected ${num(x.expected)}</span></li>`).join("")}</ul><p><small>Rare symbols count for more here than common ones. Among so many symbols, a few will always stand out by chance alone.</small></p>`:""}</section>
    ${Object.entries(t.kinds).map(([kind,rows])=>!rows.length?"":`<section>${table(kind,rows.slice(0,6))}${rows.length>6?`<details><summary>${rows.length-6} more</summary>${table(kind,rows.slice(6))}</details>`:""}</section>`).join("")}`;
}
function wheelPart(casts){
  const p=(d,r)=>{const t=(180+d)*Math.PI/180;return [100+r*Math.cos(t),100-r*Math.sin(t)].map(n=>+n.toFixed(2))};let g="",n={Yang:0,Yin:0};
  for(let k=0;k<12;k++)g+=`<path d="M${p(k*30,96)}L${p(k*30,80)}" stroke="currentColor"/><text class="glyph" transform="translate(${p(k*30+15,88)})">${String.fromCodePoint(0x2648+k)}\uFE0E</text>`;
  for(const c of casts)for(const s of sides(c,look.who)){
    n[s.who]++;const title=`<title>${esc(`${degreeWords(s)}, ${when(c)}${c.question?", "+c.question:""}`)}</title>`,[x,y]=p(s.d,s.who==="Yang"?70:54);
    g+=s.who==="Yang"?`<circle cx="${x}" cy="${y}" r="3.2" fill="var(--sun)" fill-opacity=".75" data-revisit="${esc(c.path)}">${title}</circle>`:`<path d="M${x} ${y-4}L${x+4} ${y}L${x} ${y+4}L${x-4} ${y}Z" fill="none" stroke="var(--moon)" stroke-width="1.5" pointer-events="all" data-revisit="${esc(c.path)}">${title}</path>`;
  }
  return `<section><svg class="flat wide" viewBox="0 0 200 200" role="img" aria-label="Zodiac wheel with ${plural(n.Yang,"Yang degree")} and ${plural(n.Yin,"Yin degree")}"><circle cx="100" cy="100" r="96" fill="none" stroke="currentColor"/><circle cx="100" cy="100" r="80" fill="none" stroke="currentColor"/>${g}</svg>
    <p>Yin casts are open diamonds on the inner ring (${n.Yin}). Yang casts are filled circles on the outer ring (${n.Yang}). Choose one to read that cast again.</p>
    <details><summary>As a list</summary><ul class="plain">${casts.map(c=>`<li>${when(c)}: ${sides(c,look.who).map(degreeWords).join(", ")||"no degree of this kind"}</li>`).join("")}</ul></details></section>`;
}
function castItem(c,note=""){
  return `<p><b>${esc(when(c))}</b>${note?` <span>${esc(note)}</span>`:""}</p><p>${esc(c.question||c.original||"No question")}</p>${c.parts?`<p><small>${c.parts.map(s=>`${degreeWords(s)}, ${withPlanet(s.card)}, hexagram ${s.now}${phraseAt(s.d)?`, “${esc(phraseAt(s.d))}”`:""}`).join("; ")}</small></p>`:c.original&&c.question?`<p><small>${esc(c.original)}</small></p>`:""}
    ${c.journal.trim()?`<p class="said">${esc(excerpt(c.journal))}</p>`:""}${c.hindsight.trim()?`<p class="said"><b>Hindsight:</b> ${esc(excerpt(c.hindsight.replace(/^### /gm,"")))}</p>`:""}${c.parts&&look.tab!=="revisit"?`<button type="button" class="quiet little" data-revisit="${esc(c.path)}">Read again under today’s sky</button>`:""}`;
}
function threadPart(casts,others){
  const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i), all={sign:range(0,11),decan:range(0,35),hexagram:range(1,64),line:range(1,6),aspect:Object.keys(ASPECT_CHANCE)};
  const [kind,v]=look.symbol||[], pick=`<label>Follow a symbol<select id="symbol">${kind?"":'<option value="">Choose one</option>'}${Object.entries(all).map(([k,a])=>`<optgroup label="${KINDS[k]}">${a.map(x=>`<option value="${k}:${x}"${k===kind&&x===v?" selected":""}>${symbolName(k,x)}</option>`).join("")}</optgroup>`).join("")}</select></label>`;
  if(!kind)return `<section>${pick}<p>Choose a symbol to see every cast that holds it, with what you wrote at the time.</p></section>`;
  const hits=casts.map(c=>[c,where(c,kind,v,look.who)]).filter(x=>x[1].length), near=others.filter(b=>broughtMatch(b,kind,v));
  return `<section>${pick}<p>${hits.length?`${plural(hits.length,"cast")} of ${casts.length}, oldest first.${kind==="hexagram"&&hits.some(([,w])=>w.some(x=>x.includes("becoming")))?" This includes hexagrams a cast became, which Patterns does not count.":""}`:"No casts hold this symbol."}</p><ul class="notes">${hits.map(([c,w])=>`<li>${castItem(c,w.join(", "))}</li>`).join("")}</ul></section>
    ${near.length?`<section><h2>Brought from elsewhere</h2><p>These are not counted in the patterns.</p><ul class="notes">${near.map(b=>`<li>${castItem(b)}</li>`).join("")}</ul></section>`:""}`;
}
function hindsightPart(casts){
  const list=waiting(casts,look.days), direct=!!look.dir;
  return `<section><label>Casts at least this many days old<input id="days" type="number" min="0" value="${look.days}"></label>
    <p>${list.length?`${plural(list.length,"cast")} with no hindsight yet. What do you see now?`:"Nothing is waiting for hindsight."}</p>
    ${list.length&&!direct?`<p><small>“Add through Obsidian” uses the vault name in Setup, or the last vault you opened.</small></p>`:""}
    <ul class="notes">${list.map(c=>`<li>${castItem(c)}<form class="later" data-path="${esc(c.path)}"><textarea name="words" rows="3" aria-label="Hindsight for ${esc(when(c))}" placeholder="With hindsight"></textarea>
      ${keepButtons()}<output></output></form></li>`).join("")}</ul></section>`;
}

/* ---------- reading an older cast again ---------- */

function revisitPart(casts){
  if(!casts.length){unstage();return "<section><p>No casts match these filters.</p></section>"}
  const ask=look.again??={path:null,when:"",then:false}, list=[...casts].reverse(), c=list.find(x=>x.path===ask.path)||list[0], date=ask.when?new Date(ask.when):new Date(), now=sky(date), {then,parts}=revisit(c,now), at=localTime(date).slice(0,16).replace("T"," ");
  const fresh=staged?.path!==c.path, degreeOf=who=>c.parts.find(p=>p.who===who)?.d??null, sunAt=degreeOf("Yang"), moonAt=degreeOf("Yin");
  staged={path:c.path,sun:sunAt,moon:moonAt,now:ask.then?then:now,date:ask.then?new Date(c.time):date,said:ask.then?"at the time of the cast":`on ${at}`};
  if(fresh){shape=null;dial="sky";window.World?.cast(sunAt,moonAt,true)}
  const small=t=>`<small class="change">${t}</small>`, days=Math.round((date-c.time)/864e5), shapesOf=(d,k)=>patternsAt(d,k).map(p=>p.name).join(", ")||"none";
  return `<section><label>Cast to read again<select id="recast">${list.map(x=>`<option value="${esc(x.path)}"${x===c?" selected":""}>${esc(`${when(x)}: ${excerpt(x.question||"No question",60)}`)}</option>`).join("")}</select></label>
    <label>Under the sky of<input id="resky" type="datetime-local" min="1800-01-01T00:00" max="2050-12-31T23:59" value="${ask.when}"><small>Leave empty for now.</small></label>
    <p>The degrees stay as they were cast. The planets have moved ${days>=0?`on by ${plural(days,"day")}`:`back by ${plural(-days,"day")}`}, so other lines may move.</p>${revisitCaveat(c).map(t=>`<p><small>${t}</small></p>`).join("")}
    ${window.World?"":flatWheel(sunAt,moonAt,staged.now)}
    <div class="tabs" role="group" aria-label="Sky on the wheel"><button type="button" class="quiet" data-then="1" aria-pressed="${ask.then}">Wheel as it was then</button><button type="button" class="quiet" data-then="" aria-pressed="${!ask.then}">Wheel as it is now</button></div></section>
    ${parts.map(p=>`<section class="${p.who==="Yang"?"sun":"moon"}"><h2><i class="disc"></i>${p.who}</h2>${degreeHead(p.r)}${tarotPart(p.r)}${yijingPart(p.d,`<ul class="hexes">${hexagram("Then",p.r.now,p.was,small(p.was.length?`Moving: ${p.was.length>1?"lines":"line"} ${join(p.was)}`:"Still"))}${p.wasNext?became("It became",turned(p.r.now,p.was),p.was):""}${hexagram("Now",p.r.now,p.r.lines,p.lines.map(small).join(""))}${p.r.next?became("It becomes",p.r.next,p.r.lines):""}</ul>`)}${phrasePart(p.d)}${seasonPart(p.d)}
      ${box("Patterns","",`<p>Then: ${shapesOf(p.d,then)}. Now: ${shapesOf(p.d,now)}.</p>`)}${ask.then?"":skyPart(p.who,p.d,now,[],"This sky")}</section>`).join("")}
    <section><h2>What you wrote</h2>${castItem(c)}<p>${seasonNow(then,hemisphere())} ${seasonNow(now,hemisphere()).replace("Season at the time","This time")}</p>
      <form class="later" data-path="${esc(c.path)}" data-extra="${esc(revisitText(c,now,at,hemisphere()))}"><textarea name="words" rows="4" aria-label="Reflections on reading it again" placeholder="What do you see this time?"></textarea>
      <p><small>This is added to the note under Hindsight, with the changes listed above.</small></p>${keepButtons()}<output></output></form></section>`;
}
function bindRevisit(){
  if(look.tab!=="revisit"||!$("recast"))return;
  const go=(change,focus)=>{Object.assign(look.again,change);lookAt();const e=focus();e?.focus({preventScroll:true})};
  $("recast").onchange=e=>go({path:e.target.value,then:false},()=>$("recast"));
  $("resky").onchange=e=>{const t=new Date(e.target.value),y=t.getFullYear();if(!e.target.value||y>=1800&&y<=2050)go({when:e.target.value,then:false},()=>$("resky"))};
  $("lookat").querySelectorAll("[data-then]").forEach(b=>b.onclick=()=>{const words=$("lookat").querySelector("form.later").words.value;shape=null;go({then:!!b.dataset.then},()=>$("lookat").querySelector(`[data-then="${b.dataset.then}"]`));$("lookat").querySelector("form.later").words.value=words});
}

/* ---------- adding hindsight ---------- */

const keepButtons=()=>`<div class="row">${look.dir?'<button value="note">Add to note</button>':'<button value="obsidian">Add through Obsidian</button><button value="file" class="quiet">Download updated note</button>'}</div>`;

async function keep(form,how){
  const say=t=>form.querySelector("output").textContent=t, f=look.files.find(x=>x.path===form.dataset.path), words=[form.words.value.trim(),form.dataset.extra].filter(Boolean).join("\n\n");
  if(!words.trim())return say("Write something first.");
  const day=localTime(new Date()).slice(0,10), name=f.path.split("/").pop();
  if(how==="note"){
    if(await look.dir.requestPermission({mode:"readwrite"})!=="granted")throw new Error("permission was not given");
    // read it again: it may have been edited since the folder was opened
    const now=await noteText(await f.handle.getFile()), id=t=>splitNote(t).props?.id;
    if(now===null||id(now)!==id(f.text))throw new Error("the note has changed. Open the folder again.");
    const {text}=addHindsight(now,words,day), w=await f.handle.createWritable();
    await w.write(new TextEncoder().encode(text));await w.close();
    f.text=text;sortNotes();lookAt();$("lookat").insertAdjacentHTML("afterbegin",`<p role="status" id="kept"><b>Added to ${esc(name)}</b></p>`);return;
  }
  const {text,added,hasHeading,atEnd}=addHindsight(f.text,words,day);
  if(how==="obsidian"){
    const vault=$("vault").value.trim();
    const sent=await toObsidian(`obsidian://new?${vault?`vault=${encodeURIComponent(vault)}&`:""}file=${encodeURIComponent(f.path)}&append=true${hasHeading&&!atEnd?"&heading=Hindsight":""}`,added.trim()+"\n");
    return say(!sent?"The browser blocked the clipboard, which Obsidian needs here. Download the updated note instead.":`${sent.replace(/\.$/,"")}. Open the folder here again to see it.`);
  }
  const a=document.createElement("a"),url=URL.createObjectURL(new Blob([text],{type:"text/markdown"}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1e4);
  say("Downloaded. Replace the note in your folder with it.");
}
