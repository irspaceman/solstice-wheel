import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";

const at=(sign,deg=0)=>W.signs.indexOf(sign)*30+deg, of=(map,name,orb)=>W.yinYang(map,orb).find(x=>x.name===name);
test("the state follows what a placement gives, and its aspects account for the counts",()=>{
  for(let i=0;i<150;i++){
    const map={...W.sky(new Date(Date.UTC(1950,0,1)+i*864e5*131)),Ascendant:(i*47)%360,Midheaven:(i*47+270)%360}, all=W.gives(map);
    for(const orb of [.5,3.5,10])for(const x of W.yinYang(map,orb)){
      const g=all[x.name], to=k=>x.links.filter(l=>l.turns===k).map(l=>l.to).sort();
      assert.deepEqual([to("yin"),to("yang")],[[...g.yin].sort(),[...g.yang].sort()]);
      assert.equal(x.state,W.leans(g)??"none");
      assert.equal(x.mode,{yin:"Mutable",yang:"Cardinal",even:"Fixed",none:"Fixed"}[x.state]);
      // what it receives is what the others give it
      for(const m of x.received)assert.ok(all[m.body][m.turns].includes(x.name));
    }
  }
});
test("each sign's ruler is found, by either set of rulers",()=>{
  const map={Mars:at("Cancer",10),Moon:at("Taurus",3)}, mars=of(map,"Mars");
  assert.deepEqual([mars.ruler,W.signs[mars.rulerSign],mars.rules.map(s=>W.signs[s])],["Moon","Taurus",["Aries","Scorpio"]]);
  assert.equal(of({Mars:at("Cancer",10)},"Mars").rulerSign,null);          // the Moon is not entered
  assert.equal(of({Mars:at("Aries",10)},"Mars").ruler,"Mars");
  assert.equal(W.rulerOf(at("Aquarius")/30),"Saturn");
  W.setRulers("modern");
  try{assert.equal(W.rulerOf(at("Aquarius")/30),"Uranus");assert.deepEqual(of(map,"Mars").rules.map(s=>W.signs[s]),["Aries"])}finally{W.setRulers("traditional")}
});
