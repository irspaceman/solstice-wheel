import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import W from "../tools/wheel.mjs";
// made with the Swiss Ephemeris, the usual reference; the obliquity is the one used in houses.js
const G=JSON.parse(readFileSync(new URL("houses.json",import.meta.url)));

test("every house system agrees with the Swiss Ephemeris",()=>{
  for(const h of G.houses)for(const [system,want] of Object.entries(h.cusps)){
    const got=W.divide(system,h.asc,h.mc,h.lat);
    want.forEach((x,i)=>assert.ok(W.gap(x,got[i])<.01,`${system} at ${h.lat}, turn ${h.armc}, house ${i+1}: ${got[i]} and not ${x}`));
  }
});
test("the Ascendant and Midheaven of a moment and place are right to a few minutes of arc",()=>{
  for(const c of G.charts){const a=W.angles(new Date(c.utc),c.lat,c.lon);assert.ok(W.gap(a.Ascendant,c.asc)<.05&&W.gap(a.Midheaven,c.mc)<.05,`${c.utc}: ${a.Ascendant}, ${a.Midheaven}`)}
});
test("the latitude is found again from the two angles, and a wrong one is not trusted",()=>{
  let found=0;
  for(const h of G.houses){const lat=W.latitudeOf(h.asc,h.mc);if(lat!==null){found++;assert.ok(Math.abs(lat-h.lat)<.1,`${h.lat}: ${lat}`)}}
  assert.ok(found>=G.houses.length*.9,String(found));
  const h=G.houses[0];assert.equal(W.latitudeOf(h.asc,h.mc,h.lat),h.lat);assert.ok(Math.abs(W.latitudeOf(h.asc,h.mc,-h.lat)-h.lat)<.1);
});
test("every degree is in exactly one house, and the angles open theirs",()=>{
  for(const h of G.houses)for(const system of Object.keys(W.HOUSES)){
    const {cusps}=W.housesOf({Ascendant:h.asc,Midheaven:h.mc},system,h.lat), seen=new Set;
    for(let d=0;d<360;d+=.5){const n=W.houseOf(d,cusps);assert.ok(n>=1&&n<=12);seen.add(n)}
    assert.equal(seen.size,12,system);cusps.forEach((c,i)=>assert.equal(W.houseOf(c,cusps),i+1));
  }
});
test("Porphyry stands in where Placidus cannot work, and too little gives nothing",()=>{
  const a=W.angles(new Date("2000-01-01T12:00Z"),70,20), h=W.housesOf(a,"placidus",70);
  assert.equal(h.system,"porphyry");assert.equal(h.asked,"placidus");
  assert.equal(W.housesOf({Sun:1},"placidus"),null);assert.equal(W.housesOf({Ascendant:15},"placidus"),null);
  assert.equal(W.housesOf({Ascendant:15},"whole").cusps[0],0);
});
test("a place can be typed in the usual ways",()=>{
  for(const t of ["47.61, -122.33","47.61 N, 122.33 W","122.33W 47.61N","47°36'36\"N 122°19'48\"W","47.61° N, 122.33° W","47.61, −122.33"]){const p=W.parsePlace(t);assert.ok(p&&Math.abs(p.lat-47.61)<.001&&Math.abs(p.lon+122.33)<.001,t)}
  assert.deepEqual(W.parsePlace("0.5 S, 0.25 W"),{lat:-.5,lon:-.25});
  for(const t of ["","Seattle","47.61","95, 10","10, 200","1, 2, 3","10 N, 20 S"])assert.equal(W.parsePlace(t),null,t);
});
test("the house system and the latitude travel with the setup, and an older setup note has neither",()=>{
  const s={day:"2026-12-26",places:{Sun:"10 Aquarius 00"},orb:5,patternOrb:null,hemisphere:"north",vault:"",folder:"",months:"name",phrases:{}};
  const back=W.readSetup(W.writeSetup({...s,houses:"koch",latitude:47.61}));assert.equal(back.houses,"koch");assert.equal(back.latitude,47.61);
  assert.ok(!/birth_latitude/.test(W.writeSetup(s)));assert.equal(W.readSetup(W.writeSetup(s)).latitude,undefined);
  assert.equal(W.readSetup(W.writeSetup({...s,houses:"nonsense"})).houses,undefined);
});
