// The Solstice Wheel: readings, birth chart, journal and saving.
// The 3D world lives in scene.js and is optional: everything here works without it.
const signs="Aries,Taurus,Gemini,Cancer,Leo,Virgo,Libra,Scorpio,Sagittarius,Capricorn,Aquarius,Pisces".split(",");
const majors="The Emperor,The Hierophant,The Lovers,The Chariot,Strength,The Hermit,Justice,Death,Temperance,The Devil,The Star,The Moon".split(",");
const suits=["Wands","Pentacles","Swords","Cups"];
const rulers=["Mars","Sun","Venus","Mercury","Moon","Saturn","Jupiter"];
// trigram value: bottom line is the highest bit
const tri=["Earth","Mountain","Water","Wind","Thunder","Fire","Lake","Heaven"];
const order=[7,4,2,1,0,3,5,6];
const kw=[[1,34,5,26,11,9,14,43],[25,51,3,27,24,42,21,17],[6,40,29,4,7,59,64,47],[33,62,39,52,15,53,56,31],[12,16,8,23,2,20,35,45],[44,32,48,18,46,57,50,28],[13,55,63,22,36,37,30,49],[10,54,60,41,19,61,38,58]];
const names=("Creative,Receptive,Difficulty at the Start,Youthful Folly,Waiting,Conflict,The Army,Holding Together,Small Taming,Treading,Peace,Standstill,Fellowship,Great Possession,Modesty,Enthusiasm,Following,Repairing Decay,Approach,Contemplation,Biting Through,Grace,Splitting Apart,Return,Innocence,Great Taming,Nourishment,Great Excess,The Abysmal,The Clinging,Influence,Duration,Retreat,Great Power,Progress,Darkening of the Light,The Family,Opposition,Obstruction,Deliverance,Decrease,Increase,Breakthrough,Coming to Meet,Gathering,Pushing Upward,Oppression,The Well,Revolution,The Cauldron,The Arousing,Keeping Still,Development,The Marrying Maiden,Abundance,The Wanderer,The Gentle,The Joyous,Dispersion,Limitation,Inner Truth,Small Excess,After Completion,Before Completion").split(",");

const zh=`乾|元亨利貞。
坤|元亨，利牝馬之貞。君子有攸往，先迷後得主，利西南得朋，東北喪朋。安貞吉。
屯|元亨利貞，勿用有攸往，利建侯。
蒙|亨。匪我求童蒙，童蒙求我。初筮告，再三瀆，瀆則不告。利貞。
需|有孚，光亨，貞吉。利涉大川。
訟|有孚，窒惕，中吉，終凶。利見大人，不利涉大川。
師|貞，丈人吉，无咎。
比|吉。原筮，元永貞，无咎。不寧方來，後夫凶。
小畜|亨。密雲不雨，自我西郊。
履|履虎尾，不咥人，亨。
泰|小往大來，吉亨。
否|否之匪人，不利君子貞，大往小來。
同人|同人于野，亨。利涉大川，利君子貞。
大有|元亨。
謙|亨，君子有終。
豫|利建侯行師。
隨|元亨利貞，无咎。
蠱|元亨，利涉大川。先甲三日，後甲三日。
臨|元亨利貞。至于八月有凶。
觀|盥而不薦，有孚顒若。
噬嗑|亨。利用獄。
賁|亨。小利有攸往。
剝|不利有攸往。
復|亨。出入无疾，朋來无咎。反復其道，七日來復，利有攸往。
无妄|元亨利貞。其匪正有眚，不利有攸往。
大畜|利貞，不家食吉，利涉大川。
頤|貞吉。觀頤，自求口實。
大過|棟橈，利有攸往，亨。
坎|習坎，有孚，維心亨，行有尚。
離|利貞，亨。畜牝牛，吉。
咸|亨，利貞，取女吉。
恆|亨，无咎，利貞，利有攸往。
遯|亨，小利貞。
大壯|利貞。
晉|康侯用錫馬蕃庶，晝日三接。
明夷|利艱貞。
家人|利女貞。
睽|小事吉。
蹇|利西南，不利東北；利見大人，貞吉。
解|利西南，无所往，其來復吉。有攸往，夙吉。
損|有孚，元吉，无咎，可貞，利有攸往。曷之用？二簋可用享。
益|利有攸往，利涉大川。
夬|揚于王庭，孚號，有厲，告自邑，不利即戎，利有攸往。
姤|女壯，勿用取女。
萃|亨。王假有廟，利見大人，亨，利貞。用大牲吉，利有攸往。
升|元亨，用見大人，勿恤，南征吉。
困|亨，貞，大人吉，无咎，有言不信。
井|改邑不改井，无喪无得，往來井井。汔至，亦未繘井，羸其瓶，凶。
革|己日乃孚，元亨利貞，悔亡。
鼎|元吉，亨。
震|亨。震來虩虩，笑言啞啞。震驚百里，不喪匕鬯。
艮|艮其背，不獲其身，行其庭，不見其人，无咎。
漸|女歸吉，利貞。
歸妹|征凶，无攸利。
豐|亨，王假之，勿憂，宜日中。
旅|小亨，旅貞吉。
巽|小亨，利有攸往，利見大人。
兌|亨，利貞。
渙|亨。王假有廟，利涉大川，利貞。
節|亨。苦節不可貞。
中孚|豚魚吉，利涉大川，利貞。
小過|亨，利貞。可小事，不可大事。飛鳥遺之音，不宜上宜下，大吉。
既濟|亨小，利貞。初吉終亂。
未濟|亨。小狐汔濟，濡其尾，无攸利。`.split('\n').map(l=>l.split('|'));

function hex(v){
  const n=kw[order.indexOf(v>>3)][order.indexOf(v&7)];
  return {n,v,label:`<span class="hex">${String.fromCodePoint(0x4DBF+n)}</span>${n}, ${names[n-1]} <span lang="zh-Hant">${zh[n-1][0]}</span><br><span lang="zh-Hant">${zh[n-1][1]}</span>`,tri:`${tri[v&7]} over ${tri[v>>3]}`};
}
// Fu Xi circle: Return (24) starts at 0° Capricorn, the December solstice.
// Gives the hexagram a degree falls in, and which of its six lines, counted from the bottom.
function seat(d){const arc=((d+90)%360)/5.625, i=Math.floor(arc);return {v:i<32?32+i:63-i,line:Math.floor((arc-i)*6)+1}}
// The sky moves the lines: a planet in aspect to the cast degree changes the line it is sitting on itself.
// An orb of 3.5° gives none, one or several moving lines about as often as coins or yarrow stalks do.
const ASPECTS=[[0,"conjunct"],[60,"sextile"],[90,"square"],[120,"trine"],[180,"opposite"]], LINE_ORB=3.5;
function movers(d,now){
  return bodies.flatMap(body=>{
    const apart=gap(d,now[body]), hit=ASPECTS.find(([a])=>Math.abs(apart-a)<=LINE_ORB);
    return hit?[{body,aspect:hit[1],off:Math.abs(apart-hit[0]),line:seat(now[body]).line}]:[];
  }).sort((a,b)=>a.line-b.line||a.off-b.off);
}
function reading(d,now){
  const s=Math.floor(d/30), dec=Math.floor(d/10), inSign=d%30;
  const rank=[2,5,8][s%3]+Math.floor(inSign/10);
  const {v}=seat(d), moved=movers(d,now), lines=[...new Set(moved.map(m=>m.line))];
  const changed=lines.reduce((x,line)=>x^(1<<(6-line)),v);
  return {d,s,inSign,moved,lines,now:hex(v),next:lines.length?hex(changed):null,shadow:hex(63-v),
    card:`${rank} of ${suits[s%4]}`,major:majors[s],ruler:rulers[dec%7]};
}
const degName=d=>`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}° (wheel degree ${Math.floor(d)+1})`;

const bodies="Sun,Moon,Mercury,Venus,Mars,Jupiter,Saturn,Uranus,Neptune,Pluto".split(",");
const points=[...bodies,"Ascendant","Midheaven"];
const outer=["Jupiter","Saturn","Uranus","Neptune","Pluto"];
// JPL approximate elements (1800-2050): a,e,I,L,peri,node, then change per century
const el={
Mercury:[.38709927,.20563593,7.00497902,252.2503235,77.45779628,48.33076593,3.7e-7,1.906e-5,-.00594749,149472.67411175,.16047689,-.12534081],
Venus:[.72333566,.00677672,3.39467605,181.9790995,131.60246718,76.67984255,3.9e-6,-4.107e-5,-.0007889,58517.81538729,.00268329,-.27769418],
Earth:[1.00000261,.01671123,-1.531e-5,100.46457166,102.93768193,0,5.62e-6,-4.392e-5,-.01294668,35999.37244981,.32327364,0],
Mars:[1.52371034,.0933941,1.84969142,-4.55343205,-23.94362959,49.55953891,1.847e-5,7.882e-5,-.00813131,19140.30268499,.44441088,-.29257343],
Jupiter:[5.202887,.04838624,1.30439695,34.39644051,14.72847983,100.47390909,-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],
Saturn:[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448,-.0012506,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794],
Uranus:[19.18916464,.04725744,.77263783,313.23810451,170.9542763,74.01692503,-.00196176,-4.397e-5,-.00242939,428.48202785,.40805281,.04240589],
Neptune:[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574,.00026291,5.105e-5,.00035372,218.45945325,-.32241464,-.00508664],
Pluto:[39.48211675,.2488273,17.14001206,238.92903833,224.06891629,110.30393684,-.00031596,5.17e-5,4.818e-5,145.20780515,-.04062942,-.01183482]};
const R=Math.PI/180, mod=x=>((x%360)+360)%360, sin=x=>Math.sin(x*R), cos=x=>Math.cos(x*R);
function helio(n,T){
  const [a,e,I,L,w,O]=el[n].slice(0,6).map((v,i)=>v+el[n][i+6]*T);
  const M=mod(L-w)*R;let E=M;
  for(let k=0;k<8;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
  const x=a*(Math.cos(E)-e), y=a*Math.sqrt(1-e*e)*Math.sin(E), p=w-O;
  const u=x*cos(p)-y*sin(p), v=x*sin(p)+y*cos(p);
  return [u*cos(O)-v*sin(O)*cos(I), u*sin(O)+v*cos(O)*cos(I)];
}
function sky(date){
  const T=(date/864e5+2440587.5-2451545)/36525, E=helio("Earth",T), out={};
  for(const n of bodies){
    if(n==="Moon"){
      const M=134.963+477198.868*T,D=297.850+445267.112*T;
      out[n]=mod(218.316+481267.881*T+6.289*sin(M)+1.274*sin(2*D-M)+.658*sin(2*D)+.214*sin(2*M)-.186*sin(357.529+35999.05*T)-.114*sin(2*(93.272+483202.018*T)));
    }else{
      const P=n==="Sun"?[0,0]:helio(n,T);
      out[n]=mod(Math.atan2(P[1]-E[1],P[0]-E[0])/R+1.397*T);
    }
  }
  return out;
}
const fmt=d=>{const m=Math.floor(mod(d)*60);return `${Math.floor(m/60)%30} ${signs[Math.floor(m/1800)]} ${String(m%60).padStart(2,"0")}`};
function parse(t){
  const n=(t.match(/\d+(\.\d+)?/g)||[]).map(Number), w=t.match(/[a-z]{3,}/i);
  if(!n.length)return null;
  if(!w)return n[0]<360?n[0]:null;
  const s=signs.findIndex(x=>x.slice(0,3).toLowerCase()===w[0].slice(0,3).toLowerCase());
  return s<0||n[0]>=30?null:s*30+n[0]+(n[1]||0)/60;
}

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const recall=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const remember=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};

/* ---------- reading ---------- */

function aspect(a,b){
  let x=Math.abs(a-b); if(x>180)x=360-x;
  const t=[[0,"Conjunction: your response and the situation are one thing. Read them fused."],[60,"Sextile: an opening exists if you act on it."],[90,"Square: friction. The response has to work against the situation."],[120,"Trine: support flows. Watch for complacency."],[180,"Opposition: you are facing the other half. Look for balance."]].find(([g])=>Math.abs(x-g)<=6);
  return {title:`How they meet (${x.toFixed(1)}° apart)`,text:t?t[1]:"No major aspect: the two move independently. Read the situation first, then ask what your response is actually aimed at."};
}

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
const still=`Still. No planet is within ${LINE_ORB}° of an aspect to this degree, so no line moves. Read this hexagram on its own.`;
const cause=m=>`${m.body==="Sun"||m.body==="Moon"?"the sky’s "+m.body:m.body}, ${m.aspect} (${m.off.toFixed(1)}° off)`;
// one entry per moving line, with every planet that moves it
const changes=r=>r.lines.map(line=>`Line ${line} moves: ${r.moved.filter(m=>m.line===line).map(cause).join("; ")}`);
function block(title,r){
  return `<section class="${title.toLowerCase()}"><h2><i class="disc"></i>${title}</h2>
  <p class="degree">${signs[r.s]} ${Math.floor(r.inSign)+1}° <small>wheel degree ${Math.floor(r.d)+1}</small></p>
  <p class="card"><b>${r.card}</b>, decan of ${r.ruler}, under <b>${r.major}</b></p>
  <ul class="hexes">${hexagram("Now",r.now,r.lines,`<small>${r.now.tri}</small>${(r.lines.length?changes(r):[still]).map(t=>`<small class="change">${t}</small>`).join("")}`)}${r.next?hexagram("Becoming",r.next,r.lines):""}${hexagram("Shadow, from the opposite side of the wheel",r.shadow)}</ul></section>`;
}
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
const saveChart=()=>remember("wheelChart",JSON.stringify([...fields.map(f=>f.value),$("orb").value]));
try{const v=JSON.parse(recall("wheelChart"));if(v){fields.forEach((f,i)=>f.value=v[i]||"");$("orb").value=v[12]||5}}catch(e){}
$("fill").onclick=()=>{
  if(!$("born").value)return $("born").focus();
  const k=sky(new Date($("born").value+"Z"));
  fields.forEach(f=>{if(k[f.dataset.p]!=null)f.value=fmt(k[f.dataset.p])});
  saveChart();if(sun!=null)show();
};
[...fields,$("orb")].forEach(f=>f.onchange=()=>{saveChart();if(sun!=null)show()});

const gap=(a,b)=>{const x=Math.abs(mod(a-b));return x>180?360-x:x};
function consider(){
  const orb=+$("orb").value||0, now=sky(stamp), lines=[];
  const chart=fields.map(f=>[f.dataset.p,parse(f.value)]).filter(x=>x[1]!=null);
  const bad=fields.filter(f=>f.value&&parse(f.value)==null).map(f=>f.dataset.p);
  if(bad.length)lines.push(`Could not read: ${bad.join(", ")}.`);
  for(const [who,d] of [["Sun",sun],["Moon",moon]]){
    if(d==null)continue;
    const hit=chart.filter(([,x])=>gap(d,x)<=orb), tr=bodies.filter(n=>gap(d,now[n])<=orb);
    hit.forEach(([n,x])=>lines.push(`Cast ${who} conjunct your natal ${n} (${gap(d,x).toFixed(1)}°): ${outer.includes(n)?"look to concepts and external structures in your life.":"look to your personal life."}`));
    if(!chart.length)lines.push(`Cast ${who}: no birth chart entered, so natal contacts were not checked.`);
    else if(!hit.length)lines.push(`Cast ${who} touches no natal placement: take a mental, focused reading of the content.`);
    tr.forEach(n=>lines.push(`Cast ${who} conjunct transiting ${n} at ${fmt(now[n])} (${gap(d,now[n]).toFixed(1)}°): this theme is active in the sky now.`));
    tr.forEach(t=>hit.forEach(([n])=>lines.push(`Transit focus: current ${t} and your natal ${n} both meet cast ${who}. Read this as commentary on that transit.`)));
  }
  if(moon!=null){
    const a=reading(sun,now),b=reading(moon,now);
    if(a.card.split(" ").pop()===b.card.split(" ").pop())lines.push(`Both cards are ${a.card.split(" ").pop()}: that suit’s element is emphasized.`);
    if(a.ruler===b.ruler)lines.push(`Both decans are ruled by ${a.ruler}: consider where it sits now and in your chart.`);
  }
  return {lines,now};
}

/* ---------- casting ---------- */

let sun=null,moon=null,stamp=null,notes=[],busy=false;

function show(){
  const {lines,now}=consider(), s=reading(sun,now), m=moon!=null?reading(moon,now):null;notes=lines;
  const q=$("q").value.trim();
  $("asked").textContent=q;$("asked").hidden=!q;
  $("out").innerHTML=(window.World?"":flatWheel(sun,moon))+block("Sun",s)
    +(m?block("Moon",m)+(x=>`<section class="meet"><h2>${x.title}</h2><p>${x.text}</p></section>`)(aspect(sun,moon)):"")
    +`<section><h2>Considerations</h2><ul class="notes">${lines.map(l=>`<li>${esc(l)}</li>`).join("")||"<li>No further contacts.</li>"}</ul>
    <details><summary>Sky at the time of the cast</summary><dl>${bodies.map(n=>`<div><dt>${n}</dt><dd>${fmt(now[n])}, line ${seat(now[n]).line}</dd></div>`).join("")}</dl></details></section>`;
  $("status").textContent=`Sun at ${degName(sun)}.`+(m?` Moon at ${degName(moon)}.`:"");
  $("sheet").hidden=false;document.body.classList.add("read");
  refreshFile();
}

// sends the markers round the ring, then opens the reading
async function turn(newSun,newMoon,fresh){
  if(busy)return;
  busy=true;buttons();
  if(fresh){$("note").value="";$("done").textContent="";stamp=new Date()}
  sun=newSun;moon=newMoon;
  try{if(window.World)await World.cast(sun,moon,fresh)}catch(e){console.error(e)}
  show();
  busy=false;buttons();
  const target=moon!=null&&!fresh?document.querySelector("section.moon"):$("sheet");
  const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
  target.scrollIntoView({behavior:still?"auto":"smooth",block:"start"});
}
function buttons(){
  $("bs").disabled=$("read").disabled=busy;
  $("bm").disabled=busy||sun==null||moon!=null;
}
// mixes the moment you click with the system's random source
function draw(){const u=crypto.getRandomValues(new Uint32Array(1))[0]/2**32;return (u*360+performance.now()%360)%360}
$("bs").onclick=()=>turn(draw(),null,true);
$("bm").onclick=()=>turn(sun,draw(),false);
$("byhand").onsubmit=e=>{
  e.preventDefault();
  const ok=v=>v!==""&&+v>=1&&+v<361, a=$("ms").value, b=$("mm").value;
  if(!ok(a)||(b!==""&&!ok(b))){$("handerr").textContent="Enter a Sun degree from 1 to 360. The Moon degree is optional.";return}
  $("handerr").textContent="";
  turn(a-1,b===""?null:b-1,true);
};
$("q").onkeydown=e=>{if(e.key==="Enter"&&!busy)$("bs").click()};

/* ---------- journal ---------- */

function markdown(){
  const plain=h=>h.label.replace("</span>"," ").replace("<br>","\n  - ").replace(/<[^>]+>/g,"");
  const part=(t,d)=>{const r=reading(d,sky(stamp));return `## ${t}: ${degName(d)}\n\n- Tarot: ${r.card} (decan of ${r.ruler}), ${r.major}\n- Yijing: ${plain(r.now)}\n- Moving lines:${r.lines.length?changes(r).map(t=>"\n  - "+t).join(""):" none. "+still}\n${r.next?`- Becoming: ${plain(r.next)}\n`:""}- Shadow: ${plain(r.shadow)}\n\n`};
  const x=moon!=null?aspect(sun,moon):null;
  return `---\ndate: ${stamp.toISOString()}\ntags: [divination, solstice-wheel]\nsun: "${degName(sun)}"\n${moon!=null?`moon: "${degName(moon)}"\n`:""}---\n\n# Solstice Wheel cast\n\n**Question:** ${$("q").value||"(none)"}\n\n`
  +part("Sun",sun)+(moon!=null?part("Moon",moon):"")+(x?`## ${x.title}\n\n${x.text}\n\n`:"")
  +`## Considerations\n\n${notes.map(l=>"- "+l).join("\n")}\n\n## Reflections\n\n${$("note").value}\n`;
}
const stem=()=>`solstice-${stamp.toISOString().slice(0,19).replace(/:/g,"")}`;
const say=t=>$("done").textContent=t;

// 1. A real download link, so right-click > "Save Link As" offers any folder in every browser.
let url=null;
function refreshFile(){
  if(!stamp)return;
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(new Blob([markdown()],{type:"text/markdown"}));
  $("dl").href=url;$("dl").download=stem()+".md";
}
$("note").oninput=refreshFile;
$("q").onchange=()=>{if(sun!=null&&!busy)refreshFile()};
$("cp").onclick=()=>navigator.clipboard.writeText(markdown()).then(()=>say("Copied"),()=>say("Copy failed. Use Save file instead."));

// 2. Obsidian creates the note itself from an obsidian:// link. No server, any browser.
//    The text goes by clipboard because browsers cut long links short.
$("vault").value=recall("wheelVault")||"";$("vfolder").value=recall("wheelVaultFolder")||"";
$("ob").onclick=async()=>{
  const vault=$("vault").value.trim(), dir=$("vfolder").value.trim().replace(/^\/+|\/+$/g,"");
  remember("wheelVault",vault);remember("wheelVaultFolder",dir);
  try{await navigator.clipboard.writeText(markdown())}catch(e){return say("The browser blocked the clipboard, which Obsidian needs here. Use Save file instead.")}
  location.href=`obsidian://new?${vault?`vault=${encodeURIComponent(vault)}&`:""}file=${encodeURIComponent((dir?dir+"/":"")+stem())}&clipboard`;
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
  let name=stem()+".md";
  // never overwrite a note that may have been edited in Obsidian
  for(let i=2;;i++){try{await folder.getFileHandle(name);name=`${stem()}-${i}.md`}catch(e){if(e.name==="NotFoundError")break;throw e}}
  const w=await(await folder.getFileHandle(name,{create:true})).createWritable();
  await w.write(markdown());await w.close();
  say(`Saved ${name}`);
}
async function saveToServer(){
  try{
    const r=await fetch("/save",{method:"POST",headers:{"X-Wheel":"1"},body:JSON.stringify({folder:$("path").value,name:stem()+".md",text:markdown()})});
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
