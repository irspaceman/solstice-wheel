// "Review your birth chart": the whole chart in tabs, one placement or one sign, read on the wheel as any other degree would be.
// Nothing is cast, and nothing leaves the device. Loaded before app.js, which starts everything.
const natalMap=()=>Object.fromEntries(natalChart().chart);
// the placements marked as retrograde with the birth chart
const natalRetro=()=>new Set(fields.filter(f=>turners.includes(f.dataset.p)&&parse(f.value)!=null&&saysRetro(f.value)).map(f=>f.dataset.p));
// natal points to check against a reading; a placement is never in contact with itself
const chartFor=b=>{const {chart,orb}=natalChart();return {chart:chart.filter(([n])=>!itself(n,b.natal)),orb,lots:(lotsOf(natalMap())?.lots||[]).filter(l=>l.d!=null)}};
const natalAspects=b=>b.natal?aspectLines(b.place.point,without(natalMap(),b.natal),chartOrb()).map(t=>`In your chart: ${t}`):[];

// the pages of the review, and the three groups they stand in
const PAGES=[["all","Placements"],["houses","Houses"],["path","Nodal Path"],["rulers","Dispositors"],["hexagrams","Hexagrams"],["yinyang","Yin and yang"],["patterns","Patterns"],["lots","Lots"],["sky","Contacts"],["transits","Transits"]];
const PARTS=[["Your chart",["all","houses","path","rulers"]],["How it moves",["hexagrams","yinyang","patterns","lots"]],["The sky now",["sky","transits"]]];
// the groups in one row, and under them the pages of the group that is open. A single placement or sign is in none of them
function natalTabs(on){
  const open=PARTS.find(p=>p[1].includes(on)), tab=(k,t,here)=>`<button type="button" class="quiet" data-natal="${k}" aria-pressed="${here}">${t}</button>`;
  return `<div class="tabs parts" role="group" aria-label="Parts of your birth chart">${PARTS.map(p=>tab(p[1][0],p[0],p===open)).join("")}</div>${open?`<div class="tabs pages" role="group" aria-label="${open[0]}">${open[1].map(k=>tab(k,PAGES.find(p=>p[0]===k)[1],k===on)).join("")}</div>`:""}<div class="pins" role="group" aria-label="Pinned to the wheel" hidden></div>`;
}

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
    Object.assign(b,{natal:v,original:`Natal ${v} at ${fmt(map[v])}`,place:{spans:[],point:Math.round(map[v]*1e8)/1e8%360,why:`Your ${v} is here in your birth chart.`}});
  }else if(kind==="sign")Object.assign(b,{sign:+v,original:`${signs[v]} in your birth chart`,place:{spans:[span(v*30,30)],why:`${signs[v]} is the sign of ${majors[v]}.`}});
  else Object.assign(b,{whole:true,page:PAGES.some(p=>p[0]===kind)?kind:"all",original:"Your birth chart"});
  brought=b;shape=null;dial="natal";
  if(!again){staged=null;sun=moon=null;stamp=new Date();id=newId();notes=[];$("note").value="";$("done").textContent="";window.World?.clear()}
  showBrought();dress();buttons();
  if(!again){menu("close");goTo($("sheet"))}
}
// A degree's hexagram and what it turns into: by the birth chart, which never changes, and by the sky, which does.
// The moving lines are marked on the hexagram that changes, not on the results: a dot at the left for the chart, a diamond at the right for the sky.
// orb: how close the sky must be to move a line, where that can be chosen
function becomings(d,now,own,orb=null){
  const here=derived(d).now, sky=reading(d,now,orb), born=own?reading(d,without(natalMap(),own)):null, when=own?"the sky now":"the sky at the time";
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
  const corner={0:", the Ascendant",3:", the lowest point (IC)",6:", the Descendant",9:", the Midheaven"}, rx=natalRetro(), who=Object.keys(map).filter(n=>!angleNames.includes(n));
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
const GROUPS=[["Planets",planets],["Angles",angleNames],["Chiron, asteroids and Lilith",["Chiron",...goddesses,"Lilith"]],["Lunar nodes",["South Node","North Node"]]];
function placementPage(map){
  const rx=natalRetro(), rooms=natalHouses(), row=n=>{const d=map[n], r=reading(d,without(map,n));return `<li class="with">${icon(n)}<span>${placeLink(n)} at ${fmt(d)}${rxTag(rx.has(n))}${rooms&&!angleNames.includes(n)?`, ${nth(houseOf(d,rooms.cusps))} house`:""}${dignityShort(n,d)?`, ${dignityShort(n,d)}`:""}: ${withPlanet(r.card)}, hexagram ${r.now.n}, ${names[r.now.n-1]}${r.next?`, becoming ${r.next.n}, ${names[r.next.n-1]}`:""}${phraseAt(d)?`. “${esc(phraseAt(d))}”`:""}</span></li>`};
  return `<section><h2>Placements</h2><p>Choose one to read its degree in full. “Becoming” is where the rest of your chart moves its lines.</p>${GROUPS.map(([t,who])=>[t,who.filter(n=>map[n]!=null)]).filter(g=>g[1].length).map(([t,who])=>`<h3>${t}</h3><ul class="plain">${who.map(row).join("")}</ul>`).join("")}</section>`;
}
/* Yin and yang: what each placement does in the chart, read as a modality beside those of the signs it is tied to */
const signMode=(s,note="")=>`<span class="mode">${modeOf(s)}</span><small>${note}${signs[s]}</small>`;
function modeTable(list,rx,map){
  const cell=(mode,html)=>x=>`<div${mode===x.mode?' class="same"':""}>${html}</div>`;
  const row=x=>{const own=x.ruler===x.name, dignity=dignities(x.name,map[x.name]).join(", ");
    return `<tr><th scope="row"><span class="with">${icon(x.name)}<span><button type="button" class="link" data-open="yinyang ${x.name}" aria-label="${x.name}: its aspects and hexagram">${x.name}</button>${rxTag(rx.has(x.name))}</span></span></th>
      <td>${x.rules.length?x.rules.map(s=>cell(modeOf(s),signMode(s))(x)).join(""):"<small>No sign</small>"}</td>
      <td>${cell(modeOf(x.sign),signMode(x.sign)+(dignity?`<small>${dignity}</small>`:""))(x)}</td>
      <td>${x.rulerSign==null?`<small>${x.ruler}, not entered</small>`:cell(modeOf(x.rulerSign),signMode(x.rulerSign,own?"Itself, ":`${x.ruler}, `))(x)}</td>
      <td class="state ${x.state}"><span class="mode">${x.mode}</span><small>${STATES[x.state][0]}</small></td></tr>`};
  return `<div class="scroll" tabindex="0" role="region" aria-label="Modalities compared"><table class="modes"><thead><tr><th scope="col">Placement</th><th scope="col">Sign it rules</th><th scope="col">Sign it is in</th><th scope="col">Where that sign’s ruler is</th><th scope="col">In your chart</th></tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>`;
}
// one placement: the aspects that make its state on one side, its hexagram and what that becomes on the other
function modeFold(x,rx){
  const [state,mode]=STATES[x.state], who=capital(theName(x.name)), on=x.links.filter(l=>l.turns), off=x.links.filter(l=>!l.turns), {now,next,lines}=x.r;
  const sum=x.state==="none"?`${who} turns no other placement’s lines, so it is unchanging: fixed.`:`${x.yin} to yin and ${x.yang} to yang, so ${theName(x.name)} is ${state.toLowerCase()} here: ${mode.toLowerCase()}.`;
  const ruler=x.ruler===x.name?`It rules ${signs[x.sign]}, the sign it is in.`:`${signs[x.sign]} is ruled by ${theName(x.ruler)}${x.rulerSign==null?", which is not entered":`, in ${signs[x.rulerSign]}`}.`;
  const lineWords=l=>{const by=x.received.filter(m=>m.line===l);return `<small class="change">Line ${l} turns to <b class="to${by[0].turns}">${by[0].turns}</b>, by ${join(by.map(m=>`${theName(m.body)} (${m.aspect})`))}</small>`};
  return fold(`yinyang ${x.name}`,`${icon(x.name)} ${x.name}`,`${rx.has(x.name)?"Rx, ":""}${state.toLowerCase()}, ${mode.toLowerCase()}. Hexagram ${now.n}${next?` to ${next.n}`:", still"}`,`<p>${ruler}${rx.has(x.name)?` <small>${RETRO}</small>`:""}</p>
    <div class="modal"><div><h4>What makes its state</h4>${on.length?`<p><small>It rests on a line ${x.line}, so it turns line ${x.line} in each of these:</small></p><ul class="plain">${on.map(l=>`<li class="with">${icon(l.to)}<span>${capital(l.aspect)} ${theName(l.to)}, ${l.off.toFixed(1)}° off: <b class="to${l.turns}">to ${l.turns}</b></span></li>`).join("")}</ul>`:""}<p>${sum}</p>
      ${off.length?`<p><small>Also in aspect, but not closely enough to turn a line: ${join(off.map(l=>`${theName(l.to)} (${l.aspect}, ${l.off.toFixed(1)}°)`))}.</small></p>`:""}</div>
    <div><h4>Its hexagram</h4><div class="turning">${figure(now,lines,[x.line])}${next?`<span aria-hidden="true">→</span>${figure(next)}`:""}</div><p>${now.n}, ${names[now.n-1]}${next?`, becomes ${next.n}, ${names[next.n-1]}.`:". It is still: no line moves."}</p>${lines.map(lineWords).join("")}</div></div>
    <p><button type="button" class="link" data-natal="point:${x.name}">Read ${theName(x.name)} in full</button></p>`);
}
function yinYangPage(map){
  const all=yinYang(map,chartOrb()), rx=natalRetro(), sum=givenIn(gives(map)), main=all.filter(x=>planets.includes(x.name)||x.rules.length), rest=all.filter(x=>!main.includes(x));
  const count=n=>`${n} ${n===1?"line":"lines"}`, whole=sum.yin===sum.yang?sum.yin?"your chart is balanced as a whole":"your chart is unchanging as a whole":`your chart leans to ${sum.yin>sum.yang?"yin":"yang"} as a whole`;
  const kinds=[["yin","Mutable","yin: turns more lines to yin"],["yang","Cardinal","yang: turns more lines to yang"],["even","Fixed","balanced: turns as many to each"],["none","Fixed","unchanging: turns none"]];
  return `<section class="yinyang"><h2>Yin and yang</h2><p>Your placements turn ${count(sum.yin)} to yin and ${count(sum.yang)} to yang, so ${whole}.</p>
    <dl class="kinds">${kinds.map(([k,mode,text])=>{const here=all.filter(x=>x.state===k);return `<div><dt><b class="to${k}">${mode}</b> <small>${text}</small></dt><dd>${here.length?here.map(x=>x.name).join(", "):"None"}</dd></div>`}).join("")}</dl>
    <p><button type="button" class="quiet little leaning" aria-pressed="${leaning}">Colour the wheel this way</button></p></section>
    <section class="yinyang"><h2>Modalities compared</h2><p>The first three columns come from the signs, by ${rulership} rulers. The last is what the placement does in your chart. An outline marks a sign with that same modality.</p>
    ${main.length?modeTable(main,rx,map):""}${rest.length?fold("yinyangrest","Other placements",`${rest.length}`,modeTable(rest,rx,map)):""}</section>
    <section class="yinyang"><h2>Aspects and hexagrams</h2><p>Open one to see which aspects make it yin or yang, and what its own hexagram becomes.</p>${all.map(x=>modeFold(x,rx)).join("")}
    <p><small>Reading yin as mutable, yang as cardinal and the rest as fixed belongs to this wheel, and is not a traditional method. Nor is it the traditional nature of each planet, which its own page names. It does not change which lines move.</small></p></section>`;
}
/* Dispositors: which planet each placement answers to, drawn as trees */
let everyone=false;                                     // whether the asteroids, nodes and angles are in the trees too
const signOf=d=>signs[Math.floor(d/30)];
// One tree, from where it ends at the left to the placements that lead there. Arrows point to the ruler.
function treeDrawing(t,to,map,states,rx){
  const STEP=80, ROW=62, R=15, left=t.heads.length>1?48:36, spots={}, lines=[];let rows=0, deep=0;
  const under=n=>t.members.filter(m=>to[m]===n&&!t.heads.includes(m)), size=n=>1+under(n).reduce((s,m)=>s+size(m),0);
  const put=(n,depth)=>{
    const kids=under(n).sort((a,b)=>size(b)-size(a));deep=Math.max(deep,depth);kids.forEach(k=>put(k,depth+1));
    const ys=kids.map(k=>spots[k][1]), x=left+depth*STEP, y=kids.length?(ys[0]+ys.at(-1))/2:24+rows++*ROW;spots[n]=[x,y];
    for(const k of kids){const [a,b]=spots[k], m=x+STEP*.52;lines.push(`M${a-R-2} ${b}C${m} ${b} ${m} ${y} ${x+R+6} ${y}`)}
  };
  t.heads.forEach((h,i)=>{if(i)rows+=.6;put(h,0)});      // room for the arrow from one head to the next
  if(t.heads.length>1){                                   // round the loop: down from each to the next, and back up from the last
    const at=t.heads.map(h=>spots[h]);
    at.slice(1).forEach(([x,y],i)=>lines.push(`M${x} ${at[i][1]+R+31}V${y-R-6}`));
    const [x,a]=at[0], b=at.at(-1)[1];lines.push(`M${x-R-2} ${b}C${x-46} ${b} ${x-46} ${a} ${x-R-6} ${a}`);
  }
  const wide=left+deep*STEP+44, high=24+(rows-1)*ROW+R+36;
  const node=([n,[x,y]])=>{const s=states[n];return `<g class="node ${s||"missing"}${t.heads.includes(n)?" head":""}"${s?` data-natal="point:${n}"`:""}><title>${n}${s?` in ${signOf(map[n])}, ruled by ${to[n]===n?"itself":theName(to[n])}. In your chart: ${STATES[s].join(", ").toLowerCase()}`:", not entered"}</title><circle cx="${x}" cy="${y}" r="${R}"/><path d="${GLYPHS[n]}" transform="translate(${x-9} ${y-9}) scale(.75)"/><text x="${x}" y="${y+R+13}">${n}${rx.has(n)?" Rx":""}</text><text class="less sign" x="${x}" y="${y+R+26}">${s?signOf(map[n]):"not entered"}</text>${s?`<text class="less state" x="${x}" y="${y+R+26}">${STATES[s][0]}</text>`:""}</g>`};
  return `<div class="scroll"><svg class="tree" role="img" aria-label="${esc(treeTitle(t))}. The chains are given in words below." viewBox="0 0 ${wide} ${high}" style="width:${wide}px;min-width:min(${wide}px,${Math.round(wide*.8)}px)"><defs><marker id="arrow" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker></defs>${lines.map(d=>`<path class="branch" d="${d}" marker-end="url(#arrow)"/>`).join("")}${Object.entries(spots).map(node).join("")}</svg></div>`;
}
const treeTitle=t=>({final:`${t.heads[0]}, the final dispositor`,mutual:`${join(t.heads)}, in mutual reception`,loop:`A loop of ${t.heads.length}: ${join(t.heads)}`,open:`Leading to ${theName(t.heads[0])}, not entered`})[t.kind];
function treeWords(t,to,map){
  const [a,b]=t.heads, A=capital(theName(a)), others=t.members.length-t.heads.length, more=`${others} other ${others===1?"placement leads":"placements lead"}`;
  if(t.kind==="open")return `${t.members.length===1?"One placement leads":`${t.members.length} placements lead`} to ${theName(a)}, which is not entered, so the chain cannot be followed further.`;
  if(t.kind==="final")return `${A} is in ${signOf(map[a])}, a sign it rules, so it answers to no other planet. ${others?`${capital(more)} back to it, and it has the last word among them.`:"No other placement leads to it, so it stands by itself."}`;
  const round=t.kind==="mutual"?`${A} is in ${signOf(map[a])}, ruled by ${theName(b)}, and ${theName(b)} is in ${signOf(map[b])}, ruled by ${theName(a)}. Each answers to the other, so they share the last word.`
    :`${join(t.heads.map((h,i)=>`${i?theName(h):A} answers to ${theName(to[h])}`))}. The chain goes round without an end, so none of them has the last word.`;
  return round+(others?` ${capital(more)} into it.`:" No other placement leads into it.");
}
function rulerPage(map){
  const names=Object.keys(map).filter(n=>everyone||planets.includes(n)||ruledBy(n).length), {to,trees,rank}=dispositors(map,names), rx=natalRetro(), states=Object.fromEntries(yinYang(map).map(x=>[x.name,x.state]));
  const total=Object.keys(to).length, first=trees[0], kinds={final:"a single final dispositor",mutual:"a mutual reception",loop:"a loop",open:"a ruler that is not entered"};
  const state=n=>states[n]?` <small class="said to${states[n]}">${STATES[states[n]].join(", ").toLowerCase()}</small>`:"";
  const summary=trees.length===1?`All ${total} placements here belong to one tree, which ends in ${kinds[first.kind]}: ${join(first.heads.map(theName))}.`
    :`The ${total} placements here form ${trees.length} separate trees${first.members.length>trees[1].members.length?`. The largest holds ${first.members.length} of them and ends in ${kinds[first.kind]}: ${join(first.heads.map(theName))}`:""}. No one planet or group stands over the whole chart.`;
  // a chain in words, as far as the place where it ends or begins to repeat
  const chain=n=>{const seen=[n];let x=to[n];while(x&&!seen.includes(x)){seen.push(x);x=to[x]}const last=seen.at(-1);return seen.map(s=>map[s]==null?`${s} (not entered)`:`${s} in ${signOf(map[s])}`).join(" → ")+(to[last]?to[last]===last?" (its own sign)":` → back to ${theName(to[last])}`:"")};
  return `<section class="rulers"><h2>Dispositors</h2><p>Each placement answers to the planet that rules its sign, called its dispositor. That planet answers to the ruler of its own sign, and so on, until the chain ends or goes round.</p><p>${summary}</p>
    <p class="row"><button type="button" class="quiet little leaning" aria-pressed="${leaning}">Yin and yang</button><button type="button" class="quiet little" id="everyone" aria-pressed="${everyone}">Asteroids, nodes and angles</button></p>
    <p class="said"><small><b class="toyin">Blue</b> is yin, <b class="toyang">gold</b> is yang, cream is balanced and a dashed ring is unchanging, by what each does in your chart. The wheel is coloured the same way.</small></p></section>
    ${trees.map((t,i)=>`<section class="rulers"><h2>${trees.length>1?`Tree ${i+1}: `:""}${treeTitle(t)}</h2><p>${treeWords(t,to,map)}</p>${treeDrawing(t,to,map,states,rx)}</section>`).join("")}
    <section class="rulers"><h2>Most influential rulers</h2><p>In order of how many placements lead to each, directly or through others. Planets in the same loop share that number, so there the direct count tells them apart.</p>
    ${rank.length?`<ol class="plain">${rank.map(x=>`<li class="with">${icon(x.name)}<span>${map[x.name]==null?`${x.name} (not entered)`:placeLink(x.name)}${rxTag(rx.has(x.name))}: ${x.reach} in all, ${x.direct.length} directly (${join(x.direct)})${state(x.name)}</span></li>`).join("")}</ol>`:"<p>No placement here rules another.</p>"}
    ${fold("chains","The chains in words",`${total}`,`<ul class="plain">${Object.keys(to).map(n=>`<li>${chain(n)}</li>`).join("")}</ul>`)}
    <p><small>By ${rulership} rulers, which you can change in Setup. The others can give quite different trees. An arrow points from each placement to its ruler. This does not change which lines move.</small></p></section>`;
}
/* The Hermetic lots: seven degrees worked out from the birth chart, with what the chart and the sky now move at each */
const lotOrb=()=>{const n=parseFloat(recall("wheelLotOrb"));return n>0&&n<=10?n:null};
const LOT="#a5e08c";                                    // their colour on the wheel, apart from the chart's cream and the sky's blue
const lotName=l=>`Lot of ${l.name}`;
// a lot as it stands on the wheel, in the colour of its state in the chart when yin and yang are shown
const lotGuest=(l,map)=>({name:lotName(l),deg:l.d,path:l.path,lot:true,color:leaning&&LEAN[received(reading(l.d,map)).state]||LOT});
const lotGuests=()=>{const map=natalMap();return (lotsOf(map)?.lots||[]).filter(l=>l.d!=null).map(l=>lotGuest(l,map))};
// one lot on the wheel, joined to all that move its lines: placements of the chart, and planets of the sky in blue
function lotShown(i){
  const map=natalMap(), l=lotsOf(map)?.lots[i];if(l?.d==null)return null;
  const now=sky(stamp), rx=retrogrades(stamp), own=movers(l.d,map), passing=movers(l.d,now,lotOrb()), edge=(from,m)=>({from,to:l.d,hard:m.aspect==="square"||m.aspect==="opposite"});
  return {edges:[...own.map(m=>edge(map[m.body],m)),...passing.map(m=>edge(now[m.body],m))].filter(e=>gap(e.from,e.to)>5),bodies:own.map(m=>m.body),
    guests:[lotGuest(l,map),...passing.map(m=>({name:m.body,deg:now[m.body],rx:rx.has(m.body)}))],text:`Your ${lotName(l)} at ${fmt(l.d)}, with what moves its lines: your placements, and the sky now in blue.`};
}
const lotIcon=l=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${l.path}"/></svg>`;
const linesTo=x=>[["yin",x.yin],["yang",x.yang]].filter(y=>y[1].length).map(([k,ls])=>`<b class="to${k}">${ls.length} to ${k}</b>`).join(", ")||"no line turns";
function lotFold(l,i,map,now,rooms){
  const r=reading(l.d,map), s=reading(l.d,now,lotOrb()), a=received(r), b=received(s), ruler=rulerOf(r.s), turned=x=>[["yin",x.yin],["yang",x.yang]].filter(y=>y[1].length).map(([k,ls])=>`${ls.length>1?"lines":"line"} ${join(ls)} to <b class="to${k}">${k}</b>`).join("; ")||"none";
  const row=(who,h,[yin,yang],x)=>`<tr><th scope="row">${who}</th><td>${h.n}</td><td>${yin}</td><td>${yang}</td><td>${x?turned(x):""}</td><td class="state ${x?.state||""}">${x?`<span class="mode">${STATES[x.state][0]}</span><small>${STATES[x.state][1]}</small>`:""}</td></tr>`;
  return fold(`lots ${l.name}`,`${lotIcon(l)} ${l.name}`,`${fmt(l.d)}${rooms?`, ${nth(houseOf(l.d,rooms.cusps))} house`:""}`,`<p>${capital(l.theme)}. It belongs to ${theName(l.planet)}.</p>
    <p><small>The Ascendant + ${l.to} − ${l.from}. ${signs[r.s]} is ruled by ${map[ruler]==null?theName(ruler):`${placeLink(ruler)}, in ${signOf(map[ruler])}`}. Cards: ${withPlanet(r.card)} and ${r.major}.</small></p>
    <p>${shapeButton("Lot@",i,{name:lotName(l)})}</p>${degreeHead(r,l.name)}${phrasePart(l.d)}
    ${yijingPart(l.d,`<ul class="hexes">${becomings(l.d,now,lotName(l),lotOrb())}</ul>`)}
    ${box("Yin and yang","what turns here",`<div class="scroll"><table class="modes values"><thead><tr><th scope="col">Hexagram</th><th scope="col">No.</th><th scope="col">Yin lines</th><th scope="col">Yang lines</th><th scope="col">Turned</th><th scope="col">State</th></tr></thead><tbody>${row("As it stands",r.now,a.before)}${row("By your chart",r.next??r.now,a.after,a)}${row("By the sky now",s.next??s.now,b.after,b)}</tbody></table></div>`)}`);
}
function lotPage(map){
  const all=lotsOf(map), orb=lotOrb(), rooms=natalHouses(), now=sky(stamp);
  if(!all)return `<section class="lots"><h2>Hermetic lots</h2><p>The lots are measured from the Ascendant, the Sun and the Moon, and not all three are entered yet. Open “Enter your placements” from the cube to add them.</p></section>`;
  const have=all.lots.map((l,i)=>[l,i]).filter(([l])=>l.d!=null), missing=all.lots.filter(l=>l.d==null), state=x=>`<td class="state ${x.state}"><span class="mode">${STATES[x.state][0]}</span><small>${linesTo(x)}</small></td>`;
  return `<section class="lots"><h2>Hermetic lots</h2><p>Seven degrees worked out from your chart. Nothing stands there, but each marks a theme, and both your chart and the sky can move its lines.</p>
    <p>Yours is a ${all.day?"day":"night"} chart, as the Sun is ${all.day?"above":"below"} the horizon, ${all.day?"so the usual formulas are used":"so each formula is reversed"}.${Math.min(gap(map.Sun,map.Ascendant),gap(map.Sun,map.Ascendant+180))<3?" The Sun is close to the horizon, so a small change in birth time could turn this round.":""}</p>
    <label>Transit orb in degrees<input id="lotorb" type="number" min="0.1" max="10" step="0.1" value="${orb??""}" placeholder="${LINE_ORB}"><small>${orb===null?`Empty: ${LINE_ORB}° for the Sun, Moon and planets, and ${MINOR_ORB}° for the rest, as in casts.`:`Every body in the sky moves a line of a lot within ${orb}°.`} Up to 10°. This is for the lots alone: your chart’s own lines keep the usual distances.</small></label>
    <p class="row"><button type="button" class="quiet little leaning" aria-pressed="${leaning}">Yin and yang on the wheel</button></p></section>
    <section class="lots"><h2>At a glance</h2><p>A lot is a place, not a body, so it turns no lines itself. Its state is what the lines turned there become.</p>
    <div class="scroll"><table class="modes"><thead><tr><th scope="col">Lot</th><th scope="col">Degree</th><th scope="col">In your chart</th><th scope="col">Under the sky now</th></tr></thead><tbody>${have.map(([l])=>`<tr><th scope="row"><span class="with">${lotIcon(l)}<button type="button" class="link" data-open="lots ${l.name}">${l.name}</button></span></th><td>${fmt(l.d)}<small>line ${seat(l.d).line} of ${derived(l.d).now.n}${rooms?`, ${nth(houseOf(l.d,rooms.cusps))} house`:""}</small></td>${state(received(reading(l.d,map)))}${state(received(reading(l.d,now,orb)))}</tr>`).join("")}</tbody></table></div>
    ${missing.length?`<p><small>Not shown: ${join(missing.map(l=>`${l.name}, which needs ${theName(l.planet)}`))}.</small></p>`:""}</section>
    <section class="lots"><h2>Each lot</h2>${have.map(([l,i])=>lotFold(l,i,map,now,rooms)).join("")}
    <p><small>The formulas are those of Paulus of Alexandria, from the 4th century. Other authors differ, above all for Eros and Necessity.</small></p></section>`;
}
function skyPage(map){
  const now=sky(stamp), rx=retrogrades(stamp);
  // each contact with one node is also one with the other, so only the north node is listed
  const near=Object.entries(map).flatMap(([n,d])=>contacts(d,now).filter(c=>c.off<=1&&c.body!=="South Node"&&n!=="South Node"&&toldHere(map,n,c.aspect)).map(c=>({...c,n}))).sort((a,b)=>a.off-b.off);
  return `<section><h2>The sky’s contacts with your chart now</h2>${near.length?`<p>Within 1°, closest first.</p><ul class="plain">${near.map(c=>`<li class="with">${icon(c.body)}<span>${theBody(c.body).replace(/^t/,"T")} at ${fmt(now[c.body])}${rxTag(rx.has(c.body))}, ${c.aspect} your natal ${placeLink(c.n)} (${c.off.toFixed(1)}° off)</span></li>`).join("")}</ul>`:"<p>None within 1°.</p>"}</section>`;
}
function showChart(){
  const map=natalMap(), page=brought.page, any=Object.keys(map).length;
  $("out").innerHTML=`<section class="brought"><h2>Your birth chart</h2>${any?natalTabs(page):"<p>No placements are entered.</p>"}${window.World?"":flatWheel(null,null,map)}</section>${any?{all:placementPage,hexagrams:hexagramPage,patterns:patternSection,yinyang:yinYangPage,rulers:rulerPage,lots:lotPage,path:pathPage,sky:skyPage,houses:housePage,transits:transitPage}[page](map):""}`;
  $("journalbox").hidden=page!=="transits"||!any;$("asked").hidden=true;$("status").textContent=`Your birth chart: ${PAGES.find(p=>p[0]===page)[1]}.`;$("sheet").hidden=false;document.body.classList.add("read");if(page==="transits"&&any)refreshFile();
}
