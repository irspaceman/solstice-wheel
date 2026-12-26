import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const phrases=Object.fromEntries(Array.from({length:360},(_,d)=>[d,`made-up phrase ${d}: a 7th bird, "quoted" — then # more`]));
const full={day:"2026-12-25",places:{Sun:"10 Aquarius 00","North Node":"12 Taurus 05",Ascendant:"135.5",Moon:"",Mars:"nonsense"},orb:4.5,patternOrb:6,hemisphere:"south",vault:"My: Vault #1",folder:"A/B",months:"both",phrases};
test("a setup comes back from its note as it went in",()=>{
  const text=W.writeSetup(full), s=W.readSetup(text);
  assert.deepEqual(s.places,{Sun:"10 Aquarius 00",Ascendant:"135.5","North Node":"12 Taurus 05"});assert.deepEqual(s.phrases,phrases);assert.deepEqual(s.unread,[]);
  assert.deepEqual([s.orb,s.patternOrb,s.hemisphere,s.vault,s.folder,s.months],[4.5,6,"south","My: Vault #1","A/B","both"]);
  assert.deepEqual(W.readSetup(text.replace(/\n/g,"\r\n")).places,s.places);assert.deepEqual(W.readSetup(text.replace(/\n/g,"\r\n")).phrases,phrases);
  assert.equal(W.readSetup(W.writeSetup({...full,patternOrb:null})).patternOrb,null);
});
test("a setup note only changes what it holds, and says what it could not read",()=>{
  const s=W.readSetup(W.writeSetup({...full,places:{},phrases:{}}));assert.equal(s.places,undefined);assert.equal(s.phrases,undefined);
  const t=W.writeSetup(full).replace("Sun: 10 Aquarius 00","sun: 3 Leo 10").replace("- Ascendant: 135.5","- Ascendant: somewhere\n- Planet X: 3 Leo").replace("conjunction_orb: 4.5","conjunction_orb: 900").replace("hemisphere: south","hemisphere: east");
  const e=W.readSetup(t);assert.equal(e.places.Sun,"3 Leo 10");assert.deepEqual(e.unread,["Ascendant","Planet X"]);assert.equal(e.orb,undefined);assert.equal(e.hemisphere,undefined);
  assert.throws(()=>W.readSetup("# just a note"),/not a setup note/);assert.throws(()=>W.readSetup(t.replace("schema_version: 1","schema_version: 9")),/format 9/);
});
test("looking back passes over a setup note",()=>{const g=W.gather([{path:"a.md",text:W.writeSetup(full)}]);assert.deepEqual([g.casts.length,g.skipped.length,g.unrelated],[0,0,1])});
