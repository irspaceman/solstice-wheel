// "Bring your own reading": a card, hexagram or degree from elsewhere, explored on the wheel. Nothing is cast.
// The lookups are in deck.js; this file is the form and what it shows. Loaded before app.js, which starts everything.
addEventListener("DOMContentLoaded",()=>{
  const option=(v,t=v)=>`<option value="${v}">${t}</option>`, group=(name,a)=>`<optgroup label="${name}">${a.map(x=>option(x)).join("")}</optgroup>`;
  $("card").innerHTML=group("Major arcana",MAJORS)+suits.map(s=>group(s,RANKS.map(r=>`${r} of ${s}`))).join("")+`<optgroup label="Other decks">${option("other","A card that is not listed")}</optgroup>`;
  $("gua").innerHTML=names.map((n,i)=>option(i+1,`${i+1}, ${n} ${zh[i][0]}`)).join("");
  $("given").insertAdjacentHTML("beforeend",[1,2,3,4,5,6].map(l=>`<label><input type="checkbox" value="${l}">${l}${l===1?" (bottom)":l===6?" (top)":""}</label>`).join(""));
  const fit=()=>{document.querySelectorAll("[data-for]").forEach(e=>e.hidden=e.dataset.for!==$("kind").value);$("otherbox").hidden=$("card").value!=="other"};
  $("kind").onchange=$("card").onchange=fit;fit();
  $("bring").onsubmit=e=>{
    e.preventDefault();if(busy)return;
    const kind=$("kind").value, fail=t=>{$("bringerr").textContent=t}, time=$("when").value?new Date($("when").value):new Date();
    if($("when").validity.badInput||isNaN(time)||time.getFullYear()<1800||time.getFullYear()>2050)return fail("Enter a full date and time between 1800 and 2050, or leave it empty.");
    const now=sky(time), b={kind,lines:[],hexagram:null,chosen:null,words:$("words").value.trim()};
    if(kind==="tarot"){
      b.original=$("card").value==="other"?$("other").value.trim():$("card").value;
      if(!b.original)return fail("Enter the name of the card.");
      const known=DECK.find(c=>c.toLowerCase()===b.original.toLowerCase());if(known)b.original=known;
      b.place=known?placeCard(known,now):{spans:[],why:""};
    }else if(kind==="hexagram"){
      b.hexagram=+$("gua").value;b.lines=[...$("given").querySelectorAll(":checked")].map(x=>+x.value);b.place=placeHexagram(b.hexagram);
      b.original=`Hexagram ${b.hexagram}, ${names[b.hexagram-1]}`;
    }else{
      const d=parse($("spot").value);if(d==null)return fail("Enter a degree and sign, like 15 Leo 30, or a number from 0 up to 360.");
      const at=Math.floor(d*1e6+1e-3)/1e6;b.place={spans:[],point:at,why:""};b.original=`${fmt(at)}`;
    }
    fail("");
    brought=b;staged=null;dial="sky";sun=moon=null;stamp=time;id=newId();notes=[];$("note").value="";$("done").textContent="";
    shape=null;window.World?.clear();showBrought();dress();buttons();
    menu("close");goTo($("sheet"));
  };
});
// with the Descendant and IC, worked out from the angles across from them, when they are asked for
const natalChart=()=>({chart:(all=>$("opposites").checked?Object.entries(withOpposites(Object.fromEntries(all))):all)(fields.map(f=>[f.dataset.p,parse(f.value)]).filter(x=>x[1]!=null)),orb:+$("orb").value||0});
const expansion=()=>({...brought,hemisphere:hemisphere(),...chartFor(brought),natalLines:natalAspects(brought),id,castAt:localTime(stamp),question:$("q").value.trim(),sky:sky(stamp),journal:$("note").value});

function spanWheel(x,chosen){
  const p=(d,r)=>{const t=(180+d)*Math.PI/180;return [100+r*Math.cos(t),100-r*Math.sin(t)].map(n=>n.toFixed(2)).join(" ")};
  let g="";
  for(let k=0;k<12;k++)g+=`<path d="M${p(k*30,96)}L${p(k*30,76)}" stroke="currentColor"/><text class="glyph" transform="translate(${p(k*30+15,86)})">${String.fromCodePoint(0x2648+k)}\uFE0E</text>`;
  for(const s of x.spans){const a=s.from,b=s.from+s.len,big=s.len>180?1:0;g+=`<path d="M${p(a,74)}A74 74 0 ${big} 0 ${p(b,74)}L${p(b,48)}A48 48 0 ${big} 1 ${p(a,48)}Z" fill="var(--accent)"/>`}
  const dot=(d,c)=>{const [cx,cy]=p(d,61).split(" ");g+=`<path d="M100 100L${cx} ${cy}" stroke="${c}"/><circle cx="${cx}" cy="${cy}" r="6" fill="${c}" stroke="var(--panel)" stroke-width="2"/>`};
  if(x.point!=null)dot(x.point,"var(--accent)");if(chosen!=null)dot(chosen,"var(--ink)");
  const said=x.point!=null?`one degree, ${fmt(x.point)}`:x.spans.map(spanWords).join(", and ");
  return `<svg class="flat" viewBox="0 0 200 200" role="img" aria-label="Zodiac wheel with ${said} marked${chosen!=null?`, and your chosen degree at ${fmt(chosen)}`:""}"><circle cx="100" cy="100" r="96" fill="none" stroke="currentColor"/><circle cx="100" cy="100" r="76" fill="none" stroke="currentColor"/>${g}</svg>`;
}
function showBrought(){
  endLook();
  if(brought.whole)return showChart();
  const b=brought,now=sky(stamp),natal=b.kind==="natal",x=explore(b.place,now,{...chartFor(b),hexagram:b.hexagram}),h=b.hexagram?derived(HEX_FROM[b.hexagram]).now:null,q=$("q").value.trim();
  const list=(a,c="plain")=>`<ul class="${c}">${a.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`, small=t=>`<small class="change">${esc(t)}</small>`;
  const parts=[`<section class="brought"><h2>${natal?"Your birth chart":"Your reading"}</h2>${natal?natalTabs(""):""}<p class="degree">${esc(b.original)}</p>${b.kind==="tarot"?`<p><b>Planet of the card.</b> ${esc(planetOfCard(b.original))}.</p>`:""}
    ${h?`<ul class="hexes">${hexagram("As given",h,b.lines,`<small>${h.tri}</small>`+small(b.lines.length?`Changing lines, as given: ${b.lines.join(", ")}`:"No changing lines were given."))}${b.lines.length?became("Becoming",turned(h,b.lines),b.lines):""}</ul>`:""}
    ${b.words?`<p style="white-space:pre-wrap">${esc(b.words)}</p>`:""}</section>`];
  if(x.point==null&&!x.spans.length)parts.push(`<section><h2>On the wheel</h2><p>Unplaced. This card has no place on the wheel, so nothing is claimed for it. You can still write about it and save it.</p></section>`);
  else{
    let here;
    if(x.point!=null){const r=derived(x.point);here=`<p class="degree">${signs[r.s]} ${Math.floor(r.inSign)+1}° <small>wheel degree ${Math.floor(r.d)+1}</small></p>${natalRetro().has(b.natal)?`<p><small>${RETRO}</small></p>`:""}${dignityWords(b.natal,x.point)?`<p><small>${dignityWords(b.natal,x.point)}</small></p>`:""}${b.natal&&!angleNames.includes(b.natal)&&natalHouses()?(n=>`<p><small>In your ${nth(n)} house (${HOUSES[natalHouses().system][0]}): ${THEMES[n-1]}.</small></p>`)(houseOf(x.point,natalHouses().cusps)):""}${NATURES[b.natal]?`<p><small>${NATURES[b.natal]}</small></p>`:""}${tarotPart(r)}${yijingPart(x.point,`<ul class="hexes">${becomings(x.point,now,b.natal)}</ul>`)}${phrasePart(x.point)}${seasonPart(x.point)}`}
    else here=`${list(x.spans.map(spanWords))}<p>This is ${shareWords(x.share)}, not one exact degree.${x.share>.2?" With so much of the wheel, expect many matches and read them lightly.":""}</p>
      ${box("Tarot","the cards here, with their planets",`<p><b>Sign cards:</b> ${x.majors.map(withPlanet).join(", ")}</p><p><b>Decan cards:</b> ${x.cards.map(withPlanet).join(", ")}</p>`)}${box("Season","",`<p>${seasonsIn(x.spans,hemisphere()).join(", ")}</p>`)}
      <details class="box"${x.hexagrams.length<9?" open":""}><summary>Yijing <small>${x.hexagrams.length} ${x.hexagrams.length>1?"hexagrams":"hexagram"} here</small></summary>${list(x.hexagrams.map(k=>`${k.n}, ${names[k.n-1]} ${zh[k.n-1][0]}${k.whole?"":" (partly)"}`))}</details>`;
    parts.push(`<section><h2>On the wheel</h2>${b.place.why?`<p>${b.place.why}</p>`:""}${natal&&!window.World?flatWheel(null,null,natalMap()):spanWheel(x,b.chosen)}${here}</section>`);
    const at=[];
    if(b.hexagram||x.point!=null)at.push(`<h2>Lines touched by the sky</h2><p>${x.touched.length?(natal?"From the planets in the sky now, not from your chart.":"From the planets at the time of the reading. These are not part of what you were given."):"No planet touched a line here at the time of the reading."}</p>${x.touched.length?list(touchWords(x.touched)):""}`);
    if(x.point==null)at.push(`<h2>Planets here</h2>${x.planets.length?list(x.planets.map(planetWords)):"<p>None at the time of the reading.</p>"}${x.aspects.length?`<details><summary>Aspects that are exact here (${x.aspects.length})</summary>${list(x.aspects.map(aspectWords))}</details>`:""}`);
    if(b.natal)at.push(aspectsPart("Natal@"+b.natal,b.place.point,without(natalMap(),b.natal),`Aspects within your chart`,true));
    if(!b.natal&&chartFor(b).chart.length)at.push(`<h2>Natal contacts</h2>${x.natal.length?list(x.natal):"<p>None of your natal placements are here.</p>"}`);
    parts.push(...at.map(t=>`<section>${t}</section>`));
    if(x.spans.length){
      const total=x.spans.reduce((t,s)=>t+s.len,0), step=total>20?.5:.125;
      parts.push(`<section><h2>Look closer</h2><p>Choose one degree inside to open it as a full reading, with the sky at that time.</p>
        <label>Degree<input id="inch" type="range" min="0" max="${total-step}" step="${step}" value="${b.slide??Math.floor(total/2/step)*step}"></label><p id="inchat"></p><button id="closer" type="button" class="quiet">Open this degree</button></section>`);
      if(b.chosen!=null)parts.push(`<div id="chosen" tabindex="-1">${block("Chosen",reading(b.chosen,now))}<p>You picked this degree from inside the span. It was neither cast nor given.</p></div>`);
    }
  }
  $("asked").textContent=q;$("asked").hidden=!q;$("out").innerHTML=parts.join("");
  const slide=$("inch");
  if(slide){
    const tell=()=>{const d=along(b.place.spans,+slide.value),t=`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}°, hexagram ${derived(d).now.n}, ${names[derived(d).now.n-1]}`;$("inchat").textContent=t;slide.setAttribute("aria-valuetext",t)};
    slide.oninput=tell;tell();
    $("closer").onclick=()=>{b.slide=+slide.value;b.chosen=along(b.place.spans,b.slide);showBrought();$("chosen").focus({preventScroll:true});$("chosen").scrollIntoView({block:"nearest"})};
  }
  if(natal)$("out").insertAdjacentHTML("beforeend",`<section><p><small>If you save this, the note will include this part of your birth chart.</small></p></section>`);
  $("status").textContent=`Exploring ${b.original}.`;$("sheet").hidden=false;document.body.classList.add("read");refreshFile();
}
