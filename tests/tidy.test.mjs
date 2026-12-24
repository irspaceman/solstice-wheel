import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import W from "../tools/wheel.mjs";
const tool=fileURLToPath(new URL("../tools/tidy-notes.mjs",import.meta.url));
// an invented cast, written the way the first two versions wrote them
const old=({date="date: 2026-12-24T01:10:00.000Z\n",q="(none)",line="- Moving line: 1",journal="My words.  \n\n\ttabbed\n"}={})=>`---\n${date}tags: [divination, solstice-wheel, mine]\nsun: "Aries 1° (wheel degree 1)"\nmood: calm\n---\n\n# Solstice Wheel cast\n\n**Question:** ${q}\n\n## Sun: Aries 1° (wheel degree 1)\n\n- Tarot: 2 of Wands (decan of Mars), The Emperor\n- Yijing: ䷒ 19, Approach 臨\n  - 元亨利貞。至于八月有凶。\n${line}\n- Becoming: ䷆ 7, The Army 師\n  - 貞，丈人吉，无咎。\n- Shadow: ䷠ 33, Retreat 遯\n  - 亨，小利貞。\n\n## Considerations\n\n- None.\n\n## Reflections\n\n${journal}`;
const run=(dir,...a)=>{const r=spawnSync(process.execPath,[tool,dir,...a],{encoding:"utf8",env:{...process.env,TZ:"America/Denver"}});assert.equal(r.status,0,r.stderr);return r.stdout};
const tree=dir=>Object.fromEntries(fs.readdirSync(dir,{recursive:true}).filter(f=>fs.statSync(path.join(dir,f)).isFile()).sort().map(f=>[f,fs.readFileSync(path.join(dir,f),"utf8")]));

test("old notes are previewed, backed up, updated once, and links follow them",t=>{
  const top=fs.mkdtempSync(path.join(os.tmpdir(),"wheel-")),v=path.join(top,"vault");t.after(()=>fs.rmSync(top,{recursive:true}));
  // which line the first version would have named for the middle of Aries 1°
  const line=W.seat(.5).line, v1=o=>old({line:`- Moving line: ${line}`,...o});
  const put=(f,s)=>{fs.mkdirSync(path.dirname(path.join(v,f)),{recursive:true});fs.writeFileSync(path.join(v,f),s)};
  put("2026/December/23rd - 1.md",v1({q:"Is it: “time”?"}));
  put("2026/December/23rd - 2.md",old({line:"- Moving lines:\n  - Line 1 moves: Uranus, sextile (2.6° off)\n  - Line 4 moves: Mars, square (1.0° off)"}));
  put("2027/January/misfiled.md",v1());                                                    // cast in December, same minute as the one above
  put("2026/12 - December/5th.md",v1({date:""}));                                          // no time of its own
  put("2026/December/broken.md",v1().replace("19, Approach","20, Contemplation"));
  put("2026/December/nodate.md",v1({date:""}));
  put("recipe.md","# Soup\n[[23rd - 1]]");put("bad.md","---\na: [\n---\nhi");fs.writeFileSync(path.join(v,"bytes.md"),Buffer.from([255,254,0]));
  put("a/twin.md",v1({date:"date: 2025-01-01T12:00:00Z\n"}));put("b/twin.md","other");
  put("links.md","[[23rd - 1]] ![[23rd - 1#Reflections|x]] [[2026/December/23rd - 2]] [m](2026/December/23rd%20-%202.md) [[twin]] [[23rd - 10]] | [[23rd - 1\\|t]] |");
  put("map.canvas",'{"nodes":[{"file":"2026/December/23rd - 1.md"}]}');put(".obsidian/app.json","{}");
  const before=tree(v);
  const preview=run(v);
  assert.deepEqual(tree(v),before);assert.deepEqual(fs.readdirSync(top),["vault"]);
  assert.match(preview,/5 notes to update/);assert.match(preview,/broken\.md: its Sun degree and/);assert.match(preview,/nodate\.md: it has no date/);assert.match(preview,/links\.md: \[\[twin\]\]/);
  run(v,"--apply");
  const after=tree(v),saved=fs.readdirSync(top).find(f=>f.startsWith("vault backup"));
  assert.deepEqual(tree(path.join(top,saved)),before);
  const one="2026/December/2026-12-23 1810 - Is it “time”.md",two="2026/December/2026-12-23 1810 - Yang Aries 1.md",three="2026/December/2026-12-23 1810 - Yang Aries 1 (2).md",four="2026/12 - December/2026-12-05 - Yang Aries 1.md";
  for(const f of [one,two,three,four])assert.ok(after[f],f+"\n"+Object.keys(after).join("\n"));
  const body=s=>s.slice(s.indexOf("---\n",4)+4);
  assert.equal(body(after[one]),body(before["2026/December/23rd - 1.md"]));assert.equal(body(after[two]),body(before["2026/December/23rd - 2.md"]));
  const a=W.readNote(after[one]),b=W.readNote(after[two]);
  assert.deepEqual([a.castAt,a.question,a.props.sun_changing_lines,a.props.line_rule,a.props.sun_resulting_hexagram,a.props.aliases,a.props.mood,a.props.tags],["2026-12-23T18:10:00-07:00","Is it: “time”?",[line],"degree",7,["23rd - 1"],"calm",["divination","solstice-wheel","mine"]]);
  assert.deepEqual([b.props.sun_changing_lines,b.props.line_rule,b.journal],[[1,4],"sky","My words.  \n\n\ttabbed"]);
  assert.equal(W.readNote(after[four]).castAt,"2026-12-05");
  for(const f of ["2026/December/broken.md","2026/December/nodate.md","bad.md","bytes.md","b/twin.md",".obsidian/app.json"])assert.equal(after[f],before[f]);
  const N=path.basename(one,".md");
  assert.equal(after["links.md"],`[[${N}]] ![[${N}#Reflections|x]] [[${two.slice(0,-3)}]] [m](${encodeURI(two)}) [[twin]] [[23rd - 10]] | [[${N}\\|t]] |`);
  assert.equal(after["recipe.md"],`# Soup\n[[${N}]]`);assert.equal(JSON.parse(after["map.canvas"]).nodes[0].file,one);
  assert.match(run(v,"--apply"),/0 notes to update, 5 already/);assert.deepEqual(tree(v),after);
  assert.equal(fs.readdirSync(top).length,2);
});
