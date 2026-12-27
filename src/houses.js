// The twelve houses, and the angles they are counted from. Touches nothing on the page.
// The Midheaven and Ascendant of a chart already say everything the houses need, so a birthplace is only wanted to work those two out.
// Checked against the Swiss Ephemeris in tests/houses.test.mjs.
const TILT=23.44;                                                // of the Earth's axis; it changes by a hundredth of a degree in a century
const HOUSES={
  placidus:["Placidus","The most used today. It divides the time each degree takes to rise and to reach the Midheaven."],
  whole:["Whole sign","The oldest. Each sign is one house, and the rising sign is the first."],
  equal:["Equal","Twelve houses of 30°, counted from the exact degree of the Ascendant."],
  koch:["Koch","Like Placidus, divided by the time the Midheaven’s own degree takes. Popular in German-speaking countries."],
  porphyry:["Porphyry","Each quarter between the four angles is divided into three equal parts."],
  regiomontanus:["Regiomontanus","Divides the sky’s equator evenly. Used in the Renaissance, and still in horary astrology."]};
const THEMES=["yourself, your body and how you meet the world","money, belongings and what you value","speech, learning, siblings and neighbours","home, family and roots","creativity, play, romance and children","daily work, health and habits",
  "partners and close one-to-one ties","shared resources, intimacy and deep change","travel, study and beliefs","career, calling and public standing","friends, groups and hopes","rest, solitude and what is hidden"];
const tan=x=>Math.tan(x*R), asin=x=>Math.asin(Math.max(-1,Math.min(1,x)))/R, atan2=(y,x)=>mod(Math.atan2(y,x)/R);

// the degree rising when the sky stands at `turn` (sidereal time, in degrees), for a pole whose tangent is `pole`
const rising=(turn,pole)=>atan2(cos(turn),-(sin(turn)*cos(TILT)+pole*sin(TILT)));
const midheaven=turn=>atan2(sin(turn),cos(turn)*cos(TILT));
const turnOf=mc=>atan2(sin(mc)*cos(TILT),cos(mc));               // and back again
// {Ascendant, Midheaven} for a moment and a place. north and east are positive
function angles(date,lat,lon){
  const turn=mod(280.46061837+360.98564736629*(date/864e5+2440587.5-2451545)+lon);
  return {Ascendant:rising(turn,tan(lat)),Midheaven:midheaven(turn)};
}
// How far north a chart was drawn for, from its two angles. near: the latitude that was entered, which is finer, used as long as it agrees.
// null where they fit no place, or, close to 0° Aries and Libra, where every place has nearly the same Ascendant.
function latitudeOf(asc,mc,near=null){
  const turn=turnOf(mc);
  if(near!==null&&gap(rising(turn,tan(near)),asc)<1)return near;
  if(Math.abs(sin(asc))<.02||gap(rising(turn,0),asc)>=90)return null;
  const lat=Math.atan((-cos(turn)*cos(asc)/sin(asc)-sin(turn)*cos(TILT))/sin(TILT))/R;
  return Math.abs(lat)<89&&gap(rising(turn,tan(lat)),asc)<.1?lat:null;
}
// Twelve cusps, the first house first, or null where that division does not work: Placidus and Koch need every degree to rise and set.
function divide(system,asc,mc,lat){
  const all=(two,three,eleven,twelve)=>[asc,two,three,mod(mc+180),mod(eleven+180),mod(twelve+180),mod(asc+180),mod(two+180),mod(three+180),mc,eleven,twelve];
  const turn=turnOf(mc);
  if(system==="whole")return Array.from({length:12},(_,i)=>mod((Math.floor(asc/30)+i)*30));
  if(system==="equal")return Array.from({length:12},(_,i)=>mod(asc+i*30));
  if(system==="porphyry"){const a=mod(asc-mc)/3, b=(180-mod(asc-mc))/3;return all(mod(asc+b),mod(asc+2*b),mod(mc+a),mod(mc+2*a))}
  if(lat===null)return null;
  const p=tan(lat);
  if(system==="regiomontanus")return all(rising(turn+30,p*sin(60)),rising(turn+60,p*sin(30)),rising(turn-60,p*sin(30)),rising(turn-30,p*sin(60)));
  if(Math.abs(lat)>=90-TILT)return null;
  if(system==="koch"){const a=asin(p*tan(asin(sin(mc)*sin(TILT))))/3;return all(rising(turn+30+a,p),rising(turn+60+2*a,p),rising(turn-60-2*a,p),rising(turn-30-a,p))}
  // Placidus: a degree a third of the way through its own time above or below the horizon, found by coming closer each time
  const find=(from,part,below)=>{let ra=turn+from;for(let i=0;i<60;i++){const late=asin(p*sin(ra)*tan(TILT));ra=below?turn+180-part*(90-late):turn+part*(90+late)}return midheaven(ra)};
  return all(find(120,2/3,true),find(150,1/3,true),find(30,1/3,false),find(60,2/3,false));
}
// The houses of a chart: {system, asked, cusps, lat}, or null without both angles. Where the one asked for does not work, Porphyry stands in.
function housesOf(map,asked="placidus",near=null){
  const asc=map.Ascendant, mc=map.Midheaven;if(asc==null)return null;
  if(mc==null)return ["whole","equal"].includes(asked)?{system:asked,asked,cusps:divide(asked,asc,0,null),lat:null}:null;
  if(!Object.hasOwn(HOUSES,asked))asked="placidus";
  const lat=latitudeOf(asc,mc,near), cusps=divide(asked,asc,mc,lat);
  return cusps?{system:asked,asked,cusps,lat}:{system:"porphyry",asked,cusps:divide("porphyry",asc,mc,lat),lat};
}
// Which house a degree is in, 1 to 12. The angles of a chart open their houses, so a hair's rounding must not put them in the one before.
const houseOf=(d,cusps)=>cusps.findIndex((c,i)=>mod(d-c+1e-6)<mod(cusps[(i+1)%12]-c))+1;
const nth=n=>n+(n>10&&n<14?"th":["th","st","nd","rd"][n%10]||"th");
// "47.61, -122.33", "47.61 N, 122.33 W" or "47°36'N 122°20'W" as {lat, lon}, or null
function parsePlace(t){
  const words=[...t.toUpperCase().matchAll(/([-+−]?\d+(?:\.\d+)?)\s*°?\s*(?:(\d+(?:\.\d+)?)\s*['′’]\s*)?(?:(\d+(?:\.\d+)?)\s*["″”]\s*)?([NSEW])?/g)];
  if(words.length!==2)return null;
  let [a,b]=words.map(([,d,m=0,s=0,side])=>{const n=+d.replace("−","-"), v=(Math.abs(n)+m/60+s/3600)*(/^[-−]/.test(d)?-1:1);return {v:side==="S"||side==="W"?-Math.abs(v):v,side}});
  if(/[EW]/.test(a.side||"")||/[NS]/.test(b.side||""))[a,b]=[b,a];
  if(/[EW]/.test(a.side||"")||/[NS]/.test(b.side||""))return null;
  return Math.abs(a.v)<=90&&Math.abs(b.v)<=180?{lat:a.v,lon:b.v}:null;
}
