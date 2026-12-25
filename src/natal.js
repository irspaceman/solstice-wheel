// "Review your birth chart": the whole chart, one placement or one sign, read on the wheel as any other degree would be.
// Nothing is cast, and nothing leaves the device. Loaded before app.js, which starts everything.
const natalMap=()=>Object.fromEntries(natalChart().chart);
const without=(map,name)=>Object.fromEntries(Object.entries(map).filter(([n])=>n!==name));
// natal points to check against a reading; a placement is never in contact with itself
const chartFor=b=>{const {chart,orb}=natalChart();return {chart:chart.filter(([n])=>n!==b.natal),orb}};
const natalAspects=b=>b.natal?aspectLines(b.place.point,without(natalMap(),b.natal)).map(t=>`In your chart: ${t}`):[];

// keeps the choices in step with what has been entered
function fitNatal(){
  const have=natalChart().chart, was=$("nat").value, option=(v,t)=>`<option value="${v}">${t}</option>`;
  $("nat").innerHTML=option("all","The whole chart")+(have.length?`<optgroup label="Your placements">${have.map(([n,d])=>option("point:"+n,`${n}, ${fmt(d)}`)).join("")}</optgroup>`:"")+`<optgroup label="Signs">${signs.map((s,i)=>option("sign:"+i,s)).join("")}</optgroup>`;
  $("nat").value=was;if(!$("nat").value)$("nat").value="all";
  $("natempty").hidden=!!have.length;$("natgo").disabled=!have.length;
}
addEventListener("DOMContentLoaded",()=>{$("natform").onsubmit=e=>{e.preventDefault();if(!busy)reviewNatal($("nat").value)}});

// pick: "all", "point:Venus" or "sign:4". again: the chart was edited while it was open, so keep the time and the journal
function reviewNatal(pick,again=false){
  const map=natalMap(), [kind,v]=pick.split(":"), b={kind:"natal",pick,lines:[],hexagram:null,chosen:null,words:"",place:{spans:[],why:""}};
  if(kind==="point"&&map[v]!=null){
    Object.assign(b,{natal:v,original:`Natal ${v} at ${fmt(map[v])}`,place:{spans:[],point:Math.round(map[v]*1e6)/1e6%360,why:`Your ${v} is here in your birth chart.`}});
  }else if(kind==="sign")Object.assign(b,{sign:+v,original:`${signs[v]} in your birth chart`,place:{spans:[span(v*30,30)],why:`${signs[v]} is the sign of ${majors[v]}.`}});
  else Object.assign(b,{whole:true,pick:"all",original:"Your birth chart"});
  brought=b;shape=null;dial="natal";
  if(!again){staged=null;sun=moon=null;stamp=new Date();id=newId();notes=[];$("note").value="";$("done").textContent="";window.World?.clear()}
  showBrought();dress();buttons();
  if(!again)goTo($("sheet"));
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
function showChart(){
  const {chart}=natalChart(), map=Object.fromEntries(chart), now=sky(stamp), found=chartPatterns(map);
  const near=chart.flatMap(([n,d])=>contacts(d,now).filter(c=>c.off<=1).map(c=>({...c,n}))).sort((a,b)=>a.off-b.off);
  $("out").innerHTML=`<section class="brought"><h2>Your birth chart</h2>${window.World?"":flatWheel(null,null,map)}
    ${chart.length?`<p>Choose a placement to read its degree in full. “Becoming” is where the rest of your chart moves its lines.</p><ul class="plain">${chart.map(([n,d])=>{const r=reading(d,without(map,n));return `<li class="with">${icon(n)}<span><button type="button" class="link" data-natal="point:${n}">${n}</button> at ${fmt(d)}: ${withPlanet(r.card)}, hexagram ${r.now.n}, ${names[r.now.n-1]}${r.next?`, becoming ${r.next.n}, ${names[r.next.n-1]}`:""}${phraseAt(d)?`. “${esc(phraseAt(d))}”`:""}</span></li>`}).join("")}</ul>`:"<p>No placements are entered.</p>"}</section>
    <section><h2>Patterns in your chart</h2>${found.map(f=>`<p class="shape"><b>${f.name}</b> ${f.text} <button type="button" class="quiet little" data-shape="Natal@${f.from}:${f.i}">Show on the wheel</button></p>`).join("")||"<p>No major pattern, at the same closeness the casts use.</p>"}</section>
    <section><h2>The sky’s contacts with your chart now</h2>${near.length?`<p>Within 1°, closest first.</p><ul class="plain">${near.map(c=>`<li class="with">${icon(c.body)}<span>${theBody(c.body).replace(/^t/,"T")} at ${fmt(now[c.body])}, ${c.aspect} your natal ${c.n} (${c.off.toFixed(1)}° off)</span></li>`).join("")}</ul>`:"<p>None within 1°.</p>"}</section>`;
  $("journalbox").hidden=true;$("asked").hidden=true;$("status").textContent="Your birth chart.";$("sheet").hidden=false;document.body.classList.add("read");
}
