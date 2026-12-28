import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";

const label=t=>{const d=W.typed(t);return `${W.signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}`};
test("a whole degree is the one it names, and a minute more is in the next",()=>{
  assert.deepEqual(["23 Taurus","23 Taurus 00","23 Taurus 01","53","0 Taurus","30 Taurus","29 Taurus 59","1 Aries","10 Leo Rx"].map(label),["Taurus 23","Taurus 23","Taurus 24","Taurus 23","Taurus 1","Taurus 30","Taurus 30","Aries 1","Leo 10"]);
  for(const s of W.signs)for(let n=1;n<30;n++){
    assert.equal(label(`${n} ${s}`),`${s} ${n}`);assert.equal(label(`${n} ${s} 01`),`${s} ${n+1}`);
    assert.equal(W.fmt(W.typed(`${n} ${s}`)),`${n} ${s} 00`);          // still shown as it was typed
  }
  for(const t of ["","31 Taurus","30 Taurus 01","30 Nowhere","400"])assert.equal(W.typed(t),null,t);
});
test("the hair's breadth changes no aspect, pattern or stellium, even at the very edge of an orb",()=>{
  const text={Sun:"23 Taurus",Moon:"19 Taurus 30",Mars:"26 Taurus 30",Venus:"0 Gemini",Jupiter:"25 Taurus",Saturn:"23 Scorpio",Uranus:"23 Leo"}, of=f=>Object.fromEntries(Object.entries(text).map(([n,t])=>[n,f(t)])), a=of(W.parse), b=of(W.typed);
  for(const n of Object.keys(text))for(const orb of [null,2,3.5,5])assert.deepEqual(W.contacts(b[n],b,orb).map(c=>[c.body,c.aspect]),W.contacts(a[n],a,orb).map(c=>[c.body,c.aspect]));
  assert.deepEqual(W.chartPatterns(b).map(p=>[p.name,p.who]),W.chartPatterns(a).map(p=>[p.name,p.who]));assert.deepEqual(W.stelliums(b).map(g=>[...g.who].sort()),W.stelliums(a).map(g=>[...g.who].sort()));
});
test("a degree meets the lots within a degree of it, and a brought reading says so",()=>{
  const map={Ascendant:100,Sun:110,Moon:140}, lots=W.lotsOf(map).lots.filter(l=>l.d!=null);       // Fortune 70, Spirit 130
  assert.deepEqual([W.lotsAt(map,70.9).map(l=>l.name),W.lotsAt(map,71.1),W.lotsAt({},70)],[["Fortune"],[],[]]);
  const now=W.sky(new Date("2026-12-24T07:27:00Z")), at=place=>W.explore(place,now,{lots}).natal.join();
  assert.match(at({spans:[],point:69.5}),/Lot of Fortune is 0\.5°/);assert.match(at({spans:[W.span(120,30)]}),/Lot of Spirit, at 10 Leo 00, is inside/);assert.equal(at({spans:[],point:80}),"");
});
