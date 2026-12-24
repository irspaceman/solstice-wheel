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
// what a degree's hexagram turns into: by the birth chart, which never changes, and by the sky, which does
function becomings(d,now,own){
  const one=(role,quiet,r)=>r.next?hexagram(role,r.next,r.lines,changes(r).map(t=>`<small class="change">${t}</small>`).join("")):`<li class="calm"><p>${quiet}</p></li>`;
  return (own?one("Becoming, by your birth chart (this stays the same)","Your birth chart moves no line here.",reading(d,without(natalMap(),own))):"")
    +one(own?"Becoming, under the sky now":"Becoming, under the sky at the time","The sky moves no line here at this time.",reading(d,now));
}
function showChart(){
  const {chart}=natalChart(), map=Object.fromEntries(chart), now=sky(stamp), found=chartPatterns(map);
  const near=chart.flatMap(([n,d])=>contacts(d,now).filter(c=>c.off<=1).map(c=>({...c,n}))).sort((a,b)=>a.off-b.off);
  $("out").innerHTML=`<section class="brought"><h2>Your birth chart</h2>${window.World?"":flatWheel(null,null,map)}
    ${chart.length?`<p>Choose a placement to read its degree in full. “Becoming” is where the rest of your chart moves its lines.</p><ul class="plain">${chart.map(([n,d])=>{const r=reading(d,without(map,n));return `<li class="with">${icon(n)}<span><button type="button" class="link" data-natal="point:${n}">${n}</button> at ${fmt(d)}: ${r.card}, hexagram ${r.now.n}, ${names[r.now.n-1]}${r.next?`, becoming ${r.next.n}, ${names[r.next.n-1]}`:""}</span></li>`}).join("")}</ul>`:"<p>No placements are entered.</p>"}</section>
    <section><h2>Patterns in your chart</h2>${found.map(f=>`<p class="shape"><b>${f.name}</b> ${f.text} <button type="button" class="quiet little" data-shape="Natal@${f.from}:${f.i}">Show on the wheel</button></p>`).join("")||"<p>No major pattern, at the same closeness the casts use.</p>"}</section>
    <section><h2>The sky’s contacts with your chart now</h2>${near.length?`<p>Within 1°, closest first.</p><ul class="plain">${near.map(c=>`<li class="with">${icon(c.body)}<span>${theBody(c.body).replace(/^t/,"T")} at ${fmt(now[c.body])}, ${c.aspect} your natal ${c.n} (${c.off.toFixed(1)}° off)</span></li>`).join("")}</ul>`:"<p>None within 1°.</p>"}</section>`;
  $("journalbox").hidden=true;$("asked").hidden=true;$("status").textContent="Your birth chart.";$("sheet").hidden=false;document.body.classList.add("read");
}
