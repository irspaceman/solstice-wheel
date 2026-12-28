// Where a card, hexagram or degree from another reading sits on the wheel, and what else is found there.
// The numbered cards and sign cards come from the wheel's own tables in core.js. The rest follow the Golden Dawn.

const span=(from,len)=>({from:mod(from),len});
const inside=(d,s)=>mod(d-s.from)<s.len;
const touches=(a,b)=>inside(b.from,a)||inside(a.from,b);
const decans=Array.from({length:36},(_,i)=>derived(i*10));
const PLANET_CARDS={"The Magician":"Mercury","The High Priestess":"Moon","The Empress":"Venus","Wheel of Fortune":"Jupiter","The Tower":"Mars","The Sun":"Sun","The World":"Saturn"};
const ELEMENT_CARDS={"The Fool":"Air","The Hanged Man":"Water","Judgement":"Fire"};
const MAJORS="The Fool,The Magician,The High Priestess,The Empress,The Emperor,The Hierophant,The Lovers,The Chariot,Strength,The Hermit,Wheel of Fortune,Justice,The Hanged Man,Death,Temperance,The Devil,The Tower,The Star,The Moon,The Sun,Judgement,The World".split(",");
const RANKS=["Ace","2","3","4","5","6","7","8","9","10","Page","Knight","Queen","King"];
const DECK=[...MAJORS,...suits.flatMap(s=>RANKS.map(r=>`${r} of ${s}`))];
const signSpans=e=>[0,1,2].map(i=>span((elements.indexOf(e)+i*4)*30,30));

// The planet of a card: its own, or the ruler of its decan. The Golden Dawn gives none to sign cards, element cards, Aces and court cards.
const cardPlanet=name=>PLANET_CARDS[name]||decans.find(d=>d.card===name)?.ruler||null;
const withPlanet=name=>`${name} (${cardPlanet(name)||"no planet"})`;
function planetOfCard(name){
  const p=cardPlanet(name), s=majors.indexOf(name), e=ELEMENT_CARDS[name], [,rank,suit]=name.match(/^(Ace|Page|Knight|Queen|King) of (\w+)$/)||[];
  if(p)return `${name}: ${p}`;
  return `${name}: no planet${s>=0?`, as it is the card of ${signs[s]}`:e?`, as it is the card of ${e}`:rank==="Ace"?`, as it is the root of ${elements[suits.indexOf(suit)]}`:rank?", as it is a court card":" is known for this card"}`;
}
const cardPlanets=r=>`${planetOfCard(r.card)}. ${planetOfCard(r.major)}.`;

/* Degree symbols: a phrase for each degree, from whichever set the person uses. Published sets belong to their authors, so none is part of this project;
   the person adds their own copy, and it stays with them.
   Kept by degree of the wheel, 0 to 359. The 1st degree of a sign runs from 0°00' to 0°59', as the degrees shown here do. */
let PHRASES={};
const setPhrases=all=>{PHRASES=all};
const phraseAt=d=>PHRASES[Math.floor(d)]||"";
const degreeTitle=d=>`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}°`;
const phraseLine=d=>phraseAt(d)?`- Degree symbol: ${degreeTitle(d)}, “${phraseAt(d)}”\n`:"";
// Reads "Aries 1: a phrase", "1° Aries - a phrase", "Aries,1,a phrase", or numbered lines under a sign's name. A phrase may also be on the line below its degree.
// Anything else, such as commentary under a phrase, is passed over. The first phrase given for a degree is the one kept.
function readPhrases(text){
  const out={}, sign=signs.join("|"), first=new RegExp(`^(${sign})[\\s,;]*(\\d{1,2})(?!\\d)(.*)$`,"i"), last=new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?[\\s°,;]*(?:degrees?\\s+)?(?:of\\s+)?(${sign})\\b(.*)$`,"i");
  const tidy=s=>s.replace(/^[\s°º:.,;)\-–—|"“”*_]+|[\s"“”*_|]+$/g,"").slice(0,400), at=(s,n)=>n>=1&&n<=30?signs.findIndex(x=>x.toLowerCase()===s.toLowerCase())*30+ +n-1:null;
  let under=null, wait=null;
  const put=(d,t)=>{wait=null;if(d===null||d in out)return;const s=tidy(t);if(s)out[d]=s;else wait=d};
  for(const raw of text.split(/\r?\n/)){
    const l=raw.replace(/^[\s#>*_•|"“-]+/,"").trim();if(!l)continue;
    let m;
    if(m=l.match(first)){under=m[1];put(at(m[1],m[2]),m[3])}
    else if(m=l.match(last)){under=m[2];put(at(m[2],m[1]),m[3])}
    else if(signs.some(s=>tidy(l).toLowerCase()===s.toLowerCase())){under=tidy(l);wait=null}
    else if(wait!==null)put(wait,l);
    else if(under&&(m=l.match(/^(\d{1,2})(?!\d)(?:st|nd|rd|th)?(.*)$/)))put(at(under,m[1]),m[2]);
  }
  return out;
}

// {spans} for a stretch of the wheel, {point} for one degree; why says where the match comes from
function placeCard(name,now){
  if(majors.includes(name)){const s=majors.indexOf(name);return {spans:[span(s*30,30)],why:`${name} is the card of ${signs[s]}.`}}
  if(PLANET_CARDS[name]){const b=PLANET_CARDS[name];return {spans:[],point:now[b],body:b,why:`${name} is the card of ${b==="Sun"||b==="Moon"?"the "+b:b}, so this is where ${b==="Sun"||b==="Moon"?"the "+b:b} was at the time of the reading.`}}
  if(ELEMENT_CARDS[name]){const e=ELEMENT_CARDS[name];return {spans:signSpans(e),why:`${name} is the card of ${e}, which has three signs.`}}
  const i=decans.findIndex(d=>d.card===name);
  if(i>=0)return {spans:[span(i*10,10)],why:`${name} is a decan of ${signs[Math.floor(i/3)]}, ruled by ${decans[i].ruler}.`};
  const [,rank,suit]=name.match(/^(Ace|Page|Knight|Queen|King) of (\w+)$/)||[], e=suits.indexOf(suit);
  if(e<0)throw new Error(`No place on the wheel for ${name}`);
  if(rank==="Ace")return {spans:signSpans(elements[e]),why:`${name} is the root of ${elements[e]}, which has three signs.`};
  // each Page holds the quarter of the wheel centred on their suit's fixed sign
  const mode={Queen:0,King:1,Knight:2}[rank], s=signs.findIndex((_,k)=>k%4===e&&k%3===(rank==="Page"?1:mode));
  if(rank==="Page")return {spans:[span(s*30-30,90)],why:`${name} holds a quarter of the wheel, around ${signs[s]}.`};
  return {spans:[span(s*30-10,30)],why:`${name} holds the last decan of ${signs[(s+11)%12]} and the first two of ${signs[s]}.`};
}
const HEX_FROM={};for(let i=0;i<64;i++){const d=mod(i*5.625-90);HEX_FROM[derived(d).now.n]=d}
const placeHexagram=n=>({spans:[span(HEX_FROM[n],5.625)],why:`Hexagram ${n} holds one of the wheel’s 64 equal parts.`});

// Everything found at a place. chart: [[name, degree]] of natal points, or empty; orb: for natal contacts with one degree.
function explore(place,now,{chart=[],orb=5,hexagram=null,lots=[]}={}){
  const {spans,point}=place, pairs=[];
  if(point!=null){
    const r=derived(point), touched=movers(point,now);
    return {spans,point,share:null,cards:[r.card],majors:[r.major],hexagrams:[{n:r.now.n,whole:true}],planets:[],aspects:[],touched,
      natal:chart.filter(([,x])=>gap(point,x)<=orb).map(([n,x])=>`Your natal ${n} is ${gap(point,x).toFixed(1)}° from this degree.`).concat(lots.filter(l=>gap(point,l.d)<=LOT_NEAR).map(l=>`Your Lot of ${l.name} is ${gap(point,l.d).toFixed(1)}° from this degree: ${l.theme}.`))};
  }
  const any=t=>spans.some(s=>touches(s,t)), has=d=>spans.some(s=>inside(d,s)), order=(a,b)=>rank(a.from)-rank(b.from);
  // in the order they are met along the wheel, starting from the beginning of the first span
  const rank=f=>spans.length?mod(f-spans[0].from+5.625):0;
  const hexes=Object.entries(HEX_FROM).map(([n,from])=>({n:+n,from})).filter(h=>any(span(h.from,5.625))).sort(order)
    .map(h=>({n:h.n,whole:spans.some(s=>mod(h.from-s.from)+5.625<=s.len+1e-9)}));
  const inOrder=(count,len)=>Array.from({length:count},(_,i)=>i).filter(i=>any(span(i*len,len))).sort((a,b)=>mod(a*len-spans[0].from+len-1e-9)-mod(b*len-spans[0].from+len-1e-9));
  for(const b of bodies)for(const [a,word] of ASPECTS)for(const d of a===0||a===180?[mod(now[b]+a)]:[mod(now[b]+a),mod(now[b]-a)])if(has(d))pairs.push({body:b,aspect:word,at:d,line:seat(now[b]).line});
  return {spans,point:null,share:spans.reduce((t,s)=>t+s.len,0)/360,cards:spans.length?inOrder(36,10).map(i=>decans[i].card):[],majors:spans.length?inOrder(12,30).map(i=>majors[i]):[],hexagrams:hexes,
    planets:pairs.filter(p=>p.aspect==="conjunct"),aspects:pairs.filter(p=>p.aspect!=="conjunct"),
    // only one hexagram has lines to touch; a wide span has many
    touched:hexagram?pairs.map(p=>({...p})).sort((a,b)=>a.line-b.line):[],
    natal:chart.filter(([,x])=>has(x)).map(([n])=>`Your natal ${n} is inside this part of the wheel.`).concat(lots.filter(l=>has(l.d)).map(l=>`Your Lot of ${l.name}, at ${fmt(l.d)}, is inside this part of the wheel: ${l.theme}.`))};
}
// a position along the spans laid end to end, for choosing one degree inside them
function along(spans,t){
  for(const s of spans){if(t<s.len)return Math.round(mod(s.from+t)*1e6)/1e6%360;t-=s.len}
  throw new RangeError("outside the span");
}
const turned=(h,lines)=>hex(lines.reduce((v,l)=>v^(1<<(6-l)),h.v));

/* ---------- in words, for the page and the note ---------- */

const spanWords=s=>`${fmt(s.from)} up to ${fmt(s.from+s.len)}`;
const theBody=b=>["Sun","Moon",...nodes].includes(b)?"the "+b:b;
const touchWords=t=>[...new Set(t.map(x=>x.line))].map(l=>`Line ${l}: ${t.filter(x=>x.line===l).map(x=>`${theBody(x.body)}, ${x.aspect}${x.off===undefined?` to ${fmt(x.at)}`:` (${x.off.toFixed(1)}° off)`}`).join("; ")}`);
const planetWords=p=>`${theBody(p.body)} at ${fmt(p.at)}`;
const aspectWords=p=>`${theBody(p.body)}, ${p.aspect} to ${fmt(p.at)}`;
const seasonsIn=(spans,h)=>[0,1,2,3].filter(k=>spans.some(s=>touches(s,span(k*90,90)))).map(k=>season(k*90,h).name);
const shareWords=x=>x>=.05?`${Math.round(x*100)}% of the wheel`:`${(x*100).toFixed(1)}% of the wheel`;
