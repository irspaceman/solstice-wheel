// Chooses a view at random, and lets the dark sphere at the heart of the wheel carry you to the next.
// Exposes window.World = {cast(sun, moon, fresh) -> Promise, clear(), sky, pattern, point, glow, where, close, zoom, pan, near}, or leaves it undefined without WebGL
// or in the still view, which draws nothing in 3D. window.setStill(true or false, sun, moon) changes between them.
(()=>{
const ORDER=["ground","deep","plain","moor","summit","asteroid"],root=document.documentElement,eye=document.getElementById("eye"),fade=document.getElementById("fade");
const SCENE={ground:"A weathered stone ring carved with the twelve signs stands half buried on an alien plain.",
  plain:"A stone ring carved with the twelve signs floats over a rust-coloured plain, before a dark planet with a star at its edge.",
  asteroid:"A stone ring carved with the twelve signs floats beyond the edge of an asteroid, with its belt trailing away behind.",
  deep:"A stone ring carved with the twelve signs hangs in deep space, before clouds of glowing gas and stars near and far.",
  moor:"A stone ring carved with the twelve signs stands in the grass of a wide moor, with mist beyond.",
  summit:"A stone ring carved with the twelve signs stands on a mountain ledge before sunrise, with one towering cloud beyond it, stars overhead and a pale moon."};
let world=null,view=null,casting=false,turning=false,cast=[null,null];
VIEWS.eye=(x,y,r)=>{const s=Math.max(44,r*2.6);eye.style.cssText=`width:${s}px;height:${s}px;transform:translate(${x-s/2}px,${y-s/2}px)`};
function open(name){
  const canvas=document.getElementById("world");
  root.dataset.view=name;root.dataset.sky="space";canvas.setAttribute("aria-label",SCENE[name]);view=name;
  world??=VIEWS.build(canvas);world.show(cast[0],cast[1],name);        // each place is only built when first visited
  try{localStorage.setItem("wheelView",name)}catch(e){}
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function travel(){
  if(casting||turning)return;turning=true;
  const calm=matchMedia("(prefers-reduced-motion:reduce)").matches,next=ORDER[(ORDER.indexOf(view)+1)%ORDER.length];
  if(!calm){fade.className="dark";await wait(520)}
  try{open(next)}catch(e){console.error(e)}
  if(!calm)await wait(60);fade.className="";turning=false;
}
function still(){
  world?.stop();window.World=undefined;delete root.dataset.view;delete root.dataset.sky;document.body.classList.add("no3d");
  for(const c of ["--panel","--ink","--accent"])root.style.removeProperty(c);
}
function deep(){
  let was=null;try{was=localStorage.getItem("wheelView")}catch(e){}
  const named=location.hash.slice(1),pool=ORDER.filter(n=>n!==was);   // random, but never the same place twice running
  document.body.classList.remove("no3d");open(view||(ORDER.includes(named)?named:pool[Math.random()*pool.length|0]));
  const {sky,pattern,point,glow,where,close,zoom,pan,near}=world;
  window.World={sky,pattern,point,glow,where,close,zoom,pan,near,async cast(sun,moon,fresh){while(turning)await wait(50);casting=true;try{await world.cast(sun,moon,fresh);cast=[sun,moon]}finally{casting=false}},
    async clear(){while(turning||casting)await wait(50);cast=[null,null];world.show(null,null,view)}};
  eye.onclick=travel;
}
// says whether the page is now in the view asked for
window.setStill=(on,sun=null,moon=null)=>{
  if(turning)return false;
  if(on){still();return true}
  cast=[sun,moon];try{deep();return true}catch(e){console.warn("3D view unavailable",e);view=null;still();return false}
};
let calm=false;try{calm=localStorage.getItem("wheelStill")==="1"}catch(e){}
setStill(calm);
})();
