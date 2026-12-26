import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import W from "../tools/wheel.mjs";
const G=JSON.parse(readFileSync(new URL("golden.json",import.meta.url)));
// Chiron, Ceres, Pallas, Juno, Vesta: apparent ecliptic longitude
const HORIZONS={"1800-01-03T00:00Z":[231.47,338.774,323.166,311.206,210.439],"1822-10-20T00:00Z":[7.15,322.176,304.684,115.241,278.734],"1845-08-05T00:00Z":[168.018,331.575,307.569,168.021,64.126],"1868-05-21T00:00Z":[359.561,330.362,314.854,231.299,110.444],"1891-03-07T00:00Z":[118.558,307.268,296.689,303.896,263.986],"1913-12-22T00:00Z":[340.885,276.862,264.583,354.452,329.314],"1936-10-07T00:00Z":[83.35,247.031,228.364,161.02,103.009],"1959-07-24T00:00Z":[326.388,226.128,197.523,196.003,157.08],"1982-05-09T00:00Z":[52.357,229.86,183.098,279.754,316.466],"2005-02-22T00:00Z":[300.021,232.665,190.727,334.894,16.368],"2027-12-09T00:00Z":[30.508,208.175,175.827,123.207,138.387],"2050-09-24T00:00Z":[247.377,173.677,137.571,188.236,209.135]};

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
  for(const [t,k] of Object.entries(G.skies)){const s=W.sky(new Date(t));assert.deepEqual(Object.fromEntries(W.planets.map(b=>[b,s[b]])),k)}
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
test("Chiron and the asteroids are where JPL Horizons puts them, from 1800 to 2050",()=>{
  for(const [t,row] of Object.entries(HORIZONS)){const s=W.sky(new Date(t));W.minor.slice(0,5).forEach((b,i)=>assert.ok(W.gap(s[b],row[i])<.04,`${b} at ${t}: ${s[b]} ${row[i]}`))}
});
test("mean Lilith is where the Swiss Ephemeris puts her",()=>{
  const S={"1800-01-03T00:00Z":45.6235,"1850-07-01T12:00Z":300.2005,"1900-03-15T06:00Z":162.5392,"1950-06-15T06:30Z":47.1398,"1975-09-09T00:00Z":354.1354,"1990-05-05T12:00Z":230.3585,"2000-01-01T12:00Z":263.4643,"2026-12-24T07:00Z":281.2176,"2050-12-30T00:00Z":178.4143};
  for(const [t,x] of Object.entries(S)){const y=W.sky(new Date(t)).Lilith;assert.ok(W.gap(x,y)<.02,`${t}: ${y} ${x}`)}
});
test("asteroids have a narrow orb, and the goddesses move one line between them",()=>{
  const far=Object.fromEntries(W.bodies.map(b=>[b,20])), who=now=>W.reading(0,now).moved.map(m=>m.body);
  assert.deepEqual(who({...far,Chiron:90.7}),["Chiron"]);assert.deepEqual(who({...far,Chiron:90.8}),[]);
  assert.deepEqual(who({...far,Ceres:90.5,Juno:180.2,Vesta:60.6}),["Juno"]);
  assert.deepEqual(who({...far,Ceres:90.5,Juno:180.2,Chiron:.1,Mars:123}).sort(),["Chiron","Juno","Mars"]);
});
test("the nodes: opposite, on one line, and moving it together",()=>{
  // Meeus, Astronomical Algorithms, example 22.a: 11.2531° on 10 April 1987, 0h
  assert.ok(W.gap(W.sky(new Date("1987-04-10T00:00Z"))["North Node"],11.2531)<.001);
  const a=W.sky(new Date("2026-01-01Z"))["North Node"], b=W.sky(new Date("2027-01-01Z"))["North Node"];assert.ok(Math.abs((a-b+360)%360-19.34)<.05);
  for(let i=0;i<400;i++){const s=W.sky(new Date(Date.UTC(1900,0,1)+i*86400e3*137));assert.ok(Math.abs(W.gap(s["North Node"],s["South Node"])-180)<1e-9);assert.equal(W.seat(s["North Node"]).line,W.seat(s["South Node"]).line)}
  const far=Object.fromEntries(W.bodies.map(b=>[b,20])), at=n=>W.reading(0,{...far,"North Node":n,"South Node":(n+180)%360});
  assert.deepEqual(at(120.5).moved.map(m=>m.body+" "+m.aspect).sort(),["North Node trine","South Node sextile"]);assert.equal(at(120.5).lines.length,1);assert.equal(at(121).lines.length,0);
  const both={...far,"North Node":90.2,"South Node":270.2};assert.deepEqual(W.patternsAt(0,both).map(p=>p.name),["T-square"]);assert.match(W.patternLines(0,both)[0],/square to both ends of the nodal path/);
  assert.equal(W.fmt(W.parse("2 Libra 40")),"2 Libra 40");assert.equal(W.fmt(360-1e-10),"0 Aries 00");
});
test("moving lines average what coins and yarrow stalks give",()=>{
  let sum=0,n=0;
  for(let i=0;i<3000;i++){const now=W.sky(new Date(Date.UTC(2020,0,1)+i*864e5*3.65));sum+=W.lineChance(now).reduce((a,b)=>a+b);n++}
  // coins and yarrow stalks give 1.5; the lunar nodes bring this wheel to 1.55
  assert.ok(Math.abs(sum/n-1.55)<.04,`${sum/n}`);
});
test("fixed stars meet a cast only by conjunction",()=>{
  const d=new Date("2026-12-24T07:27:00Z"), at=x=>W.starsNear(x,d).map(s=>s.name);
  // 2026: Algol 26 Taurus, Aldebaran 10 Gemini, Sirius 14 Cancer, Regulus 0 Virgo, Spica 24 Libra, Antares 10 Sagittarius
  assert.deepEqual([56.5,70.2,104.5,150.2,204.2,250.1].map(at),[["Algol"],["Aldebaran"],["Sirius"],["Regulus"],["Spica"],["Antares"]]);
  for(const x of [240.2,330.2,147.9,152.5])assert.deepEqual(at(x),[]);
});
