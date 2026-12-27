// A record of clicks and pauses, for finding the cause of a freeze. Off unless the address ends in #log, then on until it ends in #nolog.
// It stays on this device until "Save log" is chosen. It notes which control was used, never what was typed or read.
(()=>{
if(location.hash==="#log")remember("wheelLog","1");
if(location.hash==="#nolog"){try{localStorage.removeItem("wheelLog");localStorage.removeItem("wheelLogged")}catch(e){}}
if(recall("wheelLog")!=="1")return;
const MOST=1500, two=n=>String(n).padStart(2,"0"), clock=(d=new Date())=>`${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}.${String(d.getMilliseconds()).padStart(3,"0")}`;
const lines=(recall("wheelLogged")||"").split("\n").filter(Boolean);
const where=()=>`${document.documentElement.dataset.view||"still"}, page ${$("console").dataset.page||"none"}${document.body.classList.contains("read")?", reading open":""}${busy?", casting":""}`;
const add=t=>{lines.push(`${clock()} ${t}`);if(lines.length>MOST)lines.splice(0,lines.length-MOST);remember("wheelLogged",lines.join("\n"))};
add(`--- opened ${new Date().toDateString()}, ${innerWidth}x${innerHeight} at ${devicePixelRatio}, ${navigator.userAgent}`);

// pauses: "drawing" is the time between two frames, "script" the longest the page's own code was held up meanwhile.
// Both long: this page or all of Firefox was stuck. Only drawing: the page was free and the picture was held up.
let last=0, beat=performance.now(), held=0, frames=0, count=0;
setInterval(()=>{const n=performance.now();held=Math.max(held,n-beat-50);beat=n},50);
const tick=t=>{
  const n=performance.now();held=Math.max(held,n-beat-50);
  if(last&&t-last>150&&!document.hidden){count++;add(`PAUSE drawing ${Math.round(t-last)} ms, script ${Math.round(held)} ms, ${where()}`);badge()}
  last=t;held=0;frames++;requestAnimationFrame(tick)};
requestAnimationFrame(tick);
setInterval(()=>{if(!document.hidden)add(`${Math.round(frames/60)} frames a second, ${where()}`);frames=0},6e4);

const named=e=>{const b=e.closest?.("button,summary,a,select,input,textarea,canvas,details");if(!b)return e.id||e.nodeName?.toLowerCase()||"page";
  const d=["solid","page","part","natal","shape","body"].map(k=>b.dataset[k]??(k==="solid"?b.closest("[data-solid]")?.dataset.solid:null)).filter(Boolean);
  return `${b.nodeName.toLowerCase()} ${b.id||b.className||""} ${d.join(" ")}`.trim()};
addEventListener("click",e=>add(`click ${named(e.target)}, ${where()}`),true);
addEventListener("keydown",e=>{if(["Enter","Escape"].includes(e.key))add(`key ${e.key}, ${where()}`)},true);
addEventListener("resize",()=>add(`window ${innerWidth}x${innerHeight}`));
document.addEventListener("visibilitychange",()=>{last=0;held=0;add(document.hidden?"tab hidden":"tab shown")});
addEventListener("error",e=>add(`error ${e.message}`));
new MutationObserver(()=>add(`now at ${where()}`)).observe(document.documentElement,{attributes:true,attributeFilter:["data-view"]});
for(const id of ["world","solidgl"])for(const k of ["webglcontextlost","webglcontextrestored"])$(id).addEventListener(k,()=>add(`${id} ${k}`));

const b=document.createElement("button");b.id="savelog";b.type="button";b.className="quiet";
const badge=()=>{b.textContent=`Save log (${count} ${count===1?"pause":"pauses"})`};badge();
b.onclick=e=>{e.stopPropagation();const a=document.createElement("a"), u=URL.createObjectURL(new Blob([lines.join("\n")+"\n"],{type:"text/plain"})), d=new Date();
  a.href=u;a.download=`wheel-log-${d.getFullYear()}-${two(d.getMonth()+1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1e4)};
document.body.append(b);
})();
