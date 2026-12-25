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
// What a hexagram turns into. Its lines are left plain: the ones that move are marked on the hexagram they move in.
const became=(role,h,lines)=>hexagram(role,h,[],`<small>After ${lines.length>1?"lines":"line"} ${join(lines)} ${lines.length>1?"change":"changes"}</small>`);
const hemisphere=()=>$("hemi").value;
function seasonPart(d){
  const [first,...rest]=seasonLines(season(d,hemisphere())), cut=first.indexOf(". ")+1;
  return `<div class="season"><p><b>${first.slice(0,cut)}</b>${first.slice(cut)}</p>${rest.map(t=>`<small>${t}</small>`).join("")}</div>`;
}
function block(title,r){
  return `<section class="${{Yang:"sun",Yin:"moon"}[title]||title.toLowerCase()}"><h2><i class="disc"></i>${title}</h2>
  <p class="degree">${signs[r.s]} ${Math.floor(r.inSign)+1}° <small>wheel degree ${Math.floor(r.d)+1}</small></p>
  <p class="card"><b>${r.card}</b>, decan of ${r.ruler}, under <b>${r.major}</b></p>
  <ul class="hexes">${hexagram("Now",r.now,r.lines,`<small>${r.now.tri}</small>${(r.lines.length?changes(r):[still]).map(t=>`<small class="change">${t}</small>`).join("")}`)}${r.next?became("Becoming",r.next,r.lines):""}${hexagram("Shadow, from the opposite side of the wheel",r.shadow)}</ul>${seasonPart(r.d)}</section>`;
}
// the two casts side by side; everything here is worked out in core.js
function dialogue(s,m){
  const x=aspect(s.d,m.d), later=resulting&&(s.next||m.next), a=later&&s.next||s.now, b=later&&m.next||m.now, d=differing(a,b);
  const bar=(h,line)=>`<i class="${h.v>>(6-line)&1?"yang":"yin"}"></i>`;
  const top=(who,h,r)=>`<div><small>${who}${later&&!r.next?", still":""}</small><b>${h.n}, ${names[h.n-1]}</b></div>`;
  return `<h2>Yin-Yang dialogue</h2>
  <p class="card"><b>${x.title}</b></p><p>${x.text}${x.off===null?"":` It is ${x.off.toFixed(1)}° from exact.`}</p>
  <p>${shared(s.s,m.s).text}</p><p>${seasonsMeet(season(s.d,hemisphere()),season(m.d,hemisphere()))}</p>
  <div class="versus">${top("Yang",a,s)}<span></span>${top("Yin",b,m)}</div>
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
  <p class="card"><b>${r.card}</b>, decan of ${r.ruler}, under <b>${r.major}</b></p><ul class="hexes">${hexagram("Midpoint",r.now,r.lines,`<small>${r.now.tri}</small>${r.why.map(small).join("")}`)}${r.next?became("Becoming",r.next,r.lines):""}</ul><p>${season(r.d,hemisphere()).title}.</p>`).join("")}</div>`;
}
$("out").onclick=e=>{
  const born=e.target.closest("[data-natal]");if(born&&!busy)return reviewNatal(born.dataset.natal);
  const pick=e.target.closest("[data-shape]");if(pick&&!busy)return toggleShape(pick);
  const b=e.target.closest("#mid,#later");if(!b||busy||moon==null)return;
  if(b.id==="mid")midpoint=true;else resulting=!resulting;
  const now=sky(stamp);$("meet").innerHTML=dialogue(reading(sun,now),reading(moon,now));
  $(b.id==="mid"?"middle":"later").focus({preventScroll:true});           // keep the keyboard where it was
  refreshFile();
};
// flat wheel, for the still view and for devices without 3D
function flatWheel(a,b,now=null,shown=null){
  const p=(d,r)=>{const t=(180+d)*Math.PI/180;return [100+r*Math.cos(t),100-r*Math.sin(t)]};
  let g="", signs="";                                                    // the symbols go in last, above every line
  for(let k=0;k<12;k++){const [x,y]=p(k*30,99),[u,w]=p(k*30,88);g+=`<text class="glyph" style="font-size:7.5px" transform="translate(${p(k*30+15,93.5).join(" ")})">${String.fromCodePoint(0x2648+k)}\uFE0E</text><line x1="${x}" y1="${y}" x2="${u}" y2="${w}" stroke="currentColor"/>`}
  if(now){
    const seats=[];
    for(const n of points.filter(n=>now[n]!=null)){let r=70;while(r>25&&seats.some(([x,y])=>Math.hypot(x-p(now[n],r)[0],y-p(now[n],r)[1])<11))r-=10;
      const [x,y]=p(now[n],r),[u,w]=p(now[n],88),[s,t]=p(now[n],r<70?r+6:77);seats.push([x,y]);
      g+=`<path class="lead" d="M${u} ${w}L${s} ${t}"/>`;
      signs+=`<g class="body${shown&&!shown.bodies.includes(n)?" dim":""}" transform="translate(${x-5} ${y-5}) scale(.42)"><title>${n} at ${fmt(now[n])}</title><path class="edge" d="${GLYPHS[n]}"/><path d="${GLYPHS[n]}"/></g>`}
    for(const e of shown?.edges||[]){const [x,y]=p(e.from,76),[u,w]=p(e.to,76);g+=`<path d="M${x} ${y}L${u} ${w}" stroke="${e.hard?"#e08a6a":"#8fd0c8"}" stroke-width="1.6"/>`}
  }
  const dot=(d,c)=>{if(d==null)return "";const [x,y]=p(d,now?82:66);return `<line x1="100" y1="100" x2="${x}" y2="${y}" stroke="${c}"/><circle cx="${x}" cy="${y}" r="${now?5:8}" fill="${c}"/>`};
  return `<svg class="flat" id="flat" viewBox="0 0 200 200" role="img" aria-label="Wheel showing the cast"><circle cx="100" cy="100" r="99" fill="none" stroke="currentColor"/><circle cx="100" cy="100" r="88" fill="none" stroke="currentColor"/>${g}${dot(a,"var(--sun)")}${dot(b,"var(--moon)")}${signs}</svg>`;
}

/* ---------- birth chart and sky ---------- */

$("natal").innerHTML=points.map(n=>`<label>${n}<input data-p="${n}" autocomplete="off"></label>`).join("");
const fields=[...document.querySelectorAll("[data-p]")];
const saveChart=()=>{remember("wheelChart",JSON.stringify({places:Object.fromEntries(fields.map(f=>[f.dataset.p,f.value])),orb:$("orb").value}));chartState()};
function chartState(){
  const n=fields.filter(f=>parse(f.value)!=null).length, bad=fields.filter(f=>f.value&&parse(f.value)==null).length;
  fitNatal();
  $("chartis").textContent=bad?`${bad} could not be read`:n?`${n} of ${fields.length} placements added`:"Not added yet";
}
try{const v=JSON.parse(recall("wheelChart"));
  // charts saved before the asteroids were a plain list: the first twelve fields in order, then the orb
  if(v){const old=Array.isArray(v);fields.forEach((f,i)=>f.value=(old?i<12&&v[i]:v.places[f.dataset.p])||"");$("orb").value=(old?v[12]:v.orb)||5}
}catch(e){}
chartState();
$("fill").onclick=()=>{
  if(!$("born").value)return $("born").focus();
  const k=sky(new Date($("born").value+"Z"));
  fields.forEach(f=>{if(k[f.dataset.p]!=null)f.value=fmt(k[f.dataset.p])});
  saveChart();again();
};
[...fields,$("orb")].forEach(f=>f.onchange=()=>{saveChart();again()});
const hemiState=()=>$("hemiis").textContent=$("hemi").selectedOptions[0].textContent;
if(recall("wheelHemisphere")==="south")$("hemi").value="south";
hemiState();
$("hemi").onchange=()=>{remember("wheelHemisphere",hemisphere());hemiState();again()};
function again(){if(looking)return;if(brought?.kind==="natal")reviewNatal(brought.pick,true);else if(brought)showBrought();else if(sun!=null)show();else dress()}

const icon=b=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPHS[b]}"/></svg>`;
let shape=null;                                         // the pattern drawn on the wheel: {who, i}, its cast (or "Natal@Venus") and its place in patternsAt
let dial="sky";                                         // whose planets stand on the wheel: "sky" or "natal"
let staged=null;                                        // an older cast on the wheel while it is revisited: {path, sun, moon, now, said}
const stage=()=>staged||{sun,moon,now:sky(stamp||new Date),said:stamp?"at the time of your reading":"now"};
const onWheel=()=>dial==="natal"?natalMap():stage().now;
// what is drawn between the planets: a chosen pattern, or the aspects of the natal placement being read
function drawn(){
  if(shape){
    const st=stage(), own=shape.who.split("@")[1], now=own?without(natalMap(),own):st.now, d=own?natalMap()[own]:shape.who==="Yang"?st.sun:st.moon, p=d==null?null:patternsAt(d,now)[shape.i];
    return p&&{edges:patternEdges(d,now,p),bodies:[...p.at.flat().map(x=>x.body),...own?[own]:[]],text:own?`Your birth chart: ${p.name} between ${join([own,...p.at.flat().map(x=>x.body)].map(theName))}.`:`${shape.who} cast: ${patternLines(d,now)[shape.i]}`};
  }
  if(dial!=="natal"||looking||brought?.kind!=="natal")return null;
  const map=natalMap(), own=brought.natal;
  if(own){const c=contacts(map[own],without(map,own));return {edges:c.filter(x=>x.corner).map(x=>({from:map[own],to:map[x.body],hard:x.aspect==="square"||x.aspect==="opposite"})),bodies:[own,...c.map(x=>x.body)],text:`Natal ${own} at ${fmt(map[own])}, with its aspects in your chart.`}}
  const here=brought.sign==null?[]:Object.keys(map).filter(n=>Math.floor(map[n]/30)===brought.sign);
  return here.length?{edges:[],bodies:here,text:`${join(here)} in ${signs[brought.sign]}, in your birth chart.`}:null;
}
// puts the sky, and any chosen pattern, on the wheel
function dress(){
  if(dial==="natal"&&!natalChart().chart.length){dial="sky";if(shape?.who.includes("@"))shape=null}
  const map=onWheel(), st=stage(), p=drawn();
  document.querySelectorAll("[data-shape]").forEach(b=>{const on=!!shape&&b.dataset.shape===`${shape.who}:${shape.i}`;b.setAttribute("aria-pressed",on);b.textContent=on?"Clear from the wheel":"Show on the wheel"});
  if(window.World){World.sky(points.filter(n=>map[n]!=null).map(name=>({name,deg:map[name],path:GLYPHS[name],small:minor.includes(name)})),dial==="natal");World.pattern(p)}
  else{const w=flatWheel(st.sun,st.moon,map,p);if($("flat"))$("flat").outerHTML=w;$("stillwheel").innerHTML=w.replace(' id="flat"',"")}
  for(const b of document.querySelectorAll(".dial")){b.hidden=!natalChart().chart.length;b.textContent=dial==="natal"?"Show the sky":"Show my birth chart"}
  caption();
}
const caption=body=>{const map=onWheel(), p=drawn();
  $("lenstext").textContent=body?`${dial==="natal"?"Natal ":""}${body} at ${fmt(map[body])}`:p?p.text:`${dial==="natal"?"Your birth chart":`The sky ${stage().said}`}. Point at or tap a symbol to name it.`};
function toggleShape(b){
  const [who,i]=b.dataset.shape.split(":"), off=b.getAttribute("aria-pressed")==="true";
  shape=off?null:{who,i:+i};if(!off)dial=who.includes("@")?"natal":"sky";dress();
  if(off)return;
  if(!window.World)goTo($("flat"));else if(innerWidth<900)lens(true,b);      // on a phone the reading covers the wheel
}

document.querySelectorAll(".dial").forEach(b=>b.onclick=()=>{dial=dial==="natal"?"sky":"natal";shape=null;dress()});

/* ---------- looking closer ---------- */

let lensFrom=null;
function lens(on,from){
  if(!window.World||document.body.classList.contains("close")===on)return;
  document.body.classList.toggle("close",on);document.documentElement.style.overflow=on?"hidden":"";$("lens").hidden=!on;
  World.close(on);caption();
  if(on){lensFrom=from;$("lensback").focus({preventScroll:true})}else lensFrom?.focus({preventScroll:true});
}
$("closer3d").onclick=e=>lens(true,e.currentTarget);
$("lensback").onclick=()=>lens(false);
$("lensin").onclick=()=>World.zoom(1.5);$("lensout").onclick=()=>World.zoom(1/1.5);
addEventListener("keydown",e=>{if(!document.body.classList.contains("close"))return;
  if(e.key==="Escape")lens(false);else if(e.key==="+"||e.key==="=")World.zoom(1.5);else if(e.key==="-")World.zoom(1/1.5);
  else if(e.key.startsWith("Arrow")){World.pan(...{ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[e.key]);e.preventDefault()}});
{const c=$("world"), held=new Map;                      // fingers or mouse buttons on the wheel
c.addEventListener("wheel",e=>{e.preventDefault();World.zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?30:1)))*.0025),e.clientX,e.clientY)},{passive:false});
c.addEventListener("pointerdown",e=>{c.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);caption(World.near(e.clientX,e.clientY))});
c.addEventListener("pointermove",e=>{
  const was=held.get(e.pointerId);if(!was){caption(World.near(e.clientX,e.clientY));return}
  const other=[...held].find(([k])=>k!==e.pointerId)?.[1], at=[e.clientX,e.clientY];
  if(other){const far=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);World.zoom(far(at)/Math.max(20,far(was)),(at[0]+other[0])/2,(at[1]+other[1])/2,true);World.pan((at[0]-was[0])/2,(at[1]-was[1])/2)}
  else World.pan(at[0]-was[0],at[1]-was[1]);
  held.set(e.pointerId,at)});
for(const k of ["pointerup","pointercancel"])c.addEventListener(k,e=>held.delete(e.pointerId))}

// each cast's aspects to the sky, after any pattern they make
function aspectsPart(who,d,now,heading=`${who} cast, aspects to the sky`,natal=false){
  const shapes=patternLines(d,now), list=aspectList(d,now);
  return `<h3>${heading}</h3>${shapes.map((t,i)=>`<p class="shape">${(natal?t.replace(/, (?:all )?on lines? .*?:/,":"):t).replace(/^(.+?) with/,"<b>$1</b> with")} <button type="button" class="quiet little" data-shape="${who}:${i}">Show on the wheel</button></p>`).join("")}${list.length?`<ul class="plain">${list.map(x=>`<li class="with">${icon(x.body)}<span>${x.text}</span></li>`).join("")}</ul>`:`<p>${natal?"No aspects this close within your chart.":noAspects}</p>`}`;
}
// what else touches the cast. Each line has a kind, which decides where it goes in the saved note.
function consider(){
  const orb=+$("orb").value||0, now=sky(stamp), lines=[], add=(kind,text)=>lines.push({kind,text});
  const chart=fields.map(f=>[f.dataset.p,parse(f.value)]).filter(x=>x[1]!=null);
  const bad=fields.filter(f=>f.value&&parse(f.value)==null).map(f=>f.dataset.p);
  if(bad.length)add("page",`Could not read: ${bad.join(", ")}.`);
  for(const [who,d] of [["Yang",sun],["Yin",moon]]){
    if(d==null)continue;
    const hit=chart.filter(([,x])=>gap(d,x)<=orb), tr=bodies.filter(n=>gap(d,now[n])<=orb);
    hit.forEach(([n,x])=>add("natal",`${who} cast conjunct your natal ${n} (${gap(d,x).toFixed(1)}°): ${outer.includes(n)?"look to concepts and external structures in your life.":"look to your personal life."}`));
    if(!chart.length)add("page",`${who} cast: no birth chart entered, so natal contacts were not checked.`);
    else if(!hit.length)add("natal",`${who} cast touches no natal placement: take a mental, focused reading of the content.`);
    tr.forEach(n=>add("sky",`${who} cast conjunct transiting ${n} at ${fmt(now[n])} (${gap(d,now[n]).toFixed(1)}°): this theme is active in the sky now.`));
    starsNear(d,stamp).forEach(s=>add("star",`${who} cast conjunct the fixed star ${s.name} at ${fmt(s.at)} (${s.off.toFixed(1)}°): ${s.theme}.`));
    tr.forEach(t=>hit.forEach(([n])=>add("natal",`Transit focus: current ${t} and your natal ${n} both meet the ${who} cast. Read this as commentary on that transit.`)));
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
  $("out").innerHTML=(window.World?"":flatWheel(sun,moon))+block("Yang",s)
    +(m?block("Yin",m)+`<section id="meet">${dialogue(s,m)}</section>`:"")
    +`<section><h2>Considerations</h2><p>${seasonNow(now,hemisphere())}</p>${aspectsPart("Yang",sun,now)}${m?aspectsPart("Yin",moon,now):""}<h3>Other contacts</h3><ul class="notes">${lines.map(l=>`<li>${esc(l.text)}</li>`).join("")||"<li>No further contacts.</li>"}</ul>
    <details><summary>Sky at the time of the cast</summary><dl>${bodies.map(n=>`<div><dt>${icon(n)}${n}</dt><dd>${fmt(now[n])}, line ${seat(now[n]).line}</dd></div>`).join("")}</dl></details></section>`;
  $("status").textContent=`Yang at ${degName(sun)}.`+(m?` Yin at ${degName(moon)}.`:"");
  $("sheet").hidden=false;document.body.classList.add("read");
  dress();refreshFile();
}

// sends the markers round the ring, then opens the reading
async function turn(newSun,newMoon,fresh){
  if(busy)return;
  busy=true;buttons();
  if(fresh){$("note").value="";$("done").textContent="";stamp=new Date();id=newId();brought=null}
  midpoint=resulting=false;shape=staged=null;dial="sky";window.World?.pattern(null);
  sun=newSun;moon=newMoon;
  try{if(window.World)await World.cast(sun,moon,fresh)}catch(e){console.error(e)}
  show();
  busy=false;buttons();
  const target=moon!=null&&!fresh?document.querySelector("section.moon"):$("sheet");
  goTo(target);
}
function buttons(){
  $("bs").disabled=$("read").disabled=$("explore").disabled=busy;$("natgo").disabled=busy||!natalChart().chart.length;
  $("bm").disabled=busy||sun==null||moon!=null;
}
// mixes the moment you click with the system's random source
function draw(){const u=crypto.getRandomValues(new Uint32Array(1))[0]/2**32;return Math.floor((u*360+performance.now()%360)%360*1e6)/1e6}
$("bs").onclick=()=>turn(draw(),null,true);
$("bm").onclick=()=>turn(sun,draw(),false);
$("byhand").onsubmit=e=>{
  e.preventDefault();
  const ok=v=>v!==""&&+v>=1&&+v<361, a=$("ms").value, b=$("mm").value;
  if(!ok(a)||(b!==""&&!ok(b))){$("handerr").textContent="Enter a Yang degree from 1 to 360. The Yin degree is optional.";return}
  $("handerr").textContent="";
  const at=v=>Math.round((v-1)*1e6)/1e6%360;   // 134.7-1 is not quite 133.7 to a computer
  turn(at(a),b===""?null:at(b),true);
};
$("q").onkeydown=e=>{if(e.key==="Enter"&&!busy)$("bs").click()};

/* ---------- journal ---------- */

const cast=()=>({id,castAt:localTime(stamp),question:$("q").value.trim(),sun,moon,sky:sky(stamp),hemisphere:hemisphere(),natal:notes.filter(l=>l.kind==="natal").map(l=>l.text),
  transits:notes.filter(l=>l.kind==="sky").map(l=>l.text),stars:notes.filter(l=>l.kind==="star").map(l=>l.text),both:notes.filter(l=>l.kind==="both").map(l=>l.text),midpoint,journal:$("note").value});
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
// before anything is cast, the wheel shows the sky as it is now
const viewState=()=>{$("closer3d").hidden=!window.World;$("stillness").textContent=window.World?"Switch to the still view":"Switch to the 3D view";$("stillwhy").textContent=window.World?"Cooler, and easier on the battery.":""};
$("stillness").onclick=()=>{
  if(busy)return;
  const on=!!window.World, st=stage();
  if(!setStill(on,st.sun,st.moon)){if(!on)$("stillwhy").textContent="This device could not show the 3D view.";return}
  remember("wheelStill",on?"1":"0");viewState();
  // draw the same page again in the new view, keeping anything typed but not yet saved
  const typed=[...document.querySelectorAll("form.later")].map(f=>[f.dataset.path,f.words.value]);
  if(looking){if(look.tab==="revisit"){lookAt();for(const f of document.querySelectorAll("form.later"))f.words.value=typed.find(([p])=>p===f.dataset.path)?.[1]??""}else dress()}else again();
};
viewState();
dress();setInterval(()=>{if(!stamp)dress()},6e5);
