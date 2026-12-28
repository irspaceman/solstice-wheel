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

// draws a hexagram; `marks` are the moving lines, counted from the bottom, `rests` the lines something stands on, which need not move,
// and `counts` how many placements move each line
function figure(h,marks=[],rests=[],counts={}){
  let bars="";
  for(let line=6;line>=1;line--)bars+=`<i class="${h.v>>(6-line)&1?"yang":"yin"}${marks.includes(line)?" moving":""}${rests.includes(line)?" rests":""}"${counts[line]?` data-count="${counts[line]}"`:""}></i>`;
  return `<div class="hexagram" aria-hidden="true">${bars}</div>`;
}
function hexagram(role,h,marks,note,rests){
  const [name,text]=zh[h.n-1];
  return `<li>${figure(h,marks,rests)}<div><small>${role}</small><b>${h.n}, ${names[h.n-1]} <span lang="zh-Hant">${name}</span></b><p lang="zh-Hant">${text}</p>${note||""}</div></li>`;
}
// What a hexagram turns into. Its lines are left plain: the ones that move are marked on the hexagram they move in.
const became=(role,h,lines)=>hexagram(role,h,[],`<small>After ${lines.length>1?"lines":"line"} ${join(lines)} ${lines.length>1?"change":"changes"}</small>`);
const hemisphere=()=>$("hemi").value;
/* Each way of looking at a degree has its own box: what it is, in brief, then anything longer folded away.
   A folded box shows its gist in its title, and one that has been opened stays open from reading to reading. */
const unfolded=new Set;
const box=(title,lead,body,attr="")=>`<div class="box"${attr}><h3>${title}${lead?` <small>${lead}</small>`:""}</h3>${body}</div>`;
const fold=(key,title,gist,body,inner=false)=>`<details class="${inner?"more":"box"}" data-fold="${key}"${unfolded.has(key)?" open":""}><summary>${title}${gist?` <small>${gist}</small>`:""}</summary>${body}</details>`;
$("out").addEventListener("toggle",e=>{const k=e.target.dataset?.fold;if(k)unfolded[e.target.open?"add":"delete"](k)},true);

function tarotPart(r){
  const e=elements[r.s%4], ten=["first","second","third"][Math.floor(r.inSign/10)], row=(k,v)=>`<div><dt>${k}</dt><dd>${v}</dd></div>`;
  return box("Tarot","the cards of this degree",`<div class="cards"><div><b>${r.card}</b><dl>${row("Place",`${ten} ten degrees of ${signs[r.s]}`)}${row("Planet",cardPlanet(r.card))}${row("Element",e)}</dl></div>
    <div><b>${r.major}</b><dl>${row("Place",`all of ${signs[r.s]}`)}${row("Planet","none, as it is a sign card")}${row("Element",e)}</dl></div></div>`);
}
const yijingPart=(d,body)=>box("Yijing",`this degree is on line ${seat(d).line}`,body);
const movedLines=r=>`${r.lines.length>1?"Lines":"Line"} ${join(r.lines)} ${r.lines.length>1?"move":"moves"}.`;
function hexesOf(r,role="Now",why=changes(r)){
  return `<ul class="hexes">${hexagram(role,r.now,r.lines,`<small>${r.now.tri}</small><small class="change">${r.lines.length?movedLines(r):"Still: no line moves."}</small>`)}${r.next?became("Becoming",r.next,r.lines):""}</ul>`
    +(r.lines.length?fold("why","Why these lines move","",why.map(x=>`<p><small>${x}.</small></p>`).join(""),true):`<p><small>${role==="Now"?still:why[0]}</small></p>`)
    +(role==="Now"?fold("shadow","Shadow",`${r.shadow.n}, ${names[r.shadow.n-1]}`,`<ul class="hexes">${hexagram("From the opposite side of the wheel",r.shadow)}</ul>`,true):"");
}
function seasonPart(d){
  const x=season(d,hemisphere()), [,...rest]=seasonLines(x);
  return fold("season","Season",x.title,`<p>${x.light}</p>${rest.map(t=>`<p><small>${t}</small></p>`).join("")}`);
}
function phrasePart(d,edit=false){
  const at=Math.floor(d), said=phraseAt(d);
  return box("Degree symbol",degreeTitle(d),said&&!edit?`<p class="phrase">${esc(said)}</p><button type="button" class="link" data-rephrase="${at}">Edit</button>`
    :`<form class="phrasing" data-at="${at}"><label>${said?"Phrase for this degree":"Not added yet. Type the phrase from your copy, or add the whole list in Setup (the sphere), under “Your degree symbols”."}<input name="phrase" maxlength="400" autocomplete="off" value="${esc(said)}"></label><button class="quiet little">Keep this phrase</button></form>`,` data-phrase="${at}"`);
}
// a cast's aspects and contacts, with what matters most in the title
function skyPart(who,d,now,lines=[],title="Sky",alone=false){
  const shapes=alone?[]:patternsAt(d,now), n=aspectList(d,now).length, gist=[...new Set(shapes.map(p=>p.name)),n?`${n} ${n>1?"aspects":"aspect"}`:"no aspects"].join(", ");
  return fold("sky",title,gist,aspectsPart(who,d,now,"",false,alone)+(lines.length?`<ul class="notes">${lines.map(l=>`<li>${esc(l.text)}</li>`).join("")}</ul>`:""));
}
const castPatterns=(who,d,now)=>{const n=patternsAt(d,now).length;return box("Patterns",n?`${n} with the sky`:"",shapesPart(who,d,now)||"<p>None with the sky at the time.</p>")};
// both casts' patterns in brief, at the end of a reading
function patternSummary(yin,yang,now){
  const x=patternsOfBoth(yin,yang,now), said=l=>l.length?l.map(p=>`${p.name} (${join(p.bodies.map(theName))})`).join("; "):"none";
  const shared=[x.names.length?`Both make a ${join(x.names.map(n=>n.toLowerCase()))}.`:"",x.bodies.length?`In the patterns of both: ${join(x.bodies.map(theName))}.`:""].filter(Boolean).join(" ");
  return `<section><h2>Patterns in this reading</h2>${x.yin.length+x.yang.length?`<p><b>Yin:</b> ${said(x.yin)}.</p><p><b>Yang:</b> ${said(x.yang)}.</p>${x.yin.length&&x.yang.length?`<p>${shared||"They share no pattern and no planet."}</p>`:""}`:"<p>Neither cast makes a pattern with the sky.</p>"}</section>`;
}
const natalPart=lines=>{const n=lines.filter(l=>/ conjunct your (natal|Lot of) /.test(l.text)).length;return fold("birth","Birth chart",n?`${n} ${n>1?"contacts":"contact"}`:"no contacts",`<ul class="notes">${lines.map(l=>`<li>${esc(l.text)}</li>`).join("")}</ul>`)};
// the degree, and any lot of the birth chart it falls on. own: the lot being read, which is not told of itself
const lotsHere=(d,own)=>lotsAt(natalMap(),d).filter(l=>l.name!==own).map(l=>`<p class="with onlot">${lotIcon(l)}<span>On your <b>Lot of ${l.name}</b>, ${fmt(l.d)} (${gap(d,l.d).toFixed(1)}° away): ${l.theme}.</span></p>`).join("");
const degreeHead=(r,own)=>`<p class="degree">${signs[r.s]} ${Math.floor(r.inSign)+1}° <small>wheel degree ${Math.floor(r.d)+1}</small></p>${lotsHere(r.d,own)}`;
function block(title,r,rest=""){
  return `<section class="${{Yang:"sun",Yin:"moon"}[title]||title.toLowerCase()}"><h2><i class="disc"></i>${title}</h2>${{Yin:"<p>The response to your question.</p>",Yang:"<p>The response to Yin.</p>"}[title]||""}
  ${degreeHead(r)}${tarotPart(r)}${yijingPart(r.d,hexesOf(r))}${phrasePart(r.d)}${seasonPart(r.d)}${rest}</section>`;
}
// the two casts side by side; everything here is worked out in core.js
function dialogue(s,m){
  const x=aspect(s.d,m.d), later=resulting&&(s.next||m.next), a=later&&s.next||s.now, b=later&&m.next||m.now, d=differing(a,b);
  const bar=(h,line)=>`<i class="${h.v>>(6-line)&1?"yang":"yin"}"></i>`;
  const top=(who,h,r)=>`<div><small>${who}${later&&!r.next?", still":""}</small><b>${h.n}, ${names[h.n-1]}</b></div>`;
  return `<h2>Yin-Yang dialogue</h2>
  ${box("Aspect",`${x.apart.toFixed(1)}° apart`,`<p>${x.text}${x.off===null?"":` It is ${x.off.toFixed(1)}° from exact.`}</p>`)}
  ${box("Signs and seasons","",`<p>${shared(m.s,s.s).text}</p><p>${seasonsMeet(season(m.d,hemisphere()),season(s.d,hemisphere()))}</p>`)}
  ${box("Yijing",later?"what they become":"as cast",`<div class="versus">${top("Yin",b,m)}<span></span>${top("Yang",a,s)}</div>
  ${d.length?`<div class="versus lines" aria-hidden="true">${[6,5,4,3,2,1].map(l=>`${bar(b,l)}<span${d.includes(l)?' class="differs"':""}>${l} ${d.includes(l)?"≠":"="}</span>${bar(a,l)}`).join("")}</div>`:figure(a)}
  <p>${compared(a,b)}</p>
  ${s.next||m.next?`<button id="later" type="button" class="quiet little">${later?"Compare the hexagrams as cast":"Compare what they become"}</button>`:""}`)}
  <p class="wonder">${wondering(a,b)}</p>
  ${midpoint?middlePart(s,m):'<button id="mid" type="button" class="quiet">Calculate midpoint</button>'}`;
}
function middlePart(s,m){
  const all=middle(s,m);
  return `<div id="middle" tabindex="-1"><h2>Midpoint</h2><p>${MIDDLE}${all.length>1?" The casts are exactly opposite, so there are two midpoints.":""}</p>${all.map(r=>
    degreeHead(r)+tarotPart(r)+yijingPart(r.d,hexesOf(r,"Midpoint",r.why))+phrasePart(r.d)+seasonPart(r.d)).join("")}</div>`;
}
$("out").onclick=e=>{
  const word=e.target.closest("[data-rephrase]");if(word){const b=word.closest("[data-phrase]"), h=document.createElement("div");h.innerHTML=phrasePart(+b.dataset.phrase,true);const n=h.firstElementChild;b.replaceWith(n);n.querySelector("input").focus();return}
  if(e.target.id==="everyone"){everyone=!everyone;showChart();dress();return $("everyone").focus({preventScroll:true})}
  const lean=e.target.closest(".leaning");if(lean)return toggleLeaning();
  const open=e.target.closest("[data-open]");if(open){const f=document.querySelector(`[data-fold="${open.dataset.open}"]`);f.open=true;goTo(f);return f.querySelector("summary").focus({preventScroll:true})}
  const born=e.target.closest("[data-natal]");if(born&&!busy)return mayLeave()&&reviewNatal(born.dataset.natal);
  const pin=e.target.closest("[data-pin]");if(pin&&!busy)return togglePin(pin);
  const pick=e.target.closest("[data-shape]");if(pick&&!busy)return toggleShape(pick);
  const b=e.target.closest("#mid,#later");if(!b||busy||sun==null||moon==null)return;
  if(b.id==="mid")midpoint=true;else resulting=!resulting;
  const now=sky(stamp);$("meet").innerHTML=dialogue(reading(sun,now),reading(moon,now));
  $(b.id==="mid"?"middle":"later").focus({preventScroll:true});           // keep the keyboard where it was
  refreshFile();
};
// the 64 hexagrams round the outside of the flat wheel, line 1 nearest the centre, with a scale of six lines to each.
// resting: [{name, d, color}], each lighting the line it stands on
function hexRing(p,resting){
  const n=a=>a.map(x=>x.toFixed(2)).join(" "), LINE=.9375;
  const bar=(h,line)=>{const r=105.6+line*2.2, mid=h.from+2.8125, half=3.75/r*180/Math.PI, cut=half*.17, run=(a,b)=>`M${n(p(mid+a,r))}L${n(p(mid+b,r))}`;return isYang(h.v,line)?run(-half,half):run(-half,-cut)+run(cut,half)};
  const wedge=(a,b,r,q)=>`M${n(p(a,r))}L${n(p(b,r))}L${n(p(b,q))}L${n(p(a,q))}Z`;
  let ticks="";for(let i=0;i<384;i++)ticks+=`M${n(p(i*LINE,100.6))}L${n(p(i*LINE,i%6?102:105.4))}`;
  return `<path class="scale" d="${ticks}"/>`+HEX_RING.map(h=>{
    const here=resting.filter(x=>inside(x.d,span(h.from,5.625)));
    return `<g class="gua" data-n="${h.n}" data-mid="${h.from+2.8125}"><title>${esc(`Hexagram ${h.n}, ${names[h.n-1]}: ${spanWords(span(h.from,5.625))}${here.map(x=>`. ${x.name} on line ${seat(x.d).line}`).join("")}`)}</title><path class="hit" d="${wedge(h.from,h.from+5.625,100,121)}"/><path class="bars" d="${[1,2,3,4,5,6].map(l=>bar(h,l)).join("")}"/>${here.map(x=>{
      const {line}=seat(x.d), a=h.from+(line-1)*LINE;return `<g stroke="${x.color}"><path d="${wedge(a,a+LINE,101,105)}" fill="${x.color}" fill-opacity=".35" stroke="none"/><path class="bars lit" d="${bar(h,line)}"/><path stroke-width=".5" d="M${n(p(x.d,100))}L${n(p(x.d,105.6))}"/></g>`}).join("")}</g>`}).join("");
}
// the scale's numbers and the hexagrams' names, each turned to read outward, or inward on the lower half
function hexNames(p,left){
  const put=(d,r,what)=>{const t=mod(180+d-left);return `<g transform="translate(${p(d,r).map(x=>x.toFixed(2)).join(" ")}) rotate(${(t>180?270:90)-t}) scale(.1)">${what}</g>`};
  return `<g class="fine">${HEX_RING.map(h=>{
    const rows=[];for(const w of names[h.n-1].split(" "))rows.length&&(rows.at(-1)+" "+w).length<14?rows[rows.length-1]+=" "+w:rows.push(w);
    return put(h.from+2.8125,127,`<text y="-18" font-size="44">${h.n}</text>${rows.map((w,i)=>`<text y="${8+i*20}" font-size="19">${w}</text>`).join("")}`)
      +[1,2,3,4,5,6].map(l=>put(h.from+(l-.5)*.9375,103.2,`<text y="5" font-size="14">${l}</text>`)).join("")}).join("")}</g>`;
}
// flat wheel, for the still view and for devices without 3D
// fine: with the numbers and names that only a close view has room for
function flatWheel(a,b,now=null,shown=null,fine=false){
  const left=now&&leftmost()||0, rooms=now&&dial==="natal"&&natalHouses(), p=(d,r)=>{const t=(180+d-left)*Math.PI/180;return [100+r*Math.cos(t),100-r*Math.sin(t)]};
  let g="", signs="";                                                    // the symbols go in last, above every line
  for(let k=0;k<12;k++){const [x,y]=p(k*30,99),[u,w]=p(k*30,88);g+=`<text class="glyph" style="font-size:7.5px" transform="translate(${p(k*30+15,93.5).join(" ")})">${String.fromCodePoint(0x2648+k)}\uFE0E</text><line x1="${x}" y1="${y}" x2="${u}" y2="${w}" stroke="currentColor"/>`}
  if(rooms)rooms.cusps.forEach((c,i)=>{const [x,y]=p(c,88),[u,w]=p(c,24),[s,t]=p(c+mod(rooms.cusps[(i+1)%12]-c)/2,19);g+=`<path class="cusp${i%3?"":" angle"}" d="M${x} ${y}L${u} ${w}"/><text class="room" x="${s}" y="${t+1.8}">${i+1}</text>`});
  if(now){
    const seats=[], rx=retroOn(), given=leaning?gives(now):null, tint={yin:"var(--moon)",yang:"var(--sun)"};
    for(const n of everyPoint.filter(n=>now[n]!=null)){let r=70;while(r>25&&seats.some(([x,y])=>Math.hypot(x-p(now[n],r)[0],y-p(now[n],r)[1])<11))r-=10;
      const [x,y]=p(now[n],r),[u,w]=p(now[n],88),[s,t]=p(now[n],r<70?r+6:77);seats.push([x,y]);
      g+=`<path class="lead" d="M${u} ${w}L${s} ${t}"/>`;
      signs+=`<g data-hit="body:${n}" data-at="${x} ${y}" class="body${shown?.bodies&&!shown.bodies.includes(n)?" dim":""}"${given&&tint[leans(given[n])]?` style="stroke:${tint[leans(given[n])]}"`:""} transform="translate(${x-5} ${y-5}) scale(.42)"><title>${n} at ${fmt(now[n])}, on ${restsOn(now[n]).text}</title><path class="edge" d="${GLYPHS[n]}"/><path d="${GLYPHS[n]}"/>${rx.has(n)?`<g class="rx"><path class="edge" d="${RX}"/><path d="${RX}"/></g>`:""}</g>`}
    for(const {name,deg,rx,lot,color,path=GLYPHS[name]} of dial==="natal"&&shown?.guests||[]){let r=70;while(r>25&&seats.some(([x,y])=>Math.hypot(x-p(deg,r)[0],y-p(deg,r)[1])<11))r-=9;
      const [x,y]=p(deg,r),[u,w]=p(deg,88),[s,t]=p(deg,r<70?r+6:77);seats.push([x,y]);
      signs+=`<g class="guest"${lot?` style="--guest:${color}"`:""}><path class="lead" d="M${u} ${w}L${s} ${t}"/><g data-hit="guest:${name}" data-at="${x} ${y}" class="body" transform="translate(${x-5} ${y-5}) scale(.42)"><title>${lot?`Your ${name}`:`${name} in the sky`}, at ${fmt(deg)}</title><path class="edge" d="${path}"/><path d="${path}"/>${rx?`<g class="rx"><path class="edge" d="${RX}"/><path d="${RX}"/></g>`:""}</g></g>`}
    for(const e of shown?.edges||[]){const [x,y]=p(e.from,76),[u,w]=p(e.to,76);g+=`<path d="M${x} ${y}L${u} ${w}" stroke="${e.turns?`var(--${e.turns==="yin"?"moon":"sun"})`:e.hard?"#e08a6a":e.minor?"#e6cf8a":"#8fd0c8"}" stroke-width="1.6"/>`}
  }
  const dot=(d,c,who)=>{if(d==null)return "";const [x,y]=p(d,now?82:66);return `<line x1="100" y1="100" x2="${x}" y2="${y}" stroke="${c}"/><circle data-hit="cast:${who}" data-at="${x} ${y}" cx="${x}" cy="${y}" r="${now?5:8}" fill="${c}"><title>${who} cast at ${fmt(d)}, on ${restsOn(d).text}</title></circle>`};
  const resting=[...everyPoint.filter(n=>now?.[n]!=null).map(n=>({name:n,d:now[n],color:"#fff1d6"})),...[["Yang",a,"var(--sun)"],["Yin",b,"var(--moon)"]].filter(x=>x[1]!=null).map(([w,d,color])=>({name:w+" cast",d,color}))];
  return `<svg class="flat" id="flat" data-left="${left}" viewBox="-22 -22 244 244" role="img" aria-label="${esc(`Wheel ringed by the 64 hexagrams${a==null?"":`. Yang cast on ${restsOn(a).text}`}${b==null?"":`. Yin cast on ${restsOn(b).text}`}`)}">${hexRing(p,resting)}<circle cx="100" cy="100" r="99" fill="none" stroke="currentColor"/><circle cx="100" cy="100" r="88" fill="none" stroke="currentColor"/>${g}${dot(a,"var(--sun)","Yang")}${dot(b,"var(--moon)","Yin")}${signs}${fine?hexNames(p,left):""}</svg>`;
}

/* ---------- Degree symbols ---------- */

// "wheelChandra" is where they were kept while this was for one set only
try{setPhrases(JSON.parse(recall("wheelPhrases")??recall("wheelChandra"))||{})}catch(e){}
const phraseState=()=>{const n=Object.keys(PHRASES).length;$("phrasesis").textContent=n?`${n} of 360 added`:"Not added yet";$("phrasesclear").hidden=!n;setupState()};
// what has been set up so far, in a few words
function setupState(){
  const on=[["chartis","birth chart"],["phrasesis","degree symbols"],["vaultis","Obsidian"]].filter(([k])=>/added$|^Vault/.test($(k).textContent)).map(x=>x[1]), t=join(on);
  $("setupis").textContent=t?`${t[0].toUpperCase()+t.slice(1)} added`:"Optional";
}
phraseState();
// puts new phrases into whatever is being read, without disturbing anything typed there
function keepPhrases(all){
  setPhrases(all);let kept=true;try{localStorage.setItem("wheelPhrases",JSON.stringify(all));localStorage.removeItem("wheelChandra")}catch(e){kept=false}
  phraseState();
  for(const b of document.querySelectorAll("[data-phrase]"))b.outerHTML=phrasePart(+b.dataset.phrase);
  refreshFile();return kept;
}
function addPhrases(text){
  const found=readPhrases(text), n=Object.keys(found).length;
  if(!n)return $("phrasesmsg").textContent="No phrases were found. Begin each line with its degree, like “Aries 1: …”.";
  const kept=keepPhrases({...PHRASES,...found});$("phrasestext").value="";
  $("phrasesmsg").textContent=`${n} ${n>1?"phrases":"phrase"} read.${kept?"":" This browser would not store them, so they last only until the page is closed."}`;
}
$("phrasesadd").onclick=()=>addPhrases($("phrasestext").value);
$("phrasesfile").onclick=()=>$("phrasesin").click();
$("phrasesin").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;if(f.size>4e6)return $("phrasesmsg").textContent="That file is too large to be a list of phrases.";addPhrases(await f.text())};
$("phrasesclear").onclick=()=>{if(confirm("Remove every degree symbol from this device?")){keepPhrases({});$("phrasesmsg").textContent="Removed."}};
$("out").addEventListener("change",e=>{
  if(e.target.id==="lotorb"){
    const v=e.target.value.trim(), n=v===""?null:Math.min(10,Math.max(.1,+v||.1));remember("wheelLotOrb",n===null?"":String(n));
    pins=pins.filter(p=>!p.key.startsWith("Lot@"));showChart();dress();return $("lotorb").focus({preventScroll:true});
  }
  if(e.target.id!=="patorb")return;
  const v=e.target.value.trim(), n=v===""?null:Math.min(10,Math.max(.1,+v||.1));
  remember("wheelPatternOrb",n===null?"":String(n));
  if(shape?.who==="Chart@")shape=null;                                  // the list it pointed into has changed
  $("patterns").outerHTML=patternSection(natalMap());dress();$("patorb").focus({preventScroll:true});
});
$("out").addEventListener("submit",e=>{
  if(!e.target.matches(".phrasing"))return;
  e.preventDefault();const at=e.target.dataset.at, words=e.target.phrase.value.trim(), all={...PHRASES};
  if(words)all[at]=words;else delete all[at];keepPhrases(all);
});

/* ---------- birth chart and sky ---------- */

$("natal").innerHTML=points.map(n=>`<label>${n}<input data-p="${n}" autocomplete="off"></label>`).join("");
const fields=[...document.querySelectorAll("[data-p]")];
let pins=[];                                            // what is kept on the birth chart's wheel to compare: [{key, label, shown}]; gone when the page is closed
const systemState=()=>{$("system").value=houseSystem();$("systemis").textContent=HOUSES[houseSystem()][1]};
$("system").innerHTML=Object.entries(HOUSES).map(([k,[name]])=>`<option value="${k}">${name}</option>`).join("");
$("system").onchange=()=>{remember("wheelHouses",$("system").value);systemState();again();dress()};
systemState();
$("opposites").checked=recall("wheelOpposites")==="1";
$("opposites").onchange=()=>{remember("wheelOpposites",$("opposites").checked?"1":"0");pins=[];fitNatal();again();dress()};
let natalLat=null;                                      // how far north the birthplace is, once given. It only makes the houses finer: see houses.js
const saveChart=()=>{remember("wheelChart",JSON.stringify({places:Object.fromEntries(fields.map(f=>[f.dataset.p,f.value])),orb:$("orb").value,lat:natalLat,rx:1}));chartState()};
// A chart from before retrogrades were marked: its placements fit only one moment, and that tells which they were. The moment itself is not kept.
function markRetro(){
  if(fields.some(f=>saysRetro(f.value)))return;
  const at=momentOf(Object.fromEntries(fields.map(f=>[f.dataset.p,parse(f.value)]).filter(x=>x[1]!=null)));if(!at)return;
  const rx=retrogrades(at);for(const f of fields)if(rx.has(f.dataset.p)&&parse(f.value)!=null)f.value=f.value.trim()+" Rx";
}
function chartState(){
  const n=fields.filter(f=>parse(f.value)!=null).length, bad=fields.filter(f=>f.value&&parse(f.value)==null).length;
  fitNatal();
  $("chartis").textContent=bad?`${bad} could not be read`:n?`${n} of ${fields.length} placements added`:"Not added yet";
  setupState();
}
try{const v=JSON.parse(recall("wheelChart"));
  // charts saved before the asteroids were a plain list: the first twelve fields in order, then the orb
  if(v){const old=Array.isArray(v);fields.forEach((f,i)=>f.value=(old?i<12&&v[i]:v.places[f.dataset.p])||"");$("orb").value=(old?v[12]:v.orb)||5;natalLat=typeof v.lat==="number"?v.lat:null;if(!v.rx){markRetro();saveChart()}}
}catch(e){}
chartState();
$("fill").onclick=()=>{
  if(!$("born").value)return $("born").focus();
  const where=$("birthplace").value.trim(), spot=parsePlace(where);
  $("birthsaid").textContent=where&&!spot?"The birthplace could not be read, so the Ascendant and Midheaven were left as they were. Type it like 47.61 N, 122.33 W.":"";
  const k=sky(new Date($("born").value+"Z"));
  const rx=retrogrades(new Date($("born").value+"Z"));
  if(spot){Object.assign(k,angles(new Date($("born").value+"Z"),spot.lat,spot.lon));natalLat=spot.lat}
  fields.forEach(f=>{const n=f.dataset.p;if(k[n]!=null)f.value=fmt(k[n])+(rx.has(n)?" Rx":"")});
  pins=[];saveChart();again();
};
[...fields,$("orb")].forEach(f=>f.onchange=()=>{
  pins=[];                                              // they show the chart as it was
  // the nodes are always opposite, so entering one gives the other
  const other=nodes.includes(f.dataset.p)&&fields.find(x=>x!==f&&nodes.includes(x.dataset.p)), d=parse(f.value);
  if(other&&(d!=null||!f.value))other.value=d==null?"":fmt(d+180);
  saveChart();again();
});
const hemiState=()=>$("hemiis").textContent=$("hemi").selectedOptions[0].textContent;
if(recall("wheelHemisphere")==="south")$("hemi").value="south";
hemiState();
$("hemi").onchange=()=>{remember("wheelHemisphere",hemisphere());hemiState();again()};
const rulersState=()=>{setRulers($("rulers").value);$("rulersis").textContent=$("rulers").selectedOptions[0].textContent};
if(recall("wheelRulers")==="modern")$("rulers").value="modern";
rulersState();
$("rulers").onchange=()=>{remember("wheelRulers",$("rulers").value);rulersState();again()};
function again(){if(looking)return;if(brought?.kind==="natal")reviewNatal(brought.pick,true);else if(brought){showBrought();dress()}else if(moon!=null)show();else dress()}

const icon=b=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPHS[b]}"/></svg>`;
let shape=null;                                         // the pattern drawn on the wheel: {who, i}, its cast (or "Chart@" or "Stellium@" for the birth chart) and its place in the list
let leaning=false;                                      // whether the planets are coloured by what they give: yin, yang or both
let dial="sky";                                         // whose planets stand on the wheel: "sky" or "natal"
let staged=null;                                        // an older cast on the wheel while it is revisited: {path, sun, moon, now, said}
const stage=()=>staged||{sun,moon,date:stamp||new Date,now:sky(stamp||new Date),said:stamp?"at the time of your reading":"now"};
// which planets on the wheel are retrograde: at the moment shown, or as marked in the birth chart (natal.js)
const retroOn=()=>dial==="natal"?natalRetro():retrogrades(stage().date);
const rxTag=on=>on?' <abbr class="rx" title="Retrograde">Rx</abbr>':"";
const onWheel=()=>dial==="natal"?natalMap():stage().now;
// one thing that can be shown on the birth chart's wheel, from the list its button points into: {edges, bodies, guests, text}
// guests: planets from the sky, which stand among the natal ones in blue: [{name, deg, rx}]
function natalShown(who,i){
  const map=natalMap(), sums=who.startsWith("Transit")?transitSums():null, now=sums&&sky(stamp), rx=sums&&retrogrades(stamp), guest=name=>({name,deg:now[name],rx:rx.has(name)});
  if(who==="Chart@"){const f=chartPatterns(map,patternOrb())[i];return f?{edges:f.edges,bodies:f.who,text:`Your birth chart: ${f.name} ${f.text}`}:null}
  if(who==="Stellium@"){const g=stelliums(map)[i];return g?{edges:[],bodies:g.who,text:`Your birth chart: ${stelliumWords(g)}`}:null}
  if(who==="Lot@")return lotShown(i);
  if(who==="Transit@"){const x=sums.list[i];return x?{edges:[{from:now[x.body],to:map[x.natal],hard:x.aspect==="square"||x.aspect==="opposite"}],bodies:[x.natal],guests:[guest(x.body)],text:`${capital(theBody(x.body))} in the sky at ${fmt(now[x.body])}, ${x.aspect} your ${x.natal} at ${fmt(map[x.natal])}.`}:null}
  const p=(who==="TransitChart@"?sums?.shapes.chart:sums?.shapes.sky)?.[i];
  return p?{edges:p.edges,bodies:(p.natal||[]).flat(),guests:(p.body?[p.body]:p.who).map(guest),text:`${p.name} ${p.text}`}:null;
}
const capital=t=>t[0].toUpperCase()+t.slice(1);
// what is drawn now, with everything pinned beside it
function drawn(){
  const own=drawnAlone();if(dial!=="natal"||looking||!pins.length)return own;
  const all=[...own?[own]:[],...pins.map(p=>p.shown)], once=(list,key)=>[...new Map(list.map(x=>[key(x),x]).reverse()).values()].reverse();
  return {edges:once(all.flatMap(p=>p.edges),e=>[e.from,e.to].map(d=>d.toFixed(2)).sort().join()),guests:once(all.flatMap(p=>p.guests||[]),g=>g.name),
    bodies:own?[...new Set(all.flatMap(p=>p.bodies))]:null,                 // with nothing else chosen, no placement is dimmed
    text:own?.text??`Your birth chart, with what you pinned: ${pins.map(p=>p.label).join("; ")}.`};
}
function togglePin(b){
  const key=b.dataset.key, at=pins.findIndex(p=>p.key===key);
  if(at>=0)pins.splice(at,1);
  else{const [who,i]=b.dataset.pin.split(":"), shown=natalShown(who,+i);if(!shown)return;pins.push({key,label:b.dataset.label,shown});dial="natal"}
  const gone=!!b.closest(".pins");dress();
  if(gone)(document.querySelector(".pins button")||document.querySelector(".tabs [aria-pressed=true],.tabs button"))?.focus({preventScroll:true});
}
// what is drawn between the planets: a chosen pattern, or the aspects of the natal placement being read
function drawnAlone(){
  if(tied)return tied;                                  // an open card about a planet: the aspects that move its lines
  if(shape){
    if(shape.who.includes("@"))return natalShown(shape.who,shape.i);
    const st=stage(), now=st.now, d=shape.who==="Yang"?st.sun:st.moon;
    const p=d==null?null:patternsAt(d,now)[shape.i];
    return p&&{edges:patternEdges(d,now,p),bodies:p.at.flat().map(x=>x.body),text:`${shape.who} cast: ${patternLines(d,now)[shape.i]}`};
  }
  if(leaning){const all=gives(onWheel());return {edges:[],bodies:Object.keys(all).filter(n=>leans(all[n])),guests:dial==="natal"&&!looking&&brought?.page==="lots"?lotGuests():[],text:leanSaid(all)}}
  if(dial!=="natal"||looking||brought?.kind!=="natal")return null;
  const map=natalMap(), own=brought.natal;
  if(own){const c=contacts(map[own],without(map,own),chartOrb());return {edges:c.filter(x=>x.corner).map(x=>({from:map[own],to:map[x.body],hard:x.aspect==="square"||x.aspect==="opposite"})),bodies:[own,...c.map(x=>x.body)],text:`Natal ${own} at ${fmt(map[own])}, with its aspects in your chart.`}}
  if(brought.page==="lots"){const guests=lotGuests();return guests.length?{edges:[],bodies:[],guests,text:"Your seven Hermetic lots, in green among your placements.".replace("seven",guests.length===7?"seven":guests.length)}:null}
  if(brought.page==="path")return map[nodes[0]]==null?null:{edges:[{from:map["South Node"],to:map["North Node"],hard:false}],bodies:nodes,text:`Your Nodal Path, from ${fmt(map["South Node"])} to ${fmt(map["North Node"])}.`};
  const here=brought.sign==null?[]:Object.keys(map).filter(n=>Math.floor(map[n]/30)===brought.sign);
  return here.length?{edges:[],bodies:here,text:`${join(here)} in ${signs[brought.sign]}, in your birth chart.`}:null;
}
/* Yin and yang: each planet in the colour of what it gives most of. In the still view the colours come from the artwork. */
const GUEST="#6fc8ff";                                  // a planet of the sky among those of a birth chart
const LEAN={yin:"#74c7ee",yang:"#ffb733",even:"#fff1d6"};
const leanColor=(n,all)=>leaning&&all?LEAN[leans(all[n])]??null:null;
const leanSaid=all=>{const {yin,yang}=givenIn(all), lines=n=>`${n} ${n===1?"line":"lines"}`;return `${dial==="natal"?"In your birth chart":`In the sky ${stage().said}`}, the planets turn ${lines(yin)} to yin and ${lines(yang)} to yang. Blue gives more yin, gold more yang, and cream as much of each. The dim ones give nothing.`};
function toggleLeaning(){leaning=!leaning;shape=null;dress()}
for(const b of document.querySelectorAll(".leaning"))b.onclick=toggleLeaning;
// draws those lines: in 3D over what stands there already, and in the still view by drawing the wheel again
function drawLines(p=drawn()){
  if(window.World)return World.pattern(p);
  const st=stage(), w=flatWheel(st.sun,st.moon,onWheel(),p).replace(/<title>.*?<\/title>/g,"");  // touch.js names what is pointed at
  if($("flat"))$("flat").outerHTML=w;$("stillwheel").innerHTML=w.replace(' id="flat"',"");Flat.draw();relift();
}
// puts the sky, and any chosen pattern, on the wheel
function dress(){
  unpeek();                                             // a card about the wheel as it was
  if(dial==="natal"&&!natalChart().chart.length){dial="sky";if(shape?.who.includes("@"))shape=null}
  const map=onWheel(), p=drawn(), all=leaning?gives(map):null, rx=retroOn();
  document.querySelectorAll("[data-shape]").forEach(b=>{const on=!!shape&&b.dataset.shape===`${shape.who}:${shape.i}`;b.setAttribute("aria-pressed",on);b.textContent=on?"Clear from the wheel":"Show on the wheel"});
  document.querySelectorAll("#out [data-pin]").forEach(b=>{const on=pins.some(x=>x.key===b.dataset.key);b.setAttribute("aria-pressed",on);b.textContent=on?"Unpin":"Pin"});
  document.querySelectorAll(".pins").forEach(e=>{e.hidden=!pins.length;e.innerHTML=pins.length?`<span>Pinned</span>${pins.map(x=>`<button type="button" class="quiet little" data-pin="" data-key="${esc(x.key)}" data-label="" aria-label="Unpin ${esc(x.label)}">${esc(x.label)} ×</button>`).join("")}`:""});
  if(window.World)World.sky([...everyPoint.filter(n=>map[n]!=null).map(name=>({name,deg:map[name],path:GLYPHS[name],small:minor.includes(name),color:leanColor(name,all),rx:rx.has(name)})),...(dial==="natal"&&p?.guests||[]).map(g=>({name:"~"+g.name,deg:g.deg,path:g.path??GLYPHS[g.name],small:!!g.lot||minor.includes(g.name),color:g.color??GUEST,rx:g.rx,guest:true}))],dial==="natal",leftmost(),dial==="natal"?natalHouses()?.cusps:null);
  drawLines(p);
  for(const b of document.querySelectorAll(".leaning"))b.setAttribute("aria-pressed",leaning);
  document.body.classList.toggle("leans",leaning);
  document.querySelector(".quiet.leaning").textContent=leaning?"Hide yin and yang":"Show yin and yang";
  $("leansaid").hidden=!leaning;$("leansaid").textContent=leaning?leanSaid(all):"";
  for(const b of document.querySelectorAll(".dial")){b.hidden=!natalChart().chart.length;b.textContent=dial==="natal"?"Show the sky":"Show my birth chart"}
  caption();glow();menu("sync");
}
// what is under the pointer: a planet or a cast, or a line of the hexagrams outside, each with the line it rests on
function pointed(hit){
  if(hit.guest)return called(hit)+".";
  const map=onWheel(), st=stage(), own=dial==="natal"?"Natal ":"", at=(who,d,rx)=>`${who} at ${fmt(d)}${rx?" Rx":""}, on ${restsOn(d).text}.`;
  if(hit.body)return `${at(own+hit.body,map[hit.body],retroOn().has(hit.body))} ${becomingWords(ownReading(map,hit.body))}`;
  const casts=[["Yang cast",st.sun],["Yin cast",st.moon]].filter(x=>x[1]!=null);
  if(hit.cast){const c=casts.find(x=>x[0].startsWith(hit.cast));return c?at(...c):""}
  if(hit.sign!=null)return `${degreeSaid(hit.deg)}.`;
  const h=HEX_RING[hit.ring], all=[...everyPoint.filter(n=>map[n]!=null).map(n=>[own+n,map[n]]),...casts], where=hit.line?span(h.from+(hit.line-1)*.9375,.9375):span(h.from,5.625), here=all.filter(x=>inside(x[1],where));
  return `${hit.line?`Line ${hit.line} of hexagram`:"Hexagram"} ${h.n}, ${names[h.n-1]} ${zh[h.n-1][0]}${hit.line?`, ${isYang(h.v,hit.line)?"yang":"yin"}`:""}: ${spanWords(where)}.${here.length?` Here: ${here.map(([n,d])=>hit.line?n:`${n} (line ${seat(d).line})`).join(", ")}.`:""}`;
}
const caption=hit=>{const p=drawn(), said=hit&&pointed(hit);
  $("lenstext").textContent=said||(p?p.text:`${dial==="natal"?"Your birth chart":`The sky ${stage().said}`}. Point at or tap a symbol, or a line of the hexagrams outside, to name it, and choose it to open it.`)};
// in the still view, brings the wheel in the reading into sight, unless it is hidden because one already stands beside the reading
function seeFlat(){
  const f=$("flat"), r=f?.getBoundingClientRect();if(r?.width&&(r.top<0||r.bottom>innerHeight))goTo(f);
}
function toggleShape(b){
  const [who,i]=b.dataset.shape.split(":"), off=b.getAttribute("aria-pressed")==="true";
  shape=off?null:{who,i:+i};if(!off)dial=who.includes("@")?"natal":"sky";dress();
  if(off)return;
  if(!window.World)seeFlat();else if(innerWidth<900)lens(true,b);      // on a phone the reading covers the wheel
}

document.querySelectorAll(".dial").forEach(b=>b.onclick=()=>{dial=dial==="natal"?"sky":"natal";shape=null;dress()});

/* ---------- looking closer ---------- */

let lensFrom=null;
const wheelView=()=>window.World||Flat;                 // Flat is the same close view for the flat wheel; see still.js
function lens(on,from){
  if(document.body.classList.contains("close")===on)return;
  document.body.classList.toggle("close",on);document.documentElement.style.overflow=on?"hidden":"";$("lens").hidden=!on;
  wheelView().close(on);lensRest();caption();glow();
  if(on){lensFrom=from;$("lensback").focus({preventScroll:true})}else lensFrom?.focus({preventScroll:true});
}
$("closer3d").onclick=e=>{lens(true,e.currentTarget.closest(".solid").querySelector(".form"))};
$("lensback").onclick=()=>lens(false);
$("lensin").onclick=()=>wheelView().zoom(1.5);$("lensout").onclick=()=>wheelView().zoom(1/1.5);
addEventListener("keydown",e=>{if(!document.body.classList.contains("close"))return;
  if(e.key==="Escape")lens(false);else if(e.key==="+"||e.key==="=")wheelView().zoom(1.5);else if(e.key==="-")wheelView().zoom(1/1.5);
  else if(e.key.startsWith("Arrow")){wheelView().pan(...{ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[e.key]);e.preventDefault()}});
for(const c of [$("world"),$("stillclose")]){const held=new Map;let down=null;        // fingers or mouse buttons on the wheel, and where a tap began
c.addEventListener("wheel",e=>{e.preventDefault();wheelView().zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY*(e.deltaMode?30:1)))*.0025),e.clientX,e.clientY)},{passive:false});
c.addEventListener("pointerdown",e=>{c.setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);down=held.size===1?[e.clientX,e.clientY]:null;caption(wheelView().near(e.clientX,e.clientY))});
c.addEventListener("pointermove",e=>{
  const was=held.get(e.pointerId);if(!was){const hit=wheelView().near(e.clientX,e.clientY);lift(hit?.body??null);c.classList.toggle("over",!!deed(hit));caption(hit);return}
  if(down){if(Math.hypot(e.clientX-down[0],e.clientY-down[1])<8)return;down=null;unpeek()}      // a tap may tremble a little
  const other=[...held].find(([k])=>k!==e.pointerId)?.[1], at=[e.clientX,e.clientY];
  if(other){const far=p=>Math.hypot(p[0]-other[0],p[1]-other[1]);wheelView().zoom(far(at)/Math.max(20,far(was)),(at[0]+other[0])/2,(at[1]+other[1])/2,true);wheelView().pan((at[0]-was[0])/2,(at[1]-was[1])/2)}
  else wheelView().pan(at[0]-was[0],at[1]-was[1]);
  held.set(e.pointerId,at)});
c.addEventListener("pointerup",e=>{held.delete(e.pointerId);if(down){down=null;lensTap(wheelView().near(e.clientX,e.clientY),e.clientX,e.clientY,e.pointerType!=="mouse")}});
c.addEventListener("pointercancel",e=>{held.delete(e.pointerId);down=null})}

// each cast's aspects to the sky, after any pattern they make
// the patterns a cast makes with the sky, each with a button that draws it
const shapesPart=(who,d,now)=>patternLines(d,now).map((t,i)=>`<p class="shape">${t.replace(/^(.+?) with/,"<b>$1</b> with")} <button type="button" class="quiet little" data-shape="${who}:${i}">Show on the wheel</button></p>`).join("");
// alone: only the aspects, where the patterns have a box of their own
function aspectsPart(who,d,now,heading=`${who} cast, aspects to the sky`,natal=false,alone=false){
  const own=natal&&who.split("@")[1], list=aspectList(d,now,natal?chartOrb():null);
  if(natal)return `${heading?`<h3>${heading}</h3>`:""}${natalShapes(own)}${list.length?`<ul class="plain">${list.map(x=>`<li class="with">${icon(x.body)}<span>${x.text}</span></li>`).join("")}</ul>`:"<p>No aspects this close within your chart.</p>"}<p><small>Within ${chartOrb()}°. <button type="button" class="link" data-natal="patterns">Change the orb</button></small></p>`;
  return `${heading?`<h3>${heading}</h3>`:""}${alone?"":shapesPart(who,d,now)}${list.length?`<ul class="plain">${list.map(x=>`<li class="with">${icon(x.body)}<span>${x.text}</span></li>`).join("")}</ul>`:`<p>${noAspects}</p>`}`;
}
// what else touches the cast. Each line has a kind, which decides where it goes in the saved note.
function consider(){
  const orb=+$("orb").value||0, now=sky(stamp), lines=[], add=(kind,text,who)=>lines.push({kind,text,who});
  const {chart}=natalChart();
  const bad=fields.filter(f=>f.value&&parse(f.value)==null).map(f=>f.dataset.p);
  if(bad.length)add("page",`Could not read: ${bad.join(", ")}.`);
  for(const [who,d] of [["Yin",moon],["Yang",sun]]){
    if(d==null)continue;
    const hit=chart.filter(([,x])=>gap(d,x)<=orb), tr=bodies.filter(n=>gap(d,now[n])<=orb);
    hit.forEach(([n,x])=>add("natal",`${who} cast conjunct your natal ${n} (${gap(d,x).toFixed(1)}°): ${n==="South Node"?"look to where you’re coming from.":n==="North Node"?"look to where you’re going.":outer.includes(n)?"look to concepts and external structures in your life.":"look to your personal life."}`,who));
    if(chart.length&&!hit.length)add("natal",`${who} cast touches no natal placement: take a mental, focused reading of the content.`,who);
    lotsAt(Object.fromEntries(chart),d).forEach(l=>add("natal",`${who} cast conjunct your Lot of ${l.name} at ${fmt(l.d)} (${gap(d,l.d).toFixed(1)}°): ${l.theme}.`,who));
    tr.forEach(n=>add("sky",`${who} cast conjunct transiting ${n} at ${fmt(now[n])} (${gap(d,now[n]).toFixed(1)}°): this theme is active in the sky now.`,who));
    starsNear(d,stamp).forEach(s=>add("star",`${who} cast conjunct the fixed star ${s.name} at ${fmt(s.at)} (${s.off.toFixed(1)}°): ${s.theme}.`,who));
    tr.forEach(t=>hit.forEach(([n])=>add("natal",`Transit focus: current ${t} and your natal ${n} both meet the ${who} cast. Read this as commentary on that transit.`,who)));
  }
  if(!chart.length)add("page","No birth chart is entered, so natal contacts were not checked.");
  if(sun!=null&&moon!=null){
    const a=reading(sun,now),b=reading(moon,now);
    if(a.card.split(" ").pop()===b.card.split(" ").pop())add("both",`Both cards are ${a.card.split(" ").pop()}: that suit’s element is emphasized.`);
    if(a.ruler===b.ruler)add("both",`Both decans are ruled by ${a.ruler}: consider where it sits now and in your chart.`);
  }
  return {lines,now};
}

/* ---------- casting ---------- */

let brought=null;                                       // a reading from elsewhere, instead of a cast; see bring.js
// the degrees of the Yang and the Yin cast. Yin comes first, in response to the question; Yang responds to it.
let sun=null,moon=null,stamp=null,id=null,notes=[],busy=false;
let midpoint=false,resulting=false;                     // what has been asked for in the dialogue panel

function show(){
  endLook();
  const {lines,now}=consider(), m=reading(moon,now), s=sun!=null?reading(sun,now):null;notes=lines;
  const q=$("q").value.trim();
  $("asked").textContent=q;$("asked").hidden=!q;
  const beside=(who,d)=>{const mine=lines.filter(l=>l.who===who), born=mine.filter(l=>l.kind==="natal");return castPatterns(who,d,now)+skyPart(who,d,now,mine.filter(l=>l.kind!=="natal"),"Sky",true)+(born.length?natalPart(born):"")}, rest=lines.filter(l=>!l.who);
  $("out").innerHTML=(window.World?"":flatWheel(sun,moon))+block("Yin",m,beside("Yin",moon))
    +(s?block("Yang",s,beside("Yang",sun))+`<section id="meet">${dialogue(s,m)}</section>`:"")
    +`<section><h2>Considerations</h2><p>${seasonNow(now,hemisphere())}</p>${rest.length?`<ul class="notes">${rest.map(l=>`<li>${esc(l.text)}</li>`).join("")}</ul>`:""}
    <details><summary>Sky at the time of the cast</summary><dl class="skylist">${bodies.map(n=>{const r=ownReading(now,n);return `<div><dt>${icon(n)}<button type="button" class="link" data-body="${n}">${n}</button></dt><dd>${fmt(now[n])}${rxTag(retrogrades(stamp).has(n))}, line ${seat(now[n]).line} of ${r.now.n}${r.next?`, becoming ${r.next.n}`:""}</dd></div>`}).join("")}</dl></details></section>`+(s?patternSummary(moon,sun,now):"");
  $("status").textContent=`Yin at ${degName(moon)}.`+(s?` Yang at ${degName(sun)}.`:"");
  $("sheet").hidden=false;document.body.classList.add("read");
  dress();refreshFile();
}

// sends the markers round the ring, then opens the reading
async function turn(newSun,newMoon,fresh){
  if(busy)return;
  busy=true;buttons();
  if(fresh){$("note").value="";$("done").textContent="";stamp=new Date();id=newId();brought=null;$("setup").open=false}
  midpoint=resulting=false;shape=staged=null;dial="sky";window.World?.pattern(null);
  sun=newSun;moon=newMoon;
  try{if(window.World)await World.cast(sun,moon,fresh)}catch(e){console.error(e)}
  show();
  menu("close");busy=false;buttons();
  const target=sun!=null&&!fresh?document.querySelector("section.sun"):$("sheet");
  goTo(target);
}
// Closes the panel and leaves the wheel as at the start, still showing the sky or the birth chart, whichever it was on.
// A cast, or anything written, is only let go if the person says so.
function closeSheet(){
  if(busy)return;
  const reading=moon!=null||!!brought&&brought.kind!=="natal", written=[$("note"),...document.querySelectorAll("#out textarea")].some(x=>x.value.trim());
  if(written&&looking&&!confirm("Close this page? Anything you wrote here and have not saved will be lost."))return;
  if(looking&&reading){looking=false;again();return goTo($("sheet"))}          // back to the reading underneath
  if(!looking&&(reading||written)&&!confirm(reading?"Close this reading? If you have not saved it, it will be lost.":"Close this page? Anything you wrote here and have not saved will be lost."))return;
  endLook();brought=shape=stamp=sun=moon=null;notes=[];midpoint=resulting=false;
  $("note").value="";$("out").innerHTML="";$("done").textContent=$("status").textContent="";$("asked").hidden=true;
  $("sheet").hidden=true;document.body.classList.remove("read");window.World?.clear();
  dress();buttons();scrollTo({top:0});document.querySelector("#solids .form").focus({preventScroll:true});
}
$("sheetclose").onclick=closeSheet;
// tells the solids, once they are there; see solids.js
const menu=(what,...a)=>{if(menuReady())Solids[what](...a)}, menuReady=()=>{try{return !!Solids}catch(e){return false}};
function buttons(){
  $("bm").disabled=$("read").disabled=$("explore").disabled=busy;$("natgo").disabled=busy||!natalChart().chart.length;
  $("bs").disabled=busy||moon==null||sun!=null;menu("sync");
}
// mixes the moment you click with the system's random source
function draw(){const u=crypto.getRandomValues(new Uint32Array(1))[0]/2**32;return Math.floor((u*360+performance.now()%360)%360*1e6)/1e6}
$("bm").onclick=()=>turn(null,draw(),true);
$("bs").onclick=()=>turn(draw(),moon,false);
$("byhand").onsubmit=e=>{
  e.preventDefault();
  const ok=v=>v!==""&&+v>=1&&+v<361, a=$("ms").value, b=$("mm").value;
  if(!ok(b)||(a!==""&&!ok(a))){$("handerr").textContent="Enter a Yin degree from 1 to 360. The Yang degree is optional.";return}
  $("handerr").textContent="";
  const at=v=>Math.round((v-1)*1e6)/1e6%360;   // 134.7-1 is not quite 133.7 to a computer
  turn(a===""?null:at(a),at(b),true);
};
$("q").onkeydown=e=>{if(e.key==="Enter"&&!busy)$("bm").click()};

/* ---------- journal ---------- */

const cast=()=>({id,castAt:localTime(stamp),question:$("q").value.trim(),sun,moon,sky:sky(stamp),hemisphere:hemisphere(),natal:notes.filter(l=>l.kind==="natal").map(l=>l.text),
  transits:notes.filter(l=>l.kind==="sky").map(l=>l.text),stars:notes.filter(l=>l.kind==="star").map(l=>l.text),both:notes.filter(l=>l.kind==="both").map(l=>l.text),midpoint,journal:$("note").value});
const markdown=()=>brought?.whole?writeTransits(transitNote()):brought?writeExpansion(expansion()):writeNote(cast()), fileName=()=>noteName(brought?{...expansion(),title:brought.whole?"Transit summary":brought.original,question:brought.whole?"":$("q").value.trim()}:cast()), folders=()=>noteFolders(localTime(stamp),$("months").value);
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
$("q").onchange=()=>{if((moon!=null||brought)&&!busy)refreshFile()};
$("cp").onclick=()=>navigator.clipboard.writeText(markdown()).then(()=>say("Copied"),()=>say("Copy failed. Use Save file instead."));

// 2. Obsidian creates the note itself from an obsidian:// link. No server, any browser.
//    It makes any missing folders, and adds a number rather than overwrite a note.
//    linkWithText in note.js decides whether the text goes in the link or by clipboard.
$("vault").value=recall("wheelVault")||"";$("vfolder").value=recall("wheelVaultFolder")||"";$("months").value=recall("wheelMonths")||"name";
$("months").onchange=()=>remember("wheelMonths",$("months").value);
const vaultState=()=>{const v=$("vault").value.trim();$("vaultis").textContent=v?`Vault: ${v}`:"Uses the vault you last opened";setupState()};
const vaultFolder=()=>$("vfolder").value.trim().replace(/^\/+|\/+$/g,"");
for(const k of ["vault","vfolder"])$(k).oninput=()=>{remember("wheelVault",$("vault").value.trim());remember("wheelVaultFolder",vaultFolder());vaultState()};
vaultState();
const onLinux=/Linux|X11/.test(navigator.userAgent)&&!/Android/.test(navigator.userAgent);
// Copies the text too, so it can be pasted if Obsidian does not get it. Says what happened, or null if nothing could be sent.
async function toObsidian(link,text){
  const full=linkWithText(link,text,onLinux), inLink=!full.endsWith("&clipboard");
  let copied=true;try{await navigator.clipboard.writeText(text)}catch(e){copied=false}
  if(!inLink&&!copied)return null;
  location.href=full;
  return onLinux&&!inLink?"Sent to Obsidian. This one is too long for a link, so if the note is empty, paste into it: the text is on your clipboard.":"Sent to Obsidian";
}
const obsidianLink=(parts,rest)=>{const vault=$("vault").value.trim(), dir=vaultFolder();return `obsidian://new?${vault?`vault=${encodeURIComponent(vault)}&`:""}file=${encodeURIComponent([...(dir?[dir]:[]),...parts].join("/"))}${rest?`&${rest}`:""}`};
$("vaulttest").onclick=()=>{
  location.href=obsidianLink(["Solstice Wheel test"],`content=${encodeURIComponent("The Solstice Wheel can save notes here. You can delete this one.")}`);
  $("vaultsaid").textContent="Sent. Look in Obsidian for a note called “Solstice Wheel test”. If it says the vault was not found, check the name above.";
};
$("ob").onclick=async()=>{
  say(await toObsidian(obsidianLink([...folders(),fileName()]),markdown())||"The browser blocked the clipboard, which Obsidian needs here. Use Save file instead.");
};

/* a copy of the setup, to a note and back */
const setupNow=()=>({day:localTime(new Date()).slice(0,10),places:Object.fromEntries(fields.map(f=>[f.dataset.p,f.value.trim()])),orb:+$("orb").value||0,patternOrb:patternOrb(),lotOrb:lotOrb(),houses:houseSystem(),opposites:$("opposites").checked,latitude:natalLat,hemisphere:hemisphere(),rulers:$("rulers").value,
  vault:$("vault").value.trim(),folder:vaultFolder(),months:$("months").value,phrases:PHRASES});
const setupSay=t=>$("setupsaid").textContent=t, setupName=()=>`Solstice Wheel setup ${localTime(new Date()).slice(0,10)}`;
$("setupob").onclick=async()=>{
  const sent=await toObsidian(obsidianLink([setupName()]),writeSetup(setupNow()));
  setupSay(!sent?"The browser blocked the clipboard, which Obsidian needs here. Save it as a file instead.":sent==="Sent to Obsidian"?`Sent to Obsidian as “${setupName()}”.`:sent);
};
$("setupfile").onclick=()=>{
  const a=document.createElement("a"), url=URL.createObjectURL(new Blob([writeSetup(setupNow())],{type:"text/markdown"}));
  a.href=url;a.download=`${setupName()}.md`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1e4);setupSay("Saved to your downloads folder.");
};
$("setupload").onclick=()=>$("setupin").click();
$("setupin").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f||busy)return;
  try{if(f.size>4e6)throw new Error("it is too large to be a setup note");loadSetup(readSetup(await f.text()))}
  catch(x){setupSay(`Nothing was loaded from ${f.name}: ${x.message.split("\n")[0]}.`)}
};
function loadSetup(s){
  const count=(n,one)=>`${n} ${one}${n===1?"":"s"}`, had=fields.filter(f=>f.value).length, held=Object.keys(PHRASES).length, now=setupNow();
  const chartNew=s.places&&fields.some(f=>f.value.trim()!==(s.places[f.dataset.p]||"")), saidNew=s.phrases&&JSON.stringify(s.phrases)!==JSON.stringify(now.phrases);
  const lost=[chartNew&&had?count(had,"placement"):"",saidNew&&held?count(held,"degree symbol"):""].filter(Boolean);
  if(lost.length&&!confirm(`This replaces the ${join(lost)} you have here with those in the note. Continue?`))return setupSay("Nothing was changed.");
  if(s.places){for(const f of fields)f.value=s.places[f.dataset.p]||"";natalLat=s.latitude??null;pins=[];markRetro()}
  if(s.houses){remember("wheelHouses",s.houses);systemState()}
  if(s.opposites!==undefined){$("opposites").checked=s.opposites;remember("wheelOpposites",s.opposites?"1":"0");pins=[]}
  if(s.orb!==undefined)$("orb").value=s.orb;
  if(s.patternOrb!==undefined)remember("wheelPatternOrb",s.patternOrb===null?"":String(s.patternOrb));
  if(s.lotOrb!==undefined)remember("wheelLotOrb",s.lotOrb===null?"":String(s.lotOrb));
  if(s.hemisphere){$("hemi").value=s.hemisphere;remember("wheelHemisphere",s.hemisphere);hemiState()}
  if(s.rulers){$("rulers").value=s.rulers;remember("wheelRulers",s.rulers);rulersState()}
  if(s.months){$("months").value=s.months;remember("wheelMonths",s.months)}
  if(s.vault!==undefined)$("vault").value=s.vault;if(s.folder!==undefined)$("vfolder").value=s.folder;$("vault").oninput();
  const kept=s.phrases?keepPhrases(s.phrases):true;
  saveChart();again();
  const got=[s.places?count(Object.keys(s.places).length,"placement"):"",s.phrases?count(Object.keys(s.phrases).length,"degree symbol"):""].filter(Boolean);
  setupSay(`Loaded${got.length?` ${join(got)}, and`:""} your other choices.${s.unread.length?` Could not read: ${join(s.unread)}.`:""}${kept?"":" This browser would not store the symbols, so they last only until the page is closed."}`);
}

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
const viewState=()=>{$("stillness").textContent=window.World?"Switch to the still view":"Switch to the 3D view";$("stillwhy").textContent=window.World?"Cooler, and easier on the battery.":"";$("arts").hidden=!!window.World};
$("stillness").onclick=()=>{
  if(busy)return;
  const on=!!window.World, st=stage();
  if(!setStill(on,st.sun,st.moon)){if(!on)$("stillwhy").textContent="This device could not show the 3D view.";return}
  remember("wheelStill",on?"1":"0");viewState();
  // draw the same page again in the new view, keeping anything typed but not yet saved
  const typed=[...document.querySelectorAll("form.later")].map(f=>[f.dataset.path,f.words.value]);
  if(looking){if(look.tab==="revisit"){lookAt();for(const f of document.querySelectorAll("form.later"))f.words.value=typed.find(([p])=>p===f.dataset.path)?.[1]??""}else lookAt()}else again();
  if(on&&innerWidth>=900)seeFlat();
};
viewState();
dress();setInterval(()=>{if(!stamp)dress()},6e5);
