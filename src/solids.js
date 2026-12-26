// The menu: a sphere and the five Platonic solids that fit inside it. Pointing at one wakes it and shows what it holds, joined to its
// corners by thin lines. Choosing one of those carries the solid forward and lays its page over it, or changes the solid itself.
// In 3D the solids are cut stone; in the still view, or without WebGL, they are line drawings that move only when touched.
// Every solid and choice is an ordinary button, so all of it works by keyboard. Loaded after app.js, whose state it shows.
const Solids=(()=>{
const T=THREE, PHI=(1+Math.sqrt(5))/2, calmly=matchMedia("(prefers-reduced-motion:reduce)"), V=(...a)=>new T.Vector3(...a), Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));

/* ---------- the shapes ---------- */

const both=[1,-1], turnsOf=(a,b)=>both.flatMap(s=>both.flatMap(t=>[[0,s*a,t*b],[s*a,t*b,0],[t*b,0,s*a]]));
const corners=both.flatMap(x=>both.flatMap(y=>both.map(z=>[x,y,z])));
const CORNERS={tetrahedron:corners.filter(([x,y,z])=>x*y*z>0),cube:corners,octahedron:both.flatMap(s=>[[s,0,0],[0,s,0],[0,0,s]]),
  dodecahedron:[...corners,...turnsOf(1/PHI,PHI)],icosahedron:turnsOf(1,PHI)};
// the flat faces of a convex shape, each a ring of its corners seen anticlockwise from outside
function facesOf(P){
  const found=new Map, mid=P.reduce((a,p)=>a.add(p),V()).divideScalar(P.length);
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)for(let k=j+1;k<P.length;k++){
    const n=P[j].clone().sub(P[i]).cross(P[k].clone().sub(P[i]));if(n.length()<1e-6)continue;
    n.normalize();if(n.dot(P[i].clone().sub(mid))<0)n.negate();
    const d=n.dot(P[i]);if(P.some(p=>n.dot(p)>d+1e-6))continue;
    const on=P.map((p,x)=>x).filter(x=>Math.abs(n.dot(P[x])-d)<1e-6), key=on.join();if(found.has(key))continue;
    const c=on.reduce((a,x)=>a.add(P[x]),V()).divideScalar(on.length), u=P[on[0]].clone().sub(c).normalize(), w=n.clone().cross(u);
    const turn=x=>{const q=P[x].clone().sub(c);return Math.atan2(q.dot(w),q.dot(u))};
    found.set(key,{n,c,ring:on.sort((a,b)=>turn(a)-turn(b))});
  }
  return [...found.values()];
}
function shape(list){const P=list.map(p=>V(...p));const far=Math.max(...P.map(p=>p.length()));P.forEach(p=>p.divideScalar(far));return {P,faces:facesOf(P)}}
const SHAPES=Object.fromEntries(Object.entries(CORNERS).map(([k,v])=>[k,shape(v)]));
SHAPES.octahedron.halves=both.map(s=>{const P=SHAPES.octahedron.P.filter(p=>p.y*s>-.1);return {P,faces:facesOf(P)}});
const round=Array.from({length:12},(_,i)=>V(Math.cos(i*Math.PI/6),Math.sin(i*Math.PI/6),0));      // where lines leave the sphere

/* ---------- the menu ---------- */

const upright=Q(0,0,0).setFromUnitVectors(V(1,1,1).normalize(),V(0,1,0));
const POSE={sphere:Q(0,0,0),octahedron:Q(.2,.42,0),cube:Q(.5,.68,0),dodecahedron:Q(.12,.3,.1),icosahedron:Q(.2,.25,0),tetrahedron:Q(.22,.5,0).multiply(upright)};
// the same, for lines on pale paper
const HUE={octahedron:"#5f6f8c",cube:"#806a3c",dodecahedron:"#645c88",icosahedron:"#3f7472",tetrahedron:"#96543a"};
// each is cut from the wheel's own stone, with its colour along the edges and in the signs: air, earth, the heavens, water, fire
const GLOW={sphere:"#a9dbe4",octahedron:"#8797b5",cube:"#ab905a",dodecahedron:"#857ba8",icosahedron:"#5b9490",tetrahedron:"#b06a4c"};
const items=[...document.querySelectorAll("#solids .solid")].map((el,i)=>({el,name:el.dataset.solid,form:el.querySelector(".form"),spokes:el.querySelector(".spokes"),i,
  k:0,h:0,flip:0,part:0,natal:0,lean:0,gone:0,phase:i*1.7,q:new T.Quaternion(),x:0,y:0,r:1,ties:[]}));
const by=Object.fromEntries(items.map(o=>[o.name,o])), con=$("console"), pages=[...con.querySelectorAll(":scope>details")], small=()=>innerWidth<900;
let awake=null, pinned=null, closing=0, touched=false;
const openPage=()=>pages.find(d=>d.open), ownerOf=page=>page&&items.find(o=>o.name===page.dataset.of), active=()=>ownerOf(openPage());
const waiting=()=>moon!=null&&sun==null&&!busy;

function show(o){
  clearTimeout(closing);if(awake===o)return;
  awake=o;for(const x of items){x.spokes.hidden=x!==o;x.form.setAttribute("aria-expanded",x===o)}
  only();if(o)settleSpokes(o);wake();
}
const only=()=>{for(const x of items)x.spokes.classList.toggle("only",x===pinned&&!x.el.matches(":hover")&&!x.el.contains(document.activeElement)&&!touched)};
// back to the one kept open, if any; a moment's grace lets the pointer cross from the solid to its words
const rest=(soon=260)=>{clearTimeout(closing);closing=setTimeout(()=>{show(pinned);only();if(pinned)settleSpokes(pinned);wake()},soon)};
function settleSpokes(o){
  const s=o.spokes;s.style.top="";if(small()){o.ties=[];return}
  const f=o.form.getBoundingClientRect(), h=s.offsetHeight, top=Math.max(12,Math.min(f.top+f.height/2-h/2,innerHeight-h-12));s.style.top=`${top-f.top}px`;
  // each choice is tied to a corner of its own, as the solid will stand once it has turned
  const side=nav.classList.contains("beside")?-1:1, P=points(o), at=P.map(p=>p.clone().applyQuaternion(target(o))), free=new Set(P.keys()), cy=f.top+f.height/2;
  o.ties=[...s.querySelectorAll("button")].filter(b=>b.offsetParent).map(b=>{
    const r=b.getBoundingClientRect(), y=(cy-(r.top+r.height/2))/Math.max(60,h/2);
    const i=[...free].sort((a,c)=>at[c].x*side-Math.abs(at[c].y-y)-at[a].x*side+Math.abs(at[a].y-y))[0];free.delete(i);return {b,i};
  });
}
const points=o=>o.name==="sphere"?round:SHAPES[o.name].P;

function openPanel(id,part){
  if(id==="yourchart"&&!natalChart().chart.length)part="chart";
  const page=$(id);for(const d of pages)if(d!==page)d.open=false;page.open=true;
  for(const d of page.querySelectorAll("details"))d.open=d.id===part;
  pinned=null;show(null);sync();con.scrollTop=0;
  const to=part&&$(part);if(to&&id==="setup")con.scrollTop=to.offsetTop-12;
  // a finger would only bring up the keyboard
  if(!touched)(to||page).querySelector("input:not([type=file]),select,textarea,button")?.focus({preventScroll:true});
  if(small())goTo($("solids"));
}
// focus goes back to the solid without waking it again
let hush=false;const returnTo=o=>{hush=true;o.form.focus({preventScroll:true});hush=false};
function closePanel(back=false){
  const o=active();for(const d of pages)d.open=false;sync();
  if(back&&o)returnTo(o);
}
// what choosing the solid itself does: the first thing it holds
const first=o=>[...o.spokes.querySelectorAll("button")].find(b=>!b.hidden&&!b.disabled)?.click();
for(const o of items){
  o.form.addEventListener("pointerdown",e=>{touched=e.pointerType!=="mouse"});
  o.form.onclick=e=>{
    if(active()===o)return closePanel(true);
    if(touched&&e.detail&&awake!==o)return show(o);
    if(o.name==="sphere")return openPanel("setup");
    first(o);
  };
  o.el.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse"&&active()!==o){show(o);only();settleSpokes(o)}});
  o.el.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse")rest()});
  o.el.addEventListener("focusin",e=>{if(!hush&&e.target.matches(":focus-visible")&&active()!==o){show(o);only();settleSpokes(o)}});
  o.el.addEventListener("focusout",e=>{if(!o.el.contains(e.relatedTarget)&&!o.el.matches(":hover"))rest()});
  o.spokes.addEventListener("click",e=>{const b=e.target.closest("[data-page]");if(b)openPanel(b.dataset.page,b.dataset.part)});
}
$("elsewhere").onclick=()=>{show(null);$("eye").click()};
// on a phone the options step aside, so the solid and the wheel can be seen to change
by.dodecahedron.spokes.addEventListener("click",e=>{if(touched&&small()&&e.target.closest(".dial,.leaning"))show(null)});
$("castyang").onclick=()=>$("bs").click();
$("conclose").onclick=()=>closePanel(true);
addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"&&awake&&!e.target.closest?.("#solids"))show(null)});
addEventListener("keydown",e=>{
  if(e.key!=="Escape"||document.body.classList.contains("close")||!$("peek").hidden)return;
  if(awake&&awake!==pinned){const o=awake;show(null);returnTo(o)}else if(openPage())closePanel(true);
});
for(const d of pages)d.addEventListener("toggle",()=>sync());

// brings the menu into step with the page: which page is open, what the wheel shows, and whether Yin waits for Yang
function sync(){
  const page=openPage(), o=ownerOf(page), chart=!!natalChart().chart.length;
  con.hidden=!page;con.dataset.page=page?.id||"";document.body.classList.toggle("paneled",!!page);document.body.classList.toggle("awaiting",waiting());
  for(const x of items)x.form.classList.toggle("away",x===o);
  $("castyang").hidden=!waiting();$("asknew").textContent=waiting()?"Ask something new":"Ask a question";
  $("addchart").hidden=chart;$("elsewhere").hidden=!window.World;
  const keep=waiting()&&!page?by.octahedron:null;
  if(keep!==pinned){const was=pinned;pinned=keep;if(keep)show(keep);else if(awake===was)show(null)}
  $("natform").hidden=!chart;only();if(awake)settleSpokes(awake);
  wake();
}

/* ---------- where each solid is ---------- */

const mouse={x:0,y:0};addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mouse.x=e.clientX;mouse.y=e.clientY}});
const ease=t=>t*t*(3-2*t), mix=(a,b,t)=>a+(b-a)*t;
let time=0;
// With nothing open the solids float beside the wheel, as part of the scene. A page or a reading sends them to the side.
const nav=$("solids");let aside=0, went=null;
function place(dt){
  const out=small()||!!openPage()||document.body.classList.contains("read"), to=+out, quick=calmly.matches||went===null;
  aside=quick||Math.abs(to-aside)<.002?to:aside+(to-aside)*(1-Math.exp(-dt*4));
  let x=0,y=0;
  if(!small()){
    const box=$("stillwheel").getBoundingClientRect(), w=window.World?VIEWS.at:box.width?{x:box.left+box.width/2,y:box.top+box.height/2,r:box.width/2}:null;
    if(w){const n=nav.offsetWidth, h=nav.offsetHeight;x=w.x-w.r-n-8-nav.offsetLeft;y=Math.max(64,Math.min(innerHeight-h-12,w.y-h/2))-nav.offsetTop;x*=1-aside;y*=1-aside}
  }
  const at=x||y?`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`:"", moved=at!==went, by=!small()&&aside<.5;went=at;nav.style.transform=at;
  if(nav.classList.contains("beside")!==by){nav.classList.toggle("beside",by);if(awake)settleSpokes(awake)}
  return moved;
}
// how a solid stands when it is looked at: turned a little towards the pointer
function target(o){
  const f=o.form.getBoundingClientRect(), lean=v=>Math.max(-1,Math.min(1,v/160)), near=awake===o&&!touched;
  return Q(near?lean(mouse.y-f.top-f.height/2)*.35:0,near?lean(mouse.x-f.left-f.width/2)*.45:0,0).multiply(Q(0,o.flip*Math.PI,0)).multiply(POSE[o.name]);
}
function move(o,dt){
  const quick=calmly.matches, to=(k,v,s)=>{const d=v-o[k];if(Math.abs(d)<.002||quick){o[k]=v;return false}o[k]+=d*(1-Math.exp(-dt*s));return true};
  const on=active()===o, asked=on&&con.dataset.page==="ask";
  let busyNow=[to("k",+on,5),to("h",+(awake===o||on),7),to("flip",o===by.dodecahedron&&dial==="natal"?1:0,4),to("natal",o===by.dodecahedron&&dial==="natal"?1:0,4),
    to("lean",o===by.dodecahedron&&leaning?1:0,4),to("part",o===by.octahedron&&(asked||waiting())?1:0,5)].some(Boolean);
  if(o.gone){o.gone+=dt/.75;if(o.gone>=1)o.gone=0;busyNow=true}
  const f=o.form.getBoundingClientRect(), t=ease(Math.min(1,Math.max(0,o.k)));
  o.x=f.left+f.width/2;o.y=f.top+f.height/2;o.r=Math.min(f.width,f.height)*(small()?.37:.39)*(1+.12*o.h*(1-t))*(1-.26*o.part*(1-t));o.gap=o.part*o.r*.42;o.t=t;if(window.World&&!quick)o.y+=Math.sin(time*.7+o.phase)*2.5*(1-t)*(1-o.h);
  if(t>0&&!con.hidden){
    const c=con.getBoundingClientRect(), big=asked?Math.max(40,Math.min(c.width*.46,(Math.min(c.top,innerHeight-c.bottom)-10)/1.22)):Math.min(290,Math.max(c.width,c.height)*.6);
    o.x=mix(o.x,c.left+c.width/2,t);o.y=mix(o.y,c.top+c.height/2,t);o.r=mix(o.r,big,t);if(asked)o.gap=mix(o.gap,c.height/2+4+big*.2,t);
  }
  if(o.gone){const e=$("eye").getBoundingClientRect(), x=e.left+e.width/2, y=e.top+e.height/2, g=ease(o.gone);o.x=mix(o.x,x,g);o.y=mix(o.y,y,g);o.r=mix(o.r,innerHeight*.9,g*g)}
  const spin=window.World&&!quick?time*.22+o.phase:0, idle=Q(0,spin,0).multiply(POSE[o.name]), aim=target(o);
  if(asked)aim.copy(Q(.16,.42+(quick||!window.World?0:Math.sin(time*.3)*.25),0));
  else if(on&&window.World&&!quick)aim.copy(Q(.1,time*.1+o.phase,0).multiply(POSE[o.name]));
  o.q.copy(idle).slerp(aim,ease(Math.min(1,o.h)));
  return busyNow||awake===o&&!quick;
}
// "Look closer" goes through the icosahedron to the wheel
const through=()=>{if(window.World&&!calmly.matches){by.icosahedron.gone=.001;show(null);wake()}};

/* ---------- cut stone, in 3D ---------- */

const NOISE=`float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;
let gl=null, scene, cam;
function carve({P,faces},signed){                       // e: 1 in the middle of a face and 0 at its edges; sign: which sign it carries
  const pos=[],nor=[],e=[],uv=[],id=[];
  faces.forEach(({n,c,ring},f)=>{
    const up=V(0,1,0).addScaledVector(n,-n.y), v=up.length()>.05?up.normalize():V(0,0,-1).addScaledVector(n,n.z).normalize(), u=v.clone().cross(n);
    const put=(p,mid)=>{pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);e.push(mid);const d=p.clone().sub(c);uv.push(d.dot(u)*1.05+.5,d.dot(v)*1.05+.5);id.push(f)};
    ring.forEach((a,i)=>{put(c,1);put(P[a],0);put(P[ring[(i+1)%ring.length]],0)});
  });
  const g=new T.BufferGeometry(), set=(k,a,s)=>g.setAttribute(k,new T.Float32BufferAttribute(a,s));set("position",pos,3);set("normal",nor,3);set("e",e,1);set("uv",uv,2);set("id",id,1);return g;
}
// the twelve signs, one for each face of the dodecahedron
function signSheet(){
  const c=document.createElement("canvas");c.width=1024;c.height=768;const k=c.getContext("2d");k.fillStyle="#000";k.fillRect(0,0,1024,768);k.fillStyle=k.strokeStyle="#fff";k.lineWidth=5;k.textAlign="center";k.textBaseline="middle";k.font='150px "Noto Sans Symbols","DejaVu Sans","Segoe UI Symbol",sans-serif';
  for(let i=0;i<12;i++){const x=(i%4)*256+128,y=(i>>2)*256+136,s=String.fromCodePoint(0x2648+i)+"\uFE0E";k.fillText(s,x,y);k.strokeText(s,x,y)}
  return new T.CanvasTexture(c);
}
function stone(o,signs){
  return new T.ShaderMaterial({transparent:true,uniforms:{wake:{value:0},dim:{value:1},glow:{value:new T.Color(GLOW[o.name])},sun:{value:new T.Color("#fff0dc")},key:{value:V(.62,.62,.5)},power:{value:3},fill:{value:.2},natal:{value:0},lean:{value:0},map:{value:signs},signed:{value:signs?1:0},fade:{value:1}},
    vertexShader:"attribute float e,id;varying float vE;varying float vI;varying vec2 vU;varying vec3 vP,vN,vW;void main(){vE=e;vI=id;vU=uv;vP=position;vN=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);vW=normalize(-q.xyz);gl_Position=projectionMatrix*q;}",
    fragmentShader:`uniform vec3 glow,sun,key;uniform float power,fill,wake,dim,natal,lean,signed,fade;uniform sampler2D map;varying float vE,vI;varying vec2 vU;varying vec3 vP,vN,vW;${NOISE}
    void main(){vec3 N=normalize(vN),L=normalize(key);float id=floor(vI+.5);
      float fine=fbm(vP*11.),grit=fbm(vP*30.);
      float mark=0.;if(signed>.5){vec2 q=clamp(vU,0.,1.);vec2 cell=vec2(mod(id,4.),2.-floor(id/4.));mark=texture2D(map,(cell+q)/vec2(4.,3.)).r;}
      float d=dot(N,L),day=smoothstep(-.12,.62,d+(grit-.5)*.55+(fine-.5)*.3);
      vec3 pole=mod(id,2.)<.5?vec3(.5,.31,.1):vec3(.14,.31,.44);               // yang signs gold, yin signs blue
      float w=max(fwidth(vE),.0005),worn=smoothstep(.25,.5,fine+wake*.35);
      // the painted shadow of the wheel, as in space.js
      vec3 q=vP*2.6,hue=vec3(.45,.386,.305)*.88*mix(vec3(1.),sun,.7)*mix(.5,1.08,smoothstep(.3,.58,fbm(vP*7.+9.)*.6+fbm(vP*17.)*.4));float lum=dot(hue,vec3(.3,.6,.1));
      float far=clamp(1.-max(fwidth(q.x),max(fwidth(q.y),fwidth(q.z)))*9.,0.,1.),sponge=(fbm(q*2.2)-.48)*.9+(fbm(q*13.)-.48)*1.5*far;
      float lit=power*max(d,0.)/3.1416*.8+fill*.2,a=smoothstep(.11,.3,lit+sponge*.45),b=smoothstep(.38,.82,lit+sponge*.4);
      vec3 dusk=mix(hue,vec3(.047,.102,.188)*(lum*1.9+.05),.62)*.42;
      vec3 o=mix(mix(vec3(.004,.004,.007)+hue*.012,dusk,a),hue*min(.78+.3*lit,1.7),b);o*=1.-.2*smoothstep(.1,.35,sponge)*b;
      vec3 g=mix(mix(glow,vec3(.46,.25,.11),natal),pole,lean);
      o=mix(o,g*(.22+.2*day),lean*.35);
      o=mix(o,g*(.62+.3*day+.35*wake),mark*.9);
      float edge=1.-smoothstep(w*.6,w*2.1+.02,vE);o=mix(o,g*(.62+.3*day+.3*wake),edge*mix(.72+.28*worn,1.,wake));
      o+=g*.10*exp(-vE*9.)*(.6+wake);
      gl_FragColor=vec4(o*dim,fade);
      #include <colorspace_fragment>
    }`});
}
const glass=(rim,body,pearl=0)=>new T.ShaderMaterial({transparent:true,uniforms:{rim:{value:new T.Color(rim)},body:{value:new T.Color(body)},wake:{value:0},dim:{value:1},fade:{value:1},pearl:{value:pearl}},
  vertexShader:"varying vec3 n,v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}",
  fragmentShader:`uniform vec3 rim,body;uniform float wake,dim,fade,pearl;varying vec3 n,v;void main(){vec3 N=normalize(n);float f=1.-max(dot(N,normalize(v)),0.),l=max(dot(N,normalize(vec3(.62,.62,.5))),0.);
    vec3 c=body*mix(.6,.12+1.05*l,pearl)+rim*(pow(f,3.)*(.5+.6*l+.7*wake)*(1.-pearl*.6)+pow(l,38.)*.7);gl_FragColor=vec4(c*dim,fade*mix(.5+.5*pow(f,1.5),1.,pearl));
    #include <colorspace_fragment>
  }`});
function build(){
  if(gl||build.failed)return !!gl;
  try{gl=new T.WebGLRenderer({canvas:$("solidgl"),antialias:true,alpha:true})}catch(e){build.failed=true;gl=null;return false}
  gl.setClearColor(0,0);gl.autoClear=false;scene=new T.Scene();cam=new T.PerspectiveCamera(18,1,10,20000);
  for(const o of items){
    o.g=new T.Group();scene.add(o.g);
    if(o.name==="sphere"){
      // the solids it holds, one within another
      const wire=new T.LineBasicMaterial({color:"#a9dbe4",transparent:true,opacity:.42,depthWrite:false});o.wire=wire;
      for(const [k,s] of [["dodecahedron",.9],["cube",.62],["octahedron",.36]]){const {P,faces}=SHAPES[k],a=[];for(const {ring} of faces)ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length];if(p<q)a.push(P[p],P[q])});
        const l=new T.LineSegments(new T.BufferGeometry().setFromPoints(a),wire);l.scale.setScalar(s);o.g.add(l)}
      o.mats=[glass("#cfeef5","#0b1016")];const ball=new T.Mesh(new T.SphereGeometry(1,64,40),o.mats[0]);ball.material.depthWrite=false;ball.renderOrder=-1;o.g.add(ball);
    }else{
      const s=SHAPES[o.name], mat=stone(o,o.name==="dodecahedron"?signSheet():null);o.mats=[mat];
      o.parts=(s.halves||[s]).map(x=>{const m=new T.Mesh(carve(x),mat);o.g.add(m);return m});
      if(s.halves){o.pearl=new T.Mesh(new T.SphereGeometry(.3,40,28),glass("#ffffff","#efe8da",1));o.g.add(o.pearl)}
    }
  }
  return true;
}
let W=0,H=0;
function paintStone(){
  const w=innerWidth,h=innerHeight;if(w!==W||h!==H){W=w;H=h;gl.setPixelRatio(Math.min(devicePixelRatio,1.75));gl.setSize(W,H,false);cam.aspect=W/H;cam.position.set(0,0,H/2/Math.tan(cam.fov*Math.PI/360));cam.updateProjectionMatrix()}
  const accent=getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()||"#a9dbe4", main=active();
  for(const o of items){
    o.g.position.set(o.x-W/2,H/2-o.y,0);o.g.scale.setScalar(o.r);o.g.quaternion.copy(o.q);
    const fade=o.gone?1-ease(o.gone):1;
    for(const m of o.mats){const u=m.uniforms;u.wake.value=Math.min(1,o.h)*(1-o.t*.6);u.dim.value=1-.42*o.t;u.fade.value=fade;u.rim?.value.set(accent);if(u.key){const s=VIEWS.at;if(s){u.key.value.set(...s.key);u.power.value=s.power;u.fill.value=s.fill;u.sun.value.set(s.warm)}}if(u.natal){u.natal.value=o.natal;u.lean.value=o.lean}}
    if(o.wire){o.wire.color.set(accent);o.wire.opacity=.28+.4*Math.min(1,o.h)}
    if(o.parts?.length===2){const g=o.gap/o.r;o.parts[0].position.y=g;o.parts[1].position.y=-g;o.pearl.visible=o.part>.02&&o.t<.5&&waiting();o.pearl.scale.setScalar(Math.max(.01,o.part*(1+.06*Math.sin(time*2.2))))}
  }
  gl.clear();
  // the one carried forward goes behind the others, whatever its size
  const passes=[items.filter(o=>o===main||o.t>.02||o.gone),items.filter(o=>!(o===main||o.t>.02||o.gone))];
  for(const list of passes){for(const o of items)o.g.visible=list.includes(o);gl.clearDepth();gl.render(scene,cam)}
}

/* ---------- line drawings, for the still view ---------- */

function paintLines(){
  const c=$("solidflat"), k=c.getContext("2d"), dpr=Math.min(devicePixelRatio,2);
  if(c.width!==Math.round(innerWidth*dpr)||c.height!==Math.round(innerHeight*dpr)){c.width=Math.round(innerWidth*dpr);c.height=Math.round(innerHeight*dpr)}
  k.setTransform(dpr,0,0,dpr,0,0);k.clearRect(0,0,innerWidth,innerHeight);k.lineJoin="round";
  const ink=getComputedStyle(document.querySelector("h1")).color, light=V(.5,.65,.58).normalize(), pale=["fold","gate","stair"].includes(document.documentElement.dataset.art);
  for(const o of [...items].sort((a,b)=>b.t-a.t)){
    const wide=1.1+.7*Math.min(1,o.h), soft=1-.6*o.t*(con.dataset.page!=="ask");
    const draw=({P,faces},dy=0,s=1,fill=true)=>{
      const at=P.map(p=>p.clone().applyQuaternion(o.q)), X=i=>o.x+at[i].x*o.r*s, Y=i=>o.y-at[i].y*o.r*s-dy, seen=faces.map((f,i)=>({...f,i,m:f.n.clone().applyQuaternion(o.q)}));
      for(const front of [false,true])for(const f of seen)if(f.m.z>0===front){
        k.beginPath();f.ring.forEach((i,j)=>j?k.lineTo(X(i),Y(i)):k.moveTo(X(i),Y(i)));k.closePath();
        if(front&&fill){k.fillStyle=ink;k.globalAlpha=.05+.2*Math.max(0,1-f.m.dot(light));k.fill();
          if(o.lean||o.natal){k.fillStyle=o.lean>.5?f.i%2?"#4f9cc4":"#d8942f":"#d8842f";k.globalAlpha=.55*Math.max(o.lean,o.natal*.7);k.fill()}}
        k.strokeStyle=(pale?HUE:GLOW)[o.name]||ink;k.lineWidth=front?wide*1.35:.7;k.globalAlpha=(fill?front?.95:.28:.4)*soft;k.stroke();
      }
    };
    if(o.name==="sphere"){for(const [n,s] of [["dodecahedron",.9],["cube",.62]])draw(SHAPES[n],0,s,false);k.globalAlpha=.95*soft;k.lineWidth=wide;k.strokeStyle=ink;k.beginPath();k.arc(o.x,o.y,o.r,0,7);k.stroke()}
    else if(o.part>.01){
      const [top,low]=SHAPES.octahedron.halves;draw(low,-o.gap);draw(top,o.gap);
      if(waiting()&&o.t<.5){k.globalAlpha=1;k.fillStyle="#f3ecdf";k.strokeStyle=ink;k.lineWidth=1;k.beginPath();k.arc(o.x,o.y,o.r*.28*o.part,0,7);k.fill();k.stroke()}
    }else draw(SHAPES[o.name]);
  }
  k.globalAlpha=1;
}

/* ---------- the thin lines from corners to words ---------- */

function threads(){
  const svg=$("threads"), o=awake;let d="";
  if(o&&!small())for(const {b,i} of o.ties){
    const p=points(o)[i].clone();if(o.name!=="sphere")p.applyQuaternion(o.q);
    const r=b.getBoundingClientRect();if(!r.width)continue;
    const lift=o.name==="octahedron"&&o.part?Math.sign(Math.round(points(o)[i].y*10))*o.gap:0, x=o.x+p.x*o.r, y=o.y-p.y*o.r-lift, ty=r.top+r.height/2, left=nav.classList.contains("beside"), end=left?r.right:r.left, bend=left?Math.min(x-8,end+22):Math.max(x+8,end-22);
    d+=`M${x.toFixed(1)} ${y.toFixed(1)}L${bend.toFixed(1)} ${ty.toFixed(1)}H${end.toFixed(1)}`;
  }
  if(svg.dataset.d!==d){svg.dataset.d=d;svg.innerHTML=d?`<path d="${d}"/>`:""}
}

/* ---------- drawing, and resting ---------- */

let frame=0, last=0;
const wake=()=>{if(!frame){last=0;frame=requestAnimationFrame(tick)}};
function tick(now){
  frame=0;const dt=last?Math.min(.05,(now-last)/1000):.016;last=now;
  if(document.body.classList.contains("close")&&!by.icosahedron.gone){for(const c of [$("solidgl"),$("solidflat")])c.hidden=true;threads();return}
  const deep=!!window.World&&build();$("solidgl").hidden=!deep;$("solidflat").hidden=deep;
  if(!calmly.matches)time+=dt;
  const gliding=place(dt), moving=items.map(o=>move(o,dt)).some(Boolean)||gliding;
  const seen=$("solids").getBoundingClientRect(), there=seen.bottom>-400&&seen.top<innerHeight+400;
  if(there||openPage())deep?paintStone():paintLines();
  threads();
  if(moving||deep&&!calmly.matches&&there)frame=requestAnimationFrame(tick);
}
for(const e of ["resize","scroll"])addEventListener(e,()=>{if(awake)settleSpokes(awake);wake()},{passive:true});
new ResizeObserver(wake).observe(con);new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:["class"]});
new MutationObserver(()=>sync()).observe(document.documentElement,{attributes:true,attributeFilter:["data-sky","data-art","data-view"]});
con.addEventListener("animationend",wake);calmly.addEventListener("change",wake);document.fonts?.ready.then(wake);

// the first time anyone comes, the octahedron says what it is for
if(!recall("wheelMet")){
  remember("wheelMet","1");
  const hint=setTimeout(()=>{if(!awake&&!openPage()&&!busy)show(by.octahedron)},1800);
  for(const e of ["pointerdown","keydown"])addEventListener(e,()=>clearTimeout(hint),{once:true,capture:true});
}
sync();
return {sync,close:closePanel,open:openPanel,through,at:name=>{const o=by[name];return {x:o.x,y:o.y,r:o.r,part:o.part,flip:o.flip,lean:o.lean}}};
})();
