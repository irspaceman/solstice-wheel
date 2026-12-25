import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const T=new Date("2026-11-20T07:27:00Z"), then=W.sky(T), later=W.sky(new Date("2026-12-24T07:27:00Z"));
const cast=(o={},edit=t=>t)=>W.gather([{path:"a.md",text:edit(W.writeNote({id:"a",castAt:"2026-11-19T23:27:00-08:00",question:"q",sun:182.5,moon:65,first:"yang",sky:then,journal:"j",...o}))}]).casts[0];

test("under its own sky, a cast reads exactly as it did",()=>{
  for(let d=0;d<360;d+=3.3)for(const p of W.revisit(cast({sun:d,moon:(d+77)%360}),then).parts)assert.deepEqual([p.r.lines,p.fresh,p.gone,p.r.next?.n??null],[p.was,[],[],p.wasNext]);
});
test("under a later sky, every line is accounted for once",()=>{
  let moved=0;
  for(let d=0;d<360;d+=1.7){
    const [p]=W.revisit(cast({sun:d,moon:null}),later).parts, r=W.reading(d,later);
    assert.deepEqual([...p.kept,...p.fresh].sort(),r.lines);assert.deepEqual([...p.kept,...p.gone].sort(),p.was);moved+=p.fresh.length+p.gone.length;
    assert.equal(p.lines.length,Math.max(1,p.kept.length+p.fresh.length+p.gone.length+(r.lines.length||p.was.length?1:0)));for(const t of p.lines)assert.doesNotMatch(t,/undefined|null|NaN/);
  }
  assert.ok(moved>50);
});
test("the comparison is kept under Hindsight and leaves the rest of the note alone",()=>{
  const c=cast(), note=W.writeNote({id:"a",castAt:c.castAt,question:"q",sun:182.5,moon:65,first:"yang",sky:then,journal:"j"}), text=W.revisitText(c,later,"2026-12-24 07:27","north");
  assert.match(text,/Read again under the sky of 2026-12-24/);assert.match(text,/\*\*Yang, Libra 3°: 33, Retreat\*\*/);
  const back=W.readNote(W.addHindsight(note,"My thoughts\n\n"+text,"2026-12-24").text), was=W.readNote(note);
  assert.ok(back.hindsight.includes("My thoughts")&&back.hindsight.includes("Libra 3°"));assert.deepEqual({...back,hindsight:""},{...was,hindsight:""});
});
test("older notes say why their lines may not compare",()=>{
  assert.deepEqual(W.revisitCaveat(cast()),[]);
  const old=cast({},t=>t.replace("line_rule: sky-lilith","line_rule: sky").replace(/^- (Chiron|Ceres|Pallas|Juno|Vesta|Lilith): .*\n/gm,""));
  assert.match(W.revisitCaveat(cast({},t=>t.replace("line_rule: sky-lilith","line_rule: sky-asteroids")))[0],/before Lilith/);
  assert.match(W.revisitCaveat(old)[0],/before Chiron/);assert.ok(W.bodies.every(b=>W.revisit(old,later).then[b]>=0));
});
test("a birth chart: patterns once each, the Ascendant included, moving lines of its own",()=>{
  const chart={Sun:10,Mars:131,Ascendant:250,Venus:40}, found=W.chartPatterns(chart);
  assert.deepEqual(found.map(f=>[f.name,[...f.who].sort()]),[["Grand trine",["Ascendant","Mars","Sun"]]]);
  const {Sun,...rest}=chart, p=W.patternsAt(Sun,rest)[found[0].i];assert.equal(p.name,"Grand trine");
  assert.deepEqual(W.reading(10,rest).lines,[...new Set([131,250].map(d=>W.seat(d).line))].sort());assert.match(W.aspectLines(10,rest).join(),/Trine the Ascendant/);
  assert.deepEqual(W.contacts(10,later).filter(c=>c.body==="Ascendant"),[]);
});
test("a saved natal placement holds both becomings",()=>{
  const chart=[["Mars",131],["Ascendant",250]], b={id:"n",castAt:"2026-12-24T07:27:00Z",question:"",kind:"natal",natal:"Sun",original:"Natal Sun at 10 Aries 00",words:"",lines:[],hexagram:null,chosen:null,sky:later,chart,place:{spans:[],point:10,why:"x"},journal:"j"};
  const t=W.writeExpansion(b), r=W.reading(10,Object.fromEntries(chart));
  assert.ok(r.next&&t.includes(`By your birth chart: Line`)&&t.includes(`${r.next.n}, `));assert.match(t,/the Ascendant, trine/);assert.match(t,/By the sky at the time:/);assert.equal(W.readExpansion(t).journal,"j");
  assert.doesNotMatch(W.writeExpansion({...b,natal:undefined,kind:"degree"}),/By your birth chart/);
});
