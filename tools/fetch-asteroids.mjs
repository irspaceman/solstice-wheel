// Writes src/asteroids.js: the orbits of Chiron, Ceres, Pallas, Juno and Vesta from JPL Horizons.
// The planets pull these small bodies about, so one fixed orbit drifts by degrees over a lifetime. A fresh one every 400 days does not.
// Only needed to rebuild that file: node tools/fetch-asteroids.mjs
import {writeFileSync} from "node:fs";
const BODIES={Chiron:2060,Ceres:1,Pallas:2,Juno:3,Vesta:4}, STEP=400, out={};
let start;
for(const [name,number] of Object.entries(BODIES)){
  const ask={format:"text",COMMAND:`'${number};'`,OBJ_DATA:"'NO'",EPHEM_TYPE:"'ELEMENTS'",CENTER:"'500@10'",START_TIME:"'1799-06-01'",STOP_TIME:"'2052-06-01'",STEP_SIZE:`'${STEP}d'`,OUT_UNITS:"'AU-D'",CSV_FORMAT:"'YES'"};
  const text=await (await fetch("https://ssd.jpl.nasa.gov/api/horizons.api?"+new URLSearchParams(ask))).text();
  const rows=text.split("$$SOE")[1]?.split("$$EOE")[0].trim().split("\n").map(l=>l.split(",").map(Number));
  if(!rows||!text.includes(` ${name} `))throw new Error(`No orbit for ${name}:\n${text.slice(0,800)}`);
  start=rows[0][0];
  // Horizons gives: day, date, e, q, inclination, node, argument of perihelion, time of perihelion, daily motion, mean anomaly, true anomaly, a
  out[name]=rows.map(r=>[+r[11].toFixed(5),+r[2].toFixed(6),+r[4].toFixed(4),+r[9].toFixed(4),+r[6].toFixed(4),+r[5].toFixed(4)]);
}
writeFileSync(new URL("../src/asteroids.js",import.meta.url),`// Made by tools/fetch-asteroids.mjs from JPL Horizons. One orbit every ${STEP} days from Julian day ${start}: a, e, I, M, argument of perihelion, node.
const ORBITS={start:${start},step:${STEP},
${Object.entries(out).map(([n,r])=>`${n}:${JSON.stringify(r).replace(/\b0\./g,".")}`).join(",\n")}};
`);
