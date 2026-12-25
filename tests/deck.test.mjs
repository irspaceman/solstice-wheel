import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const now=W.sky(new Date("2026-12-24T07:27:00Z")), S=n=>W.signs.indexOf(n)*30;
const spans=c=>W.placeCard(c,now).spans.map(s=>[s.from,s.len]);

test("all 78 cards and all 64 hexagrams have a place",()=>{
  assert.equal(new Set(W.DECK).size,78);
  for(const c of W.DECK){const p=W.placeCard(c,now),x=W.explore(p,now);assert.ok(p.why.includes(c));assert.ok(p.point!=null||p.spans.length,c);assert.ok(x.cards.length&&x.majors.length&&x.hexagrams.length,c)}
  let total=0;for(let n=1;n<=64;n++){const p=W.placeHexagram(n),[s]=p.spans;total+=s.len;
    for(const t of [0,2.8,5.62])assert.equal(W.derived(W.along(p.spans,t)).now.n,n);
    assert.deepEqual(W.explore(p,now).hexagrams,[{n,whole:true}])}
  assert.equal(total,360);assert.throws(()=>W.placeCard("The Teapot",now));
});
test("numbered and sign cards agree with the casting tables at every degree",()=>{
  for(let d=.05;d<360;d+=.7){const r=W.derived(d);for(const c of [r.card,r.major])assert.ok(W.placeCard(c,now).spans.some(s=>W.inside(d,s)),`${c} at ${d}`)}
});
test("Golden Dawn places",()=>{
  assert.deepEqual(spans("Queen of Wands"),[[350,30]]);assert.deepEqual(spans("King of Wands"),[[S("Leo")-10,30]]);assert.deepEqual(spans("Knight of Wands"),[[S("Sagittarius")-10,30]]);
  assert.deepEqual(spans("Queen of Swords"),[[S("Libra")-10,30]]);assert.deepEqual(spans("King of Cups"),[[S("Scorpio")-10,30]]);assert.deepEqual(spans("Knight of Pentacles"),[[S("Virgo")-10,30]]);
  assert.deepEqual(["Wands","Cups","Swords","Pentacles"].map(s=>spans("Page of "+s)[0]),[[90,90],[180,90],[270,90],[0,90]]);
  assert.deepEqual(spans("Ace of Swords"),[[60,30],[180,30],[300,30]]);assert.deepEqual(spans("Judgement"),spans("Ace of Wands"));
  for(const [c,b] of Object.entries({"The Magician":"Mercury","The High Priestess":"Moon","The Empress":"Venus","Wheel of Fortune":"Jupiter","The Tower":"Mars","The Sun":"Sun","The World":"Saturn"}))assert.equal(W.placeCard(c,now).point,now[b]);
  // the twelve Kings, Queens and Knights share out the whole wheel
  const courts=W.DECK.filter(c=>/King|Queen|Knight/.test(c));for(let d=.5;d<360;d++)assert.equal(courts.filter(c=>W.placeCard(c,now).spans.some(s=>W.inside(d,s))).length,1);
});
test("a span finds what a slow walk along it finds, across 0 Aries too",()=>{
  for(const p of [...W.DECK.map(c=>W.placeCard(c,now)).filter(p=>p.spans.length),W.placeHexagram(13),{spans:[W.span(355.3,12.1)]}]){
    const x=W.explore(p,now,{chart:[["Venus",1],["Mars",200]]}),len=p.spans.reduce((t,s)=>t+s.len,0),seen={h:new Set,c:new Set,m:new Set},pts=[];
    for(let t=.01;t<len;t+=.05){const d=W.along(p.spans,t),r=W.derived(d);seen.h.add(r.now.n);seen.c.add(r.card);seen.m.add(r.major);pts.push(d)}
    assert.deepEqual(x.hexagrams.map(h=>h.n),[...seen.h]);assert.deepEqual(x.cards,[...seen.c]);assert.deepEqual(x.majors,[...seen.m]);
    const near=d=>pts.some(q=>W.gap(q,d)<.03);
    assert.deepEqual(x.planets.map(q=>q.body).sort(),W.bodies.filter(b=>near(now[b])).sort());
    let n=0;for(const b of W.bodies)for(const a of [60,90,120,180,240,270,300])if(near((now[b]+a)%360))n++;assert.equal(x.aspects.length,n);
    assert.equal(x.natal.length,[1,200].filter(near).length);assert.ok(Math.abs(x.share-len/360)<1e-9);
  }
});
test("lines given stay as given; the sky's are kept apart",()=>{
  const h=W.derived(W.HEX_FROM[1]).now;assert.equal(W.turned(h,[1,2,3,4,5,6]).n,2);assert.equal(W.turned(h,[]).n,1);
  const b={id:"x1",castAt:"2026-12-23T23:27:00-08:00",question:"",kind:"hexagram",original:"Hexagram 1, Creative",words:"## Journal\nfrom a friend",lines:[2,5],hexagram:1,place:W.placeHexagram(1),chosen:null,sky:now,journal:"mine\n\n"};
  const t=W.writeExpansion(b),r=W.readExpansion(t);
  assert.deepEqual([r.id,r.castAt,r.question,r.original,r.kind,r.lines,r.journal,r.hindsight,r.chosen],["x1",b.castAt,"",b.original,"hexagram",[2,5],"mine\n\n","",null]);
  assert.equal(r.props.original_resulting_hexagram,30);assert.deepEqual(r.props.wheel_spans,["84.375 to 90"]);assert.throws(()=>W.readNote(t));
  assert.equal(W.noteName({...b,title:b.original}),"2026-12-23 2327 - Hexagram 1, Creative.md");
  const c=W.readExpansion(W.writeExpansion({...b,chosen:85.5,hindsight:"later"}));assert.deepEqual([c.chosen,c.hindsight,c.journal],[85.5,"later","mine\n\n"]);
});
test("every kind of reading saves and reads back",()=>{
  const base={id:"x",castAt:"2026-12-23T23:27:00-08:00",question:"Why?",words:"",lines:[],hexagram:null,chosen:null,sky:now,chart:[["Venus",1]],orb:5,journal:"j"};
  for(const c of W.DECK){const t=W.writeExpansion({...base,kind:"tarot",original:c,place:W.placeCard(c,now)}),r=W.readExpansion(t);assert.equal(r.original,c);assert.doesNotMatch(t,/undefined|NaN|\[object/)}
  const o=W.writeExpansion({...base,kind:"tarot",original:'The "Teapot": #1',place:{spans:[],why:""}});assert.match(o,/Unplaced/);assert.doesNotMatch(o,/## Transits|## Natal/);assert.equal(W.readExpansion(o).original,'The "Teapot": #1');
  const d=W.writeExpansion({...base,kind:"degree",original:"2 Aries 00",place:{spans:[],point:2,why:""}});assert.equal(W.readExpansion(d).props.wheel_degree,2);assert.match(d,/natal Venus is 1\.0° from/);
});
test("every card states its planet, or that it has none",()=>{
  const has=W.DECK.filter(W.cardPlanet);assert.equal(has.length,36+7);
  for(const c of W.DECK){const t=W.planetOfCard(c);assert.ok(t.startsWith(c+": "));assert.doesNotMatch(t,/undefined|null|is known/);assert.equal(/no planet/.test(t),!W.cardPlanet(c),c)}
  for(let d=5;d<360;d+=10){const r=W.derived(d);assert.equal(W.cardPlanet(r.card),r.ruler)}
  assert.equal(W.planetOfCard("The Tower"),"The Tower: Mars");assert.match(W.planetOfCard("The Emperor"),/no planet, as it is the card of Aries/);assert.match(W.planetOfCard("The Teapot"),/no planet is known/);
  const n=W.writeNote({id:"p",castAt:"2026-12-24T07:27:00Z",question:"",sun:null,moon:5,sky:now,journal:""});
  assert.match(n,/- Planets of the cards: 2 of Wands: Mars\. The Emperor: no planet, as it is the card of Aries\./);
});
test("the ring of hexagrams agrees with the line each degree rests on",()=>{
  assert.equal(new Set(W.HEX_RING.map(h=>h.n)).size,64);
  W.HEX_RING.forEach((h,i)=>{for(let line=1;line<=6;line++){
    const d=(h.from+(line-.5)*.9375)%360,r=W.restsOn(d);
    assert.deepEqual([r.n,r.line,Math.floor((d+90)%360/5.625)],[h.n,line,i]);
    // yang and yin read from the drawing must be the hexagram's own lines
    assert.equal(W.turned(W.hex(h.v),[line]).v>h.v,!W.isYang(h.v,line));
  }});
});
test("Degree symbols are read from a person's own list",()=>{
  // made-up phrases: the real ones are not part of this project
  const r=W.readPhrases(`# Aries 1: a red kite\n2 Aries - two bells\nAries,3,"a tin, a jar"\n**4° Aries**\na long road\ncommentary, passed over\nAries 1: a second try\nAries 31: nowhere\n\nTAURUS\n1. 3 grey stones\n2) moss\n30th degree of Pisces: the last page\nMid-October Virgo notes`);
  assert.deepEqual(r,{0:"a red kite",1:"two bells",2:"a tin, a jar",3:"a long road",30:"3 grey stones",31:"moss",359:"the last page"});
  assert.deepEqual(W.readPhrases("nothing here"),{});
  const c={id:"p",castAt:"2026-12-24T07:27:00Z",question:"",sun:0.99,moon:1,sky:now,journal:"",midpoint:true};
  assert.doesNotMatch(W.writeNote(c),/Degree symbol/);
  W.setPhrases(r);const n=W.writeNote(c);
  assert.match(n,/- Degree symbol: Aries 1°, “a red kite”/);assert.match(n,/- Degree symbol: Aries 2°, “two bells”/);assert.equal(W.readNote(n).sun,.99);
  W.setPhrases({});
});
