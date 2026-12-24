import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";

test("midpoints follow the shorter arc, across 0 Aries too",()=>{
  for(const [a,b,want] of [[350,10,[0]],[10,350,[0]],[0,90,[45]],[90,0,[45]],[200,200,[200]],[0,0,[0]],[359,2,[.5]],[0,180,[90,270]],[180,0,[90,270]],[300,120,[30,210]],[0,179.999999,[89.9999995]],[0,180.000001,[270.0000005]],[134.7,254.5,[194.6]]])
    assert.deepEqual(W.midpoints(a,b),want,`${a} ${b}`);
  for(let i=0;i<3000;i++){
    const r=()=>Math.floor(Math.random()*36e7)/1e6,a=r(),b=r(),m=W.midpoints(a,b);
    assert.deepEqual(m,W.midpoints(b,a));
    for(const x of m){assert.ok(x>=0&&x<360);assert.ok(Math.abs(W.gap(a,x)-W.gap(b,x))<1e-6&&Math.abs(W.gap(a,x)-W.gap(a,b)/2)<1e-6,`${a} ${b} ${x}`)}
  }
});
test("a derived point has the usual symbols and asks no planet",()=>{
  const now=W.sky(new Date("2026-12-24T07:27:00Z"));
  for(let d=0;d<360;d+=.7){const a=W.derived(d),b=W.reading(d,now);assert.deepEqual([a.card,a.major,a.ruler,a.now.n,a.lines,a.next],[b.card,b.major,b.ruler,b.now.n,[],null])}
});
test("lines are compared from the bottom up",()=>{
  const at=n=>{for(let d=0;d<360;d+=5.625)if(W.derived(d).now.n===n)return W.derived(d).now};
  assert.deepEqual(W.differing(at(1),at(2)),[1,2,3,4,5,6]);assert.deepEqual(W.differing(at(24),at(2)),[1]);          // Return is Earth with a solid first line
  assert.deepEqual(W.differing(at(23),at(2)),[6]);assert.deepEqual(W.differing(at(5),at(5)),[]);
  assert.equal(W.compared(at(24),at(2)),"Line 1 differs. Lines 2, 3, 4, 5 and 6 match.");
  assert.match(W.compared(at(5),at(5)),/same hexagram/);assert.match(W.compared(at(1),at(2)),/Every line differs/);
  for(let a=0;a<360;a+=5.625)for(let b=0;b<360;b+=5.625)assert.match(W.wondering(W.derived(a).now,W.derived(b).now),/\?$/);
});
test("signs share the right qualities",()=>{
  const s=(a,b)=>W.shared(W.signs.indexOf(a),W.signs.indexOf(b));
  assert.deepEqual(s("Leo","Sagittarius").same,["element","polarity"]);assert.deepEqual(s("Leo","Taurus").same,["modality"]);
  assert.deepEqual(s("Aries","Taurus").same,[]);assert.deepEqual(s("Cancer","Capricorn").same,["modality","polarity"]);
  assert.equal(s("Leo","Sagittarius").text,"Leo and Sagittarius share the same element (Fire) and polarity (yang). They differ in modality (Fixed and Mutable).");
  assert.equal(s("Virgo","Virgo").text,"Both casts are in Virgo: Earth, Mutable and yin.");
});
test("the note carries the dialogue, and the midpoint only when asked for",()=>{
  const c={id:"a",castAt:"2026-12-23T23:27:00-08:00",question:"q",sun:350,moon:10,sky:W.sky(new Date("2026-12-24T07:27:00Z"))};
  const plain=W.writeNote(c),asked=W.writeNote({...c,midpoint:true}),two=W.writeNote({...c,sun:0,moon:180,midpoint:true}),same=W.writeNote({...c,moon:350});
  assert.doesNotMatch(plain,/midpoint/i);assert.match(plain,/20\.0° apart[\s\S]*No major aspect[\s\S]*- Hexagrams: /);assert.doesNotMatch(plain,/Distance from exact/);
  assert.equal(W.readNote(asked).props.midpoint_longitude,0);assert.match(asked,/### Midpoint[\s\S]*rather than cast[\s\S]*\*\*Aries 1°/);
  assert.deepEqual(W.readNote(two).props.midpoint_longitude,[90,270]);assert.match(two,/there are two/);assert.match(two,/Distance from exact: 0\.0°/);
  assert.match(same,/same hexagram/);assert.doesNotMatch(W.writeNote({...c,moon:null,midpoint:true}),/midpoint/i);
});
test("a midpoint line moves only where both casts hold one energy, before and after",()=>{
  // made-up casts: hexagrams written from the bottom line up, 1 for yang, as cast then as they become
  const h=b=>W.hex(parseInt(b,2)),cast=(d,now,next)=>({d,now:h(now),next:next&&h(next)});
  //          yin twice, yang twice | turn over together | mismatched | only one moves
  const s=cast(10,"010100","011110"),m=cast(50,"010010","011010");
  // line 1: 0,0,0,0 moves; 2: 1,1,1,1 moves; 3: 0,0 then 1,1 balanced; 4: 1,0 mismatched; 5: 0,1 then 1,1 mismatched; 6: 0,0,0,0 moves
  assert.deepEqual(W.steady(s,m),[1,2,6]);
  const [r]=W.middle(s,m);assert.equal(r.d,30);assert.equal(r.next.v,W.derived(30).now.v^0b110001);
  assert.deepEqual(r.why,["Line 1 moves: yin in both casts, before and after","Line 2 moves: yang in both casts, before and after","Line 6 moves: yin in both casts, before and after"]);
  // a still cast on either side, or both, keeps the midpoint still, and says which
  const calm=cast(0,"111111"),busy=cast(9,"111111","011111");
  for(const [a,b,who] of [[calm,busy,"The Yang cast is"],[busy,calm,"The Yin cast is"],[calm,calm,"The Yang and Yin casts are"]]){
    const [q]=W.middle(a,b);assert.deepEqual([q.lines,q.next,q.why.length],[[],null,1]);assert.ok(q.why[0].startsWith("Still. "+who),q.why[0]);
  }
  assert.deepEqual(W.steady(cast(0,"111111","011111"),cast(9,"111111","011111")),[2,3,4,5,6]);
});
test("over many casts, the rule equals: neither cast is still, the lines match, and neither moves them",()=>{
  const count=Array(7).fill(0);
  for(let i=0;i<20000;i++){
    if(i%20===0)var now=W.sky(new Date(Date.UTC(2020,0,1)+i*36e5*7));
    const s=W.reading(Math.random()*360,now),m=W.reading(Math.random()*360,now),same=[1,2,3,4,5,6].filter(l=>s.lines.length&&m.lines.length&&!W.differing(s.now,m.now).includes(l)&&!s.lines.includes(l)&&!m.lines.includes(l));
    assert.deepEqual(W.steady(s,m),same);count[same.length]++;
  }
  console.log("midpoint moving lines, 0 to 6:",count.map(x=>(x/200).toFixed(1)+"%").join(" "));
  for(const d of [0,33.3,100.123456]){const now=W.sky(new Date);assert.deepEqual(W.middle(W.reading(d,now),W.reading(d+180,now)).map(r=>r.lines),[[],[]])}
});
test("the note records the midpoint's moving lines",()=>{
  const sky=W.sky(new Date("2026-12-24T07:27:00Z")),c={id:"a",castAt:"2026-12-23T23:27:00-08:00",question:"q",sun:134.25,moon:160.5,sky,midpoint:true};
  const n=W.writeNote(c),p=W.readNote(n).props,[r]=W.middle(W.reading(c.sun,sky),W.reading(c.moon,sky));
  assert.ok(r.lines.length);assert.deepEqual([p.midpoint_changing_lines,p.midpoint_resulting_hexagram],[r.lines,r.next.n]);for(const w of r.why)assert.ok(n.includes(w));
  assert.deepEqual(W.readNote(W.writeNote({...c,sun:0,moon:180})).props.midpoint_changing_lines,[]);
});
