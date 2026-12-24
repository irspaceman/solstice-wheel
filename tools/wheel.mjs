// Loads the app's own calculations and note format outside the browser, for the tests and tidy-notes.mjs.
import {readFileSync} from "node:fs";
const src=["yaml.min.js","core.js","note.js"].map(f=>readFileSync(new URL(`../src/${f}`,import.meta.url),"utf8")).join("\n");
export default new Function("exports","module","define",src+`
;return {jsyaml:globalThis.jsyaml,signs,majors,bodies,seat,hex,movers,reading,sky,aspect,gap,fmt,parse,place,localTime,newId,shortQuestion,noteName,noteFolders,writeNote,splitNote,readNote,readOldNote,yaml,MONTHS,shared,differing,compared,wondering,derived,midpoints,steady,middle}`)();
