// The wheel itself: degrees, tarot, hexagrams, moving lines, planets and aspects. Touches nothing on the page,
// so the tests and tools/ use exactly the same calculations as the app.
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
const gap=(a,b)=>{const x=Math.abs(mod(a-b));return x>180?360-x:x};

// how the two casts meet, within 6°
function aspect(a,b){
  let x=Math.abs(a-b); if(x>180)x=360-x;
  const t=[[0,"Conjunction: your response and the situation are one thing. Read them fused."],[60,"Sextile: an opening exists if you act on it."],[90,"Square: friction. The response has to work against the situation."],[120,"Trine: support flows. Watch for complacency."],[180,"Opposition: you are facing the other half. Look for balance."]].find(([g])=>Math.abs(x-g)<=6);
  return {name:t?["conjunction","sextile","square","trine","opposition"][[0,60,90,120,180].indexOf(t[0])]:"none",apart:x,off:t?Math.abs(x-t[0]):null,title:`How they meet (${x.toFixed(1)}° apart)`,text:t?t[1]:"No major aspect: the two move independently. Read the situation first, then ask what your response is actually aimed at."};
}

// the lines in words
const still=`Still. No planet is within ${LINE_ORB}° of an aspect to this degree, so no line moves. Read this hexagram on its own.`;
const cause=m=>`${m.body==="Sun"||m.body==="Moon"?"the sky’s "+m.body:m.body}, ${m.aspect} (${m.off.toFixed(1)}° off)`;
// one entry per moving line, with every planet that moves it
const changes=r=>r.lines.map(line=>`Line ${line} moves: ${r.moved.filter(m=>m.line===line).map(cause).join("; ")}`);

/* ---------- Sun-Moon dialogue ---------- */

const elements=["Fire","Earth","Air","Water"], modes=["Cardinal","Fixed","Mutable"], poles=["yang","yin"];
const join=a=>a.length<2?a.join(""):`${a.slice(0,-1).join(", ")} and ${a.at(-1)}`;

// what two signs have in common, by number (Aries is 0)
function shared(a,b){
  const all=[["element",elements[a%4],elements[b%4]],["modality",modes[a%3],modes[b%3]],["polarity",poles[a%2],poles[b%2]]];
  const same=all.filter(x=>x[1]===x[2]).map(x=>x[0]), list=f=>join(all.filter(f).map(([n,x,y])=>x===y?`${n} (${x})`:`${n} (${x} and ${y})`));
  const text=a===b?`Both casts are in ${signs[a]}: ${join(all.map(x=>x[1]))}.`
    :same.length?`${signs[a]} and ${signs[b]} share the same ${list(x=>x[1]===x[2])}. They differ in ${list(x=>x[1]!==x[2])}.`
    :`${signs[a]} and ${signs[b]} share no element, modality or polarity.`;
  return {same,text};
}
// the lines, 1 to 6 from the bottom, on which two hexagrams differ
const differing=(a,b)=>[1,2,3,4,5,6].filter(line=>(a.v^b.v)>>(6-line)&1);
function compared(a,b){
  const d=differing(a,b), s=[1,2,3,4,5,6].filter(x=>!d.includes(x)), n=l=>`${l.length>1?"Lines":"Line"} ${join(l)}`;
  return !d.length?"Both are the same hexagram, so every line matches.":!s.length?"Every line differs: each hexagram is the reverse of the other."
    :`${n(d)} ${d.length>1?"differ":"differs"}. ${n(s)} ${s.length>1?"match":"matches"}.`;
}
// an open question drawn from the structure, never a verdict
function wondering(a,b){
  const d=differing(a,b), s=[1,2,3,4,5,6].filter(x=>!d.includes(x));
  if(!d.length)return "The same hexagram came twice. What do you notice the second time that you passed over the first?";
  if(!s.length)return "Nothing is carried over from one hexagram to the other. What would it be like to stand on each side in turn?";
  if(d.length<=3)return `${d.length>1?`Lines ${join(d)} differ`:`Only line ${d[0]} differs`}. What shifts between the first answer and its clarification?`;
  return `${s.length>1?`Lines ${join(s)} stay`:`Only line ${s[0]} stays`} the same. What holds steady while the rest changes?`;
}

/* Points worked out from the casts rather than cast. No planet is asked about them. */
const derived=d=>reading(d,{});
const lineOf=(h,line)=>h.v>>(6-line)&1?"yang":"yin";
// The lines on which both casts hold one energy throughout: all yin or all yang, as cast and as they become.
// Lines that turn over together, or do not match, are left out. A still cast has nothing further to say, so then there are none.
const steady=(s,m)=>!s.next||!m.next?[]:[1,2,3,4,5,6].filter(line=>new Set([s.now,m.now,s.next,m.next].map(h=>lineOf(h,line))).size===1);
// The midpoint reading or readings of two casts. Its moving lines are the steady ones, not lines touched by planets.
function middle(s,m){
  const lines=steady(s,m), why=lines.map(l=>`Line ${l} moves: ${lineOf(s.now,l)} in both casts, before and after`);
  const calm=[["Sun",s],["Moon",m]].filter(([,r])=>!r.next).map(x=>x[0]);
  const quiet=calm.length?`Still. The ${join(calm)} ${calm.length>1?"casts are":"cast is"} still, so nothing further moves here.`:"Still. The casts share no line that stays the same throughout, so no line moves here.";
  return midpoints(s.d,m.d).map(derived).map(r=>({...r,lines,why:lines.length?why:[quiet],next:lines.length?hex(lines.reduce((v,l)=>v^(1<<(6-l)),r.now.v)):null}));
}
const MIDDLE="Derived from the two casts rather than cast. A line moves here where both casts hold the same energy, before and after their own changes. If either cast is still, so is the midpoint.";
// halfway along the shorter arc; exactly opposite degrees have two such points
function midpoints(a,b){
  const span=mod(b-a), at=x=>Math.round(mod(x)*1e7)/1e7%360, m=at(a+span/2);
  return Math.abs(span-180)<1e-7?[m,at(m+180)].sort((x,y)=>x-y):[span<180?m:at(m+180)];
}
