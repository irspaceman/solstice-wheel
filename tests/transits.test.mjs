import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import W from "../tools/wheel.mjs";
const G=JSON.parse(readFileSync(new URL("transits.json",import.meta.url))), DAY=864e5;
const main=x=>W.planets.includes(x.body);
// the page's planets are good to a few minutes of arc, which is hours for a quick planet and days for a slow one
const ALLOW={Moon:.1,Sun:.2,Mercury:.6,Venus:.4,Mars:.6,Jupiter:4,Saturn:5,Uranus:12,Neptune:12,Pluto:12};

test("transits, and when each begins and ends, agree with the Swiss Ephemeris",()=>{
  for(const at of new Set(G.transits.map(t=>t.at))){
    const got=W.transitsOf(G.chart,new Date(at)).filter(main), want=G.transits.filter(t=>t.at===at);
    for(const w of want){
      const g=got.find(x=>x.body===w.body&&x.natal===w.natal&&x.aspect===w.aspect);assert.ok(g,`${at} ${w.body} ${w.natal}`);
      const now=g.passes.find(([a,b])=>a<=+new Date(at)&&b>=+new Date(at));
      for(const [i,k] of [[0,"start"],[1,"end"]])assert.ok(Math.abs(now[i]-new Date(w[k]))<ALLOW[w.body]*DAY,`${at} ${w.body} ${w.aspect} ${w.natal} ${k}: ${new Date(now[i]).toISOString()} and not ${w[k]}`);
    }
    assert.ok(got.length-want.length<=1,`${at}: ${got.length} and not ${want.length}`);
  }
});
test("a planet that turns back and returns is one transit with several passes, each exact inside it",()=>{
  // Saturn was exactly at 19° Pisces 15 three times between spring 2024 and early 2025
  const t=W.transitsOf({Sun:349},new Date("2024-08-20T00:00Z")).find(x=>x.body==="Saturn")??W.transitsOf({Sun:345},new Date("2024-09-20T00:00Z")).find(x=>x.body==="Saturn");
  assert.ok(t&&t.passes.length>=2,JSON.stringify(t));assert.ok(W.isLong(t));
  t.passes.forEach(([a,b],i)=>{assert.ok(a<b);if(i)assert.ok(a>t.passes[i-1][1])});
  for(const e of t.exact){assert.ok(t.passes.some(([a,b])=>e>=a&&e<=b));assert.ok(W.gap(W.sky(new Date(e)).Saturn,W.sky(new Date(t.exact[0])).Saturn)<.01)}
});
test("each transit and pattern is in force now, ends soonest first, and holds only until its ends",()=>{
  const map={...W.sky(new Date("1990-05-14T10:30Z")),Ascendant:12,Midheaven:275};
  for(const at of ["2026-12-26T19:00Z","2025-03-01T00:00Z"]){
    const d=new Date(at), all=W.transitsOf(map,d), {sky,chart}=W.transitPatterns(map,d);
    for(const list of [all,sky,chart])list.forEach((x,i)=>{assert.ok(x.from===null||x.from<=+d);assert.ok(x.to===null||x.to>=+d);if(i&&x.to!==null)assert.ok(x.to>=list[i-1].to)});
    for(const p of [...sky,...chart])assert.ok(p.slots.length>2&&p.from!==null&&p.to!==null,p.name);
    for(const p of chart)assert.ok(p.who.includes("transiting "+p.body)&&p.natal.length>=2);
    assert.ok(!all.some(x=>x.body==="South Node"||x.natal==="South Node"));
  }
});
test("lengths are said in round words",()=>{
  for(const [d,t] of [[.02,"under an hour"],[.1,"about 2 hours"],[1/24,"about 1 hour"],[2,"about 2 days"],[21,"about 3 weeks"],[92,"about 3 months"],[800,"about 2.2 years"]])assert.equal(W.lasting(d*DAY),t);
});
test("the note keeps the transits with their dates and what was written, and looking back does not mistake it for a cast",()=>{
  const at=+new Date("2026-12-26T19:00Z"), chart={...W.sky(new Date("1990-05-14T10:30Z")),Ascendant:12,Midheaven:275}, list=W.transitsOf(chart,new Date(at)), shapes=W.transitPatterns(chart,new Date(at));
  const text=W.writeTransits({id:"a",castAt:"2026-12-26T12:00:00-07:00",at,list,shapes,chart,houses:W.housesOf(chart),journal:"A long winter."}), {props,body}=W.splitNote(text);
  assert.equal(props.type,"divination-transits");assert.equal(props.short_term+props.long_term,list.length);
  for(const x of list)assert.ok(body.includes(`**${x.body} ${x.aspect} natal ${x.natal}**`));
  assert.ok(/## Journal\n\nA long winter\.\n$/.test(body));assert.ok(!/undefined|NaN|null/.test(text));
  const g=W.gather([{path:"t.md",text}]);assert.equal(g.casts.length+g.brought.length+g.skipped.length,0);assert.equal(g.unrelated,1);
});
test("the note lists each part by the house a planet is passing through, 1st to 12th",()=>{
  const at=+new Date("2026-12-26T19:00Z"), chart={...W.sky(new Date("1990-05-14T10:30Z")),Ascendant:12,Midheaven:275}, list=W.transitsOf(chart,new Date(at)), shapes=W.transitPatterns(chart,new Date(at)), houses=W.housesOf(chart), now=W.sky(new Date(at));
  const note=h=>W.splitNote(W.writeTransits({id:"a",castAt:"2026-12-26T12:00:00-07:00",at,list,shapes,chart,houses:h,journal:""})).body, parts=note(houses).split(/^## /m).slice(1);
  let seen=0;
  for(const p of parts){
    const order=[...p.matchAll(/^### (\d+)\w\w house$/gm)].map(m=>+m[1]);assert.deepEqual(order,[...new Set(order)].sort((a,b)=>a-b));
    for(const [,n,text] of p.matchAll(/^### (\d+)\w\w house\n\n([^#]*)/gm))for(const x of list)if(text.includes(`**${x.body} ${x.aspect} natal ${x.natal}**`)){seen++;assert.equal(W.houseOf(now[x.body],houses.cusps),+n)}
  }
  assert.equal(seen,list.length);assert.ok(!/ house$/m.test(note(null)));
});
