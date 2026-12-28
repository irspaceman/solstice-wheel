import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const names=(d,s)=>W.patternsAt(d,s).map(p=>p.name);

test("3 Libra on 24 December 2026: a kite around the grand trine, and a T-square with one corner open",()=>{
  const now=W.sky(new Date("2026-12-24T21:46Z")), [kite,tee]=W.patternsAt(182.5,now), who=p=>p.at.flat().map(x=>x.body);
  assert.deepEqual([kite.name,who(kite).sort(),tee.name,who(tee).sort()],["Kite",["Neptune","Pluto","Uranus"],"T-square",["Neptune","Sun"]]);
  assert.ok(W.gap(tee.open,92.5)<1e-9);
  assert.ok(W.aspectLines(182.5,now).some(l=>/^Trine Uranus at 2 Gemini 31: exact at 2 Gemini 30, 0\.0° off\. Moves line 1\.$/.test(l)));
});
test("each pattern from every corner, and only the largest is named",()=>{
  const shape={"Grand trine":[0,120,240],"T-square":[0,90,180],"Grand cross":[0,90,180,270],"Kite":[0,120,180,240],"Mystic rectangle":[0,60,180,240],"Grand sextile":[0,60,120,180,240,300]};
  for(const [name,pts] of Object.entries(shape))for(const me of pts)for(const turn of [0,77.7,355]){
    const sky=Object.fromEntries(pts.filter(p=>p!==me).map((p,i)=>[W.planets[i],(p+turn+1)%360]));
    assert.deepEqual(names((me+turn)%360,sky),[name],`${name} from ${me}`);
  }
  assert.deepEqual(names(0,{Mars:120}),[]);assert.deepEqual(names(0,{Mars:120,Venus:244}),[]);
  assert.match(W.patternLines(0,{Mars:120,Venus:240,Sun:241})[0],/Mars and the Sun or Venus/);
});
test("the list holds every line-mover, and says when a goddess is silent",()=>{
  const now=W.sky(new Date("2026-12-24T21:46Z"));
  for(let d=0;d<360;d+=.37){
    const c=W.contacts(d,now),l=W.aspectLines(d,now);assert.equal(l.length,c.length);
    for(const x of c)assert.ok(Math.abs(W.gap(x.exact,now[x.body])-x.off)<1e-9,`${d} ${x.body}`);
    assert.equal(l.filter(t=>/Moves line/.test(t)).length,W.reading(d,now).moved.length);
  }
  assert.match(W.aspectLines(0,{Juno:.1,Ceres:90.5}).join(),/Ceres.*Moves no line, as Juno is closer/);
});
test("a pattern is drawn with the right lines, and every body has a symbol",()=>{
  const now=W.sky(new Date("2026-12-24T21:46Z")), [kite,tee]=W.patternsAt(182.5,now), count=p=>{const e=W.patternEdges(182.5,now,p);return [e.filter(x=>!x.hard).length,e.filter(x=>x.hard).length]};
  assert.deepEqual([count(kite),count(tee)],[[5,1],[0,3]]);
  assert.deepEqual(W.patternEdges(0,{Mars:120,Venus:240,Sun:241},W.patternsAt(0,{Mars:120,Venus:240,Sun:241})[0]).map(e=>[e.from,e.to]),[[0,120],[0,240],[120,240]]);
  assert.deepEqual(Object.keys(W.GLYPHS).sort(),[...W.everyPoint].sort());for(const g of Object.values(W.GLYPHS))assert.doesNotMatch(g,/NaN|undefined/);
});
