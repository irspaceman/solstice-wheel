// Touching the wheel. What a tap does depends on what is open: it reads a placement, picks a degree, follows a symbol through
// the notes, or shows a small card about what was touched. The 3D wheel, the flat one and the close view all come through here.
// hit: what World.near and flatNear give: {body}, {cast}, {ring, line, deg} for the hexagrams outside, or {sign, deg} for the ring of signs.
// Loaded before app.js, which starts everything.

const opened=id=>$(id).closest("details").open, narrow=()=>innerWidth<900;
// a tap may only leave what is on the page when nothing there would be lost
const free=()=>!looking&&!$("note").value.trim()&&(brought?.kind==="natal"||!brought&&moon==null);
const leave=go=>()=>{unpeek();lens(false);go()};
const degreeSaid=d=>`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}°`;

let handWho=null;                                       // which of the two boxes the next degree goes into
const nextHand=()=>handWho||($("mm").value===""||$("ms").value!==""?"mm":"ms");
function handDegree(d){
  const box=nextHand();if(!handWho&&box==="mm")$("ms").value="";
  $(box).value=Math.floor(d)+1;handWho=null;$("handerr").textContent="";
  return `${box==="mm"?"Yin":"Yang"} is set to ${degreeSaid(d)}. ${box==="mm"?"Choose another for Yang, or read it on its own.":"Now choose “Read these degrees”."}`;
}
function bringThis(hit){
  const kind=$("kind").value, set=(k,id,v)=>{$("kind").value=k;$(id).value=v;$("kind").onchange()};
  if(kind==="degree"){set(kind,"spot",fmt(Math.floor(hit.deg)));return `The degree is set to ${degreeSaid(hit.deg)}.`}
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
function unpeek(){$("peek").hidden=true}
function peek(hit){
  const map=onWheel(), st=stage(), natal=dial==="natal", links=natal&&free(), acts=[];
  const casts=[["Yin",st.moon],["Yang",st.sun]].filter(x=>x[1]!=null), all=[...points.filter(n=>map[n]!=null).map(n=>[n,map[n],links]),...casts.map(([w,d])=>[w+" cast",d])];
  const within=s=>all.filter(x=>inside(x[1],s)), called=([n,,link])=>link?placeLink(n):n;
  let html="";
  if(hit.body){
    const d=map[hit.body], r=derived(d), {line}=seat(d), said=phraseAt(d);
    html=`<h2>${icon(hit.body)}${natal?"Natal ":""}${hit.body}</h2><p>${fmt(d)}, ${withPlanet(r.card)}</p>${said?`<p class="phrase">${esc(said)}</p>`:""}<ul class="hexes">${hexagram(`On line ${line} of`,r.now,[line],`<small>${r.now.tri}</small>`)}</ul>`;
    if(!natal)for(const [who,c] of casts){const x=aspectList(c,map).find(a=>a.body===hit.body);if(x)html+=`<p><b>${who}.</b> ${x.text}</p>`}
    if(natal&&!links)acts.push(["Close this and read the placement",leave(()=>{if(![$("note"),...document.querySelectorAll("form.later textarea")].some(x=>x.value.trim())||confirm("Leave this page? Anything you wrote here and have not saved will be lost."))reviewNatal("point:"+hit.body)})]);
  }else if(hit.sign!=null){
    const i=hit.sign, here=within(span(i*30,30)), x=season(i*30+1,hemisphere());
    html=`<h2>${signs[i]}</h2><p>${elements[i%4]}, ${modes[i%3]}, ${poles[i%2]}. Season: ${x.name}.</p><p><b>${majors[i]}</b> is its card. Its decans are ${join([0,1,2].map(k=>withPlanet(derived(i*30+k*10+5).card)))}.</p><p>${here.length?`Here: ${join(here.map(called))}.`:"Nothing on the wheel stands here."}</p>`;
    if(looking)acts.push(["Follow it through your notes",follow("sign",i)]);
  }else{
    const h=HEX_RING[hit.ring], s=span(h.from,5.625), here=within(s), marks=[...new Set(here.map(x=>seat(x[1]).line))];
    html=`<h2>Hexagram</h2><ul class="hexes">${hexagram(spanWords(s),derived(h.from+2.8).now,marks,`<small>${derived(h.from+2.8).now.tri}</small>${[1,2,3,4,5,6].filter(l=>marks.includes(l)).map(l=>`<small class="change">Line ${l}: ${join(here.filter(x=>seat(x[1]).line===l).map(called))}</small>`).join("")}`)}</ul>${here.length?"":"<p>Nothing on the wheel rests here.</p>"}`;
    if(looking)acts.push(["Follow it through your notes",follow("hexagram",h.n)]);
  }
  const p=$("peek");p.innerHTML=`${html}<div class="row">${acts.map(([t],i)=>`<button type="button" class="quiet little" data-act="${i}">${t}</button>`).join("")}<button type="button" class="quiet little" data-act="close">Close</button></div>`;
  p.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.natal)return leave(()=>reviewNatal(b.dataset.natal))();b.dataset.act==="close"?unpeek():acts[b.dataset.act][1]()};
  p.hidden=false;p.scrollTop=0;
  const {width,height}=p.getBoundingClientRect(), [x,y]=spot, right=x+24+width<innerWidth-12;
  p.style.left=narrow()?"":`${Math.max(12,right?x+24:x-24-width)}px`;p.style.top=narrow()?"":`${Math.max(12,Math.min(y-height/3,innerHeight-height-12))}px`;
}

/* ---------- pointing and tapping ---------- */

// lights one symbol on the wheel, from the wheel itself or from its name in a list
let lifted=null;
function lift(name){
  if(name===lifted)return;lifted=name;
  window.World?.point(name);
  if(!window.World)relift();
}
const relift=()=>{for(const g of document.querySelectorAll("svg.flat .body"))g.classList.toggle("over",g.dataset.hit==="body:"+lifted)};
function tip(text,x=0,y=0){
  const t=$("tip");t.hidden=!text;if(!text)return;
  t.textContent=text;const {width,height}=t.getBoundingClientRect();
  t.style.left=`${Math.max(8,Math.min(x+16,innerWidth-width-8))}px`;t.style.top=`${y+22+height>innerHeight?y-height-12:y+22}px`;
}
const called=hit=>hit.body?`${dial==="natal"?"Natal ":""}${hit.body}, ${fmt(onWheel()[hit.body])}`:hit.cast?`${hit.cast} cast`:hit.sign!=null?degreeSaid(hit.deg):`Hexagram ${HEX_RING[hit.ring].n}, ${names[HEX_RING[hit.ring].n-1]}`;
// what is under a point of the page when the wheel is not in its close view; undefined where the wheel cannot be reached
function underPointer(e){
  if(document.body.classList.contains("close")||!(e.target instanceof Element))return;
  const svg=e.target.closest("#flat,#stillwheel svg");if(svg)return flatNear(svg,e.clientX,e.clientY);
  if(!window.World||e.target.closest("main>*,#lens,#peek,#eye"))return;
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
const same=(a,b)=>!!a&&!!b&&a.body===b.body&&a.cast===b.cast&&a.ring===b.ring&&a.sign===b.sign;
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
    addEventListener(on,e=>{const n=named(e);if(n&&dial==="natal")lift(n)});addEventListener(off,e=>{if(named(e))lift(null)})}
  for(const id of ["mm","ms"])$(id).addEventListener("focus",()=>{handWho=id});
  for(const id of ["mm","ms"])$(id).addEventListener("input",()=>{handWho=null});
  // opening the review puts the birth chart on the wheel, ready to be touched
  $("natform").closest("details").addEventListener("toggle",e=>{if(e.target.open&&free()&&!busy&&natalChart().chart.length&&dial!=="natal"){dial="natal";shape=null;dress()}});
});
