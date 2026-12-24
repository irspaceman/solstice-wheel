// The Solstice Wheel: the page itself. Calculations are in core.js and the saved note in note.js.
// The 3D world is optional: everything here works without it.

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const recall=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const remember=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

// Scrolls up or down to something, never sideways: scrollIntoView would chase the panel while it is still sliding in from the right.
function goTo(e){
  const top=e.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(e).scrollMarginTop)||0);
  scrollTo({top,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
}

/* ---------- reading ---------- */

// draws a hexagram; `marks` are the moving lines, counted from the bottom
function figure(h,marks=[]){
  let bars="";
  for(let line=6;line>=1;line--)bars+=`<i class="${h.v>>(6-line)&1?"yang":"yin"}${marks.includes(line)?" moving":""}"></i>`;
  return `<div class="hexagram" aria-hidden="true">${bars}</div>`;
}
function hexagram(role,h,marks,note){
  const [name,text]=zh[h.n-1];
  return `<li>${figure(h,marks)}<div><small>${role}</small><b>${h.n}, ${names[h.n-1]} <span lang="zh-Hant">${name}</span></b><p lang="zh-Hant">${text}</p>${note||""}</div></li>`;
}
function block(title,r){
  return `<section class="${title.toLowerCase()}"><h2><i class="disc"></i>${title}</h2>
  <p class="degree">${signs[r.s]} ${Math.floor(r.inSign)+1}° <small>wheel degree ${Math.floor(r.d)+1}</small></p>
  <p class="card"><b>${r.card}</b>, decan of ${r.ruler}, under <b>${r.major}</b></p>
  <ul class="hexes">${hexagram("Now",r.now,r.lines,`<small>${r.now.tri}</small>${(r.lines.length?changes(r):[still]).map(t=>`<small class="change">${t}</small>`).join("")}`)}${r.next?hexagram("Becoming",r.next,r.lines):""}${hexagram("Shadow, from the opposite side of the wheel",r.shadow)}</ul></section>`;
}
// the two casts side by side; everything here is worked out in core.js
function dialogue(s,m){
  const x=aspect(s.d,m.d), later=resulting&&(s.next||m.next), a=later&&s.next||s.now, b=later&&m.next||m.now, d=differing(a,b);
  const bar=(h,line)=>`<i class="${h.v>>(6-line)&1?"yang":"yin"}"></i>`;
  const top=(who,h,r)=>`<div><small>${who}${later&&!r.next?", still":""}</small><b>${h.n}, ${names[h.n-1]}</b></div>`;
  return `<h2>Sun-Moon dialogue</h2>
  <p class="card"><b>${x.title}</b></p><p>${x.text}${x.off===null?"":` It is ${x.off.toFixed(1)}° from exact.`}</p>
  <p>${shared(s.s,m.s).text}</p>
  <div class="versus">${top("Sun",a,s)}<span></span>${top("Moon",b,m)}</div>
  ${d.length?`<div class="versus lines" aria-hidden="true">${[6,5,4,3,2,1].map(l=>`${bar(a,l)}<span${d.includes(l)?' class="differs"':""}>${l} ${d.includes(l)?"≠":"="}</span>${bar(b,l)}`).join("")}</div>`:figure(a)}
  <p>${compared(a,b)}</p>
  ${s.next||m.next?`<button id="later" type="button" class="quiet">${later?"Compare the hexagrams as cast":"Compare what they become"}</button>`:""}
  <p class="wonder">${wondering(a,b)}</p>
  ${midpoint?middlePart(s,m):'<button id="mid" type="button" class="quiet">Calculate midpoint</button>'}`;
}
function middlePart(s,m){
  const all=middle(s,m), small=t=>`<small class="change">${t}</small>`;
  return `<div id="middle" tabindex="-1"><h2>Midpoint</h2><p>${MIDDLE}${all.length>1?" The casts are exactly opposite, so there are two midpoints.":""}</p>${all.map(r=>`
  <p class="degree">${signs[r.s]} ${Math.floor(r.inSign)+1}° <small>wheel degree ${Math.floor(r.d)+1}</small></p>
  <p class="card"><b>${r.card}</b>, decan of ${r.ruler}, under <b>${r.major}</b></p><ul class="hexes">${hexagram("Midpoint",r.now,r.lines,`<small>${r.now.tri}</small>${r.why.map(small).join("")}`)}${r.next?hexagram("Becoming",r.next,r.lines):""}</ul>`).join("")}</div>`;
}
$("out").onclick=e=>{
  const b=e.target.closest("#mid,#later");if(!b||busy||moon==null)return;
  if(b.id==="mid")midpoint=true;else resulting=!resulting;
  const now=sky(stamp);$("meet").innerHTML=dialogue(reading(sun,now),reading(moon,now));
  $(b.id==="mid"?"middle":"later").focus({preventScroll:true});           // keep the keyboard where it was
  refreshFile();
};
// flat wheel, only drawn when the 3D world cannot run
function flatWheel(a,b){
  const p=(d,r)=>{const t=(180+d)*Math.PI/180;return [100+r*Math.cos(t),100-r*Math.sin(t)]};
  let g="";
  for(let k=0;k<12;k++){const [x,y]=p(k*30,90),[u,w]=p(k*30,78);g+=`<line x1="${x}" y1="${y}" x2="${u}" y2="${w}" stroke="currentColor"/>`}
  const dot=(d,c)=>{if(d==null)return "";const [x,y]=p(d,66);return `<line x1="100" y1="100" x2="${x}" y2="${y}" stroke="${c}"/><circle cx="${x}" cy="${y}" r="8" fill="${c}"/>`};
  return `<svg class="flat" viewBox="0 0 200 200" role="img" aria-label="Wheel showing the cast"><circle cx="100" cy="100" r="90" fill="none" stroke="currentColor"/>${g}${dot(a,"var(--sun)")}${dot(b,"var(--moon)")}</svg>`;
}

/* ---------- birth chart and sky ---------- */

$("natal").innerHTML=points.map(n=>`<label>${n}<input data-p="${n}" autocomplete="off"></label>`).join("");
const fields=[...document.querySelectorAll("[data-p]")];
const saveChart=()=>{remember("wheelChart",JSON.stringify([...fields.map(f=>f.value),$("orb").value]));chartState()};
function chartState(){
  const n=fields.filter(f=>parse(f.value)!=null).length, bad=fields.filter(f=>f.value&&parse(f.value)==null).length;
  $("chartis").textContent=bad?`${bad} could not be read`:n?`${n} of ${fields.length} placements added`:"Not added yet";
}
try{const v=JSON.parse(recall("wheelChart"));if(v){fields.forEach((f,i)=>f.value=v[i]||"");$("orb").value=v[12]||5}}catch(e){}
chartState();
$("fill").onclick=()=>{
  if(!$("born").value)return $("born").focus();
  const k=sky(new Date($("born").value+"Z"));
  fields.forEach(f=>{if(k[f.dataset.p]!=null)f.value=fmt(k[f.dataset.p])});
  saveChart();again();
};
[...fields,$("orb")].forEach(f=>f.onchange=()=>{saveChart();again()});
function again(){if(looking)return;if(brought)showBrought();else if(sun!=null)show()}

// what else touches the cast. Each line has a kind, which decides where it goes in the saved note.
function consider(){
  const orb=+$("orb").value||0, now=sky(stamp), lines=[], add=(kind,text)=>lines.push({kind,text});
  const chart=fields.map(f=>[f.dataset.p,parse(f.value)]).filter(x=>x[1]!=null);
  const bad=fields.filter(f=>f.value&&parse(f.value)==null).map(f=>f.dataset.p);
  if(bad.length)add("page",`Could not read: ${bad.join(", ")}.`);
  for(const [who,d] of [["Sun",sun],["Moon",moon]]){
    if(d==null)continue;
    const hit=chart.filter(([,x])=>gap(d,x)<=orb), tr=bodies.filter(n=>gap(d,now[n])<=orb);
    hit.forEach(([n,x])=>add("natal",`Cast ${who} conjunct your natal ${n} (${gap(d,x).toFixed(1)}°): ${outer.includes(n)?"look to concepts and external structures in your life.":"look to your personal life."}`));
    if(!chart.length)add("page",`Cast ${who}: no birth chart entered, so natal contacts were not checked.`);
    else if(!hit.length)add("natal",`Cast ${who} touches no natal placement: take a mental, focused reading of the content.`);
    tr.forEach(n=>add("sky",`Cast ${who} conjunct transiting ${n} at ${fmt(now[n])} (${gap(d,now[n]).toFixed(1)}°): this theme is active in the sky now.`));
    tr.forEach(t=>hit.forEach(([n])=>add("natal",`Transit focus: current ${t} and your natal ${n} both meet cast ${who}. Read this as commentary on that transit.`)));
  }
  if(moon!=null){
    const a=reading(sun,now),b=reading(moon,now);
    if(a.card.split(" ").pop()===b.card.split(" ").pop())add("both",`Both cards are ${a.card.split(" ").pop()}: that suit’s element is emphasized.`);
    if(a.ruler===b.ruler)add("both",`Both decans are ruled by ${a.ruler}: consider where it sits now and in your chart.`);
  }
  return {lines,now};
}

/* ---------- casting ---------- */

let brought=null;                                       // a reading from elsewhere, instead of a cast; see bring.js
let sun=null,moon=null,stamp=null,id=null,notes=[],busy=false;
let midpoint=false,resulting=false;                     // what has been asked for in the dialogue panel

function show(){
  endLook();
  const {lines,now}=consider(), s=reading(sun,now), m=moon!=null?reading(moon,now):null;notes=lines;
  const q=$("q").value.trim();
  $("asked").textContent=q;$("asked").hidden=!q;
  $("out").innerHTML=(window.World?"":flatWheel(sun,moon))+block("Sun",s)
    +(m?block("Moon",m)+`<section id="meet">${dialogue(s,m)}</section>`:"")
    +`<section><h2>Considerations</h2><ul class="notes">${lines.map(l=>`<li>${esc(l.text)}</li>`).join("")||"<li>No further contacts.</li>"}</ul>
    <details><summary>Sky at the time of the cast</summary><dl>${bodies.map(n=>`<div><dt>${n}</dt><dd>${fmt(now[n])}, line ${seat(now[n]).line}</dd></div>`).join("")}</dl></details></section>`;
  $("status").textContent=`Sun at ${degName(sun)}.`+(m?` Moon at ${degName(moon)}.`:"");
  $("sheet").hidden=false;document.body.classList.add("read");
  refreshFile();
}

// sends the markers round the ring, then opens the reading
async function turn(newSun,newMoon,fresh){
  if(busy)return;
  busy=true;buttons();
  if(fresh){$("note").value="";$("done").textContent="";stamp=new Date();id=newId();brought=null}
  midpoint=resulting=false;
  sun=newSun;moon=newMoon;
  try{if(window.World)await World.cast(sun,moon,fresh)}catch(e){console.error(e)}
  show();
  busy=false;buttons();
  const target=moon!=null&&!fresh?document.querySelector("section.moon"):$("sheet");
  goTo(target);
}
function buttons(){
  $("bs").disabled=$("read").disabled=$("explore").disabled=busy;
  $("bm").disabled=busy||sun==null||moon!=null;
}
// mixes the moment you click with the system's random source
function draw(){const u=crypto.getRandomValues(new Uint32Array(1))[0]/2**32;return Math.floor((u*360+performance.now()%360)%360*1e6)/1e6}
$("bs").onclick=()=>turn(draw(),null,true);
$("bm").onclick=()=>turn(sun,draw(),false);
$("byhand").onsubmit=e=>{
  e.preventDefault();
  const ok=v=>v!==""&&+v>=1&&+v<361, a=$("ms").value, b=$("mm").value;
  if(!ok(a)||(b!==""&&!ok(b))){$("handerr").textContent="Enter a Sun degree from 1 to 360. The Moon degree is optional.";return}
  $("handerr").textContent="";
  const at=v=>Math.round((v-1)*1e6)/1e6%360;   // 134.7-1 is not quite 133.7 to a computer
  turn(at(a),b===""?null:at(b),true);
};
$("q").onkeydown=e=>{if(e.key==="Enter"&&!busy)$("bs").click()};

/* ---------- journal ---------- */

const cast=()=>({id,castAt:localTime(stamp),question:$("q").value.trim(),sun,moon,sky:sky(stamp),natal:notes.filter(l=>l.kind==="natal").map(l=>l.text),
  transits:notes.filter(l=>l.kind==="sky").map(l=>l.text),both:notes.filter(l=>l.kind==="both").map(l=>l.text),midpoint,journal:$("note").value});
const markdown=()=>brought?writeExpansion(expansion()):writeNote(cast()), fileName=()=>noteName(brought?{...expansion(),title:brought.original}:cast()), folders=()=>noteFolders(localTime(stamp),$("months").value);
const say=t=>$("done").textContent=t;

// 1. A real download link, so right-click > "Save Link As" offers any folder in every browser.
let url=null;
function refreshFile(){
  if(!stamp)return;
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(new Blob([markdown()],{type:"text/markdown"}));
  $("dl").href=url;$("dl").download=fileName();
}
$("note").oninput=refreshFile;
$("q").onchange=()=>{if((sun!=null||brought)&&!busy)refreshFile()};
$("cp").onclick=()=>navigator.clipboard.writeText(markdown()).then(()=>say("Copied"),()=>say("Copy failed. Use Save file instead."));

// 2. Obsidian creates the note itself from an obsidian:// link. No server, any browser.
//    It makes any missing folders, and adds a number rather than overwrite a note.
//    The text goes by clipboard because browsers cut long links short.
$("vault").value=recall("wheelVault")||"";$("vfolder").value=recall("wheelVaultFolder")||"";$("months").value=recall("wheelMonths")||"name";
$("months").onchange=()=>remember("wheelMonths",$("months").value);
$("ob").onclick=async()=>{
  const vault=$("vault").value.trim(), dir=$("vfolder").value.trim().replace(/^\/+|\/+$/g,"");
  remember("wheelVault",vault);remember("wheelVaultFolder",dir);
  try{await navigator.clipboard.writeText(markdown())}catch(e){return say("The browser blocked the clipboard, which Obsidian needs here. Use Save file instead.")}
  location.href=`obsidian://new?${vault?`vault=${encodeURIComponent(vault)}&`:""}file=${encodeURIComponent([...(dir?[dir]:[]),...folders(),fileName()].join("/"))}&clipboard`;
  say("Sent to Obsidian");
};

// 3. Folder saving: through solstice_server.py when it is running, else the browser's folder picker.
const web=location.protocol.startsWith("http"), served=web&&["localhost","127.0.0.1"].includes(location.hostname), picker=!!window.showDirectoryPicker;
let folder=null;
function store(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open("wheel",1);o.onupgradeneeded=()=>o.result.createObjectStore("k");o.onerror=no;
  o.onsuccess=()=>{const r=fn(o.result.transaction("k",mode).objectStore("k"));r.onsuccess=()=>ok(r.result);r.onerror=no}})}
const label=()=>$("where").textContent=folder?`Folder: ${folder.name}`:"No folder chosen yet";
async function choose(){folder=await showDirectoryPicker({mode:"readwrite"});store("readwrite",k=>k.put(folder,"dir")).catch(()=>{});label()}
async function saveToFolder(){
  if(!folder)await choose();
  if(await folder.requestPermission({mode:"readwrite"})!=="granted")throw new Error("permission was not granted");
  let to=folder,name=fileName();
  for(const f of folders())to=await to.getDirectoryHandle(f,{create:true});
  // never overwrite a note that may have been edited in Obsidian
  for(let i=2;;i++){try{await to.getFileHandle(name);name=fileName().replace(/\.md$/,` (${i}).md`)}catch(e){if(e.name==="NotFoundError")break;throw e}}
  const w=await(await to.getFileHandle(name,{create:true})).createWritable();
  await w.write(markdown());await w.close();
  say(`Saved ${[...folders(),name].join("/")}`);
}
async function saveToServer(){
  try{
    const r=await fetch("/save",{method:"POST",headers:{"X-Wheel":"1"},body:JSON.stringify({folder:$("path").value,into:folders(),name:fileName(),text:markdown()})});
    say(await r.text());
    if(r.ok)remember("wheelPath",$("path").value);
  }catch(e){say("Could not reach the server. Is it still running?")}
}
const fail=e=>{if(e.name!=="AbortError")say(`Could not save: ${e.message}`)};
$("bypath").hidden=!served;
$("bypick").hidden=served||!picker;
$("path").value=recall("wheelPath")||"";
$("sv").onclick=saveToServer;
$("pick").onclick=()=>saveToFolder().catch(fail);
$("ch").onclick=()=>choose().catch(fail);
if(!served&&picker)store("readonly",k=>k.get("dir")).then(d=>{folder=folder||d;label()}).catch(()=>{});

// On a website, keep a copy so the home-screen app also opens without a connection.
if(web&&!served)navigator.serviceWorker?.register("sw.js").catch(e=>console.warn("No offline copy",e));

buttons();
