import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const S=n=>W.signs.indexOf(n)*30, now=W.sky(new Date("2026-12-24T07:27:00Z"));
const c={id:"a",castAt:"2026-12-23T23:27:00-08:00",question:"q",sun:S("Leo")+1,moon:S("Scorpio")+1,sky:now,both:["Both cards are Cups: x."],journal:"j"};

test("each quarter is a season, reversed in the south",()=>{
  assert.deepEqual(["Aries","Cancer","Libra","Capricorn"].map(n=>W.season(S(n)).title),["spring","summer","autumn","winter"].map(s=>"Opening of "+s));
  assert.deepEqual(["Cancer","Leo","Virgo"].map(n=>W.season(S(n)+29.9).title),["Opening of summer","Heart of summer","Turning of summer"]);
  assert.equal(W.season(S("Cancer"),"south").title,"Opening of winter");assert.match(W.season(S("Capricorn"),"south").term,/Summer Solstice/);
  for(let d=0;d<360;d+=.5)assert.deepEqual(W.season(d,"south"),W.season((d+180)%360));
});
test("solar terms and the turn of yin and yang",()=>{
  for(const [d,t] of [[0,"Spring Equinox"],[45,"Start of Summer"],[90,"Summer Solstice"],[135,"Start of Autumn"],[180,"Autumn Equinox"],[225,"Start of Winter"],[270,"Winter Solstice"],[315,"Start of Spring"],[359.9,"Awakening of Insects"]])assert.ok(W.season(d).term.startsWith(t),`${d}`);
  assert.deepEqual([269.9,270,89.9,90].map(d=>W.season(d).growing),["yin","yang","yang","yin"]);
  assert.equal(W.derived(270).now.n,24);                                       // Return, one yang line below, where yang is born
  assert.equal(W.season(134).ahead,"");assert.match(W.season(135).ahead,/autumn has begun/);assert.match(W.season(330).ahead,/spring has begun/);
});
test("how two seasons meet",()=>{
  const m=(a,b)=>W.seasonsMeet(W.season(S(a)),W.season(S(b)));
  assert.match(m("Leo","Virgo"),/Both casts are in summer/);assert.match(m("Leo","Libra"),/Autumn follows summer/);assert.match(m("Leo","Pisces"),/opposite/);assert.match(m("Aries","Pisces"),/Winter comes before spring/);
  assert.deepEqual(W.seasonsIn([W.span(80,30)]),["spring","summer"]);assert.deepEqual(W.seasonsIn([W.span(90,90)],"south"),["winter"]);
});
test("notes carry the season, and notes from the Sun and Moon days still read back",()=>{
  const n=W.writeNote(c), s=W.writeNote({...c,hemisphere:"south"});
  assert.match(n,/hemisphere: north/);assert.match(n,/- Season: Heart of summer/);assert.match(n,/Seasons: Summer comes before autumn: the Yang cast looks back/);assert.match(n,/Season at the time: opening of winter/);
  assert.match(s,/hemisphere: south/);assert.match(s,/- Season: Heart of winter/);assert.match(s,/Season at the time: opening of summer/);
  const old=W.writeNote({...c,first:"yang"}).replace(/^hemisphere.*\n/m,"").replace("## Yang:","## Sun:").replace("## Yin:","## Moon:").replace("## Yin-Yang","## Sun-Moon");
  assert.match(old,/Seasons: Autumn follows summer/);assert.deepEqual(W.gather([{path:"n",text:n}]).casts[0].parts.map(p=>p.who),["Yin","Yang"]);
  for(const t of [n,old]){const r=W.readNote(t);assert.deepEqual([r.sun,r.moon,r.both,r.transits,r.journal],[c.sun,c.moon,c.both,[],"j"])}
  assert.deepEqual(W.gather([{path:"o",text:old}]).casts[0].parts.map(p=>p.who),["Yang","Yin"]);
});
