// Touching the wheel. What a tap does depends on what is open: it reads a placement, picks a degree, follows a symbol through
// the notes, or shows a small card about what was touched. The 3D wheel, the flat one and the close view all come through here.
// hit: what World.near and flatNear give: {body}, {guest} for a planet of the sky on a birth chart, {cast}, {ring, line, deg} for the hexagrams outside, or {sign, deg} for the ring of signs.
// Loaded before app.js, which starts everything.

const opened=id=>$(id).closest("details").open, narrow=()=>innerWidth<900;
// a tap may only leave what is on the page when nothing there would be lost
const free=()=>!looking&&!$("note").value.trim()&&(brought?.kind==="natal"||!brought&&moon==null);
const leave=go=>()=>{unpeek();lens(false);go()};
const degreeSaid=d=>`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}°`;

let lifted=null;                                        // the symbol now raised, from the wheel or from a list
let handWho=null;                                       // which of the two boxes the next degree goes into
const nextHand=()=>handWho||($("mm").value===""||$("ms").value!==""?"mm":"ms");
function handDegree(d){
  const box=nextHand();if(!handWho&&box==="mm")$("ms").value="";
  $(box).value=Math.floor(d)+1;handWho=null;$("handerr").textContent="";
  return `${box==="mm"?"Yin":"Yang"} is set to ${degreeSaid(d)}. ${box==="mm"?"Choose another for Yang, or read it on its own.":"Now choose “Read these degrees”."}`;
}
function bringThis(hit){
  const kind=$("kind").value, set=(k,id,v)=>{$("kind").value=k;$(id).value=v;$("kind").onchange()};
  if(kind==="degree"){set(kind,"spot",fmt(Math.floor(hit.deg)+1/60));return `The degree is set to ${degreeSaid(hit.deg)}.`}
  if(hit.sign!=null){set("tarot","card",MAJORS.find(c=>c===majors[hit.sign])??majors[hit.sign]);return `The card is set to ${majors[hit.sign]}.`}
  const {n}=HEX_RING[hit.ring];set("hexagram","gua",n);return `The hexagram is set to ${n}, ${names[n-1]}.`;
}
// the next pattern or stellium that holds a placement, so tapping it again goes on to another
function nextShape(name){
  const map=natalMap(), all=[...chartPatterns(map,patternOrb()).map((f,i)=>[f.who,"Chart@",i]),...stelliums(map).map((g,i)=>[g.who,"Stellium@",i])].filter(x=>x[0].includes(name));
  if(!all.length)return null;
  const at=shape?all.findIndex(([,w,i])=>w===shape.who&&i===shape.i):-1, [,who,i]=all[(at+1)%all.length];
  return ()=>{
    shape={who,i};dress();
    const b=document.querySelector(`#patterns [data-shape="${who}:${i}"]`), fold=b?.closest("details");if(fold)fold.open=true;
    if(!document.body.classList.contains("close")&&!narrow())b?.closest(".box,.shape").scrollIntoView({block:"center",behavior:calm()?"auto":"smooth"});
  };
}
const calm=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const follow=(kind,v)=>leave(()=>{look.symbol=[kind,v];look.tab="thread";lookAt();goTo($("lookat"))});

// what a tap would do here: [words for it, the act]. The act may return a sentence to show.
function deed(hit){
  if(!hit||busy)return null;
  if(hit.guest?.startsWith("Lot of ")){
    const open=()=>document.querySelector(`#out [data-open="lots ${hit.guest.slice(7)}"]`)?.click();
    return brought?.page==="lots"&&!looking?["Read this lot",leave(open)]:free()?["Read this lot",leave(()=>{reviewNatal("lots");open()})]:null;
  }
  if(hit.guest)return brought?.page==="transits"?["Go to its transits",leave(()=>{const e=document.querySelector(`.transit[data-who="${hit.guest}"]`);e?.scrollIntoView({block:"center",behavior:calm()?"auto":"smooth"});e?.querySelector("summary").focus({preventScroll:true})})]
    :free()?["Read your transits",leave(()=>reviewNatal("transits"))]:null;
  if(leaning&&hit.body)return ["See what it gives",()=>{peek(hit)}];
  if(hit.deg!=null&&opened("byhand"))return [`Use ${degreeSaid(hit.deg)} for ${nextHand()==="mm"?"Yin":"Yang"}`,()=>handDegree(hit.deg)];
  if(hit.deg!=null&&opened("bring"))return ["Use this in your reading",()=>bringThis(hit)];
  if(hit.cast){const s=document.querySelector(`#out section.${hit.cast==="Yang"?"sun":"moon"}`);return s?[`Go to ${hit.cast}`,leave(()=>goTo(s))]:null}
  if(looking&&look.tab==="thread"&&hit.deg!=null)return ["Follow it through your notes",hit.sign!=null?follow("sign",hit.sign):follow("hexagram",HEX_RING[hit.ring].n)];
  if(dial==="natal"&&free()){
    if(hit.body){const next=brought?.page==="patterns"&&nextShape(hit.body);return next?["Show a pattern it is in",next]:["Read this placement",leave(()=>reviewNatal("point:"+hit.body))]}
    if(hit.sign!=null)return ["Read this sign in your chart",leave(()=>reviewNatal("sign:"+hit.sign))];
  }
  return ["Look at it",()=>{peek(hit)}];
}

/* ---------- a small card about one thing on the wheel ---------- */

let spot=[0,0];                                         // where the wheel was last touched
let tied=null;                                          // the aspects an open card draws between the planets: {edges, bodies, text}
function unpeek(){$("peek").hidden=true;if(tied){tied=null;drawLines();caption()}if(pinned){pinned=null;glow()}}

/* What a hexagram becomes, on the wheel: cream where something rests, amber for what a birth chart makes of it, blue for the sky. */
const GLOW={rest:"#fff1d6",born:"#eda545",passing:"#7fcfe0"};
let pinned=null, glowing="[]";                          // what the open card lights
const becomingWords=r=>r.next?`Becoming ${r.next.n}, ${names[r.next.n-1]}.`:"No line moves.";
const glowFor=(name,map,color,path)=>{const r=ownReading(map,name);return [{n:r.now.n,color:GLOW.rest},...r.next?[{n:r.next.n,color:GLOW[color],...path?{from:map[name]}:{}}]:[]]};
const dialColor=()=>dial==="natal"?"born":"passing";
// what the page itself lights: a placement being read, or the two nodes
function pageGlow(){
  if(looking||shape||dial!=="natal"||brought?.kind!=="natal")return [];
  const map=natalMap(), n=brought.natal;
  if(n&&map[n]!=null){const s=reading(map[n],sky(stamp)).next;return [...s?[{n:s.n,color:GLOW.passing}]:[],...glowFor(n,map,"born")]}
  return brought.page==="path"&&map[nodes[0]]!=null?nodes.flatMap(n=>glowFor(n,map,"born")):[];
}
// where a hexagram is in the window, on whichever wheel can be seen
function hexSpot(n){
  if(window.World)return World.where(n);
  const g=[...document.querySelectorAll(`svg.flat .gua[data-n="${n}"] .hit`)].map(e=>e.getBoundingClientRect()).find(r=>r.width);
  return g?[g.left+g.width/2,g.top+g.height/2]:null;
}
function glow(){
  const map=onWheel(), list=lifted&&map[lifted]!=null?leaning?glowFor(lifted,map,dialColor()).slice(0,1):glowFor(lifted,map,dialColor(),true):pinned??pageGlow(), said=JSON.stringify(list);
  if(window.World){if(said!==glowing)World.glow(list);glowing=said;return}
  glowing=null;                                         // the 3D wheel may still be lit from before
  for(const svg of document.querySelectorAll("svg.flat")){
    svg.querySelectorAll(".toward").forEach(e=>e.remove());svg.querySelectorAll(".gua.glow").forEach(e=>e.classList.remove("glow"));
    const at=(d,r)=>{const t=(180+d-(svg.dataset.left||0))*Math.PI/180;return `${100+r*Math.cos(t)} ${100-r*Math.sin(t)}`};
    for(const {n,color,from} of list){const g=svg.querySelector(`.gua[data-n="${n}"]`);if(!g)continue;
      g.classList.add("glow");g.style.setProperty("--glow",color);
      if(from!=null)g.insertAdjacentHTML("beforebegin",`<path class="toward" d="M${at(from,88)}L${at(+g.dataset.mid,100)}" stroke="${color}" stroke-dasharray="3 2"/>`)}
  }
}
// puts the card beside the wheel, level with its middle, so nothing on the wheel is covered. Gives false where there is no room for that.
function beside(p){
  const at=HEX_RING.map(h=>hexSpot(h.n)).filter(Boolean);if(!at.length)return false;
  const xs=at.map(a=>a[0]), ys=at.map(a=>a[1]), [l,r,t,b]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)], gap=(r-l)*.03+16, {width,height}=p.getBoundingClientRect();
  const top=Math.max(12,Math.min((t+b)/2-height/2,innerHeight-height-12)), panels=[...document.querySelectorAll("#solids,#console,#sheet")].map(e=>e.getBoundingClientRect()).filter(e=>e.width&&e.height);
  const over=x=>panels.reduce((n,e)=>n+Math.max(0,Math.min(x+width,e.right)-Math.max(x,e.left))*Math.max(0,Math.min(top+height,e.bottom)-Math.max(top,e.top)),0);
  // the side that covers less of the page, and then the nearer one
  const edge=(r-l)*.03, most=innerWidth-width-6, [x]=[Math.min(r+gap,most),Math.max(l-gap-width,6)].filter(x=>x>=r+edge||x+width<=l-edge&&x>=6).sort((a,b)=>over(a)-over(b)||Math.abs(a+width/2-spot[0])-Math.abs(b+width/2-spot[0]));
  if(x==null)return false;
  p.style.left=`${x}px`;p.style.top=`${top}px`;return true;
}
function peek(hit){
  const map=onWheel(), st=stage(), natal=dial==="natal", links=natal&&free(), acts=[];
  const casts=[["Yin",st.moon],["Yang",st.sun]].filter(x=>x[1]!=null), all=[...everyPoint.filter(n=>map[n]!=null).map(n=>[n,map[n],links]),...casts.map(([w,d])=>[w+" cast",d])];
  const within=s=>all.filter(x=>inside(x[1],s)), called=([n,,link])=>link?placeLink(n):map[n]!=null?`<button type="button" class="link" data-peek="${n}">${n}</button>`:n;
  const wasTied=tied;tied=null;
  let html="";
  if(hit.body){
    const d=map[hit.body], r=ownReading(map,hit.body), {line}=seat(d), rx=retroOn().has(hit.body), said=phraseAt(d), g=gives(map)[hit.body], each=k=>g[k].length?`<b class="to${k}">${g[k].length} to ${k}</b>: ${join(g[k].map(theName))}`:`<b class="to${k}">None to ${k}</b>`;
    const gift=`<h3>What it gives</h3>${leans(g)?`<p>It rests on line ${line}, so line ${line} is the one it turns in others’ hexagrams.</p><p>${each("yin")}.<br>${each("yang")}.</p>`:"<p>It moves no other planet’s lines.</p>"}`;
    html=`<h2>${icon(hit.body)}${natal?"Natal ":""}${hit.body}</h2><p>${fmt(d)}${rxTag(rx)}, ${withPlanet(r.card)}</p>${rx?`<p><small>${RETRO}</small></p>`:""}${dignityWords(hit.body,d)?`<p><small>${dignityWords(hit.body,d)}</small></p>`:""}${NATURES[hit.body]?`<p><small>${NATURES[hit.body]}</small></p>`:""}${said?`<p class="phrase">${esc(said)}</p>`:""}${leaning?gift:""}<ul class="hexes">${hexagram(`Rests on line ${line} of`,r.now,r.lines,`<small>${r.now.tri}</small>${changes(r).map((x,i)=>`<small class="change">${x.replace(" moves:",`, ${movedBy(r.moved.filter(m=>m.line===r.lines[i]).map(m=>m.body))}:`)}</small>`).join("")}`,[line])}${r.next?became("Becoming",r.next,r.lines):""}</ul>
      <p><small>${r.next?`Moved by the rest of ${natal?"your birth chart":"the sky"}. ${leaning?"On the wheel, lines join it to each one it gives to: blue to yin, gold to yang.":`On the wheel, lines join it to each one that moves a line: warm for squares and oppositions, cool for the rest. Its own hexagram is lit in cream, and a dashed line leads to the one it becomes, in ${natal?"amber":"blue"}.`}`:`No line moves: nothing else in ${natal?"your birth chart":"the sky"} is in close enough aspect.`}</small></p>${leaning?"":gift}`;
    pinned=leaning?glowFor(hit.body,map,dialColor()).slice(0,1):glowFor(hit.body,map,dialColor(),true);
    if(leaning)tied={bodies:[hit.body,...g.yin,...g.yang],edges:["yin","yang"].flatMap(k=>g[k].map(n=>({from:d,to:map[n],color:LEAN[k],turns:k}))),text:`${natal?"Natal ":""}${hit.body} turns line ${line}: ${g.yin.length} to yin and ${g.yang.length} to yang.`};
    else if(r.moved.length)tied={bodies:[hit.body,...r.moved.map(m=>m.body)],edges:r.moved.map(m=>({from:d,to:map[m.body],hard:m.aspect==="square"||m.aspect==="opposite"})),text:`${natal?"Natal ":""}${hit.body} at ${fmt(d)}, with what moves its lines: ${join([...new Set(r.moved.map(m=>theName(m.body)))])}.`};
    if(!natal)for(const [who,c] of casts){const x=aspectList(c,map).find(a=>a.body===hit.body);if(x)html+=`<p><b>${who}.</b> ${x.text}</p>`}
    if(natal&&!links)acts.push(["Close this and read the placement",leave(()=>{if(![$("note"),...document.querySelectorAll("form.later textarea")].some(x=>x.value.trim())||confirm("Leave this page? Anything you wrote here and have not saved will be lost."))reviewNatal("point:"+hit.body)})]);
  }else if(hit.sign!=null){
    const i=hit.sign, here=within(span(i*30,30)), x=season(i*30+1,hemisphere());
    html=`<h2>${signs[i]}</h2><p>${elements[i%4]}, ${modes[i%3]}, ${poles[i%2]}. Season: ${x.name}.</p><p><b>${majors[i]}</b> is its card. Its decans are ${join([0,1,2].map(k=>withPlanet(derived(i*30+k*10+5).card)))}.</p><p>${here.length?`Here: ${join(here.map(called))}.`:"Nothing on the wheel stands here."}</p>`;
    if(looking)acts.push(["Follow it through your notes",follow("sign",i)]);
  }else{
    const h=HEX_RING[hit.ring], s=span(h.from,5.625), here=within(s), marks=[...new Set(here.map(x=>seat(x[1]).line))];
    const own=([n,d])=>n.endsWith(" cast")?reading(d,st.now):ownReading(map,n), into=all.filter(x=>own(x).next?.n===h.n);
    const now=derived(h.from+2.8).now, byName=new Map(all.map(x=>[x[0],x])), said=who=>join(who.map(n=>called(byName.get(n))));
    const still=here.filter(x=>!own(x).next).map(x=>x[0]), froms=[...new Set(into.map(x=>own(x).now.n))];
    // the hexagram seen whole counts the planets in it. A cast is its own response, so it is only told by itself.
    const each=turns(here.map(x=>({name:x[0],r:own(x)}))), moving=here.filter(x=>map[x[0]]!=null&&own(x).next).map(x=>({name:x[0],r:own(x)})), whole=turns(moving).length>1?overall(moving):null;
    const pair=(lines,n,counts)=>`<div class="turning">${figure(now,lines,[],counts)}<span aria-hidden="true">→</span>${figure(n)}</div>`, title=n=>`<b>${n.n}, ${names[n.n-1]} <span lang="zh-Hant">${zh[n.n-1][0]}</span></b>`;
    html=`<h2>Hexagram</h2><ul class="hexes">${hexagram(spanWords(s),now,[],`<small>${now.tri}</small>${marks.sort().map(l=>`<small class="resting">Line ${l}: ${join(here.filter(x=>seat(x[1]).line===l).map(called))} ${here.filter(x=>seat(x[1]).line===l).length>1?"rest":"rests"} here</small>`).join("")}`,marks)}</ul>
      ${here.length?"":"<p>Nothing on the wheel rests here.</p>"}
      ${whole?`<h3>What it becomes overall</h3><ul class="hexes"><li class="turn whole">${pair(whole.lines.map(x=>x.line),whole.next,Object.fromEntries(whole.lines.map(x=>[x.line,x.count])))}<div><small>For ${said(moving.map(x=>x.name))} together</small>${title(whole.next)}</div>${whole.lines.map(x=>`<small class="change">${x.text}</small>`).join("")}</li></ul><p><small>The numbers count what moves each line. A line moved for more than one still changes once.</small></p>`:""}
      ${each.length?`<h3>${whole?"What it becomes for each":"What it becomes"}</h3><ul class="hexes">${each.map(turn=>`<li class="turn">${pair(turn.lines,turn.next)}<div><small>For ${said(turn.who)}${!whole&&turn.who.length>1?" alike, and so overall":""}</small>${title(turn.next)}${turnCauses(turn).map(x=>`<small class="change">${x}</small>`).join("")}</div></li>`).join("")}</ul>`:""}
      ${still.length?`<p>No line moves for ${said(still)}.</p>`:""}
      ${into.length?`<h3>What becomes this</h3>${froms.map(n=>{const who=into.filter(x=>own(x).now.n===n).map(x=>x[0]);return `<p>${said(who)}, in ${n}, ${names[n-1]}.</p>`}).join("")}`:""}`;
    pinned=[...here.flatMap(x=>own(x).next?[{n:own(x).next.n,color:GLOW[x[0].endsWith(" cast")?"passing":dialColor()],from:x[1]}]:[]),{n:h.n,color:GLOW.rest}];
    if(looking)acts.push(["Follow it through your notes",follow("hexagram",h.n)]);
  }
  const p=$("peek");p.innerHTML=`${html}<div class="row">${acts.map(([t],i)=>`<button type="button" class="quiet little" data-act="${i}">${t}</button>`).join("")}<button type="button" class="quiet little" data-act="close">Close</button></div>`;
  p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.natal)return leave(()=>reviewNatal(b.dataset.natal))();
    // its card takes the place of this one, and the click must not reach the wheel behind
    if(b.dataset.peek){e.stopPropagation();peek({body:b.dataset.peek});return p.querySelector('[data-act=close]').focus({preventScroll:true})}
    b.dataset.act==="close"?unpeek():acts[b.dataset.act][1]()};
  p.hidden=false;p.scrollTop=0;if(tied||wasTied){drawLines();caption()}glow();
  p.style.left=p.style.top="";if(narrow())return;
  if(beside(p))return;
  // no room beside the wheel: near what was touched, wherever it hides the least of the lit hexagrams and the lines drawn
  const {width,height}=p.getBoundingClientRect(), [x,y]=spot, fit=(v,most)=>Math.max(12,Math.min(v,most-12)), W=innerWidth-width, H=innerHeight-height;
  const by=d=>hexSpot(HEX_RING[Math.floor(mod(d+90)/5.625)].n), along=(tied?.edges||[]).flatMap(e=>{const a=by(e.from), b=by(e.to);return a&&b?[.25,.5,.75,.92].map(k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]):[]});
  const lit=[[x,y],...pinned.map(({n})=>hexSpot(n)).filter(Boolean),...along], hides=(l,t)=>lit.filter(([a,b])=>a>l-22&&a<l+width+22&&b>t-22&&b<t+height+22).length;
  const best=[x+24,x-24-width,x+190,x-190-width,x-width/2,12,W].flatMap(l=>[y-height/3,y+30,y-height-30,12,H].map(t=>[fit(l,W),fit(t,H)]))
    .map(([l,t])=>[l,t,hides(l,t)*1e5+Math.hypot(l+width/2-x,t+height/2-y)]).sort((a,b)=>a[2]-b[2])[0];
  p.style.left=`${best[0]}px`;p.style.top=`${best[1]}px`;
}

/* ---------- pointing and tapping ---------- */

// lights one symbol on the wheel, from the wheel itself or from its name in a list
function lift(name){
  if(name===lifted)return;lifted=name;
  window.World?.point(name);
  if(!window.World)relift();
  glow();
}
const relift=()=>{for(const g of document.querySelectorAll("svg.flat .body"))g.classList.toggle("over",g.dataset.hit==="body:"+lifted)};
function tip(text,x=0,y=0){
  const t=$("tip");t.hidden=!text;if(!text)return;
  t.textContent=text;const {width,height}=t.getBoundingClientRect();
  t.style.left=`${Math.max(8,Math.min(x+16,innerWidth-width-8))}px`;t.style.top=`${y+22+height>innerHeight?y-height-12:y+22}px`;
}
const called=hit=>hit.guest?.startsWith("Lot of ")?`Your ${hit.guest}${(g=>g?`, ${fmt(g.deg)}`:"")(drawn()?.guests?.find(g=>g.name===hit.guest))}`:hit.guest?(g=>`${hit.guest} in the sky${g?`, ${fmt(g.deg)}${g.rx?" Rx":""}`:""}`)(drawn()?.guests?.find(g=>g.name===hit.guest)):hit.body&&leaning?(g=>`${hit.body}: ${leans(g)?`${g.yin.length} to yin, ${g.yang.length} to yang`:"gives nothing"}`)(gives(onWheel())[hit.body]):hit.body?(r=>`${dial==="natal"?"Natal ":""}${hit.body}, ${fmt(onWheel()[hit.body])}${retroOn().has(hit.body)?" Rx":""}. Hexagram ${r.now.n}${r.next?`, becoming ${r.next.n}`:", still"}`)(ownReading(onWheel(),hit.body)):hit.cast?`${hit.cast} cast`:hit.sign!=null?degreeSaid(hit.deg):`Hexagram ${HEX_RING[hit.ring].n}, ${names[HEX_RING[hit.ring].n-1]}`;
// what is under a point of the page when the wheel is not in its close view; undefined where the wheel cannot be reached
function underPointer(e){
  if(document.body.classList.contains("close")||!(e.target instanceof Element))return;
  const svg=e.target.closest("#flat,#stillwheel svg");if(svg)return flatNear(svg,e.clientX,e.clientY);
  if(!window.World||e.target.closest("#solids,#console,#sheet,#lens,#peek,#eye"))return;
  return World.near(e.clientX,e.clientY);
}
let told=0;
function act(hit,x,y,touch){
  const d=deed(hit);spot=[x,y];tip("");
  if(!d)return unpeek();
  unpeek();const said=d[1]();
  if(typeof said==="string"){
    if(document.body.classList.contains("close"))$("lenstext").textContent=said;
    else{tip(said,x,y);clearTimeout(told);told=setTimeout(()=>tip(""),4000)}
    $("status").textContent=said;
  }
}
// in the close view a finger names a thing first, and a second tap or the button opens it; a mouse has already named it
let chosen1=null;
const same=(a,b)=>!!a&&!!b&&a.body===b.body&&a.guest===b.guest&&a.cast===b.cast&&a.ring===b.ring&&a.sign===b.sign;
function lensTap(hit,x,y,touch){
  const d=deed(hit), go=$("lensgo");
  if(!touch||same(hit,chosen1)){chosen1=null;go.hidden=true;return act(hit,x,y)}
  chosen1=hit;go.hidden=!d;unpeek();if(!d)return;
  go.textContent=d[0];go.onclick=()=>{chosen1=null;go.hidden=true;act(hit,x,y)};
}
const lensRest=()=>{chosen1=null;$("lensgo").hidden=true;unpeek();tip("");lift(null)};

addEventListener("DOMContentLoaded",()=>{
  let from=null;
  addEventListener("pointerdown",e=>{from=[e.clientX,e.clientY]},true);
  addEventListener("pointermove",e=>{
    if(e.pointerType!=="mouse"||document.body.classList.contains("close"))return;
    const hit=e.buttons?null:underPointer(e), d=hit&&deed(hit);
    document.documentElement.classList.toggle("overwheel",!!d);
    if(hit!==undefined){lift(hit?.body??null);tip(d?`${called(hit)}. ${d[0]}`:"",e.clientX,e.clientY)}
    else if(!$("tip").hidden){tip("");lift(null)}
  });
  document.documentElement.addEventListener("pointerleave",()=>{tip("");lift(null)});
  addEventListener("scroll",()=>{tip("");if(!narrow())unpeek()},{passive:true});
  addEventListener("click",e=>{
    if(!e.isTrusted&&!e.detail&&e.clientX===0)return;                 // a click made by a key or by the page itself
    if(from&&Math.hypot(e.clientX-from[0],e.clientY-from[1])>8)return;
    const hit=underPointer(e);
    if(hit===undefined){if(!$("peek").hidden&&!document.body.classList.contains("close")&&!e.target.closest?.("#peek"))unpeek();return}
    act(hit,e.clientX,e.clientY);
  });
  addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("peek").hidden){unpeek();e.stopImmediatePropagation()}},true);
  // the name of a placement, in a list or a reading, lights it on the wheel
  const named=e=>e.target.closest?.('[data-natal^="point:"]')?.dataset.natal.slice(6);
  for(const [on,off] of [["pointerover","pointerout"],["focusin","focusout"]]){
    addEventListener(on,e=>{const n=named(e), s=e.target.closest?.("[data-body]")?.dataset.body;if(n&&dial==="natal")lift(n);else if(s&&dial==="sky")lift(s)});addEventListener(off,e=>{if(named(e)||e.target.closest?.("[data-body]"))lift(null)})}
  // a planet in the list of the sky at the time opens the same card as on the wheel
  $("out").addEventListener("click",e=>{const b=e.target.closest("[data-body]");if(!b||busy)return;e.stopPropagation();const {left,bottom}=b.getBoundingClientRect();if(dial!=="sky"){dial="sky";shape=null;dress()}spot=[left,bottom];peek({body:b.dataset.body})});
  for(const id of ["mm","ms"])$(id).addEventListener("focus",()=>{handWho=id});
  for(const id of ["mm","ms"])$(id).addEventListener("input",()=>{handWho=null});
  // opening the review puts the birth chart on the wheel, ready to be touched
  $("natform").closest("details").addEventListener("toggle",e=>{if(e.target.open&&free()&&!busy&&natalChart().chart.length&&dial!=="natal"){dial="natal";shape=null;dress()}});
});
