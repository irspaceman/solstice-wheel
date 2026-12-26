import test from "node:test";
import assert from "node:assert/strict";
import W from "../tools/wheel.mjs";
const now=W.sky(new Date("2026-12-24T07:27:00Z"));
const base={id:"abc123",castAt:"2026-12-23T23:27:00-08:00",question:"Should I take the new role?",sun:134.25,moon:254.5,first:"yin",sky:now,natal:["Cast Sun conjunct your natal Mars (2.6°): look."],transits:["Cast Sun conjunct transiting Mars at 1 Leo 00 (1.0°): now."],stars:["Cast Sun conjunct the fixed star Regulus at 0 Virgo 12 (0.8°): x."],both:["Both cards are Cups: x."],journal:"One.\n\nTwo."};
const back=c=>{const r=W.readNote(W.writeNote(c));return {id:r.id,castAt:r.castAt,question:r.question,sun:r.sun,moon:r.moon,first:r.first,midpoint:r.midpoint,natal:r.natal,transits:r.transits,stars:r.stars,both:r.both,journal:r.journal,hindsight:r.hindsight}};
const same=c=>{const {sky,...rest}=c;assert.deepEqual(back(c),{hindsight:"",midpoint:false,...rest})};

test("a saved note reads back as the same cast",()=>{
  same(base);same({...base,sun:null,both:[]});same({...base,first:"yang"});same({...base,first:"yang",moon:null,both:[]});same({...base,midpoint:true});same({...base,sun:10,moon:190,midpoint:true});same({...base,natal:[],transits:[],stars:[],both:[],journal:""});
  for(const q of ['He said: "go"\' # no','- [x] yes: no','😀🧙‍♀️ wow','我該怎麼辦？','true','null','2026-01-01','---','','a\\b {c} [[d]] %e @f `g`',"  '"])same({...base,question:q.trim()});
  for(const j of ["","\n\nstarts blank","ends blank\n\n","## Journal\nmine\n\n## Transits\n- Mars: 3°","## Hindsight\nI wrote this heading myself","---\na: b\n---","- list\n\ttab  "])for(const h of ["","2027-01-30: it happened\n\nand more"])same({...base,journal:j,hindsight:h});
  for(let i=0;i<400;i++)same({...base,sun:Math.floor(Math.random()*36e7)/1e6,moon:Math.floor(Math.random()*36e7)/1e6});
});
test("properties agree with the cast, and the listed planets account for the moving lines",()=>{
  for(let d=.1;d<360;d+=3.7){
    const n=W.readNote(W.writeNote({...base,sun:d})),r=W.reading(d,now),p=n.props;
    assert.deepEqual([p.sun_sign,p.sun_major,p.sun_minor,p.sun_hexagram,p.sun_changing_lines,p.sun_resulting_hexagram],[W.signs[r.s],r.major,r.card,r.now.n,r.lines,r.next?r.next.n:null]);
    assert.deepEqual(W.reading(d,n.sky).lines,r.lines);
  }
  const p=W.readNote(W.writeNote({...base,sun:null})).props;
  assert.deepEqual([p.sun_longitude,p.sun_hexagram,p.sun_changing_lines,p.sun_moon_aspect,p.cast_order],[null,null,[],null,"yin, yang"]);assert.equal(p.moon_longitude,254.5);
  assert.equal(W.readNote(W.writeNote(base)).props.sun_moon_aspect,"trine");
});
test("headings come in order and empty optional ones are left out",()=>{
  const heads=c=>[...W.writeNote(c).matchAll(/^##? .*$/gm)].map(m=>m[0]);
  assert.deepEqual(heads({...base,hindsight:"x"}),["# Should I take the new role?","## Yin: response to the question","## Yang: response to Yin","## Yin-Yang dialogue","## Aspects to the sky","## Transits","## Fixed stars","## Natal contacts","## Journal","## Hindsight"]);
  assert.deepEqual(heads({...base,sun:null,natal:[]}),["# Should I take the new role?","## Yin: response to the question","## Aspects to the sky","## Transits","## Fixed stars","## Journal"]);
});
test("file names are readable and safe everywhere",()=>{
  const name=question=>W.noteName({...base,question});
  assert.equal(name("Should I take the new role?"),"2026-12-23 2327 - Should I take the new role.md");
  assert.equal(name(""),"2026-12-23 2327 - Yin Sagittarius 15.md");assert.equal(name("???"),"2026-12-23 2327 - Yin Sagittarius 15.md");
  assert.equal(name('a/b\\c:d*e"f<g>h|i#j^k[l]m...  '),"2026-12-23 2327 - a b c d e f g h i j k l m.md");
  assert.equal(name("What would it take for me to finally feel at home in the place where I live now"),"2026-12-23 2327 - What would it take for me to finally feel at home in the.md");
  assert.equal(W.noteName({...base,castAt:"2026-12-23"}),"2026-12-23 - Should I take the new role.md");
  for(const q of ["🧙‍♀️".repeat(90),"問".repeat(200),"x".repeat(300),"é".normalize("NFD").repeat(99)]){
    const n=name(q);assert.ok(Buffer.byteLength(n)<=240&&n.isWellFormed()&&!n.includes("\u200d.md"),n);
    assert.doesNotMatch(n,/[*"\\/<>:|?#^\[\]]|[. ]\.md$/);
  }
});
test("folders and local time",()=>{
  assert.deepEqual(["name","number","both","none"].map(s=>W.noteFolders("2026-03-01T00:00:00Z",s)),[["2026","March"],["2026","03"],["2026","03 - March"],[]]);
  const d=new Date("2026-12-24T07:27:00Z");assert.equal(+new Date(W.localTime(d)),+d);
});
test("unfamiliar notes are refused, not guessed at",()=>{
  for(const t of ["","hello","---\n---\n","---\ntype: recipe\n---\n","---\n- a\n---\nx","---\na: [\n---\n","---\ntype: divination-cast\nschema_version: 9\n---\n"])assert.throws(()=>W.readNote(t));
  const crlf=W.readNote(W.writeNote(base).replace(/\n/g,"\r\n"));assert.equal(crlf.sun,134.25);assert.equal(crlf.journal,"One.\r\n\r\nTwo.");
});
test("a given offset is used as it is",()=>{
  const d=new Date("2026-12-23T23:24:05.585Z");
  assert.deepEqual([-420,0,330,-210].map(z=>W.localTime(d,z)),["2026-12-23T16:24:05-07:00","2026-12-23T23:24:05+00:00","2026-12-24T04:54:05+05:30","2026-12-23T19:54:05-03:30"]);
});
test("on Linux the link to Obsidian holds the whole note, unless it is too long",()=>{
  const link="obsidian://new?vault=v&file=2026%2Fa%20b.md", text=W.writeNote({...base,journal:"50% & more? #tag + 100% = 我\n\n\"quoted\" 😀"});
  const url=W.linkWithText(link,text,true);
  assert.ok(url.startsWith(link+"&content="));assert.equal(new URLSearchParams(url.split("?")[1]).get("content"),text);
  assert.equal(W.linkWithText(link,"a".repeat(40000),true),link+"&clipboard");
  assert.equal(W.linkWithText(link,text,false),link+"&clipboard");
});
