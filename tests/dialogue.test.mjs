import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";

test("midpoints follow the shorter arc, across 0 Aries too",()=>{
  for(const [a,b,want] of [[350,10,[0]],[10,350,[0]],[0,90,[45]],[90,0,[45]],[200,200,[200]],[0,0,[0]],[359,2,[.5]],[0,180,[90,270]],[180,0,[90,270]],[300,120,[30,210]],[0,179.999999,[89.9999995]],[0,180.000001,[270.0000005]],[134.7,254.5,[194.6]]])
    assert.deepEqual(W.midpoints(a,b),want,`${a} ${b}`);
  for(let i=0;i<3000;i++){
    const r=()=>Math.floor(Math.random()*36e7)/1e6,a=r(),b=r(),m=W.midpoints(a,b);
    assert.deepEqual(m,W.midpoints(b,a));
    for(const x of m){assert.ok(x>=0&&x<360);assert.ok(Math.abs(W.gap(a,x)-W.gap(b,x))<1e-6&&Math.abs(W.gap(a,x)-W.gap(a,b)/2)<1e-6,`${a} ${b} ${x}`)}
  }
});
test("a midpoint has the usual symbols and no moving lines",()=>{
  const now=W.sky(new Date("2026-12-24T07:27:00Z"));
  for(let d=0;d<360;d+=.7){const a=W.derived(d),b=W.reading(d,now);assert.deepEqual([a.card,a.major,a.ruler,a.now.n,a.lines,a.next],[b.card,b.major,b.ruler,b.now.n,[],null])}
});
test("lines are compared from the bottom up",()=>{
  const at=n=>{for(let d=0;d<360;d+=5.625)if(W.derived(d).now.n===n)return W.derived(d).now};
  assert.deepEqual(W.differing(at(1),at(2)),[1,2,3,4,5,6]);assert.deepEqual(W.differing(at(24),at(2)),[1]);          // Return is Earth with a solid first line
  assert.deepEqual(W.differing(at(23),at(2)),[6]);assert.deepEqual(W.differing(at(5),at(5)),[]);
  assert.equal(W.compared(at(24),at(2)),"Line 1 differs. Lines 2, 3, 4, 5 and 6 match.");
  assert.match(W.compared(at(5),at(5)),/same hexagram/);assert.match(W.compared(at(1),at(2)),/Every line differs/);
  for(let a=0;a<360;a+=5.625)for(let b=0;b<360;b+=5.625)assert.match(W.wondering(W.derived(a).now,W.derived(b).now),/\?$/);
});
test("signs share the right qualities",()=>{
  const s=(a,b)=>W.shared(W.signs.indexOf(a),W.signs.indexOf(b));
  assert.deepEqual(s("Leo","Sagittarius").same,["element","polarity"]);assert.deepEqual(s("Leo","Taurus").same,["modality"]);
  assert.deepEqual(s("Aries","Taurus").same,[]);assert.deepEqual(s("Cancer","Capricorn").same,["modality","polarity"]);
  assert.equal(s("Leo","Sagittarius").text,"Leo and Sagittarius share the same element (Fire) and polarity (yang). They differ in modality (Fixed and Mutable).");
  assert.equal(s("Virgo","Virgo").text,"Both casts are in Virgo: Earth, Mutable and yin.");
});
test("the note carries the dialogue, and the midpoint only when asked for",()=>{
  const c={id:"a",castAt:"2026-12-23T23:27:00-08:00",question:"q",sun:350,moon:10,sky:W.sky(new Date("2026-12-24T07:27:00Z"))};
  const plain=W.writeNote(c),asked=W.writeNote({...c,midpoint:true}),two=W.writeNote({...c,sun:0,moon:180,midpoint:true}),same=W.writeNote({...c,moon:350});
  assert.doesNotMatch(plain,/midpoint/i);assert.match(plain,/20\.0° apart[\s\S]*No major aspect[\s\S]*- Hexagrams: /);assert.doesNotMatch(plain,/Distance from exact/);
  assert.equal(W.readNote(asked).props.midpoint_longitude,0);assert.match(asked,/### Midpoint[\s\S]*rather than cast[\s\S]*- Aries 1°/);
  assert.deepEqual(W.readNote(two).props.midpoint_longitude,[90,270]);assert.match(two,/there are two/);assert.match(two,/Distance from exact: 0\.0°/);
  assert.match(same,/same hexagram/);assert.doesNotMatch(W.writeNote({...c,moon:null,midpoint:true}),/midpoint/i);
});
