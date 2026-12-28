// The transits of a birth chart: what the sky touches in it now, and from when to when. Touches nothing on the page.
const TRANSIT_ORB=1, TRANSIT_SHAPE_ORB=2, LONG=30*864e5, HOUR=36e5;
// How often to look, in hours, so that nothing in orb is stepped over; and for how many days a planet that turns back can leave an aspect
// and return to it. Passes closer together than that are one transit.
const PACE={Moon:1,Sun:12,Mercury:8,Venus:12,Mars:24}, RETURNS={Mercury:60,Venus:80,Mars:120,Jupiter:200,Saturn:260,Uranus:300,Neptune:300,Pluto:300,Chiron:300,Ceres:160,Pallas:160,Juno:160,Vesta:140};
const placeAt=(body,t)=>sky(new Date(t),[body])[body], signedGap=(a,b)=>mod(a-b+180)-180;
// the moment between two at which `is` changes, to the minute
function edgeOf(is,inside,outside){while(Math.abs(outside-inside)>6e4){const m=(inside+outside)/2;if(is(m))inside=m;else outside=m}return inside}
// The stretch around `at` in which `is` holds, as [from, to]. An end is null when it lies further off than `far`.
function stretch(is,at,step,far=6*365*864e5){
  const go=way=>{let t=at;while(is(t+way*step)){t+=way*step;if(Math.abs(t-at)>far)return null}return edgeOf(is,t,t+way*step)};
  return [go(-1),go(1)];
}
// every pass of one body over one degree that belongs with the one going on at `at`: [[from, to], …] in order
function passes(body,target,at,orb=TRANSIT_ORB){
  const step=(PACE[body]||48)*HOUR, is=t=>Math.abs(signedGap(placeAt(body,t),target))<=orb, room=(RETURNS[body]||0)*864e5, list=[stretch(is,at,step)];
  for(const way of room?[-1,1]:[])for(let edge=way<0?list[0][0]:list.at(-1)[1], t=edge;edge!==null&&Math.abs(t-edge)<=room;){
    t+=way*step;if(!is(t)||Math.abs(t-edge)<step/2)continue;
    const next=stretch(is,t,step);if(way<0)list.unshift(next);else list.push(next);edge=t=way<0?next[0]:next[1];
  }
  return list;
}
// the moments at which it is exact
function exactly(body,target,list){
  const step=(PACE[body]||48)*HOUR/2, out=[], off=t=>signedGap(placeAt(body,t),target);
  for(const [a,b] of list)if(a!==null&&b!==null)for(let t=a;t<b;t+=step){const e=Math.min(b,t+step), s=off(t)<0;if(s!==off(e)<0)out.push(edgeOf(x=>off(x)<0===s,t,e))}
  return out;
}
const spanned=list=>({from:list[0][0],to:list.at(-1)[1],passes:list});
const isLong=x=>x.from===null||x.to===null||x.to-x.from>=LONG;
// Every aspect the sky makes to a chart now: {body, natal, aspect, off, from, to, passes, exact}. Those that end soonest come first.
// The nodes are opposite each other, so only the north one is listed, in the sky and in the chart.
function transitsOf(chart,date){
  const now=sky(date), at=+date, only=n=>n!=="South Node";
  return Object.keys(now).filter(only).flatMap(body=>Object.keys(chart).filter(only).flatMap(natal=>{
    const apart=gap(now[body],chart[natal]), hit=ASPECTS.find(([a])=>Math.abs(apart-a)<=TRANSIT_ORB);if(!hit||!toldHere(chart,natal,hit[1]))return [];
    const target=[mod(chart[natal]+hit[0]),mod(chart[natal]-hit[0])].sort((a,b)=>gap(now[body],a)-gap(now[body],b))[0], list=passes(body,target,at);
    return [{body,natal,aspect:hit[1],off:Math.abs(apart-hit[0]),...spanned(list),exact:exactly(body,target,list)}];
  })).sort(endsFirst);
}
const endsFirst=(a,b)=>(a.to??Infinity)-(b.to??Infinity);
// The patterns the planets make now. sky: among themselves. chart: one planet of the sky that completes a pattern with two or more placements.
// Each lasts while every corner of it is held.
function transitPatterns(chart,date){
  chart=withoutOpposites(chart);
  const now=sky(date,planets), at=+date;
  const inSky=shapesIn(now,PATTERNS,TRANSIT_SHAPE_ORB,null,[]).map(p=>{
    const who=p.who, corners=p.slots.map(s=>now[s[0]]), want=p.slots.map((s,i)=>p.slots.map((q,j)=>ASPECTS.map(x=>x[0]).sort((a,b)=>Math.abs(a-gap(corners[i],corners[j]))-Math.abs(b-gap(corners[i],corners[j])))[0]));
    // a corner two planets share is held while either of them is there
    const is=t=>{const m=sky(new Date(t),who), pick=(i,got)=>i===p.slots.length||p.slots[i].some(n=>got.every((d,j)=>Math.abs(gap(d,m[n])-want[i][j])<=TRANSIT_SHAPE_ORB+1e-9)&&pick(i+1,[...got,m[n]]));return pick(0,[])};
    return {...p,...spanned([stretch(is,at,Math.min(...who.map(n=>PACE[n]||48))*HOUR)])};
  });
  const withChart=planets.flatMap(body=>{
    const own=SKY+body;
    return shapesIn({...chart,[own]:now[body]},PATTERNS,TRANSIT_SHAPE_ORB,own,[]).map(p=>{
      const rest=p.slots.filter(s=>!s.includes(own)), want=rest.map(s=>ASPECTS.map(x=>x[0]).sort((a,b)=>Math.abs(a-gap(now[body],chart[s[0]]))-Math.abs(b-gap(now[body],chart[s[0]])))[0]);
      const is=t=>{const d=placeAt(body,t);return rest.every((s,i)=>s.some(n=>Math.abs(gap(d,chart[n])-want[i])<=TRANSIT_SHAPE_ORB+1e-9))};
      return {...p,body,natal:rest,...spanned([stretch(is,at,(PACE[body]||48)*HOUR)])};
    });
  });
  return {sky:inSky.sort(endsFirst),chart:withChart.sort(endsFirst)};
}
const SKY="transiting ";
// a length of time in round words
function lasting(ms){
  const h=ms/HOUR, d=h/24, say=(n,one)=>`about ${n} ${one}${n===1?"":"s"}`;
  return h<1?"under an hour":h<36?say(Math.round(h),"hour"):d<13.5?say(Math.round(d),"day"):d<60?say(Math.round(d/7),"week"):d<700?say(Math.round(d/30.44),"month"):`about ${(d/365.25).toFixed(1).replace(".0","")} years`;
}
// "24 Dec 2026 to 27 Dec 2026, about 2 days. Exact 25 Dec, 14:33." in local time. at: the moment it is read
const dayOf=(t,year=true)=>{const d=new Date(t);return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}${year?" "+d.getFullYear():""}`}, hourOf=t=>{const d=new Date(t);return `${two(d.getHours())}:${two(d.getMinutes())}`};
const transitLeft=(x,at)=>x.to===null?"lasts many years":x.to-at<6e4?"ending now":`${lasting(x.to-at)} left`;
function transitWhen(x,at){
  const brief=x.from!==null&&x.to!==null&&x.to-x.from<36*HOUR, say=t=>brief?`${dayOf(t,false)}, ${hourOf(t)}`:dayOf(t), many=x.passes.length>1;
  const now=x.passes.find(([a,b])=>(a===null||a<=at)&&(b===null||b>=at)), pass=now&&many?` This pass ends ${say(now[1])}.`:"";
  const days=[...new Set((x.exact||[]).map(t=>brief||x.to-x.from<LONG?`${dayOf(t,false)}, ${hourOf(t)}`:dayOf(t)))];
  if(x.from===null||x.to===null)return `Lasts many years.`;
  return `${lasting(x.to-x.from)[0].toUpperCase()+lasting(x.to-x.from).slice(1)}: ${say(x.from)} to ${say(x.to)}${many?`, in ${x.passes.length} passes`:""}. ${transitLeft(x,at)[0].toUpperCase()+transitLeft(x,at).slice(1)}.${pass}${days.length?` Exact ${join(days)}.`:""}`;
}
