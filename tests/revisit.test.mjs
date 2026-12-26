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
  const old=cast({},t=>t.replace("line_rule: sky-nodes","line_rule: sky").replace(/^- (Chiron|Ceres|Pallas|Juno|Vesta|Lilith|North Node|South Node): .*\n/gm,""));
  assert.match(W.revisitCaveat(cast({},t=>t.replace("line_rule: sky-nodes","line_rule: sky-asteroids")))[0],/before Lilith and the lunar nodes/);assert.match(W.revisitCaveat(cast({},t=>t.replace("line_rule: sky-nodes","line_rule: sky-lilith")))[0],/before the lunar nodes/);
  assert.match(W.revisitCaveat(old)[0],/before Chiron/);assert.ok(W.bodies.every(b=>W.revisit(old,later).then[b]>=0));
});
test("a birth chart: patterns once each, the Ascendant included, moving lines of its own",()=>{
  const chart={Sun:10,Mars:131,Ascendant:250,Venus:40}, found=W.chartPatterns(chart);
  assert.deepEqual(found.map(f=>[f.name,[...f.who].sort()]),[["Grand trine",["Ascendant","Mars","Sun"]]]);
  const {Sun,...rest}=chart;assert.equal(W.patternsAt(Sun,rest)[0].name,"Grand trine");assert.equal(found[0].edges.length,3);assert.ok(found[0].edges.every(e=>!e.hard));
  assert.deepEqual(W.reading(10,rest).lines,[...new Set([131,250].map(d=>W.seat(d).line))].sort());assert.match(W.aspectLines(10,rest).join(),/Trine the Ascendant/);
  assert.deepEqual(W.contacts(10,later).filter(c=>c.body==="Ascendant"),[]);
});
test("a saved natal placement holds both becomings",()=>{
  const chart=[["Mars",131],["Ascendant",250]], b={id:"n",castAt:"2026-12-24T07:27:00Z",question:"",kind:"natal",natal:"Sun",original:"Natal Sun at 10 Aries 00",words:"",lines:[],hexagram:null,chosen:null,sky:later,chart,place:{spans:[],point:10,why:"x"},journal:"j"};
  const t=W.writeExpansion(b), r=W.reading(10,Object.fromEntries(chart));
  assert.ok(r.next&&t.includes(`By your birth chart: Line`)&&t.includes(`${r.next.n}, `));assert.match(t,/the Ascendant, trine/);assert.match(t,/By the sky at the time:/);assert.equal(W.readExpansion(t).journal,"j");
  assert.doesNotMatch(W.writeExpansion({...b,natal:undefined,kind:"degree"}),/By your birth chart/);
});
const kinds=(c,o)=>W.chartPatterns(c,o).map(f=>[f.name,f.slots.map(s=>[...s].sort().join("/")).sort().join(" ")]);
test("chart patterns keep to the orb that was chosen, in every aspect",()=>{
  const c={Sun:0,Mars:94,Saturn:184};
  assert.deepEqual(kinds(c),[]);assert.deepEqual(kinds(c,3.9),[]);assert.deepEqual(kinds(c,4),[["T-square","Mars Saturn Sun"]]);
  assert.match(W.chartPatterns(c,4)[0].text,/open corner is 4 Capricorn 00/);
  assert.deepEqual(kinds({Sun:0,Mars:88,Saturn:184},5),[]);                                          // two aspects fit, the third is 6° out
  assert.equal(kinds({Sun:0,Chiron:92,Saturn:180}).length,1);assert.equal(kinds({Sun:0,Chiron:92,Saturn:180},1).length,0);       // Chiron has the same orb as the rest
  assert.deepEqual(kinds({Sun:0,Mercury:2,Venus:1,Mars:90,Pluto:180,Moon:181},4),[["T-square","Mars Mercury/Sun/Venus Moon/Pluto"]]);      // six at once, told as one
  assert.deepEqual(kinds({Sun:0,Mars:90,Pluto:180,Venus:270},2),[["Grand cross","Mars Pluto Sun Venus"]]);
  assert.deepEqual(kinds({Venus:100,"North Node":10,"South Node":190},2),[["T-square","North Node South Node Venus"]]);assert.match(W.chartPatterns({Venus:100,"North Node":10,"South Node":190},2)[0].text,/nodal path/);
});
test("every pattern found in many charts holds, at any orb",()=>{
  for(let i=0;i<60;i++){const c=W.sky(new Date(Date.UTC(1930,0,1)+i*86400e3*577)), orb=1+i%8;
    for(const f of W.chartPatterns(c,orb)){
      assert.equal(new Set(f.who).size,f.who.length);
      for(let a=0;a<f.slots.length;a++)for(let b=a+1;b<f.slots.length;b++)for(const x of f.slots[a])for(const y of f.slots[b])assert.ok((/quint|Golden/i.test(f.name)?[72,144]:f.name==="Yod"?[60,150]:/Semi/.test(f.name)?[45,90]:[60,90,120,180]).some(t=>Math.abs(W.gap(c[x],c[y])-t)<=(/quint|Golden|Semi/i.test(f.name)?Math.min(orb,3):orb)+1e-6),`${f.name} ${x} ${y}`)}}
});
test("a stellium is three planets within 5°, with every hexagram it touches",()=>{
  const s=c=>W.stelliums(c).map(g=>[g.who.join(),g.hexagrams.map(e=>e.h.n+":"+e.on.map(x=>x.name+x.line).join("+")).join(" ")]);
  assert.deepEqual(s({Sun:0,Moon:2,Mars:5.01}),[]);assert.equal(s({Sun:0,Moon:2,Pallas:4.9}).length,1);assert.equal(s({Vesta:0,Ascendant:2,"North Node":3}).length,1);assert.equal(s({Sun:0,Moon:2,Mars:5}).length,1);
  const [g]=W.stelliums({Sun:359,Mars:1,Venus:3.5,"North Node":2,Ceres:4});assert.deepEqual([g.who,+g.wide.toFixed(6)],[["Sun","Mars","North Node","Venus","Ceres"],5]);   // across 0 Aries
  assert.equal(g.hexagrams.length,2);assert.deepEqual(g.hexagrams.flatMap(e=>e.on.map(x=>x.name)),["Sun","Mars","North Node","Venus","Ceres"]);
  for(const e of g.hexagrams)for(const x of e.on){const r=W.restsOn({Sun:359,Mars:1,Venus:3.5,"North Node":2,Ceres:4}[x.name]);assert.deepEqual([r.n,r.line],[e.h.n,x.line])}
  assert.deepEqual(W.stelliums({Sun:10,Moon:10,Mars:10}).map(g=>g.who.length),[3]);
  assert.deepEqual(W.stelliums({Sun:0,Moon:2,Mars:4,Venus:6}).map(g=>g.who.join()),["Sun,Moon,Mars","Moon,Mars,Venus"]);
});
test("a chart's hexagrams hold every placement once, and a wide orb never moves more lines",()=>{
  for(let i=0;i<40;i++){
    const c={...W.sky(new Date(Date.UTC(1940,0,1)+i*864e5*611)),Ascendant:(i*47)%360}, {rest,next,still}=W.chartHexagrams(c), all=Object.keys(c).sort();
    assert.deepEqual(rest.flatMap(e=>e.on.map(x=>x.name)).sort(),all);assert.deepEqual([...next.flatMap(e=>e.on.map(x=>x.name)),...still].sort(),all);
    for(const e of rest)for(const x of e.on){const r=W.restsOn(c[x.name]);assert.deepEqual([r.n,r.line],[e.h.n,x.line])}
    for(const e of next)for(const x of e.on)assert.equal(W.reading(c[x.name],W.without(c,x.name)).next.n,e.h.n);
    assert.ok(rest.every((e,k)=>!k||rest[k-1].on.length>=e.on.length));
    const own=W.without(c,"Sun"), tight=W.aspectList(c.Sun,own), wide=W.aspectList(c.Sun,own,8), moves=l=>l.filter(x=>/Moves line/.test(x.text)).map(x=>x.body).sort();
    assert.ok(wide.length>=tight.length);assert.deepEqual(moves(wide),moves(tight));
  }
  assert.match(W.aspectList(0,{Pallas:3},5)[0].text,/Too wide to move a line/);assert.equal(W.aspectList(0,{Pallas:3}).length,0);
});
test("a planet's own hexagram is moved by the rest of the sky, never by itself or by its opposite node",()=>{
  for(let i=0;i<30;i++){const now=W.sky(new Date(Date.UTC(1990,0,1)+i*864e5*431));
    for(const n of W.bodies){const r=W.ownReading(now,n), who=r.moved.map(m=>m.body);assert.ok(!who.includes(n));if(/Node/.test(n))assert.ok(!who.some(x=>/Node/.test(x)));
      assert.equal(r.now.n,W.restsOn(now[n]).n);assert.equal(!!r.next,r.lines.length>0)}}
});
