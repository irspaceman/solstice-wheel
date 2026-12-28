import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";

// placements in the order the page keeps them
const inOrder=m=>Object.fromEntries(W.points.map(n=>[n,m[n]]));
const charts=[];for(let i=0;i<120;i++)charts.push([inOrder({...W.sky(new Date(Date.UTC(1950,0,1)+i*864e5*137)),Ascendant:(i*47.3)%360,Midheaven:(i*47.3+262+i%15)%360}),new Date(Date.UTC(2026,0,1)+i*864e5*3)]);
const same=n=>!W.opposites.includes(n);
test("the Descendant and IC are across from the Ascendant and Midheaven, and absent without them",()=>{
  const m=W.withOpposites({Sun:10,Ascendant:200,Midheaven:110.5});assert.deepEqual([m.Descendant,m.IC],[20,290.5]);
  assert.deepEqual(Object.keys(W.withOpposites({Sun:10})),["Sun"]);
});
test("including them changes no line, state, count or pattern of anything else",()=>{
  for(const [a] of charts){
    const b=W.withOpposites(a), one=W.yinYang(a), two=W.yinYang(b);
    for(const n of Object.keys(a)){assert.deepEqual(W.ownReading(b,n),W.ownReading(a,n));assert.deepEqual(W.gives(b)[n],W.gives(a)[n])}
    assert.deepEqual(two.filter(x=>same(x.name)),one);assert.deepEqual(W.givenIn(W.gives(b)),W.givenIn(W.gives(a)));
    assert.deepEqual(W.chartPatterns(b),W.chartPatterns(a));
    // each shares its state with the angle across, and its links account for it
    for(const [n,o] of [["Descendant","Ascendant"],["IC","Midheaven"]]){
      const x=two.find(x=>x.name===n), y=two.find(x=>x.name===o);assert.equal(x.state,y.state);assert.equal(x.links.filter(l=>l.turns).length,x.yin+x.yang);assert.deepEqual(x.r.lines,y.r.lines);
    }
  }
});
for(const part of [0,1])test(`a transit to an angle is told once, by its near end (${part+1} of 2)`,()=>{
  let met=0;
  for(const [a,date] of charts.filter((_,i)=>i%2===part).slice(0,12)){
    const angles={Ascendant:a.Ascendant,Midheaven:a.Midheaven}, b=W.withOpposites(angles), one=W.transitsOf(angles,date), two=W.transitsOf(b,date);
    assert.equal(two.length,one.length);
    for(const x of two)if(!same(x.natal)){met++;assert.equal(x.aspect,"conjunct")}
    assert.ok(!two.some(x=>x.aspect==="opposite"));
  }
});
test("the choice is kept in the setup note",()=>{
  const base={day:"2026-12-27",places:{},orb:5,patternOrb:null,hemisphere:"north",vault:"",folder:"",months:"name",phrases:{}};
  for(const on of [true,false])assert.equal(W.readSetup(W.writeSetup({...base,opposites:on})).opposites,on);
  assert.equal(W.readSetup(W.writeSetup(base).replace(/descendant_and_ic.*\n/,"")).opposites,undefined);
});
