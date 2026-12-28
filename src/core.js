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
// All 64 in the order they stand round the wheel, each with the degree it starts at.
const HEX_RING=Array.from({length:64},(_,i)=>{const from=(i*5.625+270)%360, {v}=seat(from);return {n:hex(v).n,v,from}});
const isYang=(v,line)=>!!(v>>(6-line)&1);
const restsOn=d=>{const {v,line}=seat(d), {n}=hex(v);return {n,v,line,text:`line ${line} of hexagram ${n}, ${names[n-1]}`}};
// The sky moves the lines: a planet in aspect to the cast degree changes the line it is sitting on itself.
// Coins and yarrow stalks move 1.5 lines a cast on average. The planets alone, at 3.5°, move 1.4. Chiron and the
// asteroids (and Lilith and the nodes) have a narrow orb, and the four goddesses move one line between them, which brings the average to 1.52. The nodes make it 1.55.
const ASPECTS=[[0,"conjunct"],[60,"sextile"],[90,"square"],[120,"trine"],[180,"opposite"]], LINE_ORB=3.5, MINOR_ORB=.75;
const lineOrb=body=>minor.includes(body)?MINOR_ORB:LINE_ORB;
// Every body in aspect to a degree. corner: which way round the wheel it stands from there, 0 to 300; exact: where the aspect would be perfect.
// now: the sky, or a birth chart, which can also hold the Ascendant and Midheaven. orb: one for every body, in place of those that move lines
function contacts(d,now,orb=null){
  return everyPoint.flatMap(body=>{
    const apart=gap(d,now[body]), hit=ASPECTS.find(([a])=>Math.abs(apart-a)<=(orb??lineOrb(body))+1e-7);
    if(!hit)return [];
    const corner=hit[0]%180&&mod(now[body]-d)>180?360-hit[0]:hit[0];
    return [{body,aspect:hit[1],off:Math.abs(apart-hit[0]),line:seat(now[body]).line,corner,exact:mod(d+corner)}];
  });
}
// orb: one for every body in place of the usual distances, as the lots can have for transits
function movers(d,now,orb=null){
  const all=contacts(d,now,orb).filter(m=>!OPPOSITE[m.body]);      // the Ascendant or Midheaven already speaks for the angle across from it
  // of the goddesses, only the one closest to exact speaks
  const voice=all.filter(m=>goddesses.includes(m.body)).sort((a,b)=>a.off-b.off)[0];
  return all.filter(m=>m===voice||!goddesses.includes(m.body)).sort((a,b)=>a.line-b.line||a.off-b.off);
}
function reading(d,now,orb=null){
  const s=Math.floor(d/30), dec=Math.floor(d/10), inSign=d%30;
  const rank=[2,5,8][s%3]+Math.floor(inSign/10);
  const {v}=seat(d), moved=movers(d,now,orb), lines=[...new Set(moved.map(m=>m.line))];
  const changed=lines.reduce((x,line)=>x^(1<<(6-line)),v);
  return {d,s,inSign,moved,lines,now:hex(v),next:lines.length?hex(changed):null,shadow:hex(63-v),
    card:`${rank} of ${suits[s%4]}`,major:majors[s],ruler:rulers[dec%7]};
}
const degName=d=>`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}° (wheel degree ${Math.floor(d)+1})`;

const planets="Sun,Moon,Mercury,Venus,Mars,Jupiter,Saturn,Uranus,Neptune,Pluto".split(",");
const goddesses=["Ceres","Pallas","Juno","Vesta"], nodes=["North Node","South Node"], minor=["Chiron",...goddesses,"Lilith",...nodes], bodies=[...planets,...minor];
const points=[...planets,"Ascendant","Midheaven",...minor];
// The angles across from those two, which a birth chart can show or leave out. They are worked out, never entered. Opposite degrees rest on
// the same line number and share their aspects, so these two are read like any placement but move no line and are counted nowhere twice.
const OPPOSITE={Descendant:"Ascendant",IC:"Midheaven"}, opposites=Object.keys(OPPOSITE), angleNames=["Ascendant","Descendant","Midheaven","IC"];
const everyPoint=[...planets,...angleNames,...minor];
const withOpposites=chart=>Object.fromEntries(everyPoint.map(n=>[n,OPPOSITE[n]?chart[OPPOSITE[n]]==null?null:mod(chart[OPPOSITE[n]]+180):chart[n]]).filter(x=>x[1]!=null));
const withoutOpposites=chart=>Object.fromEntries(Object.entries(chart).filter(([n])=>!OPPOSITE[n]));
// A contact with one end of an axis is also one with the other, so it is told once: as a conjunction with the near end where the chart shows it
const toldHere=(chart,natal,aspect)=>OPPOSITE[natal]?aspect==="conjunct":!(aspect==="opposite"&&opposites.some(n=>OPPOSITE[n]===natal&&chart[n]!=null));
const outer=["Jupiter","Saturn","Uranus","Neptune","Pluto","Chiron"];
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
  return onOrbit(a,e,I,L-w,w-O,O);
}
// Chiron and the asteroids: follow the orbits known just before and just after, and blend from one to the other
function small(n,T){
  const {start,step}=ORBITS, all=ORBITS[n], at=(T*36525+2451545-start)/step, i=Math.max(0,Math.min(all.length-2,Math.floor(at))), t=Math.max(0,Math.min(1,at-i));
  const [p,q]=[i,i+1].map(k=>{const [a,e,I,M,w,O]=all[k];return onOrbit(a,e,I,M+(at-k)*step*.9856076686/a**1.5,w,O)});
  return p.map((x,k)=>x+(q[k]-x)*t);
}
// Mean Black Moon Lilith: the average place of the Moon's farthest point from the Earth, brought from the Moon's tilted path onto the zodiac
function lilith(T){
  const far=263.3532465+4069.0137287*T-.01032*T*T-T**3/80053, node=125.0445479-1934.1362891*T+.0020754*T*T, u=far-node;
  return mod(node+Math.atan2(sin(u)*cos(5.145396),cos(u))/R);
}
// The mean north node: where the Moon's path rises through the zodiac. It moves backwards, about 19° a year. The south node is always exactly
// opposite, and opposite degrees fall on the same line of their hexagrams, so the two always stand on one line and move it together.
const node=T=>mod(125.0445479-1934.1362891*T+.0020754*T*T+T**3/467441);
// a, e, inclination, mean anomaly, argument of perihelion, node
function onOrbit(a,e,I,anomaly,p,O){
  const M=mod(anomaly)*R;let E=M;
  for(let k=0;k<8;k++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));
  const x=a*(Math.cos(E)-e), y=a*Math.sqrt(1-e*e)*Math.sin(E);
  const u=x*cos(p)-y*sin(p), v=x*sin(p)+y*cos(p);
  return [u*cos(O)-v*sin(O)*cos(I), u*sin(O)+v*cos(O)*cos(I)];
}
// who: only these, where many moments are asked for
function sky(date,who=bodies){
  const T=(date/864e5+2440587.5-2451545)/36525, E=helio("Earth",T), out={};
  for(const n of who){
    if(n==="Moon"){
      const M=134.963+477198.868*T,D=297.850+445267.112*T;
      out[n]=mod(218.316+481267.881*T+6.289*sin(M)+1.274*sin(2*D-M)+.658*sin(2*D)+.214*sin(2*M)-.186*sin(357.529+35999.05*T)-.114*sin(2*(93.272+483202.018*T)));
    }else if(n==="Lilith")out[n]=lilith(T);
    else if(nodes.includes(n))out[n]=mod(node(T)+(n==="South Node"?180:0));
    else{
      const P=n==="Sun"?[0,0]:minor.includes(n)?small(n,T):helio(n,T);
      out[n]=mod(Math.atan2(P[1]-E[1],P[0]-E[0])/R+1.397*T);
    }
  }
  return out;
}
/* Retrograde: seen from Earth, a planet appears to move backwards for a while. The Sun, Moon and Lilith's mean point never do,
   and the mean nodes always do, so none of those is ever marked. It has no part in which lines move. */
const turners=[...planets.slice(2),"Chiron",...goddesses];
const RETRO="Retrograde (Rx): seen from Earth, it appears to move backwards through the zodiac. Its themes are traditionally read as turned inward, or gone over again.";
let retroAt=null, retroWas=null;                        // the last answer, as the wheel asks often
function retrogrades(date){
  const hour=Math.round(date/36e5);if(hour===retroAt)return retroWas;
  const a=sky(new Date((hour-6)*36e5)), b=sky(new Date((hour+6)*36e5));
  retroAt=hour;return retroWas=new Set(turners.filter(n=>mod(b[n]-a[n])>180));
}
// A position typed as "15 Cancer 20 Rx", or with R, ℞ or retrograde after it
const saysRetro=t=>/℞|(^|[^a-z])r(x|etro(grade)?)?(?![a-z])/i.test(t);
// The moment a chart was drawn for, found from its placements alone, or null if no moment from 1800 to 2050 fits them all.
// The Sun gives the day of the year, and the slower planets the year.
function momentOf(map){
  const known=turners.filter(n=>map[n]!=null);if(map.Sun==null||known.length<4)return null;
  let best=null;
  for(let y=1799;y<=2050;y++){
    let t=Date.UTC(y,2,20,12)+map.Sun/360*365.2422*864e5, s;
    for(let i=0;i<4;i++){s=sky(new Date(t));t+=(mod(map.Sun-s.Sun+180)-180)/.98565*864e5}
    const off=Math.max(...known.map(n=>gap(map[n],s[n])));
    if(off<=1.5&&(!best||off<best.off))best={off,date:new Date(t)};
  }
  return best&&best.date;
}
// Fixed stars: ecliptic longitude in 2000, and what tradition gives them. Only a Yang or Yin cast meets them,
// only by conjunction, and they never move a line: they hardly shift, so they would favour the same lines for good.
const STAR_ORB=2, STARS={
Algol:[56.168,"facing what is feared, and the strength in it"],
Aldebaran:[69.789,"integrity, courage and beginnings"],
Sirius:[104.082,"brilliance, devotion and the sacred in the ordinary"],
Regulus:[149.829,"leadership and honour, kept by letting go of revenge"],
Spica:[203.841,"gifts, skill and protection"],
Antares:[249.762,"passion, intensity and going all the way"]};
function starsNear(d,date){
  const T=(date/864e5+2440587.5-2451545)/36525;
  return Object.entries(STARS).map(([name,[lon,theme]])=>{const at=mod(lon+1.397*T);return {name,theme,at,off:gap(d,at)}}).filter(s=>s.off<=STAR_ORB);
}
const fmt=d=>{const m=Math.floor(mod(d)*60+1e-6)%21600;return `${Math.floor(m/60)%30} ${signs[Math.floor(m/1800)]} ${String(m%60).padStart(2,"0")}`};
function parse(t){
  const n=(t.match(/\d+(\.\d+)?/g)||[]).map(Number), w=t.match(/[a-z]{3,}/i);
  if(!n.length)return null;
  if(!w)return n[0]<360?n[0]:null;
  const s=signs.findIndex(x=>x.slice(0,3).toLowerCase()===w[0].slice(0,3).toLowerCase());
  return s<0||n[0]>=30?null:s*30+n[0]+(n[1]||0)/60;
}
// A position as a person types it. A whole degree is the one it names: 23 Taurus, or 23 Taurus 00, is the 23rd degree, and 23 Taurus 01 is
// in the 24th. So a whole one is placed a hair before its end, too little to show or to change any aspect. 0 Taurus is where the 1st begins.
const HAIR=1e-8;
function typed(t){
  const last=t.match(/^\s*30(?:\s*°)?\s*([a-z]{3,})\s*(?:00?)?\s*$/i), d=last?parse("0 "+last[1])+30:parse(t);if(d==null||last&&parse("0 "+last[1])==null)return null;
  const whole=Math.round(d);return Math.abs(d-whole)<1e-6&&(last||whole%30)?whole-HAIR:d;
}
const gap=(a,b)=>{const x=Math.abs(mod(a-b));return x>180?360-x:x};

// how the two casts meet, within 6°
function aspect(a,b){
  let x=Math.abs(a-b); if(x>180)x=360-x;
  const t=[[0,"Conjunction: the two responses speak as one. Read them together."],[60,"Sextile: an opening exists if you act on it."],[90,"Square: friction. The two responses work against each other."],[120,"Trine: support flows. Watch for complacency."],[180,"Opposition: you are facing the other half. Look for balance."]].find(([g])=>Math.abs(x-g)<=6);
  return {name:t?["conjunction","sextile","square","trine","opposition"][[0,60,90,120,180].indexOf(t[0])]:"none",apart:x,off:t?Math.abs(x-t[0]):null,title:`How they meet (${x.toFixed(1)}° apart)`,text:t?t[1]:"No major aspect: the two move independently. Read Yin first, as the response to your question, then let Yang answer it in its own terms."};
}

// the lines in words
const still=`Still. No planet is within ${LINE_ORB}° of an aspect to this degree, nor Chiron, Lilith, an asteroid or a lunar node within ${MINOR_ORB}°, so no line moves. Read this hexagram on its own.`;
const cause=m=>`${theName(m.body)}, ${m.aspect} (${m.off.toFixed(1)}° off)`;
// one entry per moving line, with every planet that moves it
const changes=r=>r.lines.map(line=>`Line ${line} moves: ${r.moved.filter(m=>m.line===line).map(cause).join("; ")}`);

/* ---------- aspects to the sky, and the patterns they make ---------- */

const theName=b=>["Sun","Moon",...angleNames,...nodes].includes(b)?"the "+b:b;
// one line for each body in aspect, closest first
const aspectLines=(d,now,orb)=>aspectList(d,now,orb).map(x=>x.text);
function aspectList(d,now,orb=null){
  const moving=movers(d,now).map(m=>m.body), voice=moving.find(b=>goddesses.includes(b));
  return contacts(d,now,orb).sort((a,b)=>a.off-b.off).map(c=>({body:c.body,text:`${c.aspect[0].toUpperCase()+c.aspect.slice(1)} ${theName(c.body)} at ${fmt(now[c.body])}: exact at ${fmt(c.exact)}, ${c.off.toFixed(1)}° off. ${moving.includes(c.body)?`Moves line ${c.line}.`:c.off>lineOrb(c.body)?"Too wide to move a line.":OPPOSITE[c.body]?`Counted with ${theName(OPPOSITE[c.body])}, across from it.`:`Moves no line, as ${voice} is closer.`}`}));
}
// The corners that must be filled for each pattern, counted round the wheel from the cast, which is itself a corner.
const PATTERNS=[
  ["Grand sextile",[[60,120,180,240,300]],"six points in even flow, with many openings at once"],
  ["Grand cross",[[90,180,270]],"tension from four sides, asking for a steady centre"],
  ["Kite",[[120,180,240],[60,120,240],[120,240,300],[60,180,300]],"a grand trine with one point opposite, which gives its ease a direction"],
  ["Mystic rectangle",[[60,180,240],[120,180,300]],"two oppositions held together by trines and sextiles"],
  ["Grand trine",[[120,240]],"a closed circle of support, easy to rest in"],
  ["T-square",[[90,270],[90,180],[180,270]],"an opposition that presses on the point between"]];
// Patterns made with minor aspects: the inconjunct (150°), quintile (72°), biquintile (144°) and semi-square (45°). They are only named and drawn.
// These aspects are not in ASPECTS, so they never move a line. Corners are counted from the tip or middle, where there is one.
// orb: for every placement alike, as Chiron's or a node's narrow orb would hide most of theirs. most: how far a chosen orb can widen it, because
// a biquintile and an inconjunct are only 6° apart.
const MINOR_PATTERNS=[
  ["Grand quintile",[72,144,216,288],"a rare five-pointed star, of gifts that feed one another",{orb:2,most:3}],
  ["Yod",[150,210],"two that work well together both press on the tip, which has to keep adjusting",{orb:3,most:10,tip:"at the tip"}],
  ["Golden yod",[144,216],"two creative gifts that find their outlet at the tip",{orb:2,most:3,tip:"at the tip"}],
  ["Quintile triangle",[72,288],"a creative gift, carried by the one in the middle",{orb:2,most:3,tip:"in the middle"}],
  ["Semi-square triangle",[45,315],"a square with its friction gathered in the middle, small but persistent",{orb:2,most:3,tip:"in the middle"}]];
const CAST="this cast";
// Only the largest patterns: a grand cross is not also reported as three T-squares.
function patternsAt(d,now){
  const all=contacts(d,now), full=new Set(all.map(c=>c.corner));
  const found=PATTERNS.flatMap(([name,shapes,meaning])=>shapes.filter(s=>s.every(c=>full.has(c))).map(corners=>({name,corners,meaning})));
  const large=found.filter(p=>!found.some(q=>q.corners.length>p.corners.length&&p.corners.every(c=>q.corners.includes(c)))).map(p=>{
    const at=p.corners.map(c=>all.filter(x=>x.corner===c)), missing=p.name==="T-square"?[90,180,270].find(c=>!p.corners.includes(c)):null;
    return {...p,at,lines:[...new Set(at.flat().map(x=>x.line))].sort(),open:missing===null?null:mod(d+missing)};
  });
  const small=shapesIn({[CAST]:d,...now},[],null,CAST).map(p=>{
    const at=p.slots.filter(s=>s[0]!==CAST).map(s=>s.map(body=>({body,line:seat(now[body]).line})));
    return {name:p.name,meaning:p.meaning,at,lines:[...new Set(at.flat().map(x=>x.line))].sort(),open:null,edges:p.edges,words:`${p.name} ${p.text} Its minor aspects move no lines.`};
  });
  return [...large,...small];
}
const patternLines=(d,now)=>patternsAt(d,now).map(p=>p.words??`${p.name} with ${join(p.at.map(g=>g.map(x=>theName(x.body)).join(" or ")))}, ${p.lines.length>1?`on lines ${join(p.lines)}`:`all on line ${p.lines[0]}`}: ${p.meaning}.${p.open===null?"":` The open corner, which would make it a grand cross, is ${fmt(p.open)}.`}${bothNodes(p.name,p.at.flat().map(x=>x.body))}`);
// Every pattern in a birth chart, once each. orb: how close every aspect in it must be, for all placements alike; without one, 3.5°.
// Placements that could stand in for each other at one corner share it: [["Sun","Mercury"],["Mars"],["Pluto"]].
const chartPatterns=(chart,orb=null)=>shapesIn(withoutOpposites(chart),PATTERNS,orb);
// large and small: which patterns to look for, of PATTERNS and of the minor ones. must: a placement every pattern has to include
function shapesIn(chart,large,orb=null,must=null,small=MINOR_PATTERNS){
  const all=Object.keys(chart), seen=new Set;
  let found=[];
  for(const [name,shapes,meaning,own] of [...large,...small.map(([n,s,m,o])=>[n,[s],m,o])])for(const shape of shapes)for(const from of all){
    const corners=[0,...shape], limit=own?orb===null?own.orb:Math.min(orb,own.most):orb??LINE_ORB, near=(a,b,c)=>gap(chart[b]-chart[a],c)<=limit+1e-7;
    (function fill(who){
      if(who.length<corners.length){for(const n of all)if(!who.includes(n)&&who.every((w,i)=>near(w,n,corners[who.length]-corners[i])))fill([...who,n]);return}
      if(must&&!who.includes(must))return;
      const key=name+[...who].sort();if(seen.has(key))return;seen.add(key);
      // a corner is known by the aspects it makes to the others, such as the point of a T-square, square to both
      found.push({name,meaning,tip:own?.tip,slots:who.map((w,i)=>({corner:corners[i],role:corners.map(c=>gap(c,corners[i])).sort((x,y)=>x-y).join(),who:[w]}))});
    })([from]);
  }
  const names=p=>p.slots.flatMap(s=>s.who);
  found=found.filter(p=>!found.some(q=>q.slots.length>p.slots.length&&names(p).every(n=>names(q).includes(n))));
  const id=s=>s.role+":"+[...s.who].sort();
  // repeated until nothing changes, as one merge can make another possible
  for(let more=true;more;){more=false;for(let i=0;i<found.length;i++)for(let j=i+1;j<found.length;j++){
    const p=found[i], q=found[j];if(p.name!==q.name)continue;
    const mine=p.slots.filter(s=>!q.slots.some(x=>id(x)===id(s))), other=q.slots.filter(s=>!p.slots.some(x=>id(x)===id(s)));
    if(mine.length!==1||other.length!==1||mine[0].role!==other[0].role)continue;
    mine[0].who=[...new Set([...mine[0].who,...other[0].who])];found.splice(j,1);j=i;more=true;
  }}
  return found.map(p=>{
    const at=p.slots.map(s=>chart[s.who[0]]), tip=p.name==="T-square"?p.slots.findIndex(s=>s.role==="0,90,90"):-1;
    const edges=at.flatMap((from,i)=>at.slice(i+1).map((to,j)=>{const x=gap(p.slots[i].corner,p.slots[i+1+j].corner);return {from,to,hard:x===90||x===180,minor:!ASPECTS.some(([a])=>a===x)}}));
    const say=s=>s.who.map(theName).join(" or ");
    if(p.tip){                                                          // the tip or middle is always the first corner
      const [top,...rest]=p.slots;
      return {name:p.name,meaning:p.meaning,slots:p.slots.map(s=>s.who),who:names(p),edges,text:`with ${say(top)} ${p.tip}, between ${join(rest.map(say))}: ${p.meaning}.${p.name==="Yod"?` The point opposite the tip, where it can find release, is ${fmt(at[0]+180)}.`:""}`};
    }
    return {name:p.name,meaning:p.meaning,slots:p.slots.map(s=>s.who),who:names(p),edges,text:`between ${join(p.slots.map(say))}: ${p.meaning}.${tip<0?"":` The open corner is ${fmt(at[tip]+180)}.`}${bothNodes(p.name,names(p))}`};
  }).sort((x,y)=>y.slots.length-x.slots.length);
}
const bothNodes=(name,who)=>name==="T-square"&&nodes.every(n=>who.includes(n))?" The two nodes are always opposite, so this is a square to both ends of the nodal path.":"";
// a placement is not in aspect to itself, nor one node or angle to the one across from it, as they are opposite in every chart
const itself=(n,own)=>n===own||nodes.includes(n)&&nodes.includes(own)||OPPOSITE[n]===own||OPPOSITE[own]===n;
const without=(map,name)=>Object.fromEntries(Object.entries(map).filter(([n])=>!itself(n,name)));
// a body's own hexagram, with the lines the rest of its map moves: the rest of the sky, or the rest of a birth chart
const ownReading=(map,name)=>reading(map[name],without(map,name));
// What several placements in one hexagram turn it into: those with the same moving lines arrive at the same place, so they are told together.
// list: [{name, r}], r being each one's own reading
function turns(list){
  const out=[];for(const {name,r} of list)if(r.next){let e=out.find(e=>e.next.n===r.next.n);if(!e)out.push(e={next:r.next,lines:[...r.lines],who:[],by:[]});e.who.push(name);e.by.push(r)}
  return out;
}
// How many placements move a line. The two nodes always act as one, so they count once.
const weigh=who=>{const all=new Set(who);return all.size-(nodes.every(n=>all.has(n))?1:0)};
const movedBy=who=>`moved by ${weigh(who)}${nodes.every(n=>who.includes(n))?" (the two nodes count once)":""}`;
// What moves each line of one of those: said once where it is the same for every placement, and for each in turn where it is not.
function turnCauses({lines,who,by}){
  const on=(r,l)=>r.moved.filter(m=>m.line===l), from=(r,l)=>`${movedBy(on(r,l).map(m=>m.body))}: ${ASPECTS.map(([,a])=>[a,on(r,l).filter(m=>m.aspect===a).map(m=>theName(m.body))]).filter(x=>x[1].length).map(([a,b])=>`${join(b)}, ${a}`).join("; ")}`;
  return lines.flatMap(l=>{const said=by.map(r=>from(r,l));return said.every(t=>t===said[0])?[`Line ${l}, ${said[0]}`]:said.map((t,i)=>`Line ${l} for ${theName(who[i])}, ${t}`)});
}
// A hexagram seen whole: every line that moves for any placement in it, moved once however many times it is moved, and who moves it for whom.
// list: [{name, r}] of placements in the same hexagram. Gives null when nothing moves.
function overall(list){
  const lines=[...new Set(list.flatMap(x=>x.r.lines))].sort(), now=list[0]?.r.now;if(!lines.length)return null;
  return {now,next:hex(lines.reduce((v,l)=>v^(1<<(6-l)),now.v)),lines:lines.map(line=>{
    const by=[];for(const {name,r} of list)for(const m of r.moved)if(m.line===line){let e=by.find(e=>e.body===m.body);if(!e)by.push(e={body:m.body,to:[]});e.to.push(name)}
    const groups=[];for(const {body,to} of by.sort((a,b)=>b.to.length-a.to.length)){let g=groups.find(g=>g.to.join()===to.join());if(!g)groups.push(g={to,who:[]});g.who.push(body)}
    return {line,count:weigh(by.map(x=>x.body)),text:`Line ${line}, ${movedBy(by.map(x=>x.body))}: ${groups.map(g=>`${join(g.who.map(theName))}, for ${join(g.to.map(theName))}`).join("; ")}`};
  })};
}
// What each placement gives: which others' lines it moves, by what those lines turn into. A yang line it moves turns to yin.
// It always moves the line number it rests on itself. map: the sky, or a birth chart; gives {name: {line, yin: [names], yang: [names]}}
function gives(map){
  const out=Object.fromEntries(points.filter(n=>map[n]!=null).map(n=>[n,{line:seat(map[n]).line,yin:[],yang:[]}]));
  for(const n of Object.keys(out)){const {v}=seat(map[n]);for(const m of movers(map[n],without(map,n)))out[m.body][isYang(v,m.line)?"yin":"yang"].push(n)}
  for(const n of opposites)if(map[n]!=null&&out[OPPOSITE[n]])out[n]=out[OPPOSITE[n]];      // the same lines, by the same aspects seen from across
  return out;
}
// which way one leans: "yin", "yang", "even", or null where it gives nothing
const leans=g=>g.yin.length+g.yang.length?g.yin.length===g.yang.length?"even":g.yin.length>g.yang.length?"yin":"yang":null;
// All of it together. The nodes act as one, so what both give is counted once.
function givenIn(all){
  const sum={yin:0,yang:0}, both=nodes.every(n=>all[n]);
  for(const [n,g] of Object.entries(all))if(!(both&&n===nodes[1])&&!OPPOSITE[n])for(const k of ["yin","yang"])sum[k]+=g[k].length;
  return sum;
}
// How astrology has traditionally spoken of each, after Ptolemy. It has no part in any calculation.
const NATURES={
  ...Object.fromEntries(["Sun","Mars","Jupiter","Saturn"].map(n=>[n,"Traditionally yang (masculine)."])),
  ...Object.fromEntries(["Moon","Venus"].map(n=>[n,"Traditionally yin (feminine)."])),
  Mercury:"Traditionally both yin and yang: it takes after whatever it is with.",
  ...Object.fromEntries(["Uranus","Neptune","Pluto"].map(n=>[n,"Neither yin nor yang by tradition, as it was discovered long after. Modern astrologers differ."])),
  Chiron:"Neither yin nor yang by tradition, as it was discovered in 1977. In myth, a male centaur.",
  ...Object.fromEntries(goddesses.map(n=>[n,"Yin (feminine) by its name, that of a goddess. A modern association."])),
  Lilith:"Yin (feminine) by its name, that of a woman in legend. A modern association."};
/* Essential dignities: the signs each planet rules, and the one it is exalted in, numbered from Aries.
   Detriment is opposite a sign it rules, and fall opposite its exaltation. They have no part in any calculation. */
const HOMES={Sun:[[4],0],Moon:[[3],1],Mercury:[[2,5],5],Venus:[[1,6],11],Mars:[[0,7],9],Jupiter:[[8,11],3],Saturn:[[9,10],6]};
// The modern rulers give four signs to planets found since, and leave the exaltations as they were: the newer ones have none agreed.
const MODERN={...HOMES,Mercury:[[2],5],Mars:[[0],9],Jupiter:[[8],3],Saturn:[[9],6],Uranus:[[10],null],Neptune:[[11],null],Pluto:[[7],null],Ceres:[[5],null]};
let rulership="traditional";                               // which of the two is in use, chosen in Setup
const setRulers=v=>{rulership=v==="modern"?"modern":"traditional"};
const DIGNITIES={domicile:"it rules this sign, and is at home and acts freely",exaltation:"an honoured guest, and seen at its best",
  detriment:"opposite a sign it rules, so it works on unfamiliar ground",fall:"opposite its exaltation, so it has to work harder to be heard"};
// which of them a planet has at a degree. By the traditional rulers, Mercury has two at once in Virgo, and in Pisces.
function dignities(name,d){
  const homes=homesNow();if(!homes[name])return [];
  const [rules,high]=homes[name], s=Math.floor(mod(d)/30), across=(s+6)%12;
  return [rules.includes(s)&&"domicile",high===s&&"exaltation",rules.includes(across)&&"detriment",high===across&&"fall"].filter(Boolean);
}
// in a few words for a list, and as a sentence for a card
const dignityShort=(name,d)=>dignities(name,d).map(k=>`in ${k}`).join(" and ");
const dignityWords=(name,d)=>dignities(name,d).map(k=>`In ${k} in ${signs[Math.floor(mod(d)/30)]}: ${DIGNITIES[k]}.`).join(" ");
// which planet rules a sign (Aries is 0), and which signs a planet rules, by the rulers in use
const homesNow=()=>rulership==="modern"?MODERN:HOMES;
const rulerOf=s=>Object.keys(homesNow()).find(n=>homesNow()[n][0].includes(s));
const ruledBy=name=>homesNow()[name]?.[0]??[];
/* Yin and yang as modalities. What a planet does in a chart gives it a state, and each state is read as a modality:
   more lines turned to yin is mutable, more to yang is cardinal, and fixed is either as many of each or none at all.
   This pairing is the wheel's own, and has no part in which lines move. */
const STATES={yin:["Yin","Mutable"],yang:["Yang","Cardinal"],even:["Balanced","Fixed"],none:["Unchanging","Fixed"]};
const modeOf=s=>modes[s%3];
// For each placement: its state, the modality of the signs it rules, of the sign it is in and of the sign that sign's ruler is in,
// the aspects through which it turns others' lines (turns: "yin", "yang", or null where it turns none), and its own hexagram.
// orb: how wide an aspect may be to be listed; the ones that turn a line always are
function yinYang(map,orb=LINE_ORB){
  const all=gives(map);
  return Object.entries(all).map(([name,g])=>{
    const sign=Math.floor(map[name]/30), ruler=rulerOf(sign), at=map[ruler], state=leans(g)??"none", r=ownReading(map,name);
    const links=Object.keys(all).filter(n=>!itself(n,name)&&!OPPOSITE[n]).flatMap(to=>contacts(map[to],{[name]:map[name]},Math.max(orb,lineOrb(name))).map(c=>({to,aspect:c.aspect,off:c.off,turns:g.yin.includes(to)?"yin":g.yang.includes(to)?"yang":null})));
    return {name,sign,state,mode:STATES[state][1],line:g.line,yin:g.yin.length,yang:g.yang.length,rules:ruledBy(name),ruler,rulerSign:at==null?null:Math.floor(at/30),
      links:links.sort((a,b)=>a.off-b.off),r,received:r.moved.map(m=>({...m,turns:isYang(r.now.v,m.line)?"yin":"yang"}))};
  });
}
/* Dispositors: each placement answers to the planet that rules its sign, that one to the ruler of its own, and so on.
   Every chain ends in a planet in its own sign ("final"), two in each other's ("mutual"), a longer "loop", or a ruler not entered ("open").
   All that end in the same place are one tree. names: which placements to follow; their rulers are followed whatever they are.
   Gives {to: {name: ruler}, trees: [{kind, heads, members}], rank: [{name, direct, reach}]}. heads: where the tree ends, each ruled by the next. */
function dispositors(map,names=Object.keys(map)){
  const to={}, trees=[], follow=n=>{if(map[n]!=null&&!to[n]){to[n]=rulerOf(Math.floor(map[n]/30));follow(to[n])}};
  names.forEach(follow);
  const all=everyPoint.filter(n=>to[n]);
  const chain=n=>{const seen=[n];for(let x=to[n];x&&!seen.includes(x);x=to[x])seen.push(x);return seen};
  for(const n of all){
    const path=chain(n), last=path.at(-1), heads=to[last]?path.slice(path.indexOf(to[last])):[last];
    let tree=trees.find(t=>t.heads.includes(last));
    if(!tree)trees.push(tree={kind:!to[last]?"open":["final","mutual"][heads.length-1]??"loop",heads,members:[]});
    tree.members.push(n);
  }
  const rank=[...new Set(Object.values(to))].map(name=>({name,direct:all.filter(n=>n!==name&&to[n]===name),reach:all.filter(n=>n!==name&&chain(n).includes(name)).length}))
    .filter(x=>x.direct.length).sort((a,b)=>b.reach-a.reach||b.direct.length-a.direct.length);
  return {to,trees:trees.sort((a,b)=>b.members.length-a.members.length),rank};
}
/* The seven Hermetic lots, after Paulus of Alexandria. Each measures the way from one point to another and lays it off from the Ascendant:
   [name, its planet, from, to, theme, symbol]. By night the way is measured in reverse. The later five need Fortune or Spirit first.
   Fortune's symbol is the usual one; the others have none agreed, and are this wheel's own. */
const ring="M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0Z";
const LOTS=[
  ["Fortune","Moon","Sun","Moon","the body, livelihood, and what comes to you unasked",ring+"M6 6L18 18M18 6L6 18"],
  ["Spirit","Sun","Moon","Sun","the mind, intention, and what you choose to do",ring+"M12 1.5V22.5"],
  ["Eros","Venus","Spirit","Venus","desire, friendship, and what you are drawn to","M12 20.5C4 14.5 3.5 10 3.5 8.2A4.3 4.3 0 0 1 12 6.8A4.3 4.3 0 0 1 20.5 8.2C20.5 10 20 14.5 12 20.5Z"],
  ["Necessity","Mercury","Mercury","Fortune","constraint, struggle, and what binds you","M6 3H18L6 21H18Z"],
  ["Courage","Mars","Mars","Fortune","boldness, risk, and what you will fight for","M9 6L12 2L15 6M12 2V16M7 16H17M12 16V22"],
  ["Victory","Jupiter","Spirit","Jupiter","trust, help, and what goes well","M12 2.5L17.9 20.2L2.6 9.3H21.4L6.1 20.2Z"],
  ["Nemesis","Saturn","Saturn","Fortune","limits, endings, and what is hidden","M12 3V21M8 21H16M4 7H20M4 7L1.5 13.5H6.5ZM20 7L17.5 13.5H22.5Z"]];
// {day, lots: [{name, planet, from, to, theme, path, d}]} of a birth chart, or null without the Ascendant, Sun and Moon. d is null where a planet is missing.
// It is a day chart when the Sun is above the horizon, the line from the Ascendant to the Descendant.
function lotsOf(map){
  const {Ascendant:asc,Sun,Moon}=map;if(asc==null||Sun==null||Moon==null)return null;
  const day=mod(Sun-asc)>=180, at={...map};
  return {day,lots:LOTS.map(([name,planet,a,b,theme,path])=>{
    const [from,to]=day?[a,b]:[b,a], d=at[from]==null||at[to]==null?null:mod(asc+at[to]-at[from]);at[name]=d;
    return {name,planet,from,to,theme,path,d};
  })};
}
// the lots of a birth chart that a degree falls on, closest first: within a degree either way
const LOT_NEAR=1;
const lotsAt=(map,d)=>(lotsOf(map)?.lots||[]).filter(l=>l.d!=null&&gap(d,l.d)<=LOT_NEAR).sort((a,b)=>gap(d,a.d)-gap(d,b.d));
// What a reading's moving lines turn to. A lot is a place and not a body, so it turns no lines: its state is what it receives.
// {yin, yang: the line numbers turned to each, state, before, after: [yin lines, yang lines] of the hexagram}
function received(r){
  const count=v=>{const yang=[1,2,3,4,5,6].filter(l=>isYang(v,l)).length;return [6-yang,yang]};
  const yin=r.lines.filter(l=>isYang(r.now.v,l)).sort(), yang=r.lines.filter(l=>!isYang(r.now.v,l)).sort();
  return {yin,yang,state:leans({yin,yang})??"none",before:count(r.now.v),after:count((r.next??r.now).v)};
}
// Every hexagram a chart rests in, most shared first and then in order round the wheel; and those the placements become when the chart moves their lines.
function chartHexagrams(chart){
  const rest=[], next=[], still=[], ring=n=>HEX_RING.findIndex(x=>x.n===n);
  const put=(list,h,x)=>{let e=list.find(e=>e.h.n===h.n);if(!e)list.push(e={h,on:[]});e.on.push(x)};
  for(const [name,d] of Object.entries(chart)){const r=ownReading(chart,name);put(rest,r.now,{name,line:seat(d).line});if(r.next)put(next,r.next,{name,from:r.now.n,lines:r.lines});else still.push(name)}
  for(const l of [rest,next])l.sort((a,b)=>b.on.length-a.on.length||ring(a.h.n)-ring(b.h.n));
  return {rest,next,still};
}
// Three or more placements within 5°, all of them counted alike.
const STELLIUM=5;
function stelliums(chart){
  const here=Object.keys(chart), groups=here.map(a=>here.filter(b=>mod(chart[b]-chart[a]+1e-7)<=STELLIUM+2e-7).sort((x,y)=>mod(chart[x]-chart[a]+1e-7)-mod(chart[y]-chart[a]+1e-7))).filter(g=>g.length>2);
  return groups.filter((g,i)=>!groups.some((h,j)=>i!==j&&g.every(n=>h.includes(n))&&(h.length>g.length||j<i))).map(who=>{
    const from=chart[who[0]], to=chart[who.at(-1)], hexagrams=[];      // in order along the wheel; 5° can touch no more than two
    for(const n of who){const s=seat(chart[n]), h=hex(s.v);let e=hexagrams.find(x=>x.h.n===h.n);if(!e)hexagrams.push(e={h,on:[]});e.on.push({name:n,line:s.line})}
    return {who,from,to,wide:mod(to-from),hexagrams};
  }).sort((x,y)=>x.from-y.from);
}
// The lines of a pattern, as pairs of degrees: from the cast and between the planets. hard: a square or an opposition. minor: a minor aspect.
// The patterns of two casts side by side: {yin, yang: [{name, bodies, lines}], names, bodies}, the last two being what both share
function patternsOfBoth(yin,yang,now){
  const of=d=>patternsAt(d,now).map(p=>({name:p.name,bodies:[...new Set(p.at.flat().map(x=>x.body))],lines:p.lines})), a=of(yin), b=of(yang), all=(l,f)=>[...new Set(l.flatMap(f))], both=f=>all(a,f).filter(x=>all(b,f).includes(x));
  return {yin:a,yang:b,names:both(p=>p.name),bodies:both(p=>p.bodies)};
}
function patternEdges(d,now,p){
  if(p.edges)return p.edges;
  const spots=[[0,d],...p.corners.map((c,i)=>[c,now[[...p.at[i]].sort((a,b)=>a.off-b.off)[0].body]])];
  return spots.flatMap(([c,from],i)=>spots.slice(i+1).flatMap(([e,to])=>{const apart=gap(c,e);return ASPECTS.some(([a])=>a===apart)?[{from,to,hard:apart===90||apart===180}]:[]}));
}
// the planets' symbols, drawn on a 24 by 24 grid, because phones often have no letters for the asteroids
const dot=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`, cross="V22M8 18H16";
const GLYPHS={Sun:dot(12,12,8.5)+dot(12,12,.9),Moon:"M16 3.5A8.7 8.7 0 1 0 16 20.5A10.5 10.5 0 0 1 16 3.5Z",
  Mercury:dot(12,10,4)+"M7.5 1.8A4.5 4.5 0 0 0 16.5 1.8M12 14"+cross,Venus:dot(12,8,5.3)+"M12 13.3"+cross,Mars:dot(10,14,6)+"M14.3 9.7L20 4M14.5 4H20V9.5",
  Jupiter:"M6 7.5C6 2.5 12.5 2.5 12.5 7.5C12.5 12 8.5 14 5 16.5H19.5M16 5V21.5",Saturn:"M8 2.5V17M4.8 6.5H12.5M8 12C10 8.5 16.5 8.5 16.5 12.8C16.5 16 13 17 13.4 19.5C13.7 21.3 15.6 21.6 17.2 20.2",
  Uranus:"M6 3V13M18 3V13M6 8H18M12 3V16"+dot(12,18.7,2.6),Neptune:"M5 4V8A7 7 0 0 0 19 8V4M12 3V21.5M8 18H16",Pluto:dot(12,5,3)+"M5 5.5A7 7 0 0 0 19 5.5M12 12.5"+cross,
  Chiron:"M12 2V13.6M17.5 2.5L12 7.5L17.5 12.5"+dot(12,17.6,4),Ceres:"M7.5 5A5.7 5.7 0 1 1 12 14.3"+cross,Pallas:"M12 2L17 8L12 14L7 8ZM12 14"+cross,
  Juno:"M12 2"+cross+"M6.5 8H17.5M8 4L16 12M16 4L8 12",Vesta:"M4.5 11H8L12 20.5L16 11H19.5M12 13.5C8.5 10.5 11.5 7 12 3C12.5 7 15.5 10.5 12 13.5Z",
  Lilith:"M14.5 2A6.3 6.3 0 1 0 14.5 13.4A7.4 7.4 0 0 1 14.5 2ZM12 14"+cross,
  "North Node":dot(6.5,18,2.7)+dot(17.5,18,2.7)+"M7.6 15.5C2.5 11 4 3.5 12 3.5C20 3.5 21.5 11 16.4 15.5","South Node":dot(6.5,6,2.7)+dot(17.5,6,2.7)+"M7.6 8.5C2.5 13 4 20.5 12 20.5C20 20.5 21.5 13 16.4 8.5",
  Ascendant:"M2.5 18L6.5 6L10.5 18M4 14H9M21 8.6A4.6 5.8 0 1 0 21 15.4",Midheaven:"M2.5 18V6L6.8 12.5L11 6V18M21.5 8.6A4 5.8 0 1 0 21.5 15.4",
  Descendant:"M3 6V18H5.5A5 6 0 0 0 5.5 6ZM21.5 8.6A4.3 5.8 0 1 0 21.5 15.4",IC:"M6 6V18M19 8.6A4.6 5.8 0 1 0 19 15.4"};
// the retrograde sign, small at the lower right of a symbol
const RX="M19.8 26.2V17.7H23A2.4 2.4 0 0 1 23 22.5H19.8M22.4 22.5L26.8 27M26.8 22.8L22.6 27";
const noAspects="No aspects to the sky at the time.";

/* ---------- seasons ---------- */

// Each quarter of the zodiac is a season, from the equinox or solstice that opens it. South of the equator they are reversed.
const SEASONS=[
  {name:"spring",west:"Air, warm and moist, the sanguine temper, childhood",east:"Wood, the east, sprouting"},
  {name:"summer",west:"Fire, hot and dry, the choleric temper, youth",east:"Fire, the south, growing"},
  {name:"autumn",west:"Earth, cold and dry, the melancholic temper, maturity",east:"Metal, the west, gathering in"},
  {name:"winter",west:"Water, cold and moist, the phlegmatic temper, old age",east:"Water, the north, storing"}];
// the 24 solar terms of the Chinese calendar, 15° each, from the spring equinox
const TERMS="Spring Equinox 春分,Clear and Bright 清明,Grain Rain 穀雨,Start of Summer 立夏,Grain Full 小滿,Grain in Ear 芒種,Summer Solstice 夏至,Minor Heat 小暑,Major Heat 大暑,Start of Autumn 立秋,End of Heat 處暑,White Dew 白露,Autumn Equinox 秋分,Cold Dew 寒露,Frost Descent 霜降,Start of Winter 立冬,Minor Snow 小雪,Major Snow 大雪,Winter Solstice 冬至,Minor Cold 小寒,Major Cold 大寒,Start of Spring 立春,Rain Water 雨水,Awakening of Insects 驚蟄".split(",");
function season(d,hemisphere="north"){
  const at=mod(d+(hemisphere==="south"?180:0)), i=Math.floor(at/90), s=SEASONS[i], next=SEASONS[Math.floor(mod(at+45)/90)];
  const growing=at<90||at>=270?"yang":"yin";                  // yang is born at the winter solstice, yin at the summer solstice
  return {i,...s,growing,term:TERMS[Math.floor(at/15)],title:`${["Opening","Heart","Turning"][Math.floor(at%90/30)]} of ${s.name}`,
    light:growing==="yang"?"The light is returning and yang grows.":"The light is waning and yin grows.",
    // the Chinese seasons begin halfway between a solstice and an equinox, half a season before the zodiac's
    ahead:next===s?"":`By the Chinese calendar ${next.name} has begun.`};
}
const seasonLines=x=>[`${x.title}. ${x.light}`,`Western: ${x.west}. Chinese: ${x.east}.`,`Solar term: ${x.term}.${x.ahead?" "+x.ahead:""}`];
// how the season of the Yang cast (b) stands to that of the Yin cast before it (a)
function seasonsMeet(a,b){
  const up=t=>t[0].toUpperCase()+t.slice(1);
  return [`Both casts are in ${a.name}.`,`${up(b.name)} follows ${a.name}: the Yang cast moves the year on.`,`${up(a.name)} and ${b.name} are opposite seasons.`,`${up(b.name)} comes before ${a.name}: the Yang cast looks back to what led here.`][(b.i-a.i+4)%4];
}

/* ---------- Yin-Yang dialogue ---------- */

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
  const calm=[["Yin",m],["Yang",s]].filter(([,r])=>!r.next).map(x=>x[0]);
  const quiet=calm.length?`Still. The ${join(calm)} ${calm.length>1?"casts are":"cast is"} still, so nothing further moves here.`:"Still. The casts share no line that stays the same throughout, so no line moves here.";
  return midpoints(s.d,m.d).map(derived).map(r=>({...r,lines,why:lines.length?why:[quiet],next:lines.length?hex(lines.reduce((v,l)=>v^(1<<(6-l)),r.now.v)):null}));
}
const MIDDLE="Derived from the two casts rather than cast. A line moves here where both casts hold the same energy, before and after their own changes. If either cast is still, so is the midpoint.";
// halfway along the shorter arc; exactly opposite degrees have two such points
function midpoints(a,b){
  const span=mod(b-a), at=x=>Math.round(mod(x)*1e7)/1e7%360, m=at(a+span/2);
  return Math.abs(span-180)<1e-7?[m,at(m+180)].sort((x,y)=>x-y):[span<180?m:at(m+180)];
}
