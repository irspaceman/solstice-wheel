// "Review your birth chart": the whole chart in tabs, one placement or one sign, read on the wheel as any other degree would be.
// Nothing is cast, and nothing leaves the device. Loaded before app.js, which starts everything.
const natalMap=()=>Object.fromEntries(natalChart().chart);
// the placements marked as retrograde with the birth chart
const natalRetro=()=>new Set(fields.filter(f=>turners.includes(f.dataset.p)&&parse(f.value)!=null&&saysRetro(f.value)).map(f=>f.dataset.p));
// natal points to check against a reading; a placement is never in contact with itself
const chartFor=b=>{const {chart,orb}=natalChart();return {chart:chart.filter(([n])=>!itself(n,b.natal)),orb}};
const natalAspects=b=>b.natal?aspectLines(b.place.point,without(natalMap(),b.natal),chartOrb()).map(t=>`In your chart: ${t}`):[];

// the pages of the review, in the order of their tabs
const PAGES=[["all","Placements"],["hexagrams","Hexagrams"],["patterns","Patterns"],["houses","Houses"],["path","Nodal Path"],["sky","Sky now"],["transits","Transits"]];
const natalTabs=on=>`<div class="tabs" role="group" aria-label="Parts of your birth chart">${PAGES.map(([k,t])=>`<button type="button" class="quiet" data-natal="${k}" aria-pressed="${k===on}">${t}</button>`).join("")}</div><div class="pins" role="group" aria-label="Pinned to the wheel" hidden></div>`;

// keeps the choices in step with what has been entered
function fitNatal(){
  const have=natalChart().chart, rx=natalRetro(), was=$("nat").value, option=(v,t)=>`<option value="${v}">${t}</option>`;
  $("nat").innerHTML=`<optgroup label="Your whole chart">${PAGES.map(p=>option(...p)).join("")}</optgroup>`+(have.length?`<optgroup label="One placement">${have.map(([n,d])=>option("point:"+n,`${n}, ${fmt(d)}${rx.has(n)?" Rx":""}`)).join("")}</optgroup>`:"")+`<optgroup label="One sign">${signs.map((s,i)=>option("sign:"+i,s)).join("")}</optgroup>`;
  $("nat").value=was;if(!$("nat").value)$("nat").value="all";
  $("natempty").hidden=!!have.length;$("natgo").disabled=!have.length;
}
addEventListener("DOMContentLoaded",()=>{$("natform").onsubmit=e=>{e.preventDefault();if(!busy&&mayLeave())reviewNatal($("nat").value)}});

// the houses of the chart by the system chosen, and the degree that stands at the left of the wheel
const houseSystem=()=>Object.hasOwn(HOUSES,recall("wheelHouses")||"")?recall("wheelHouses"):"placidus";
const natalHouses=()=>housesOf(natalMap(),houseSystem(),natalLat);
const leftmost=()=>dial==="natal"?natalMap().Ascendant??null:null;
// going to another page of the chart lets go of what was written on this one
const mayLeave=()=>brought?.kind!=="natal"||!$("note").value.trim()||confirm("Leave this page? Anything you wrote here and have not saved will be lost.");
// pick: one of PAGES, "point:Venus" or "sign:4". again: the chart was edited while it was open, so keep the time and the journal
function reviewNatal(pick,again=false){
  const map=natalMap(), [kind,v]=pick.split(":"), b={kind:"natal",pick,lines:[],hexagram:null,chosen:null,words:"",place:{spans:[],why:""}};
  if(kind==="point"&&map[v]!=null){
    Object.assign(b,{natal:v,original:`Natal ${v} at ${fmt(map[v])}`,place:{spans:[],point:Math.round(map[v]*1e6)/1e6%360,why:`Your ${v} is here in your birth chart.`}});
  }else if(kind==="sign")Object.assign(b,{sign:+v,original:`${signs[v]} in your birth chart`,place:{spans:[span(v*30,30)],why:`${signs[v]} is the sign of ${majors[v]}.`}});
  else Object.assign(b,{whole:true,page:PAGES.some(p=>p[0]===kind)?kind:"all",original:"Your birth chart"});
  brought=b;shape=null;dial="natal";
  if(!again){staged=null;sun=moon=null;stamp=new Date();id=newId();notes=[];$("note").value="";$("done").textContent="";window.World?.clear()}
  showBrought();dress();buttons();
  if(!again){menu("close");goTo($("sheet"))}
}
// A degree's hexagram and what it turns into: by the birth chart, which never changes, and by the sky, which does.
// The moving lines are marked on the hexagram that changes, not on the results: a dot at the left for the chart, a diamond at the right for the sky.
function becomings(d,now,own){
  const here=derived(d).now, sky=reading(d,now), born=own?reading(d,without(natalMap(),own)):null, when=own?"the sky now":"the sky at the time";
  const by=[...born?[["born","your birth chart",born]]:[],["passing",when,sky]], moves=(r,l)=>r.lines.includes(l), both=born?born.lines.filter(l=>moves(sky,l)):[];
  let bars="";
  for(let l=6;l>=1;l--)bars+=`<i class="${lineOf(here,l)}${by.map(([c,,r])=>moves(r,l)?" "+c:"").join("")}"></i>`;
  const why=[1,2,3,4,5,6].flatMap(l=>by.filter(([,,r])=>moves(r,l)).map(([c,name,r])=>`<small class="change ${c}">Line ${l}, by ${name}: ${changes(r)[r.lines.indexOf(l)].replace(/^Line \d moves: /,"")}</small>`)).join("");
  const shared=both.length?`<small>${both.length>1?`Lines ${join(both)} are`:`Line ${both[0]} is`} moved by both, so ${both.length>1?"they change":"it changes"} in each result below.</small>`:"";
  const [zhName,text]=zh[here.n-1];
  const result=([c,name,r])=>r.next?became(`Becoming, by ${name}${c==="born"?" (this stays the same)":""}`,r.next,r.lines)
    :`<li class="calm"><p>${name[0].toUpperCase()+name.slice(1)} moves no line here.</p></li>`;
  return `<li><div class="hexagram two" aria-hidden="true">${bars}</div><div><small>Hexagram here</small><b>${here.n}, ${names[here.n-1]} <span lang="zh-Hant">${zhName}</span></b><p lang="zh-Hant">${text}</p><small>${here.tri}</small>${why}${shared}</div></li>${by.map(result).join("")}`;
}
// The Nodal Path: the two nodes of the birth chart, read from the chart alone. The sky now has no part in it.
const PATH=[["South Node","Where you’re coming from"],["North Node","Where you’re going"]];
const noNodes="<p>Your nodes are not entered yet. Open “Enter your placements” from the cube and either enter your birth date and time and choose “Fill planets”, or type one node’s position. The other is filled in for you.</p>";
function pathPage(map){
  if(map["South Node"]==null||map["North Node"]==null)return `<section><h2>Nodal Path</h2>${noNodes}</section>`;
  return `<section><h2>Nodal Path</h2><p>Your lunar nodes as they stood at your birth. Only your birth chart moves their lines here, so this reading stays the same.</p><p><small>The nodes are always exactly opposite. Both rest on line ${seat(map["South Node"]).line}, and each one’s hexagram is the other’s shadow.</small></p></section>${PATH.map(([n,title])=>{
    const d=map[n], rest=without(map,n), r=reading(d,rest), count=aspectList(d,rest,chartOrb()).length+chartPatterns(map,patternOrb()).filter(f=>f.who.includes(n)).length;
    return `<section class="path"><h2>${title}</h2><p class="with">${icon(n)}<span>${n} at ${fmt(d)}</span></p>${degreeHead(r)}${tarotPart(r)}${yijingPart(d,hexesOf(r))}${phrasePart(d)}${seasonPart(d)}${fold("natalaspects","Aspects within your chart",count?`${count} found`:"none this close",aspectsPart("Natal@"+n,d,rest,"",true))}</section>`;
  }).join("")}`;
}
/* patterns and stelliums in the birth chart, with an orb the person can choose for every placement alike */
const patternOrb=()=>{const n=parseFloat(recall("wheelPatternOrb"));return n>0&&n<=10?n:null}, chartOrb=()=>patternOrb()??LINE_ORB;
// x: the pattern, stellium or transit itself, which names its pin
const shapeName=x=>x.aspect?`${x.body} ${x.aspect} ${x.natal}`:x.body?`${x.name} with ${x.body}`:x.name||`Stellium in ${signs[Math.floor(x.from/30)]}`;
const shapeButton=(who,i,x)=>`<span class="shapes"><button type="button" class="quiet little" data-shape="${who}:${i}" aria-pressed="false">Show on the wheel</button> <button type="button" class="quiet little" data-pin="${who}:${i}" data-key="${who}${shapeName(x)} ${x.who||""}" data-label="${shapeName(x)}" aria-pressed="false">Pin</button></span>`;
const shapeLine=(f,i)=>`<p class="shape"><b>${f.name}</b> ${f.text} ${shapeButton("Chart@",i,f)}</p>`;
const groupWords=g=>`${join(g.who.map(theName))}, within ${g.wide.toFixed(1)}°.`, stelliumWords=g=>`Stellium of ${groupWords(g)}`;
const placeLink=n=>`<button type="button" class="link" data-natal="point:${n}">${n}</button>`;
// which placements rest on each line of a hexagram
const restLines=on=>[1,2,3,4,5,6].filter(l=>on.some(x=>x.line===l)).map(l=>`<small class="resting">Line ${l}: ${join(on.filter(x=>x.line===l).map(x=>placeLink(x.name)))}</small>`).join("");
const heldBy=(label,{h,on})=>hexagram(label,h,[],`<small>${h.tri}</small>${restLines(on)}`,on.map(x=>x.line));
function stelliumPart(g,i){
  const two=g.hexagrams.length>1;
  return box("Stellium",`${fmt(g.from)} to ${fmt(g.to)}`,`<p class="shape">${groupWords(g).replace(/^t/,"T")} ${shapeButton("Stellium@",i,g)}</p><p>${two?"It spans two hexagrams.":"It rests in one hexagram."} A small arrow marks each line its placements rest on.</p>
    <ul class="hexes">${g.hexagrams.map((e,k)=>heldBy(two?["First hexagram","Second hexagram"][k]:"Hexagram",e)).join("")}</ul>`);
}
// the patterns one placement belongs to, and any stellium it is in
function natalShapes(own){
  const map=natalMap();
  return chartPatterns(map,patternOrb()).map((f,i)=>f.who.includes(own)?shapeLine(f,i):"").join("")+stelliums(map).map((g,i)=>g.who.includes(own)?`<p class="shape"><b>Stellium</b> of ${groupWords(g)} ${shapeButton("Stellium@",i,g)}</p>`:"").join("");
}
function patternSection(map){
  const orb=patternOrb(), found=chartPatterns(map,orb).map(shapeLine), close=stelliums(map), MOST=10;
  return `<section id="patterns"><h2>Patterns</h2>
    <label>Aspect orb in degrees<input id="patorb" type="number" min="0.5" max="10" step="0.5" value="${orb??""}" placeholder="${LINE_ORB}"><small>${orb===null?`Empty: ${LINE_ORB}° for every placement, with 3° for yods and 2° for quintile and semi-square patterns.`:`Every aspect is within ${orb}°, for every placement alike.${orb>3?" Quintile and semi-square patterns stop at 3°.":""}`} Up to 10°. Lines still move only within the narrower distances used in casts.</small></label>
    ${found.slice(0,MOST).join("")||"<p>No pattern at this orb.</p>"}${found.length>MOST?fold("morepatterns",`${found.length-MOST} more`,"",found.slice(MOST).join("")):""}
    <h3>Stelliums</h3><p><small>Three or more placements within ${STELLIUM}°, whatever the orb above.</small></p>${close.map(stelliumPart).join("")||"<p>None in your chart.</p>"}</section>`;
}
function hexagramPage(map){
  const {rest,next,still}=chartHexagrams(map), shared=rest.filter(e=>e.on.length>1), alone=rest.filter(e=>e.on.length===1), n=Object.keys(map).length, few=(k,one,many)=>`${k} ${k===1?one:many}`;
  return `<section><h2>Hexagrams</h2><p>Your ${few(n,"placement rests","placements rest")} in ${few(rest.length,"hexagram","hexagrams")}. A small arrow marks each line they rest on.</p>
    ${shared.length?`<h3>Shared by several placements</h3><ul class="hexes">${shared.map(e=>heldBy(`${e.on.length} placements`,e)).join("")}</ul>`:""}
    ${!shared.length?`<ul class="hexes">${alone.map(e=>heldBy("",e)).join("")}</ul>`:alone.length?fold("alonehex","Held by one placement",few(alone.length,"hexagram","hexagrams"),`<ul class="hexes">${alone.map(e=>heldBy("",e)).join("")}</ul>`):""}</section>
    <section><h2>What they become</h2><p>Where the rest of your chart moves a placement’s lines, its hexagram becomes another. This stays the same for life.</p>${next.length?`<ul class="hexes">${next.map(({h,on})=>hexagram(on.length>1?`${on.length} placements become`:"",h,[],`${on.map(x=>`<small>${placeLink(x.name)}, from ${x.from}, ${names[x.from-1]}, as ${x.lines.length>1?"lines":"line"} ${join(x.lines)} ${x.lines.length>1?"move":"moves"}</small>`).join("")}${rest.some(e=>e.h.n===h.n)?"<small>Also held in your chart</small>":""}`)).join("")}</ul>`:""}${still.length?`<p>Still: ${join(still.map(placeLink))}.</p>`:""}</section>`;
}
function housePage(map){
  const h=natalHouses(), on=houseSystem(), choose=`<p><b>${HOUSES[h?h.system:on][0]}.</b> ${HOUSES[h?h.system:on][1]} <small>You can choose another system in “Enter your placements”, from the cube.</small></p>`;
  const open="Open “Enter your placements” from the cube", need=map.Ascendant==null?`Houses are counted from the Ascendant, which is not entered yet. ${open} and add your birth date, time and birthplace, or type the Ascendant and Midheaven if you know them.`:`${HOUSES[on][0]} houses also need the Midheaven. ${open} to add it, or to choose Whole sign or Equal.`;
  if(!h)return `<section id="houses"><h2>Houses</h2>${choose}<p>${need}</p></section>`;
  const stood=h.system===h.asked?"":`<p>${HOUSES[h.asked][0]} houses cannot be worked out for this chart${h.lat===null?", as its Ascendant and Midheaven alone do not tell how far north it was drawn for. Entering the birthplace may help":": so near a pole, some degrees never rise"}. These are ${HOUSES[h.system][0]} houses instead.</p>`;
  const corner={0:", the Ascendant",3:", the lowest point",6:", the Descendant",9:", the Midheaven"}, rx=natalRetro(), who=Object.keys(map).filter(n=>n!=="Ascendant"&&n!=="Midheaven");
  return `<section id="houses"><h2>Houses</h2>${choose}${stood}<p>On the wheel, the Ascendant stands at the left. Lines mark where each house begins, and the numbers near the middle name them.</p>
    ${h.cusps.map((c,i)=>{const here=who.filter(n=>houseOf(map[n],h.cusps)===i+1).sort((a,b)=>mod(map[a]-c)-mod(map[b]-c));return `<div class="house"><h3>${nth(i+1)} house${["whole","equal"].includes(h.system)?"":corner[i]||""}</h3><p><small>From ${fmt(c)}. ${THEMES[i][0].toUpperCase()+THEMES[i].slice(1)}.</small></p>${here.length?`<ul class="plain">${here.map(n=>`<li class="with">${icon(n)}<span>${placeLink(n)} at ${fmt(map[n])}${rxTag(rx.has(n))}</span></li>`).join("")}</ul>`:""}</div>`}).join("")}
    <p><small>An empty house is not a gap in your life. Look to the sign it begins in, and the planet that rules that sign.</small></p></section>`;
}
// The transits are worked out once for each moment and chart, as the note is written again with every key pressed
let summed=null;
function transitSums(){
  const map=natalMap(), key=+stamp+JSON.stringify(map);
  if(summed?.key!==key)summed={key,at:+stamp,list:transitsOf(map,stamp),shapes:transitPatterns(map,stamp)};
  return summed;
}
const transitNote=()=>({id,castAt:localTime(stamp),...transitSums(),chart:natalMap(),houses:natalHouses(),journal:$("note").value});
// one transit or pattern, folded until it is opened. It is known by what it is, so it stays open when the page is drawn again
function transitFold(x,who,i,at){
  const title=x.aspect?`${icon(x.body)} ${capital(theBody(x.body))} ${x.aspect} your ${x.natal}`:x.body?`${icon(x.body)} ${x.name} with ${theBody(x.body)}`:x.name;
  const now=sky(stamp), body=x.aspect?`<p>${capital(theBody(x.body))} is at ${fmt(now[x.body])}${rxTag(retrogrades(stamp).has(x.body))}, and your ${placeLink(x.natal)} at ${fmt(natalMap()[x.natal])}.</p>`:`<p>${capital(x.text)}</p>`;
  return `<div class="transit" data-who="${x.body||""}">${fold(`${who}${shapeName(x)} ${x.who||""}`,title,transitLeft(x,at),`${body}<p><small>${transitWhen(x,at)}</small></p>${shapeButton(who,i,x)}`)}</div>`;
}
function transitPage(){
  const {at,list,shapes}=transitSums(), houses=natalHouses(), now=sky(stamp), room=x=>houses?houseOf(now[x.body],houses.cusps):0;
  const all=[...list.map((x,i)=>({x,who:"Transit@",i})),...shapes.chart.map((x,i)=>({x,who:"TransitChart@",i}))], put=a=>a.map(({x,who,i})=>transitFold(x,who,i,at)).join("");
  const part=(title,note,long)=>{const here=all.filter(({x})=>isLong(x)===long), above=shapes.sky.map((x,i)=>({x,who:"TransitSky@",i})).filter(({x})=>isLong(x)===long);
    return `<section><h2>${title}</h2><p><small>${note}</small></p>${here.length?[...new Set(here.map(({x})=>room(x)))].sort((a,b)=>a-b).map(n=>`${n?`<h3>${nth(n)} house <small>${THEMES[n-1]}</small></h3>`:""}${put(here.filter(({x})=>room(x)===n))}`).join(""):"<p>None now.</p>"}
      ${above.length?`<h3>In the sky itself <small>patterns the planets make among themselves</small></h3>${put(above)}`:""}</section>`};
  return `<section class="transits"><h2>Transit summary</h2><p>What the sky touches in your chart now, and for how long.${houses?" Each is under the house the planet is passing through, and only houses with something in them are listed.":""} Open one for its dates, to see it on the wheel, or to pin it there while you look at others.</p></section>
    <div class="transits">${part("Short-term","Under a month from beginning to end.",false)}${part("Long-term","A month or more. A planet that turns back can leave and return, and all its passes are counted as one.",true)}</div>
    <section><p><small>Transits are within ${TRANSIT_ORB}°, and patterns within ${TRANSIT_SHAPE_ORB}°. Dates are approximate: a few hours either way for quick planets, and up to a week or two for the slowest. If you save this, the note will include these parts of your birth chart.</small></p></section>`;
}
const GROUPS=[["Planets",planets],["Angles",["Ascendant","Midheaven"]],["Chiron, asteroids and Lilith",["Chiron",...goddesses,"Lilith"]],["Lunar nodes",["South Node","North Node"]]];
function placementPage(map){
  const rx=natalRetro(), rooms=natalHouses(), row=n=>{const d=map[n], r=reading(d,without(map,n));return `<li class="with">${icon(n)}<span>${placeLink(n)} at ${fmt(d)}${rxTag(rx.has(n))}${rooms&&n!=="Ascendant"&&n!=="Midheaven"?`, ${nth(houseOf(d,rooms.cusps))} house`:""}${dignityShort(n,d)?`, ${dignityShort(n,d)}`:""}: ${withPlanet(r.card)}, hexagram ${r.now.n}, ${names[r.now.n-1]}${r.next?`, becoming ${r.next.n}, ${names[r.next.n-1]}`:""}${phraseAt(d)?`. “${esc(phraseAt(d))}”`:""}</span></li>`};
  return `<section><h2>Placements</h2><p>Choose one to read its degree in full. “Becoming” is where the rest of your chart moves its lines.</p>${GROUPS.map(([t,who])=>[t,who.filter(n=>map[n]!=null)]).filter(g=>g[1].length).map(([t,who])=>`<h3>${t}</h3><ul class="plain">${who.map(row).join("")}</ul>`).join("")}</section>`;
}
function skyPage(map){
  const now=sky(stamp), rx=retrogrades(stamp);
  // each contact with one node is also one with the other, so only the north node is listed
  const near=Object.entries(map).flatMap(([n,d])=>contacts(d,now).filter(c=>c.off<=1&&c.body!=="South Node"&&n!=="South Node").map(c=>({...c,n}))).sort((a,b)=>a.off-b.off);
  return `<section><h2>The sky’s contacts with your chart now</h2>${near.length?`<p>Within 1°, closest first.</p><ul class="plain">${near.map(c=>`<li class="with">${icon(c.body)}<span>${theBody(c.body).replace(/^t/,"T")} at ${fmt(now[c.body])}${rxTag(rx.has(c.body))}, ${c.aspect} your natal ${placeLink(c.n)} (${c.off.toFixed(1)}° off)</span></li>`).join("")}</ul>`:"<p>None within 1°.</p>"}</section>`;
}
function showChart(){
  const map=natalMap(), page=brought.page, any=Object.keys(map).length;
  $("out").innerHTML=`<section class="brought"><h2>Your birth chart</h2>${any?natalTabs(page):"<p>No placements are entered.</p>"}${window.World?"":flatWheel(null,null,map)}</section>${any?{all:placementPage,hexagrams:hexagramPage,patterns:patternSection,path:pathPage,sky:skyPage,houses:housePage,transits:transitPage}[page](map):""}`;
  $("journalbox").hidden=page!=="transits"||!any;$("asked").hidden=true;$("status").textContent=`Your birth chart: ${PAGES.find(p=>p[0]===page)[1]}.`;$("sheet").hidden=false;document.body.classList.add("read");if(page==="transits"&&any)refreshFile();
}
