import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const at=(d,s)=>W.patternsAt(d,s), chart=(c,o)=>W.chartPatterns(c,o);
test("a yod is found with Chiron at the tip, whatever Chiron's orb for moving lines",()=>{
  const [f,...more]=chart({Chiron:12,Sun:160,Mars:221});assert.equal(more.length,0);assert.equal(f.name,"Yod");assert.deepEqual(f.slots,[["Chiron"],["Sun"],["Mars"]]);
  assert.match(f.text,/^with Chiron at the tip, between the Sun and Mars: .*release, is 12 Libra 00\.$/);
  assert.deepEqual(f.edges.map(e=>[e.hard,e.minor]),[[false,true],[false,true],[false,false]]);
  assert.equal(chart({Chiron:12,Sun:158.9,Mars:221}).length,0);assert.equal(chart({Chiron:12,Sun:158.9,Mars:221},4).length,1);assert.equal(chart({Chiron:12,Sun:160,Mars:221},1).length,0);
});
test("a cast can be the tip of a yod or its base, and none of it moves a line",()=>{
  for(const now of [{Sun:150,Mars:210},{Chiron:151,Mars:210}]){
    const r=W.reading(0,now), [p]=at(0,now);assert.deepEqual(r.lines,[]);assert.equal(p.name,"Yod");assert.equal(p.at.length,2);
    assert.match(W.patternLines(0,now)[0],/^Yod with this cast at the tip, between .* move no lines\.$/);assert.equal(W.patternEdges(0,now,p).length,3);
  }
  const base={Mars:60,Chiron:210}, r=W.reading(0,base);assert.match(W.patternLines(0,base)[0],/^Yod with Chiron at the tip, between this cast and Mars/);
  assert.deepEqual(r.moved.map(m=>m.body),["Mars"]);                                                // the sextile still moves its line, the inconjunct does not
  assert.deepEqual(at(0,{Sun:153,Mars:207}).map(p=>p.name),[]);                                    // each is 3° off, but the two are only 54° apart
});
test("quintile and semi-square patterns",()=>{
  const kinds=c=>chart(c).map(f=>f.name);
  assert.deepEqual(kinds({Sun:0,Mars:144,Venus:216}),["Golden yod"]);assert.deepEqual(kinds({Sun:0,Mars:72,Venus:288}),["Quintile triangle"]);
  assert.deepEqual(kinds({Sun:0,Mars:45,Venus:315}),["Semi-square triangle"]);assert.deepEqual(kinds({Sun:0,Moon:72,Mars:144,Venus:216,Saturn:288}),["Grand quintile"]);
  assert.deepEqual(chart({Sun:0,Mars:140,Venus:216},10).map(f=>f.name),[]);                         // 4° off: past the most a quintile may have
  assert.deepEqual(chart({Sun:0,Mars:150,Venus:210,Saturn:211}).map(f=>f.slots),[[["Sun"],["Mars"],["Venus","Saturn"]]]);
  for(const s of [{Mars:45},{Mars:72},{Mars:144},{Mars:150}]){assert.deepEqual(at(0,s),[]);assert.deepEqual(W.reading(0,s).lines,[])}
});
