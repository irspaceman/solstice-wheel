// The saved note: its name, its folder, its properties and its text, and how to read one back.
// Needs core.js, deck.js and yaml.min.js. The format is described in README.md.
const MONTHS="January,February,March,April,May,June,July,August,September,October,November,December".split(",");
const two=n=>String(n).padStart(2,"0");
// 2026-12-23T23:27:00-08:00, in the time zone of whoever is casting
// east: minutes ahead of UTC, for callers who know better than this device's JavaScript
function localTime(d,east=-d.getTimezoneOffset()){
  const a=Math.abs(east);
  return `${new Date(+d+east*6e4).toISOString().slice(0,19)}${east<0?"-":"+"}${two(Math.floor(a/60))}:${two(a%60)}`;
}
const newId=()=>[...crypto.getRandomValues(new Uint8Array(12))].map(b=>b.toString(16).padStart(2,"0")).join("");
const place=d=>`${signs[Math.floor(d/30)]} ${Math.floor(d%30)+1}`;

/* ---------- where it goes ---------- */

// An obsidian:// link either holds the text or tells Obsidian to read the clipboard.
// On Linux it must hold the text: under Wayland an app cannot read the clipboard until its window has focus,
// so Obsidian, above all when the link is what starts it, makes an empty note and reports nothing.
// Elsewhere the clipboard works, and Windows cuts long links short.
const LINK_ROOM=24000;                                        // a running app is handed at most 32 KB on Linux
function linkWithText(link,text,linux){
  const whole=`${link}&content=${encodeURIComponent(text)}`;
  return linux&&whole.length<=LINK_ROOM?whole:`${link}&clipboard`;
}

// the question, made safe for Windows, macOS, Linux and Obsidian links, and cut at a word near 60 characters
function shortQuestion(q){
  const clean=q.normalize("NFC").replace(/[*"\\/<>:|?#^\[\]\p{Cc}\p{Cs}]/gu," ").replace(/\s+/g," ").trim();
  const marks=typeof Intl==="object"&&Intl.Segmenter?[...new Intl.Segmenter().segment(clean)].map(s=>s.segment):[...clean];
  let out="",n=0;
  const size=s=>new TextEncoder().encode(s).length;            // disks count bytes: 60 emoji would be too long
  for(const m of marks){if(n===60||size(out+m)>180)break;out+=m;n++}
  if(out!==clean&&clean[out.length]!==" "&&out.lastIndexOf(" ")>20)out=out.slice(0,out.lastIndexOf(" "));
  return out.replace(/[. ]+$/,"");
}
// title: used when there is no question, instead of the degree of the first cast
function noteName({castAt,question,sun,moon,first,title}){
  const time=castAt.length>10?` ${castAt.slice(11,13)}${castAt.slice(14,16)}`:"";
  return `${castAt.slice(0,10)}${time} - ${shortQuestion(question)||shortQuestion(title||"")||firstCast({sun,moon,first})}.md`;
}
// Yin is cast first, in response to the question, and Yang responds to Yin. Until December 2026 it was the other way round, and those notes keep their order.
const firstCast=({sun,moon,first})=>first==="yang"||moon==null?`Yang ${place(sun)}`:`Yin ${place(moon)}`;
function noteFolders(castAt,style="name"){
  const [y,m]=castAt.split("-"), name=MONTHS[m-1];
  return style==="none"?[]:[y,{name,number:m,both:`${m} - ${name}`}[style]||name];
}

/* ---------- writing ---------- */

const NOTE_TAGS=["divination","solstice-wheel"], LINE_RULE="sky-nodes";
// whose aspects moved the lines, by the rule a note names
const RULES={sky:planets,"sky-asteroids":bodies.filter(b=>b!=="Lilith"&&!nodes.includes(b)),"sky-lilith":bodies.filter(b=>!nodes.includes(b)),[LINE_RULE]:bodies};
const yaml=props=>`---\n${jsyaml.dump(props,{lineWidth:-1})}---\n`;
function half(who,d,r){
  return {[who+"_longitude"]:d,[who+"_sign"]:r&&signs[r.s],[who+"_major"]:r&&r.major,[who+"_minor"]:r&&r.card,[who+"_hexagram"]:r&&r.now.n,
    [who+"_changing_lines"]:r?r.lines:[],[who+"_resulting_hexagram"]:r&&r.next?r.next.n:null};
}
// The Yang and Yin casts were once called Sun and Moon. The properties keep those names, so that old and new notes are found together.
// c: {id, castAt, question, sun (Yang) and moon (Yin), the second of them null until it is cast, first ("yin" unless it says "yang"), sky, hemisphere, natal, transits, stars, both, midpoint (true if asked for), journal, hindsight}
function writeNote(c){
  const S=c.sun==null?null:reading(c.sun,c.sky), M=c.moon==null?null:reading(c.moon,c.sky), order=[["Yin",M],["Yang",S]];if(c.first==="yang")order.reverse();
  const cast=order.filter(x=>x[1]), [A,B]=cast.map(x=>x[1]), meet=B&&aspect(c.sun,c.moon), mid=B&&c.midpoint?middle(S,M):null;
  const props={type:"divination-cast",schema_version:1,id:c.id,cast_at:c.castAt,question:c.question,hemisphere:c.hemisphere||"north",...(c.first==="yang"?{}:{cast_order:"yin, yang"}),...half("sun",S&&c.sun,S),...half("moon",M&&c.moon,M),
    sun_moon_aspect:meet?meet.name:null,...(mid?{midpoint_longitude:mid.length>1?mid.map(r=>r.d):mid[0].d,midpoint_changing_lines:mid[0].lines,midpoint_resulting_hexagram:mid[0].next?mid[0].next.n:null}:{}),line_rule:LINE_RULE,tags:NOTE_TAGS};
  const figure=h=>`${String.fromCodePoint(0x4DBF+h.n)} ${h.n}, ${names[h.n-1]} ${zh[h.n-1][0]}\n  - ${zh[h.n-1][1]}`;
  const part=(d,r)=>`**${signs[r.s]} ${Math.floor(r.inSign)+1}°** (wheel degree ${Math.floor(d)+1})\n\n- Tarot: ${r.card} (decan of ${r.ruler}), ${r.major}\n- Planets of the cards: ${cardPlanets(r)}\n${phraseLine(r.d)}- Yijing: ${figure(r.now)}\n- Moving lines:${r.lines.length?changes(r).map(t=>"\n  - "+t).join(""):" none. "+still}\n${r.next?`- Becoming: ${figure(r.next)}\n`:""}- Shadow: ${figure(r.shadow)}\n- Season: ${seasonLines(season(d,c.hemisphere)).join("\n  - ")}`;
  const list=a=>a.map(t=>"- "+t).join("\n");
  const parts=[`# ${c.question||firstCast(c)}`,...cast.map(([who,r],i)=>`## ${who}: ${i?`response to ${cast[0][0]}`:"response to the question"}\n\n${part(r.d,r)}`)];
  if(B){
    const pair=(a,b)=>`${a.n}, ${names[a.n-1]} and ${b.n}, ${names[b.n-1]}. ${compared(a,b)}`;
    parts.push(`## Yin-Yang dialogue\n\n**${meet.title}**\n\n${meet.text}\n\n`+list([...(meet.off===null?[]:[`Distance from exact: ${meet.off.toFixed(1)}°`]),`Signs: ${shared(A.s,B.s).text}`,`Seasons: ${seasonsMeet(season(A.d,c.hemisphere),season(B.d,c.hemisphere))}`,`Hexagrams: ${pair(A.now,B.now)}`,
      ...(A.next||B.next?[`Resulting hexagrams: ${pair(A.next||A.now,B.next||B.now)}`]:[]),...c.both||[]])+`\n\n*${wondering(A.now,B.now)}*`);
    if(mid)parts.push(`### Midpoint\n\n${MIDDLE}${mid.length>1?" The casts are exactly opposite, so there are two midpoints.":""}`,
      ...mid.map(r=>`**${signs[r.s]} ${Math.floor(r.inSign)+1}°** (wheel degree ${Math.floor(r.d)+1})\n\n- Tarot: ${r.card} (decan of ${r.ruler}), ${r.major}\n- Planets of the cards: ${cardPlanets(r)}\n${phraseLine(r.d)}- Yijing: ${figure(r.now)}\n- Moving lines:${r.lines.length?r.why.map(t=>"\n  - "+t).join(""):" none. "+r.why[0]}${r.next?`\n- Becoming: ${figure(r.next)}`:""}\n- Season: ${season(r.d,c.hemisphere).title}`));
  }
  const met=(who,d)=>`**${who} cast**\n\n${list([...patternLines(d,c.sky),...aspectLines(d,c.sky)])||noAspects}`;
  parts.push(`## Aspects to the sky\n\n${cast.map(([who,r])=>met(who,r.d)).join("\n\n")}`);
  parts.push(`## Transits\n\n${c.transits?.length?list(c.transits)+"\n\n":""}${seasonNow(c.sky,c.hemisphere)}\n\nPlanets at the time of the cast:\n\n${list(bodies.map(b=>`${b}: ${c.sky[b].toFixed(4)}° (${fmt(c.sky[b])}), line ${seat(c.sky[b]).line}`))}`);
  if(c.stars?.length)parts.push(`## Fixed stars\n\n${list(c.stars)}`);
  if(c.natal?.length)parts.push(`## Natal contacts\n\n${list(c.natal)}`);
  parts.push(`## Journal\n\n${c.journal||""}`);
  // the last Hindsight heading is the real one, even if someone writes the same words in their journal
  if(c.hindsight||/^## Hindsight$/m.test(c.journal||""))parts.push(`## Hindsight\n\n${c.hindsight||""}`);
  return yaml(props)+"\n"+parts.join("\n\n")+"\n";
}

// the season outside, which is wherever the Sun in the sky is
function seasonNow(now,h){const x=season(now.Sun,h);return `Season at the time: ${x.title.toLowerCase()}, ${x.term}.`}

// A reading brought from elsewhere, explored on the wheel.
// b: {natalLines (aspects within the birth chart, when a placement is read), hemisphere, id, castAt (when it was given), question, kind, original, words, lines, place, chosen, sky, natal, chart, orb, hexagram, journal, hindsight}
function writeExpansion(b){
  const x=explore(b.place,b.sky,b), h=b.hexagram?derived(HEX_FROM[b.hexagram]).now:null, next=h&&b.lines.length?turned(h,b.lines):null;
  const props={type:"divination-expansion",schema_version:1,id:b.id,read_at:b.castAt,question:b.question,original_reading:b.original,original_kind:b.kind,hemisphere:b.hemisphere||"north",
    ...(h?{original_hexagram:h.n,original_changing_lines:b.lines,original_resulting_hexagram:next?next.n:null}:{}),
    wheel_spans:x.spans.map(s=>`${s.from} to ${mod(s.from+s.len)}`),wheel_degree:x.point??null,chosen_longitude:b.chosen??null,tags:NOTE_TAGS};
  const figure=h=>`${String.fromCodePoint(0x4DBF+h.n)} ${h.n}, ${names[h.n-1]} ${zh[h.n-1][0]}`, list=a=>a.map(t=>"- "+t).join("\n"), parts=[`# ${b.question||b.original}`];
  // quoted, so nothing written here can be mistaken for one of the note's own headings
  parts.push(`## Original reading\n\n**${b.original}**${b.kind==="tarot"?`\n\n- Planet of the card: ${planetOfCard(b.original)}.`:""}${h?`\n\n- Yijing: ${figure(h)}\n- Changing lines, as given: ${b.lines.join(", ")||"none"}${next?`\n- Becoming: ${figure(next)}`:""}`:""}${b.words?"\n\n"+b.words.split("\n").map(l=>("> "+l).trimEnd()).join("\n"):""}`);
  if(x.point!=null){
    const r=derived(x.point);
    parts.push(`## On the wheel\n\n${b.place.why?b.place.why+"\n\n":""}**${signs[r.s]} ${Math.floor(r.inSign)+1}°** (wheel degree ${Math.floor(r.d)+1})\n\n- Tarot: ${r.card} (decan of ${r.ruler}), ${r.major}\n- Planets of the cards: ${cardPlanets(r)}\n${phraseLine(r.d)}- Yijing: ${figure(r.now)}\n- Season: ${seasonLines(season(x.point,b.hemisphere)).join("\n  - ")}`);
    const turn=(by,now)=>{const t=reading(x.point,now);return `- By ${by}: ${t.next?`${changes(t).join("; ")}. Becoming ${figure(t.next)}`:"no line moves"}`};
    parts.push(`### What it becomes\n\n${[...b.natal?[turn("your birth chart",Object.fromEntries(b.chart))]:[],turn("the sky at the time",b.sky)].join("\n")}`);
  }else if(x.spans.length)parts.push(`## On the wheel\n\n${b.place.why}\n\n${list(x.spans.map(spanWords))}\n\nThis is ${shareWords(x.share)}, not one exact degree.\n\n`
    +list([`Sign cards: ${x.majors.map(withPlanet).join(", ")}`,`Decan cards: ${x.cards.map(withPlanet).join(", ")}`,`Seasons: ${seasonsIn(x.spans,b.hemisphere).join(", ")}`,`Hexagrams: ${x.hexagrams.map(k=>`${k.n}, ${names[k.n-1]}${k.whole?"":" (partly)"}`).join("; ")}`]));
  else parts.push("## On the wheel\n\nUnplaced. This card has no place on the wheel, so nothing is claimed for it.");
  if(x.point!=null||x.spans.length){
    const at=[];
    if(x.touched.length)at.push("Lines touched by the sky. These are not part of the original reading:\n\n"+list(touchWords(x.touched)));
    if(x.planets.length)at.push("Planets here at the time of the reading:\n\n"+list(x.planets.map(planetWords)));
    if(x.aspects.length)at.push("Aspects that are exact here:\n\n"+list(x.aspects.map(aspectWords)));
    if(at.length)parts.push("## Transits\n\n"+at.join("\n\n"));
    const born=[...x.natal,...b.natalLines||[]];if(born.length)parts.push("## Natal contacts\n\n"+list(born));
  }
  if(b.chosen!=null){
    const r=reading(b.chosen,b.sky);
    parts.push(`## Chosen degree\n\nPicked from inside the span to explore. It was neither cast nor given.\n\n**${signs[r.s]} ${Math.floor(r.inSign)+1}°** (wheel degree ${Math.floor(r.d)+1})\n\n- Tarot: ${r.card} (decan of ${r.ruler}), ${r.major}\n- Planets of the cards: ${cardPlanets(r)}\n${phraseLine(r.d)}- Yijing: ${figure(r.now)}\n- Moving lines:${r.lines.length?changes(r).map(t=>"\n  - "+t).join(""):" none. "+still}${r.next?`\n- Becoming: ${figure(r.next)}`:""}\n- Season: ${seasonLines(season(b.chosen,b.hemisphere)).join("\n  - ")}`);
  }
  parts.push(`## Journal\n\n${b.journal||""}`);
  if(b.hindsight||/^## Hindsight$/m.test(b.journal||""))parts.push(`## Hindsight\n\n${b.hindsight||""}`);
  return yaml(props)+"\n"+parts.join("\n\n")+"\n";
}

// The transits of a birth chart at one moment, with a journal entry. c: {id, castAt, at, list, shapes, chart, houses, journal}
function writeTransits(c){
  const list=a=>a.map(t=>"- "+t).join("\n"), now=sky(new Date(c.at)), roomOf=x=>c.houses&&x.body?houseOf(now[x.body],c.houses.cusps):0;
  // under the house each planet is passing through, 1 to 12, as on the page
  const housed=(all,say)=>[...new Set(all.map(roomOf))].sort((a,b)=>a-b).map(n=>`${n?`### ${nth(n)} house\n\n`:""}${list(all.filter(x=>roomOf(x)===n).map(say))}`).join("\n\n");
  const props={type:"divination-transits",schema_version:1,id:c.id,read_at:c.castAt,short_term:c.list.filter(x=>!isLong(x)).length,long_term:c.list.filter(isLong).length,tags:NOTE_TAGS};
  const part=(title,long)=>{
    const of=a=>a.filter(x=>isLong(x)===long), say=x=>`${x.aspect?`**${x.body} ${x.aspect} natal ${x.natal}** (${fmt(now[x.body])} to ${fmt(c.chart[x.natal])}).`:`**${x.name}** ${x.text}`} ${transitWhen(x,c.at)}`, above=of(c.shapes.sky);
    return `## ${title}\n\n${housed(of([...c.list,...c.shapes.chart]),say)||"No transits."}${above.length?`\n\n### In the sky itself\n\n${list(above.map(say))}`:""}`};
  return `${yaml(props)}\n${["# Transit summary",part("Short-term transits",false),part("Long-term transits",true),`## Journal\n\n${c.journal||""}`].join("\n\n")}\n`;
}

/* ---------- reading back ---------- */

function splitNote(text){
  const m=text.match(/^\uFEFF?---\r?\n([\s\S]*?\r?\n)?---[ \t]*(?:\r?\n|$)/);
  if(!m)return {props:null,body:text};
  const props=jsyaml.load(m[1]||"")??{};
  if(typeof props!=="object"||Array.isArray(props))throw new Error("its properties are not a list of names and values");
  return {props,body:text.slice(m[0].length)};
}
// text under a heading, without the blank line after it or the line break that ends it
function under(body,heading,last){
  const all=[...body.matchAll(new RegExp(`^## ${heading}[ \\t]*\\r?$`,"gm"))], m=last?all.at(-1):all[0];
  return m?{at:m.index,text:body.slice(m.index+m[0].length).replace(/^\n(?:\r?\n)?/,"").replace(/\r?\n$/,"")}:null;
}
// what the person wrote: in the journal, and later in hindsight
function ownWords(body){
  const late=under(body,"Hindsight",true), early=under(late?body.slice(0,late.at).replace(/\r?\n\r?\n$/,"\n"):body,"(?:Journal|Reflections)");
  return {journal:early?early.text:"",hindsight:late?late.text.split(/(?:\r?\n)*^## /m)[0]:""};
}
function readExpansion(text){
  const {props,body}=splitNote(text);
  if(props?.type!=="divination-expansion")throw new Error("it is not a reading explored on this wheel");
  if(props.schema_version!==1)throw new Error(`it uses note format ${props.schema_version}, which this version does not know`);
  return {props,id:props.id,castAt:props.read_at,question:props.question??"",original:props.original_reading,kind:props.original_kind,lines:props.original_changing_lines??[],chosen:props.chosen_longitude??null,...ownWords(body)};
}
function readNote(text){
  const {props,body}=splitNote(text);
  if(props?.type!=="divination-cast")throw new Error("it is not a cast from this wheel");
  if(props.schema_version!==1)throw new Error(`it uses note format ${props.schema_version}, which this version does not know`);
  const lines=h=>{const a=under(body,h);return a?a.text.split(/\r?\n## /)[0].split(/\r?\n/).filter(l=>l.startsWith("- ")).map(l=>l.slice(2)):[]};
  const sky={}, transits=[];
  for(const l of lines("Transits")){const m=l.match(/^(\w+(?: Node)?): ([\d.]+)°/);if(m&&bodies.includes(m[1]))sky[m[1]]=+m[2];else transits.push(l)}
  return {props,id:props.id,castAt:props.cast_at,question:props.question??"",sun:props.sun_longitude??null,moon:props.moon_longitude??null,first:/^yin/.test(props.cast_order)?"yin":"yang",
    sky:Object.keys(sky).length?sky:null,transits,stars:lines("Fixed stars"),natal:lines("Natal contacts"),both:lines("(?:Yin-Yang|Sun-Moon) dialogue").filter(l=>l.startsWith("Both ")),midpoint:props.midpoint_longitude!=null,...ownWords(body)};
}

/* ---------- notes saved before the format had a version ---------- */

// Works out today's properties for an older note, from what it says. Throws, with a reason, when it cannot be sure.
// day: a date to fall back on, taken from the note's title or folder, when the note has no time of its own.
// local: writes a Date in local time.
function readOldNote(text,day,local=localTime){
  const {props,body}=splitNote(text);
  if(!/^# Solstice Wheel cast\s*$/m.test(body))throw new Error("it has no “Solstice Wheel cast” heading");
  const date=props?.date==null?null:new Date(props.date);
  if(date&&isNaN(date))throw new Error("its date cannot be read");
  const castAt=date?(String(props.date).length>10?local(date):String(props.date)):day;
  if(!castAt)throw new Error("it has no date");
  const question=(body.match(/^\*\*Question:\*\* (.*?)\r?$/m)||[])[1];
  if(question===undefined)throw new Error("it has no question line");
  const rule=/^- Moving line: \d/m.test(body)?"degree":"sky";       // the first version always moved the one line the degree fell on
  const side=who=>{
    const t=(body.match(new RegExp(`^## ${who}: [\\s\\S]*?(?=^## |(?![\\s\\S]))`,"m"))||[])[0];
    if(!t)return null;
    const get=(re,what)=>{const m=t.match(re);if(!m)throw new Error(`its ${who} ${what} cannot be read`);return m};
    const deg=+get(/wheel degree (\d+)\)/,"degree")[1], [,minor,major]=get(/^- Tarot: (.+?) \(decan of \w+\), (.+?)\r?$/m,"cards");
    const hexagram=+get(/^- Yijing: \S+ (\d+),/m,"hexagram")[1], next=t.match(/^- Becoming: \S+ (\d+),/m);
    const lines=rule==="degree"?[+get(/^- Moving line: ([1-6])\r?$/m,"moving line")[1]]
      :(get(/^- Moving lines:/m,"moving lines"),[...t.matchAll(/^ +- Line ([1-6]) moves:/gm)].map(m=>+m[1]));
    if((lines.length>0)!==!!next)throw new Error(`its ${who} moving lines and Becoming disagree`);
    // The note gives a whole degree. Take the middle of the part of it that agrees with the hexagram it names.
    const fits=Array.from({length:99},(_,i)=>+(deg-1+(i+1)/100).toFixed(2)).filter(d=>{const {v,line}=seat(d);return hex(v).n===hexagram&&(rule!=="degree"||line===lines[0])}), at=fits[fits.length>>1];
    if(at===undefined||deg<1||deg>360)throw new Error(`its ${who} degree and hexagram disagree`);
    const s=Math.floor(at/30), dec=[2,5,8][s%3]+Math.floor(at%30/10);
    if(majors[s]!==major||`${dec} of ${suits[s%4]}`!==minor)throw new Error(`its ${who} degree and cards disagree`);
    return {at,major,minor,hexagram,lines,next:next?+next[1]:null};
  };
  const S=side("Sun"), M=side("Moon");
  if(!S)throw new Error("it has no Sun cast");
  const put=(who,h)=>({[who+"_longitude"]:h&&h.at,[who+"_sign"]:h&&signs[Math.floor(h.at/30)],[who+"_major"]:h&&h.major,[who+"_minor"]:h&&h.minor,[who+"_hexagram"]:h&&h.hexagram,[who+"_changing_lines"]:h?h.lines:[],[who+"_resulting_hexagram"]:h&&h.next});
  // the aspect as written at the time, since whole degrees could tip it either way
  const met=(body.match(/^## How they meet[^\n]*\r?\n\r?\n(\w+)/m)||[])[1], aspectName={Conjunction:"conjunction",Sextile:"sextile",Square:"square",Trine:"trine",Opposition:"opposition",No:"none"}[met];
  if(M&&!aspectName)throw new Error("its Sun-Moon aspect cannot be read");
  const {date:_d,sun:_s,moon:_m,tags,...kept}=props||{};
  return {body,props:{type:"divination-cast",schema_version:1,id:null,cast_at:castAt,question:question==="(none)"?"":question,...put("sun",S),...put("moon",M),
    sun_moon_aspect:M?aspectName:null,line_rule:rule,degree_precision:1,...kept,tags:[...new Set([...(Array.isArray(tags)?tags:tags?String(tags).split(/[ ,]+/):[]),...NOTE_TAGS])]}};
}

/* ---------- the setup note ---------- */

// A copy of what was entered under Setup, to carry to another browser or keep safe. Never the birth date and time.
// s: {day, places: {Sun: "10 Aquarius 00"}, orb, patternOrb (null for the usual), hemisphere, vault, folder, months, phrases: {0: "…"}}
function writeSetup(s){
  const props={type:"solstice-wheel-setup",schema_version:1,saved_on:s.day,hemisphere:s.hemisphere,planet_rulers:s.rulers??"traditional",conjunction_orb:s.orb,pattern_orb:s.patternOrb,lot_transit_orb:s.lotOrb??null,house_system:s.houses??"placidus",descendant_and_ic:!!s.opposites,...(s.latitude==null?{}:{birth_latitude:s.latitude}),obsidian_vault:s.vault,obsidian_folder:s.folder,date_folders:s.months,tags:["solstice-wheel"]};
  const places=points.filter(n=>s.places[n]&&parse(s.places[n])!=null).map(n=>`- ${n}: ${s.places[n]}`), said=Object.keys(s.phrases).map(Number).sort((a,b)=>a-b).map(d=>`- ${signs[Math.floor(d/30)]} ${d%30+1}: ${s.phrases[d]}`);
  return `${yaml(props)}\n# Solstice Wheel setup\n\nTo use this, open Setup on the wheel and choose “Load my setup”. You can edit it here first.\n${places.length?`\n## Birth chart\n\n${places.join("\n")}\n`:""}${said.length?`\n## Degree symbols\n\n${said.join("\n")}\n`:""}`;
}
// Gives only what the note holds, so that loading it leaves everything else alone. unread: placements that could not be understood
function readSetup(text){
  const {props,body}=splitNote(text), out={unread:[]};
  if(props?.type!=="solstice-wheel-setup")throw new Error("it is not a setup note from this wheel");
  if(props.schema_version!==1)throw new Error(`it uses setup format ${props.schema_version}, which this version does not know`);
  const part=h=>{const a=body.split(new RegExp(`^## ${h}[ \\t]*\\r?$`,"m"))[1];return a===undefined?null:a.split(/^## /m)[0]};
  const chart=part("Birth chart"), said=part("Degree symbols");
  if(chart!==null){
    const places={};
    for(const l of chart.split(/\r?\n/)){
      const m=l.match(/^\s*[-*+]\s+([^:]+?)\s*:\s*(.*?)\s*$/);if(!m)continue;
      const n=points.find(x=>x.toLowerCase()===m[1].toLowerCase());
      if(n&&parse(m[2])!=null)places[n]=m[2];else out.unread.push(m[1]);
    }
    if(Object.keys(places).length)out.places=places;
  }
  if(said!==null){const p=readPhrases(said);if(Object.keys(p).length)out.phrases=p}
  const number=(k,lo,hi)=>typeof props[k]==="number"&&props[k]>=lo&&props[k]<=hi?props[k]:undefined, words=k=>props[k]==null?undefined:String(props[k]).slice(0,300);
  out.orb=number("conjunction_orb",0,15);out.patternOrb=props.pattern_orb===null?null:number("pattern_orb",.1,10);out.lotOrb=props.lot_transit_orb===null?null:number("lot_transit_orb",.1,10);
  if(Object.hasOwn(HOUSES,props.house_system??""))out.houses=props.house_system;if(typeof props.descendant_and_ic==="boolean")out.opposites=props.descendant_and_ic;out.latitude=number("birth_latitude",-90,90);
  if(["north","south"].includes(props.hemisphere))out.hemisphere=props.hemisphere;
  if(["traditional","modern"].includes(props.planet_rulers))out.rulers=props.planet_rulers;
  if(["name","number","both","none"].includes(props.date_folders))out.months=props.date_folders;
  out.vault=words("obsidian_vault");out.folder=words("obsidian_folder");
  return out;
}
