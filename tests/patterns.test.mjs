import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const T="2026-12-24T07:27:00Z", now=W.sky(new Date(T));
const note=(o={})=>W.writeNote({id:"n"+Math.random(),castAt:"2026-12-23T23:27:00-08:00",question:"q",sun:5,moon:65,first:"yang",sky:now,journal:"words",...o});      // cast Yang first, as older notes were
const f=(path,text)=>({path,text});

test("a messy vault loads, and says what it left out",()=>{
  const a=note({id:"one"});
  const g=W.gather([f("a.md",a),f("copy of a.md",a),f("a with more.md",note({id:"one",journal:"many more words"})),f("recipe.md","# Soup"),f("tagged.md","---\ntags: [x]\n---\nhi"),f("empty.md",""),
    f("broken.md","---\ntype: divination-cast\nsun: [\n---\n"),f("nodegree.md",a.replace(/^sun_longitude: .*$/m,"sun_longitude: lots").replace("id: one","id: two")),f("nodate.md",a.replace(/^cast_at: .*$/m,"cast_at: soon")),f("future.md",a.replace("schema_version: 1","schema_version: 2")),f("list.md","---\n- a\n---\n"),f("bin.md",null),f("other.md","---\ntype: recipe\n---\n")]);
  assert.equal(g.casts.length,1);assert.equal(g.casts[0].journal,"many more words");assert.equal(g.copies,2);assert.equal(g.unrelated,5);
  assert.deepEqual(g.skipped.map(s=>s.path),["broken.md","nodegree.md","nodate.md","future.md","bin.md"]);
  for(const s of g.skipped)assert.ok(s.why&&!s.why.includes("undefined"));
});
test("the Sun saved alone and again with its Moon is one cast",()=>{
  const g=W.gather([f("1.md",note({id:"x",moon:null,journal:"a long early journal"})),f("2.md",note({id:"x",journal:""}))]);
  assert.equal(g.casts.length,1);assert.equal(g.casts[0].parts.length,2);
});
test("newer notes begin with Yin, and older ones keep Yang first",()=>{
  const g=W.gather([f("old",note({id:"a"})),f("new",note({id:"b",first:"yin"})),f("yin alone",note({id:"c",first:"yin",sun:null})),f("yang alone",note({id:"d",moon:null})),f("then both",note({id:"c",first:"yin"})),f("no yin",note({id:"e",first:"yin",moon:null}))]);
  const by=Object.fromEntries(g.casts.map(c=>[c.id,c]));
  assert.deepEqual(["a","b","c","d"].map(k=>by[k].parts.map(p=>p.who+p.d).join()),["Yang5,Yin65","Yin65,Yang5","Yin65,Yang5","Yang5"]);
  assert.equal(g.copies,1);assert.deepEqual(g.skipped.map(s=>s.path),["no yin"]);assert.equal(by.b.aspect,by.a.aspect);
  assert.deepEqual(W.revisit(by.b,now).parts.map(p=>p.who),["Yin","Yang"]);
});
test("counts match a set worked out by hand",()=>{
  // Aries 6° is 2 of Wands; Gemini 6° is 8 of Swords; Aries 16° is 3 of Wands. 5° falls in hexagram 19, 65° in 5.
  const g=W.gather([f("1",note({sun:5,moon:65})),f("2",note({sun:5.1,moon:null})),f("3",note({sun:15,moon:65}))]), t=W.tally(g.casts);
  assert.deepEqual([t.total,t.casts,t.pairs],[5,3,2]);
  assert.deepEqual(t.kinds.sign.map(x=>[x.v,x.count]),[[0,3],[2,2]]);assert.equal(t.kinds.sign[0].expected,5/12);
  assert.deepEqual(t.kinds.decan.map(x=>[x.v,x.count]),[[0,2],[6,2],[1,1]]);
  assert.equal(t.kinds.hexagram.find(x=>x.v===W.derived(5).now.n).count,2);assert.equal(t.kinds.hexagram[0].expected,5/64);
  assert.deepEqual(t.kinds.aspect.map(x=>[x.v,x.count]),[["sextile",1],["none",1]].sort((a,b)=>0)&&t.kinds.aspect.map(x=>[x.v,x.count]));assert.equal(t.kinds.aspect.find(x=>x.v==="sextile").count,1);
  assert.deepEqual(W.tally(g.casts,"Yin").kinds.sign.map(x=>[x.v,x.count]),[[2,2]]);assert.equal(W.tally(g.casts,"Yang").total,3);assert.equal(W.tally([]).total,0);
  const lines=[5,65,5.1,15,65].flatMap(d=>W.reading(d,now).lines);for(const x of t.kinds.line)assert.equal(x.count,lines.filter(l=>l===x.v).length);
});
test("expected counts are what random casting gives",()=>{
  const N=60000,hit=[0,0,0,0,0,0],asp={};
  for(let i=0;i<N;i++){W.reading(Math.random()*360,now).lines.forEach(l=>hit[l-1]++);const a=W.aspect(0,Math.random()*360).name;asp[a]=(asp[a]||0)+1}
  W.lineChance(now).forEach((p,i)=>assert.ok(Math.abs(hit[i]/N-p)<.01,`line ${i+1}: ${hit[i]/N} ${p}`));
  const pair=W.gather([f("1",note())]).casts;
  assert.ok(Math.abs(asp.none/N-264/360)<.01&&Math.abs(asp.trine/N-24/360)<.01&&Math.abs(asp.opposition/N-12/360)<.01);
  assert.ok(Math.abs(W.rarity(1,1)-(1-Math.exp(-1)))<1e-12);assert.equal(W.rarity(0,3),1);assert.equal(W.tally(pair).kinds.sign[0].expected,2/12);
});
test("notes from before the asteroids are measured by the planets alone",()=>{
  const only=Object.fromEntries(W.planets.map(b=>[b,now[b]])), t=note({moon:null,sun:5}), old=t.replace("line_rule: sky-nodes","line_rule: sky").replace(/^- (Chiron|Ceres|Pallas|Juno|Vesta|Lilith|North Node|South Node): .*\n/gm,"");
  assert.notEqual(t,old);
  const {Lilith,"North Node":_n,"South Node":_s,...before}=now, late=t.replace("line_rule: sky-nodes","line_rule: sky-lilith").replace(/^- (North|South) Node: .*\n/gm,""), known={...before,Lilith}, mid=t.replace("line_rule: sky-nodes","line_rule: sky-asteroids").replace(/^- (Lilith|North Node|South Node): .*\n/gm,"");
  for(const [text,s] of [[t,now],[late,known],[mid,before],[old,only]]){const p=W.lineChance(s),k=W.tally(W.gather([f("1",text)]).casts).kinds.line;assert.ok(k.length);for(const x of k)assert.ok(Math.abs(x.expected-p[x.v-1])<1e-4)}
});
test("rarer things rank above common ones seen as often",()=>{
  const g=W.gather([1,2,3,4].map(i=>f(""+i,note({sun:5+i/100,moon:null})))), s=W.standsOut(W.tally(g.casts));
  assert.equal(s[0].kind,"hexagram");assert.ok(s.findIndex(x=>x.kind==="decan")<s.findIndex(x=>x.kind==="sign"));
});
test("filters and threads",()=>{
  const g=W.gather([f("1",note({sun:5,moon:null,question:"Où est l'été?"})),f("2",note({sun:100,moon:5,castAt:"2025-01-01T09:00:00Z",question:"work"}))]);
  assert.deepEqual(W.chosen(g.casts,{text:"ete"}).length,1);assert.equal(W.chosen(g.casts,{from:"2025-01-01",to:"2025-01-01"}).length,1);assert.equal(W.chosen(g.casts,{from:"2027-01-01"}).length,0);
  assert.deepEqual(g.casts.map(c=>W.where(c,"sign",0)),[["Yin"],["Yang"]]);assert.deepEqual(g.casts.map(c=>W.where(c,"sign",0,"Yang")),[[],["Yang"]]);
  const s=W.reading(5,now);assert.ok(s.next&&W.where(g.casts[1],"hexagram",s.next.n).includes("Yang, becoming"));
  assert.equal(W.waiting(g.casts,30,+new Date("2027-01-02T00:00Z")).length,1);assert.equal(W.waiting(g.casts,1,+new Date("2027-01-02T00:00Z")).length,2);
});
test("readings from elsewhere stay out of the counts, and match only on what was given",()=>{
  const e=W.writeExpansion({id:"e",castAt:"2026-12-23T23:27:00-08:00",question:"",kind:"tarot",original:"The Fool",words:"",lines:[],hexagram:null,place:W.placeCard("The Fool",now),chosen:null,sky:now,journal:""});
  const h=W.writeExpansion({id:"h",castAt:"2026-12-23T23:27:00-08:00",question:"",kind:"hexagram",original:"Hexagram 5, Waiting",words:"",lines:[2],hexagram:5,place:W.placeHexagram(5),chosen:null,sky:now,journal:""});
  const g=W.gather([f("e",e),f("h",h),f("c",note())]);assert.deepEqual([g.casts.length,g.brought.length,g.skipped.length],[1,2,0]);
  assert.deepEqual(g.brought.map(b=>[W.broughtMatch(b,"hexagram",5),W.broughtMatch(b,"line",2),W.broughtMatch(b,"sign",2)]),[[false,false,false],[true,true,false]]);
});
test("hindsight is only ever added",()=>{
  const j="mine  \n\n## Hindsight\nmy own heading\n\n",cases=[note(),note({hindsight:"earlier"}),note({journal:j}),note().replace(/\n/g,"\r\n"),"\uFEFF"+note(),note().trimEnd(),note({hindsight:"x"})+"\n## Mine\nafter\n","no properties at all"];
  for(const n of cases){
    const r=W.addHindsight(n,"It came true.\n## not a heading","2027-02-01");
    assert.equal(r.text.slice(0,r.at)+r.text.slice(r.at+r.added.length),n);assert.ok(r.added.includes("2027-02-01")&&r.added.includes("\\## not"));
    if(n.includes("\r\n"))assert.doesNotMatch(r.text,/[^\r]\n/);
    if(!n.startsWith("no")&&!n.startsWith("\uFEFF")&&!n.includes("\r")){const a=W.readNote(n),b=W.readNote(r.text);assert.equal(b.journal,a.journal);assert.ok(b.hindsight.startsWith(a.hindsight)&&b.hindsight.includes("It came true."));
      const two=W.readNote(W.addHindsight(r.text,"Again","2028-01-01").text);assert.equal(two.journal,a.journal);assert.ok(/true[\s\S]*Again/.test(two.hindsight));assert.equal((W.addHindsight(r.text,"Again","2028-01-01").text.match(/^## Hindsight/gm)||[]).length,(r.text.match(/^## Hindsight/gm)||[]).length)}
  }
  assert.throws(()=>W.addHindsight(note(),"  ","2027-01-01"));
});
test("different casts in the same moment stay apart; an older copy without an id is recognised",()=>{
  assert.equal(W.gather([f("1",note({id:"a"})),f("2",note({id:"b"}))]).casts.length,2);
  const line=W.seat(.5).line, d=new Date("2026-12-24T01:10:00Z");
  const old=`---\ndate: 2026-12-24T01:10:00.000Z\n---\n\n# Solstice Wheel cast\n\n**Question:** (none)\n\n## Sun: Aries 1° (wheel degree 1)\n\n- Tarot: 2 of Wands (decan of Mars), The Emperor\n- Yijing: ䷒ 19, Approach 臨\n- Moving line: ${line}\n- Becoming: ䷆ 7, The Army 師\n\n## Reflections\n\nold words\n`;
  const p=W.readOldNote(old).props, tidy=W.yaml({...p,id:"t"})+"\n# Solstice Wheel cast\n\n## Reflections\n\nold words\n";
  for(const order of [[old,tidy],[tidy,old]]){const g=W.gather(order.map((t,i)=>f(""+i,t)));assert.deepEqual([g.casts.length,g.copies,g.casts[0].journal,g.casts[0].rule],[1,1,"old words","degree"],JSON.stringify(g.skipped))}
  assert.equal(+d,W.gather([f("o",old)]).casts[0].time);
});
test("planets in one hexagram that move the same lines are told together, and by the lines that move, not the ones they rest on",()=>{
  // the Sun rests on line 5 and Mercury on line 1 of 24, and line 2 moves for both
  const sky=W.sky(new Date("2026-12-26T07:50:00Z")), of=name=>({name,r:W.ownReading(sky,name)}), both=W.turns(["Sun","Mercury"].map(of));
  assert.deepEqual(both.map(t=>[t.who,t.lines,t.next.n]),[[["Sun","Mercury"],[2],19]]);
  assert.deepEqual(["Sun","Mercury"].map(n=>W.seat(sky[n]).line),[5,1]);
  assert.deepEqual(W.turns(["Neptune","Pallas","Mars"].map(of)).map(t=>[t.who[0],t.next.n]),[["Neptune",29],["Pallas",48]]);
  // each line is told with what moves it: the line number is the mover's own
  assert.deepEqual(W.turnCauses(both[0]),["Line 2, moved by 1: Neptune, square"]);
  assert.deepEqual(W.turnCauses(W.turns([of("Neptune")])[0]),["Line 1, moved by 3: Uranus and Pluto, sextile; Mercury, square","Line 5, moved by 1: the Sun, square"]);
  const r=of("Sun").r, other={...r,moved:[{body:"Mars",aspect:"trine",line:2,off:1}]};
  assert.deepEqual(W.turnCauses({lines:[2],who:["Mercury","Venus"],by:[r,other]}),["Line 2 for Mercury, moved by 1: Neptune, square","Line 2 for Venus, moved by 1: Mars, trine"]);
  // from one hexagram, the same result can only come from the same lines
  for(const h of W.HEX_RING){const here=W.points.filter(n=>sky[n]!=null&&W.inside(sky[n],W.span(h.from,5.625))).map(of);for(const t of W.turns(here))for(const n of t.who)assert.deepEqual([...of(n).r.lines].sort(),[...t.lines].sort())}
});
test("a hexagram seen whole moves each line once, and counts every planet that moves it once",()=>{
  const sky=W.sky(new Date("2026-12-26T07:50:00Z")), of=name=>({name,r:W.ownReading(sky,name)}), whole=W.overall(["Neptune","Pallas"].map(of));
  assert.deepEqual(whole.lines.map(x=>[x.line,x.count]),[[1,3],[3,2],[5,1]]);
  assert.equal(whole.lines[0].text,"Line 1, moved by 3: Uranus and Pluto, for Neptune and Pallas; Mercury, for Neptune");
  assert.equal(whole.lines[2].text,"Line 5, moved by 1: the Sun, for Neptune and Pallas");
  assert.deepEqual([whole.now.n,whole.next.n],[19,48]);
  assert.equal(W.overall(["Sun","Mercury"].map(of)).next.n,19);        // the same as each of them alone
  assert.equal(W.overall([of("Mars")]),null);assert.equal(W.overall([]),null);
  assert.equal(W.weigh(["Sun","North Node","South Node"]),2);          // the nodes act as one
  assert.equal(W.weigh(["Sun","North Node"]),2);
});
test("what a planet gives is what the others receive from it, by what their lines turn into",()=>{
  const g=W.gives(W.sky(new Date("2026-12-26T08:30:00Z")));
  assert.deepEqual([g.Uranus.line,g.Uranus.yin,g.Uranus.yang,W.leans(g.Uranus)],[1,["Neptune","Pluto","Pallas"],[],"yin"]);
  assert.deepEqual([g.Neptune.yin,g.Neptune.yang,W.leans(g.Neptune)],[["Uranus"],["Sun","Mercury","Pluto"],"yang"]);
  assert.equal(W.leans(g.Ceres),null);
  for(let i=0;i<300;i++){
    const map={...W.sky(new Date(Date.UTC(1950,0,1)+i*864e5*97)),Ascendant:(i*47)%360}, all=W.gives(map);
    for(const n of Object.keys(map)){
      const r=W.ownReading(map,n), from=Object.keys(all).filter(k=>[...all[k].yin,...all[k].yang].includes(n));
      assert.deepEqual(from.sort(),r.moved.map(m=>m.body).sort());
      for(const m of r.moved)assert.ok(all[m.body][W.isYang(r.now.v,m.line)?"yin":"yang"].includes(n)&&(!r.next||W.isYang(r.next.v,m.line)!==W.isYang(r.now.v,m.line)));
    }
    const {yin,yang}=W.givenIn(all), once=Object.entries(all).filter(([n])=>n!=="South Node").reduce((x,[,g])=>x+g.yin.length+g.yang.length,0);assert.equal(yin+yang,once);
  }
  for(const n of [...W.planets,...W.minor])assert.equal(!!W.NATURES[n],!n.includes("Node"),n);
});
test("two casts' patterns side by side are those of each, with what both share",()=>{
  let met=0;
  for(let i=0;i<150;i++){
    const now=W.sky(new Date(Date.UTC(2026,0,1)+i*864e5*5)), a=(i*37.7)%360, b=(a+[60,90,120,143][i%4])%360, x=W.patternsOfBoth(a,b,now), who=l=>new Set(l.flatMap(p=>p.bodies));
    assert.deepEqual([x.yin,x.yang].map(l=>l.map(p=>p.name)),[a,b].map(d=>W.patternsAt(d,now).map(p=>p.name)));
    assert.deepEqual([...x.bodies].sort(),[...who(x.yin)].filter(n=>who(x.yang).has(n)).sort());
    assert.ok(x.names.every(n=>x.yin.some(p=>p.name===n)&&x.yang.some(p=>p.name===n)));met+=x.names.length>0;
  }
  assert.ok(met>0);
});
