import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";

const chart=o=>Object.fromEntries(Object.entries(o).map(([n,s])=>[n,W.signs.indexOf(s)*30+10]));
const trees=o=>W.dispositors(chart(o)).trees.map(t=>[t.kind,[...t.heads].sort(),t.members.length]);
test("a chain ends in a final dispositor, a mutual reception, a loop or a ruler not entered",()=>{
  assert.deepEqual(trees({Sun:"Leo",Moon:"Leo",Mars:"Cancer"}),[["final",["Sun"],3]]);
  assert.deepEqual(trees({Mars:"Taurus",Venus:"Aries",Sun:"Libra"}),[["mutual",["Mars","Venus"],3]]);
  assert.deepEqual(trees({Sun:"Cancer",Moon:"Aries",Mars:"Leo"}),[["loop",["Mars","Moon","Sun"],3]]);
  assert.deepEqual(trees({Mars:"Cancer"}),[["open",["Moon"],1]]);
  assert.deepEqual(trees({Sun:"Leo",Moon:"Leo",Venus:"Libra"}),[["final",["Sun"],2],["final",["Venus"],1]]);
});
test("rulers are ranked by how many lead to them",()=>{
  assert.deepEqual(W.dispositors(chart({Sun:"Leo",Moon:"Leo",Mars:"Cancer",Uranus:"Cancer"})).rank,[{name:"Sun",direct:["Moon"],reach:3},{name:"Moon",direct:["Mars","Uranus"],reach:2}]);
});
test("in any chart each placement is in one tree, and each head is ruled by the next",()=>{
  for(const rulers of ["traditional","modern"]){
    W.setRulers(rulers);
    try{for(let i=0;i<400;i++){
      const map=W.sky(new Date(Date.UTC(1950,0,1)+i*864e5*61)), {to,trees}=W.dispositors(map);
      assert.deepEqual(trees.flatMap(t=>t.members).sort(),Object.keys(map).sort());
      for(const t of trees){
        assert.notEqual(t.kind,"open");
        t.heads.forEach((h,k)=>assert.equal(to[h],t.heads[(k+1)%t.heads.length]));
        assert.equal(t.kind,t.heads.length===1?"final":t.heads.length===2?"mutual":"loop");
        for(let n of t.members){for(let k=0;k<20&&!t.heads.includes(n);k++)n=to[n];assert.ok(t.heads.includes(n))}
      }
    }}finally{W.setRulers("traditional")}
  }
});
