// Loads the app's own calculations and note format outside the browser, for the tests and tidy-notes.mjs.
import {readFileSync} from "node:fs";
const src=["yaml.min.js","asteroids.js","core.js","deck.js","note.js","patterns.js"].map(f=>readFileSync(new URL(`../src/${f}`,import.meta.url),"utf8")).join("\n");
export default new Function("exports","module","define",src+`
;return {jsyaml:globalThis.jsyaml,signs,majors,bodies,planets,minor,goddesses,points,contacts,aspectLines,patternEdges,GLYPHS,patternsAt,patternLines,season,seasonsMeet,seasonsIn,starsNear,STARS,seat,hex,movers,reading,sky,aspect,gap,fmt,parse,place,localTime,newId,shortQuestion,noteName,noteFolders,writeNote,splitNote,readNote,readOldNote,yaml,MONTHS,shared,differing,compared,wondering,gather,chosen,tally,standsOut,where,broughtMatch,waiting,excerpt,addHindsight,lineChance,rarity,DECK,placeCard,placeHexagram,explore,along,inside,span,turned,HEX_FROM,writeExpansion,readExpansion,derived,midpoints,steady,middle}`)();
