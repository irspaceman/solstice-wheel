import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import W from "../tools/wheel.mjs";

const mod=x=>((x%360)+360)%360, near=(a,b)=>assert.ok(Math.abs(mod(a-b+180)-180)<1e-9,`${a} is not ${b}`);
const rows=readFileSync(new URL("../README.md",import.meta.url),"utf8").split("### Hermetic lots")[1].split("\n### ")[0].split("\n").filter(l=>/^\| [A-Z]/.test(l)&&!l.startsWith("| Lot ")).map(l=>l.split("|").slice(1,-1).map(c=>c.trim()));
test("the lots follow the README's formulas by day, and the reverse by night",()=>{
  assert.equal(rows.length,7);let days=0;
  for(let i=0;i<300;i++){
    const m={...W.sky(new Date(Date.UTC(1950,0,1)+i*864e5*61)),Ascendant:(i*47.3)%360}, {day,lots}=W.lotsOf(m), at={...m,...Object.fromEntries(lots.map(l=>[l.name,l.d]))};
    assert.equal(day,mod(m.Sun-m.Ascendant)>=180);days+=day;
    rows.forEach(([name,planet,plus,minus],k)=>{assert.deepEqual([lots[k].name,lots[k].planet],[name,planet]);near(lots[k].d,m.Ascendant+(day?1:-1)*(at[plus]-at[minus]))});
  }
  assert.ok(days>80&&days<220);
});
test("a known case: Fortune and Spirit mirror each other across the Ascendant, and change places by night",()=>{
  const get=m=>Object.fromEntries(W.lotsOf(m).lots.map(l=>[l.name,l.d]));
  assert.deepEqual([get({Ascendant:10,Sun:210,Moon:240}).Fortune,get({Ascendant:10,Sun:210,Moon:240}).Spirit],[40,340]);
  assert.deepEqual([get({Ascendant:100,Sun:110,Moon:140}).Fortune,get({Ascendant:100,Sun:110,Moon:140}).Spirit],[70,130]);
  assert.equal(get({Ascendant:10,Sun:210,Moon:240}).Eros,null);assert.equal(W.lotsOf({Sun:1,Moon:2}),null);
});
test("what a lot receives accounts for its hexagram before and after, at any orb",()=>{
  for(let i=0;i<200;i++){
    const now=W.sky(new Date(Date.UTC(2020,0,1)+i*864e5*17)), d=(i*73.7)%360;let last=0;
    for(const orb of [.1,1,3.5,10]){
      const r=W.reading(d,now,orb), x=W.received(r);
      assert.deepEqual([...x.yin,...x.yang].sort(),[...r.lines].sort());
      assert.deepEqual(x.after,[x.before[0]+x.yin.length-x.yang.length,x.before[1]+x.yang.length-x.yin.length]);
      assert.ok(r.moved.every(m=>m.off<=orb));assert.ok(r.lines.length>=last);last=r.lines.length;
    }
    assert.deepEqual(W.reading(d,now,null),W.reading(d,now));
  }
});
test("the orb for transits to the lots is kept in the setup note",()=>{
  const base={day:"2026-12-27",places:{},orb:5,patternOrb:null,hemisphere:"north",vault:"",folder:"",months:"name",phrases:{}};
  for(const lotOrb of [null,1.5])assert.equal(W.readSetup(W.writeSetup({...base,lotOrb})).lotOrb,lotOrb);
});
