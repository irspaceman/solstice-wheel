// The world behind the wheel: a real-time 3D landscape. Models come from Blender (models/build.py).
// Style homage to Dan McPharlin: airbrushed skies, coloured shadows, vast quiet forms in haze.
// Exposes window.World = {cast(sun, moon, fresh) -> Promise}, or leaves it undefined without WebGL.
(()=>{
if(!window.THREE||!window.MODELS)return document.body.classList.add("no3d");
const canvas=document.getElementById("world");
let gl;
try{gl=new THREE.WebGLRenderer({canvas,antialias:true})}catch(e){document.body.classList.add("no3d");return}
const T=THREE, still=matchMedia("(prefers-reduced-motion:reduce)");
gl.setPixelRatio(Math.min(devicePixelRatio,1.75));
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;

/* ---------- palettes: one for arrival, one per element ---------- */

// sky runs zenith to horizon; css colours drive the page around the scene
const P={
  idle: {sky:["#0e1c25","#2b464c","#86776c","#bda084"],ground:"#7d5b4d",rock:"#6e5049",key:"#e6c49a",shade:"#59607c",planet:"#8c6455",band:"#b3967c",stars:.5,css:["#1b2125","#ddd0bb","#cf9f72"]},
  Fire: {sky:["#190f17","#4a2831","#98604b","#c49a70"],ground:"#74443d",rock:"#5e3839",key:"#e6b384",shade:"#5f4c6c",planet:"#94684a",band:"#74433b",stars:.45,css:["#23171a","#e2cfb9","#d98f68"]},
  Earth:{sky:["#121d1c","#384c44","#878365","#b5aa84"],ground:"#7c6746",rock:"#665541",key:"#e6d8ae",shade:"#4f6468",planet:"#4c665f",band:"#8c8868",stars:.35,css:["#191f1c","#dbd4ba","#bfa268"]},
  Air:  {sky:["#1c2639","#4e6074","#9d9095","#c3b3a9"],ground:"#8a7378",rock:"#6f6070",key:"#eaded0",shade:"#5d6890",planet:"#a49f93",band:"#8d767a",stars:.4,css:["#1c212c","#dcd5d1","#c79ca4"]},
  Water:{sky:["#060b15","#132b37","#385b60","#7b9a8f"],ground:"#33505a",rock:"#2e4350",key:"#bfd6ca",shade:"#3a4a72",planet:"#8f9d90",band:"#567570",stars:.95,css:["#0e181e","#cad8d0","#80b2ab"]}
};
const ELEMENTS=["Fire","Earth","Air","Water"], TINT=["#b4573c","#a5853f","#7f9db0","#3f7f80"];
const BONE="#a89c8a", INK="#17171d";
const keys=["ground","rock","key","shade","planet","band"];
const live={sky:P.idle.sky.map(c=>new T.Color(c)),stars:{value:P.idle.stars}};
keys.forEach(k=>live[k]=new T.Color(P.idle[k]));
let from=null,to=null,mixT=1;
function palette(name){
  const p=P[name];
  from={sky:live.sky.map(c=>c.clone()),stars:live.stars.value};keys.forEach(k=>from[k]=live[k].clone());
  to={sky:p.sky.map(c=>new T.Color(c)),stars:p.stars};keys.forEach(k=>to[k]=new T.Color(p[k]));
  mixT=0;
  ["--panel","--ink","--accent"].forEach((v,i)=>document.documentElement.style.setProperty(v,p.css[i]));
}

/* ---------- helpers ---------- */

const rad=x=>x*Math.PI/180;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,1,2000);
scene.fog=new T.Fog(live.sky[3],70,520);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:1,metalness:0,...o});
function mesh(geo,m,parent=scene,shadow=true){const x=new T.Mesh(geo,typeof m==="string"?mat(m):m);x.castShadow=x.receiveShadow=shadow;parent.add(x);return x}
// models are packed as whole numbers; `size` restores their scale, `c` carries baked shade
const geos={};
function model(name){
  if(geos[name])return geos[name];
  const d=MODELS[name],bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer;
  let g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(d.p)),v=>v/32767*d.size),3));
  g.setAttribute("color",new T.BufferAttribute(Float32Array.from(new Uint8Array(bytes(d.c)),v=>v/200),3));
  g.setIndex(new T.BufferAttribute(d.wide?new Uint32Array(bytes(d.i)):new Uint16Array(bytes(d.i)),1));
  if(d.flat)g=g.toNonIndexed();
  g.computeVertexNormals();return geos[name]=g;
}
const stone=(c,o)=>mat(c,{vertexColors:true,...o});
function paint(w,h,fn){const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

/* ---------- light, sky, planet ---------- */

const hemi=new T.HemisphereLight(live.shade,live.ground,1.9);scene.add(hemi);
const key=new T.DirectionalLight(live.key,3.4);key.position.set(-140,62,78);key.target.position.set(0,5,0);
key.castShadow=true;key.shadow.mapSize.set(4096,4096);key.shadow.radius=2.5;key.shadow.bias=-.0006;key.shadow.normalBias=.06;
Object.assign(key.shadow.camera,{left:-115,right:90,top:75,bottom:-75,near:1,far:420});
scene.add(key,key.target);

const glslOut="\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.028;";
const sky=new T.Mesh(new T.SphereGeometry(1500,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{c:{value:live.sky}},
  vertexShader:"varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader:`uniform vec3 c[4];varying vec3 d;void main(){float y=normalize(d).y;
    vec3 k=mix(c[3],c[2],smoothstep(0.,.13,y));k=mix(k,c[1],smoothstep(.09,.29,y));k=mix(k,c[0],smoothstep(.24,.58,y));
    gl_FragColor=vec4(k,1.);${glslOut}}`}));
sky.renderOrder=-10;scene.add(sky);

{ // stars thin out toward the horizon
  const pos=[],size=[];
  for(let i=0;i<900;i++){const a=rnd()*Math.PI*2,y=.12+rnd()*.85,r=Math.sqrt(1-y*y);pos.push(Math.cos(a)*r*1300,y*1300,Math.sin(a)*r*1300);size.push((1+rnd()*rnd()*3.2)*Math.min(1,(y-.05)*3))}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("size",new T.Float32BufferAttribute(size,1));
  const s=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:live.stars},
    vertexShader:"attribute float size;varying float s;void main(){s=size;gl_PointSize=size*1.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:"uniform float o;varying float s;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.96,.88,o*smoothstep(.5,.15,r)*min(1.,s*.6));}"}));
  s.renderOrder=-9;scene.add(s);
}

// planets melt into the sky on their dark side, the way an airbrush would leave them
function planet(r,x,y,z,squash,main,second){
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{a:{value:main},b:{value:second},l:{value:new T.Vector3(-.72,.5,.42).normalize()}},
    vertexShader:"varying vec3 n;varying vec3 p;void main(){n=normalize(mat3(modelMatrix)*normal);p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 a,b,l;varying vec3 n,p;void main(){float lit=smoothstep(-.12,.95,dot(normalize(n),l));
      float y=p.y+sin(p.x*3.+p.y*9.)*.012;float w=smoothstep(.0,.02,sin(y*19.)-.35)*.55+smoothstep(.0,.03,sin(y*43.+1.)-.6)*.3;
      vec3 k=mix(a,b,w*${squash.toFixed(2)});gl_FragColor=vec4(k*(.5+.5*lit),smoothstep(0.,.55,lit)*.94);${glslOut}}`});
  const o=new T.Mesh(new T.SphereGeometry(r,96,64),m);o.position.set(x,y,z);o.rotation.z=-.36;o.renderOrder=-8;scene.add(o);return o;
}
const GR=80,GP=new T.Vector3(128,128,-700),LIGHT=new T.Vector3(-.72,.5,.42).normalize();
planet(GR,GP.x,GP.y,GP.z,.7,live.planet,live.band);
planet(9,-60,232,-690,0,live.band,live.band);
{ // The rings are one flat disc. Each pixel asks whether the planet stands between it and the viewer (hidden)
  // or between it and the sun (in shadow), so they pass behind the globe exactly where they should.
  const g=new T.RingGeometry(GR*1.34,GR*2.05,220,1);
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{a:{value:live.band},b:{value:live.planet},c:{value:GP},l:{value:LIGHT}},
    vertexShader:"varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
    fragmentShader:`uniform vec3 a,b,c,l;varying vec3 w;const float R=${GR.toFixed(1)};void main(){
      vec3 d=normalize(w-cameraPosition),o=c-cameraPosition;float t=dot(o,d),miss=length(o-d*t);
      float front=t-sqrt(max(0.,R*R-miss*miss));
      float seen=length(w-cameraPosition)>front?smoothstep(R-.3,R+.5,miss):1.;
      vec3 k=c-w;float s=dot(k,l);float sun=s>0.?smoothstep(R*.94,R*1.03,length(k-l*s)):1.;
      float r=(length(k)/R-1.34)/.71;
      float g=smoothstep(0.,.05,r)*smoothstep(1.,.9,r)*smoothstep(.02,.035,abs(r-.58))*(.72+.28*sin(r*46.)*sin(r*17.+1.));
      gl_FragColor=vec4(mix(a,b,.25+.5*r)*mix(.25,1.,sun),seen*g*mix(.62,.3,r)*mix(.35,1.,sun));${glslOut}}`});
  const o=new T.Mesh(g,m);o.position.copy(GP);o.rotation.set(-1.27,0,-.32,"ZXY");o.renderOrder=-7;o.frustumCulled=false;scene.add(o);
}

/* ---------- land ---------- */

const groundMat=mat("#fff",{vertexColors:true});groundMat.color=live.ground;
const rockMat=stone("#fff");rockMat.color=live.rock;
const wave=(x,z)=>Math.sin(x*.021+z*.012)*Math.sin(z*.034+1.3)+Math.sin(x*.05-z*.03)*.35;
// a shallow dig: spoil heaped round the rim, sand still lying against the ring
function height(x,z){
  const r=Math.hypot(x,z*1.15),a=Math.atan2(z,x),far=Math.min(1,Math.max(0,(r-34)/90));
  const rim=Math.exp(-(((r-25-2.5*Math.sin(a*3+1))/4.5)**2))*(1.25+.6*Math.sin(a*5+2)+.3*Math.sin(a*11))*(z>4?.45:1);
  const drift=2.3*Math.exp(-(((x-9.5)/5)**2)-((z+1.5)/4)**2)+1.7*Math.exp(-(((x+10)/4)**2)-((z-.5)/3.2)**2);
  const ripple=.07*Math.sin(z*2.1+Math.sin(x*.35)*1.6+x*.3)*(.5+.5*Math.sin(x*.13+z*.09));
  return wave(x,z)*4.4*far-1.2*far+rim+drift+ripple*(1-far)+.18*Math.sin(x*.31+1)*Math.sin(z*.27);
}
{ // finer near the wheel, coarser toward the horizon
  const g=new T.PlaneGeometry(2,1,300,260),p=g.attributes.position,c=[];
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=.5-p.getY(i),x=850*(.1*u+.9*u**3),t0=1-1.5*v,z=-880*(.1*t0+.9*t0**3);
    const h=height(x,z);p.setXYZ(i,x,h,z);
    const t=.92+.08*Math.sin(z*.16+Math.sin(x*.03)*2.2)+.05*Math.sin(x*.7+z*.4);c.push(t,t,t);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(c,3));
  g.computeVertexNormals();mesh(g,groundMat).castShadow=false;
}
function put(name,m,x,z,k=1,turn=0,sink=0,tilt=0){const o=mesh(model(name),m);o.position.set(x,height(x,z)-sink,z);o.scale.setScalar(k);o.rotation.set(tilt*.6,turn,tilt);return o}
// rock carved by wind
[["spire",-46,-66,.95,.4],["stack",-33,-84,.9,2],["butte",-74,-112,1.15,1],["stack",50,-78,1,4.2],["spire",69,-104,1.1,3],
 ["butte",-150,-250,1.9,2.2],["spire",-112,-290,2.1,5],["butte",118,-270,1.8,.3],["spire",182,-320,2.4,1.2],["stack",30,-330,2.2,2],["butte",265,-350,2.3,4],["butte",-310,-370,2.8,5.4],["spire",-28,-360,1.5,.8]
].forEach(([n,x,z,k,t])=>put(n,rockMat,x,z,k,t,2.5*k));

/* ---------- what was found here ---------- */

const old=stone("#8d857b"),older=stone("#6b6a6e");
put("relic",old,31,-60,.82,-.75,2.2,.16);
[[62,-150,4.6,.5,.03],[74,-157,3.4,.62,-.05],[86,-150,2.1,.35,.2],[-19,-46,1.5,.5,-.09],[47,-44,1.2,-.35,.16]].forEach(([x,z,k,t,l])=>put("mono",older,x,z,k,t,k*1.1,l));
{const o=put("mono",old,15.5,8.5,.42,.9,-.2);o.rotation.set(1.46,.3,.9)}                     // a fallen piece

const HUB=10.6, wheel=new T.Group();wheel.position.y=HUB;wheel.rotation.set(-.035,.34,.0);scene.add(wheel);
mesh(model("ring"),stone("#9b9186"),wheel);
const at=(d,r)=>{const a=(180+d)*Math.PI/180;return [r*Math.cos(a),r*Math.sin(a)]};
const GLYPH="♈♉♊♋♌♍♎♏♐♑♒♓";
const plates=[],glyphs=[];
for(let i=0;i<12;i++){ // worn inlay at the bottom of each carved cell
  const s=new T.Shape(),a0=rad(180+i*30+1.9),a1=rad(180+i*30+28.1);s.absarc(0,0,9.62,a0,a1,false);s.absarc(0,0,8.32,a1,a0,true);
  const pl=mesh(new T.ShapeGeometry(s,24),mat(new T.Color(TINT[i%4]).lerp(new T.Color("#4a4744"),.45),{roughness:.8}),wheel);pl.castShadow=false;pl.position.z=.88;plates.push(pl);
  const g=mesh(new T.PlaneGeometry(1.2,1.2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,c=>{c.fillStyle="#fff";c.font='92px "Noto Sans Symbols","Noto Sans Symbols 2","DejaVu Sans","Segoe UI Symbol",sans-serif';c.textAlign="center";c.textBaseline="middle";c.fillText(GLYPH[i]+"\uFE0E",64,70)})}),wheel,false);
  const [x,y]=at(i*30+15,8.97);g.position.set(x,y,.92);glyphs.push(g);
}
{ // 64 scored marks, one per hexagram, starting from the December solstice
  const t=new T.InstancedMesh(new T.BoxGeometry(.3,.05,.05),mat(INK),64),m=new T.Object3D();
  for(let i=0;i<64;i++){const d=270+i*5.625,[x,y]=at(d,7.86);m.position.set(x,y,1.12);m.rotation.z=rad(180+d);m.scale.set(i%8?1:1.5,i%8?1:2,1);m.updateMatrix();t.setMatrixAt(i,m.matrix)}
  wheel.add(t);
}
const hub=mesh(new T.SphereGeometry(.62,40,28),mat("#0b0b10",{roughness:.22}),wheel);

const halo=c=>{const s=new T.Sprite(new T.SpriteMaterial({depthWrite:false,transparent:true,fog:false,blending:T.AdditiveBlending,map:paint(256,256,(x)=>{const g=x.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,c+"88");g.addColorStop(.3,c+"2c");g.addColorStop(1,c+"00");x.fillStyle=g;x.fillRect(0,0,256,256)})}));return s};
function marker(ball,c,size,glow){
  const g=new T.Group();wheel.add(g);g.visible=false;
  const lamp=new T.PointLight(c,0,15,1.6);g.add(lamp);lamp.position.z=1.4;
  const b=mesh(new T.SphereGeometry(size,48,32),ball,g,false);b.castShadow=true;
  const h=halo(c);h.scale.setScalar(glow);g.add(h);
  const spoke=mesh(new T.CylinderGeometry(.025,.025,1,8),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.7,fog:false}),wheel,false);spoke.visible=false;
  return {g,spoke,d:0,ball:b,lamp};
}
const S=marker(new T.MeshBasicMaterial({color:"#f3dcb0",fog:false}),"#e0a566",.86,8);
const M=marker(mat("#c9cdcb",{emissive:"#7f98a4",emissiveIntensity:.35}),"#9fc0cc",.68,5);
const beam=mesh(new T.CylinderGeometry(.018,.018,1,6),new T.MeshBasicMaterial({color:"#e9ddc6",transparent:true,opacity:.6,fog:false}),wheel,false);beam.visible=false;
const up=new T.Vector3(0,1,0);
function stretch(o,a,b){const v=b.clone().sub(a),l=v.length();o.position.copy(a).addScaledVector(v,.5);o.scale.set(1,Math.max(l,.001),1);o.quaternion.setFromUnitVectors(up,v.normalize())}
function place(k,d){k.d=d;const [x,y]=at(d,6.1);k.g.position.set(x,y,.9);k.g.visible=k.spoke.visible=true;k.lamp.intensity=k===S?95:45;stretch(k.spoke,new T.Vector3(0,0,.3),k.g.position)}
function join(){beam.visible=S.g.visible&&M.g.visible;if(beam.visible)stretch(beam,S.g.position,M.g.position)}

/* ---------- vessels, travellers, mist ---------- */

const hullMat=stone("#8f8a82",{roughness:.85});
const vessel=mesh(model("vessel"),hullMat);vessel.scale.setScalar(1.25);
{ // a few lit ports, the only sign that anyone is aboard
  const pos=[];for(let i=0;i<46;i++){const x=-14+rnd()*22,t=Math.max(0,(x+4)/19);pos.push(x,(rnd()-.4)*.9+.4*t,2.95-1.35*t+.15)}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));
  vessel.add(new T.Points(g,new T.PointsMaterial({color:"#ffdca6",size:1.6,sizeAttenuation:false,transparent:true,opacity:.75,fog:false})));
}
const lander=put("lander",hullMat,-17.5,-7,.72,-.5);
const lampGlow=halo("#ffd9a0");lampGlow.scale.setScalar(1.7);lampGlow.position.set(2.1,3.1,0);lander.add(lampGlow);
const lampLight=new T.PointLight("#ffcf94",14,14,1.6);lampLight.position.set(5,2,1);lander.add(lampLight);

// survey stakes, each with a small light, mark out the dig
for(let i=0;i<9;i++){const a=.32+i*.335,x=Math.cos(a)*(16.5+i%2),z=Math.sin(a)*13,y=height(x,z);
  mesh(new T.CylinderGeometry(.025,.025,1.5,6),INK).position.set(x,y+.7,z);const h=halo("#ffc98a");h.scale.setScalar(.75);h.position.set(x,y+1.5,z);scene.add(h)}

// two travellers, small enough to show how large it is
[[-4.6,9.6,.1],[-3.7,10.1,-.25]].forEach(([x,z,turn])=>{const g=new T.Group(),suit="#6d675f";scene.add(g);g.position.set(x,height(x,z),z);g.rotation.y=Math.PI+turn;g.scale.setScalar(.62);
  mesh(new T.CapsuleGeometry(.2,.55,6,16),suit,g).position.y=1.12;mesh(new T.SphereGeometry(.18,20,16),"#8d867a",g).position.y=1.72;
  mesh(new T.BoxGeometry(.34,.6,.2),"#3d3b3c",g).position.set(0,1.2,-.24);
  for(const s of [-1,1])mesh(new T.CapsuleGeometry(.075,.6,4,10),suit,g).position.set(s*.11,.4,0)});

// low mist, drifting between the layers of the land
const fogTex=paint(1024,256,(c,w,h)=>{for(let i=0;i<150;i++){const x=rnd()*w,y=h*(.45+.4*rnd()),r=30+rnd()*85;for(const o of [-w,0,w]){const g=c.createRadialGradient(x+o,y,0,x+o,y,r);g.addColorStop(0,"#ffffff18");g.addColorStop(1,"#ffffff00");c.fillStyle=g;c.fillRect(x+o-r,y-r,r*2,r*2)}}
  c.globalCompositeOperation="destination-in";const g=c.createLinearGradient(0,0,0,h);g.addColorStop(.05,"#0000");g.addColorStop(.6,"#000");g.addColorStop(.98,"#0000");c.fillStyle=g;c.fillRect(0,0,w,h)});
const mists=[[-16,9,.3],[-52,17,.6],[-95,26,.75],[-170,44,.8]].map(([z,h,o],i)=>{
  const t=fogTex.clone();t.wrapS=T.RepeatWrapping;t.repeat.x=1.4;t.offset.x=i*.37;t.needsUpdate=true;
  const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:o,fog:false});m.color=live.sky[3];
  const x=new T.Mesh(new T.PlaneGeometry(420-z*2,h),m);x.position.set(0,h*.3,z);x.renderOrder=5+i*-1;scene.add(x);return t});

/* ---------- framing ---------- */

// keeps the camera level so verticals stay upright, and slides the view to sit in the free part of the page
const EYE=3.6,view={x:0,y:0,d:60},goal={...view};let W=1,H=1;
function frame(snap){
  W=innerWidth;H=innerHeight;gl.setSize(W,H,false);camera.aspect=W/H;
  const f=H/2/Math.tan(rad(16)),wide=W>=900,read=document.body.classList.contains("read");
  const panel=document.getElementById("console").offsetHeight;
  let x0=0,x1=W,y0=0,y1=H;
  if(wide&&read){x1=W-document.getElementById("sheet").offsetWidth;y0=H*.09;y1=Math.max(H*.6,H-panel-45)}
  else if(wide){x0=W*.36;y0=H*.04;y1=H*.9}
  else{y0=H*.14;y1=Math.max(H*.5,H-panel-42)}
  const r=Math.min((x1-x0)*.43,(y1-y0)*(wide&&read?.38:.41));
  goal.d=Math.max(30,10*f/r);goal.x=(x0+x1)/2;goal.y=(y0+y1)/2-r*.12;
  if(snap)Object.assign(view,goal);
}
const mouse={x:0,y:0,tx:0,ty:0};
addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mouse.tx=e.clientX/innerWidth-.5;mouse.ty=e.clientY/innerHeight-.5}});
function aim(){
  const f=H/2/Math.tan(rad(16)),yaw=mouse.x*.16,h=EYE-mouse.y*2.2;
  camera.position.set(Math.sin(yaw)*view.d,h,Math.cos(yaw)*view.d);camera.lookAt(0,h,0);
  camera.setViewOffset(W,H,W/2-view.x,H/2-(HUB-h)/view.d*f-view.y,W,H);
  scene.fog.near=view.d-8;scene.fog.far=view.d+620;
}

/* ---------- motion ---------- */

let run=null;                     // the cast in progress
const ease=t=>1-(1-t)**4, soft=t=>t*t*(3-2*t);
function settle(sun,moon){place(S,sun);if(moon!=null)place(M,moon);join();glow()}
function glow(){plates.forEach((p,i)=>{
  const on=[S,M].some(k=>k.g.visible&&Math.floor(k.d/30)===i);
  p.material.emissive.set(TINT[i%4]);p.material.emissiveIntensity=on?.85:.03;
  glyphs[i].material.color.set(on?"#fff0d2":"#b9ac98");glyphs[i].material.opacity=on?1:.78})}
window.World={cast(sun,moon,fresh){
  if(run)run.end();
  if(fresh){M.g.visible=M.spoke.visible=false;beam.visible=false}
  palette(ELEMENTS[Math.floor((moon??sun)/30)%4]);
  if(still.matches){mixT=1;blend(1);settle(sun,moon);wake();return Promise.resolve()}
  return new Promise(done=>{
    const move=[];if(fresh)move.push([S,S.g.visible?S.d:0,sun]);if(moon!=null)move.push([M,S.d,moon]);
    const legs=move.map(([k,a,b])=>[k,a,((b-a)%360+360)%360+720]);
    run={t:0,legs,end(){clearTimeout(run.guard);run=null;settle(sun,moon);done()}};
    // a hidden tab stops drawing, so never leave the reading waiting on a frame
    run.guard=setTimeout(()=>run&&run.end(),4200);
  });
}};
function blend(t){live.sky.forEach((c,i)=>c.lerpColors(from.sky[i],to.sky[i],t));keys.forEach(k=>live[k].lerpColors(from[k],to[k],t));live.stars.value=from.stars+(to.stars-from.stars)*t;tint()}
function tint(){hemi.color.copy(live.shade);hemi.groundColor.copy(live.ground);key.color.copy(live.key);scene.fog.color.copy(live.sky[3])}
tint();glow();

const clock={last:0,t:0};
function craft(t){
  // the vessel hangs behind the wheel and barely moves
  vessel.position.set(-37+Math.sin(t*.017)*9,27+Math.sin(t*.11)*.5,-105);vessel.rotation.set(.1,.24,.035+Math.sin(t*.07)*.008);
  mists.forEach((m,i)=>m.offset.x=i*.37+t*(.0011-.0002*i));
  const breath=.85+.15*Math.sin(t*.9);lampGlow.material.opacity=breath;S.ball.scale.setScalar(1+Math.sin(t*1.1)*.015);
}
function step(dt){
  clock.t+=dt;craft(clock.t);
  if(mixT<1){mixT=Math.min(1,mixT+dt/2.8);blend(soft(mixT))}
  if(run){run.t=Math.min(1,run.t+dt/3.1);for(const [k,a,span] of run.legs)place(k,(a+span*ease(run.t))%360);join();glow();if(run.t>=1)run.end()}
  const k=1-Math.exp(-dt*2.6);for(const n in goal)view[n]+=(goal[n]-view[n])*k;
  mouse.x+=(mouse.tx-mouse.x)*k;mouse.y+=(mouse.ty-mouse.y)*k;
}
function tick(now){
  if(still.matches)return;
  step(Math.min(.05,(now-clock.last)/1000));clock.last=now;aim();gl.render(scene,camera);requestAnimationFrame(tick);
}
// with reduced motion the world is a still picture, redrawn only when something changes
function wake(){if(still.matches){craft(0);frame(true);aim();gl.render(scene,camera)}}
function resize(){frame(still.matches);wake()}
new ResizeObserver(resize).observe(document.getElementById("console"));
new MutationObserver(resize).observe(document.body,{attributes:true,attributeFilter:["class"]});
addEventListener("resize",()=>{frame(true);wake()});
still.addEventListener("change",()=>{if(still.matches)wake();else requestAnimationFrame(tick)});
frame(true);craft(0);aim();
if(still.matches)wake();else requestAnimationFrame(t=>{clock.last=t;tick(t)});

// printed-paper grain over the picture
const n=paint(160,160,(c,w,h)=>{const d=c.createImageData(w,h);for(let i=0;i<d.data.length;i+=4){const v=Math.random()<.5?0:255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=Math.random()*11}c.putImageData(d,0,0)});
document.getElementById("grain").style.backgroundImage=`url(${n.image.toDataURL()})`;
})();
