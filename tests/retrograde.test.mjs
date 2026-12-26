import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const at=t=>W.retrogrades(new Date(t));

test("planets are retrograde between their published stations",()=>{
  // a few days inside and outside each: name, stations retrograde, stations direct
  for(const [n,a,b] of [["Mercury","2024-04-01","2024-04-25"],["Mercury","2025-03-15","2025-04-07"],["Venus","2025-03-02","2025-04-13"],["Venus","2023-07-23","2023-09-04"],
    ["Mars","2024-12-06","2025-02-24"],["Mars","2022-10-30","2023-01-12"],["Jupiter","2024-10-09","2025-02-04"],["Saturn","2024-06-29","2024-11-15"],["Uranus","2024-09-01","2025-01-30"],["Neptune","2024-07-02","2024-12-07"],["Pluto","2024-05-02","2024-10-12"],["Chiron","2024-07-26","2024-12-29"]]){
    const day=(t,k)=>new Date(+new Date(t+"T12:00Z")+k*864e5), out=[[a,-4,false],[a,4,true],[b,-4,true],[b,4,false]];
    for(const [t,k,want] of out)assert.equal(at(day(t,k)).has(n),want,`${n} ${t} ${k}`);
  }
  for(let i=0;i<400;i++)for(const n of ["Sun","Moon","Lilith","North Node","South Node"])assert.ok(!at(Date.UTC(1900,0,1)+i*137*864e5).has(n));
});
test("a position can be typed with its retrograde sign, and reads the same without it",()=>{
  for(const t of ["15 Cancer 20 Rx","15 Cancer 20 rx","15 Cancer 20 R","15 Cancer 20Rx","15 Cancer 20 ℞","15 Cancer 20 retrograde","105.3333 Rx"]){assert.ok(W.saysRetro(t),t);assert.ok(Math.abs(W.parse(t)-105.3333)<.001,t)}
  for(const s of W.signs)assert.ok(!W.saysRetro(`15 ${s} 20`)&&!W.saysRetro(`15 ${s.slice(0,3)} 20`));
  const s=W.readSetup(W.writeSetup({day:"2026-12-26",places:{Mars:"15 Cancer 20 Rx"},orb:5,patternOrb:null,hemisphere:"north",vault:"",folder:"",months:"name",phrases:{}}));
  assert.equal(s.places.Mars,"15 Cancer 20 Rx");
});
test("a chart's moment is found from its placements, and only when they agree",()=>{
  for(const t of ["1851-01-03T04:00Z","1925-07-19T21:00Z","1968-03-21T02:00Z","2025-02-01T12:00Z","2049-12-30T12:00Z"]){
    const d=new Date(t), map=Object.fromEntries(Object.entries(W.sky(d)).map(([n,x])=>[n,W.parse(W.fmt(x))])), found=W.momentOf(map);
    assert.ok(found&&Math.abs(found-d)<36e5,t);assert.deepEqual([...at(found)],[...at(d)]);
    assert.equal(W.momentOf({...map,Saturn:(map.Saturn+40)%360}),null);
  }
  assert.ok(at("2025-02-01T12:00Z").has("Mars"));assert.equal(W.momentOf({Sun:10,Mars:20}),null);
});
