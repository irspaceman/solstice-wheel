import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import W from "../tools/wheel.mjs";

test("dignities are those of the tradition, and the README's table says the same",()=>{
  const kinds=["domicile","exaltation","detriment","fall"], text=readFileSync(new URL("../README.md",import.meta.url),"utf8").split("### Dignities")[1].split("\n### ")[0];
  const [old,recent]=text.split("| Planet by modern rulers"), table=t=>t.split("\n").filter(l=>/^\| [A-Z][a-z]+ \|/.test(l)&&!l.includes("Domicile")&&!l.includes("| Domicile")).map(l=>l.split("|").slice(1,-1).map(c=>c.trim())), rows=table(old);
  assert.equal(rows.length,7);
  for(const [name,...cells] of rows)W.signs.forEach((s,i)=>assert.deepEqual(W.dignities(name,i*30+29.99),kinds.filter((k,j)=>cells[j].split(", ").includes(s)),`${name} in ${s}`));
  for(const n of W.points.filter(n=>!rows.some(r=>r[0]===n)))for(let i=0;i<12;i++)assert.deepEqual(W.dignities(n,i*30),[]);
  assert.equal(W.dignityShort("Mars",110),"in fall");assert.equal(W.dignityShort("Mercury",160),"in domicile and in exaltation");assert.equal(W.dignityWords("Mars",130),"");
  // by the modern rulers: the second table over the first
  W.setRulers("modern");
  try{
    const now=Object.fromEntries(rows.map(([n,...c])=>[n,c]));for(const [n,home,away] of table(recent))now[n]=[home,now[n]?.[1]??"",away,now[n]?.[3]??""];
    assert.equal(Object.keys(now).length,11);
    for(const n of W.points)W.signs.forEach((s,i)=>assert.deepEqual(W.dignities(n,i*30+15),now[n]?kinds.filter((k,j)=>now[n][j].split(", ").includes(s)):[],`${n} in ${s}`));
    for(const i of W.signs.keys())assert.equal(W.points.filter(n=>W.dignities(n,i*30+15).includes("domicile")).length,1,W.signs[i]);      // one ruler to a sign
  }finally{W.setRulers("traditional")}
  assert.deepEqual(W.dignities("Uranus",310),[]);
  const setup=rulers=>W.readSetup(W.writeSetup({day:"2026-12-26",places:{},orb:5,patternOrb:null,hemisphere:"north",vault:"",folder:"",months:"name",phrases:{},rulers}));
  assert.equal(setup("modern").rulers,"modern");assert.equal(setup("traditional").rulers,"traditional");
});
