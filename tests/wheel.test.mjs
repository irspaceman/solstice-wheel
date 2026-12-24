import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import W from "../tools/wheel.mjs";
const G=JSON.parse(readFileSync(new URL("golden.json",import.meta.url)));

test("casts answer exactly as they did before the refactor, with none, one and several moving lines",()=>{
  const seen={};
  for(const [t,d,card,major,ruler,now,lines,next,shadow,moved] of G.casts){
    const r=W.reading(d,G.skies[t]);
    assert.deepEqual([r.card,r.major,r.ruler,r.now.n,r.lines,r.next&&r.next.n,r.shadow.n,r.moved.map(m=>m.body+" "+m.aspect).join()],[card,major,ruler,now,lines,next,shadow,moved],`${d} at ${t}`);
    seen[Math.min(lines.length,2)]=true;
  }
  assert.deepEqual(Object.keys(seen),["0","1","2"]);
});
test("planet positions, Sun-Moon aspects and typed positions are unchanged",()=>{
  for(const [t,k] of Object.entries(G.skies))assert.deepEqual(W.sky(new Date(t)),k);
  for(const [a,b,was] of G.aspects){const {title,text}=W.aspect(a,b);assert.deepEqual({title,text},was)}
  for(const [t,v] of Object.entries(G.parse))assert.equal(W.parse(t),v);
});
test("a quiet sky moves nothing; planets move the line they sit on",()=>{
  const far=Object.fromEntries(W.bodies.map(b=>[b,20]));                 // 20° is 20° away from 0: no aspect
  assert.deepEqual(W.reading(0,far).lines,[]);assert.equal(W.reading(0,far).next,null);
  const one={...far,Mars:93.5}, just={...far,Mars:93.51};                 // square, at the very edge of 3.5°
  assert.deepEqual(W.reading(0,one).lines,[W.seat(93.5).line]);assert.deepEqual(W.reading(0,just).lines,[]);
  assert.deepEqual(W.reading(0,{...far,Mars:90,Venus:60,Sun:180}).lines,[...new Set([90,60,180].map(d=>W.seat(d).line))].sort());
});
