// The world behind the wheel: a real-time 3D landscape built entirely in code.
// Style homage to Dan McPharlin: airbrushed skies, coloured shadows, banded rock, striped spacecraft.
// Exposes window.World = {cast(sun, moon, fresh) -> Promise}, or leaves it undefined without WebGL.
(()=>{
if(!window.THREE)return;
const canvas=document.getElementById("world");
let gl;
try{gl=new THREE.WebGLRenderer({canvas,antialias:true})}catch(e){document.body.classList.add("no3d");return}
const T=THREE, still=matchMedia("(prefers-reduced-motion:reduce)");
gl.setPixelRatio(Math.min(devicePixelRatio,1.75));
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;

/* ---------- palettes: one for arrival, one per element ---------- */

// sky runs zenith to horizon; css colours drive the page around the scene
const P={
  idle: {sky:["#173f52","#3f8288","#f0a987","#fbd9ab"],ground:"#d9744f",rock:"#b5523f",key:"#ffd9a8",shade:"#6a5a9a",planet:"#e8785a",band:"#f6c592",stars:.35,css:["#f3e3cf","#33203a","#a63a24"]},
  Fire: {sky:["#4a1838","#b03345","#f0813f","#ffd680"],ground:"#b93a35",rock:"#7d2740",key:"#ffc27a",shade:"#7b3f86",planet:"#ffb04f",band:"#e8553c",stars:.3,css:["#ffe2b8","#3b1230","#a82a2c"]},
  Earth:{sky:["#234a45","#6b9a80","#d9c98a","#f6e6b4"],ground:"#c98f3f",rock:"#96603a",key:"#fff0bf",shade:"#4f6f74",planet:"#4f8f86",band:"#e9d9a0",stars:.12,css:["#efe6c0","#26352c","#8a4a16"]},
  Air:  {sky:["#2b55a0","#7db4d8","#f2c3cd","#ffe6da"],ground:"#e09aa2",rock:"#a8688f",key:"#fff1dc",shade:"#6f7fd0",planet:"#f4efe2",band:"#ef8f8f",stars:.12,css:["#fbe6e4","#27305c","#a33352"]},
  Water:{sky:["#0c1838","#17496e","#3f9a9c","#b9e4c4"],ground:"#2a6a7c",rock:"#234a70",key:"#d6f5e0",shade:"#3a4a9c",planet:"#dfe9d2",band:"#6fb7ac",stars:.95,css:["#d8ecdd","#10263f","#0f6070"]}
};
const ELEMENTS=["Fire","Earth","Air","Water"], TINT=["#e2572f","#c79a3b","#7fb3cf","#2c7a86"];
const BONE="#efe4cf", INK="#2c2140", RUST="#d9512c", OCHRE="#eda63a", TEAL="#2f8f93";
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

const scene=new T.Scene(), camera=new T.PerspectiveCamera(32,1,1,2000);
scene.fog=new T.Fog(live.sky[3],70,520);
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:1,metalness:0,...o});
function mesh(geo,m,parent=scene,shadow=true){const x=new T.Mesh(geo,typeof m==="string"?mat(m):m);x.castShadow=x.receiveShadow=shadow;parent.add(x);return x}
function shape(points){const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s}
const slab=(pts,depth,bevel=.08)=>{const g=new T.ExtrudeGeometry(shape(pts),{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});g.translate(0,0,-depth/2);return g};
function arc(r0,r1,a0,a1,depth,bevel=.06){
  const s=new T.Shape();s.absarc(0,0,r1,a0,a1,false);
  if(a1-a0>6.28){const h=new T.Path();h.absarc(0,0,r0,0,Math.PI*2,true);s.holes.push(h)}else{s.absarc(0,0,r0,a1,a0,true);s.closePath()}
  return new T.ExtrudeGeometry(s,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:a1-a0>1?96:14});
}
function paint(w,h,fn){const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}

/* ---------- light, sky, planet ---------- */

const hemi=new T.HemisphereLight(live.shade,live.ground,2.3);scene.add(hemi);
const key=new T.DirectionalLight(live.key,3.3);key.position.set(-46,34,40);key.target.position.set(4,6,0);
key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=2.5;key.shadow.bias=-.0006;key.shadow.normalBias=.06;
Object.assign(key.shadow.camera,{left:-60,right:60,top:45,bottom:-45,near:1,far:190});
scene.add(key,key.target);
const sunDir=key.position.clone().normalize();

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
    fragmentShader:`uniform vec3 a,b,l;varying vec3 n,p;void main(){float lit=smoothstep(-.25,.85,dot(normalize(n),l));
      float y=p.y+sin(p.x*3.+p.y*9.)*.012;float w=smoothstep(.0,.02,sin(y*19.)-.35)*.55+smoothstep(.0,.03,sin(y*43.+1.)-.6)*.3;
      vec3 k=mix(a,b,w*${squash.toFixed(2)});gl_FragColor=vec4(k*(.72+.36*lit),lit);${glslOut}}`});
  const o=new T.Mesh(new T.SphereGeometry(r,96,64),m);o.position.set(x,y,z);o.rotation.z=-.36;o.renderOrder=-8;scene.add(o);return o;
}
const giant=planet(118,120,196,-700,1,live.planet,live.band);
planet(17,-88,262,-690,0,live.band,live.band);
{ // ring system, drawn as two halves so the planet sits inside it
  const make=(t0,order)=>{const g=new T.RingGeometry(150,216,160,1,t0,Math.PI);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{a:{value:live.band},b:{value:live.planet}},
      vertexShader:"varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`uniform vec3 a,b;varying vec2 p;void main(){float r=(length(p)-150.)/66.;float g=smoothstep(.0,.03,r)*smoothstep(1.,.96,r)*smoothstep(.025,.04,abs(r-.56));
        gl_FragColor=vec4(mix(a,b,smoothstep(.2,.9,r)*.6),g*mix(.92,.45,r));${glslOut}}`});
    const o=new T.Mesh(g,m);o.position.copy(giant.position);o.rotation.set(-1.2,.26,0,"ZXY");o.rotation.z=.0;o.renderOrder=order;scene.add(o)};
  make(0,-8.5);make(Math.PI,-7);
}

/* ---------- land ---------- */

const groundMat=mat("#fff",{vertexColors:true}),rockMat=mat("#fff",{vertexColors:true}),farMat=mat("#fff",{vertexColors:true});
groundMat.color=live.ground;rockMat.color=live.rock;farMat.color=live.rock;
{
  const g=new T.PlaneGeometry(1600,900,200,150);g.rotateX(-Math.PI/2);g.translate(0,0,-330);
  const p=g.attributes.position,c=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),far=Math.min(1,Math.max(0,(r-42)/90));
    const h=(Math.sin(x*.021+z*.012)*Math.sin(z*.034+1.3)+Math.sin(x*.05-z*.03)*.35)*4.2*far;
    p.setY(i,h-1.2*far);
    const v=.94+.1*Math.sin(z*.16+Math.sin(x*.03)*2.2)*far+(h>0?h*.012:0);c.push(v,v,v);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
  const o=mesh(g,groundMat);o.castShadow=false;
}
// wind-turned rock: a lathe with strata, each band a flat tone
function rock(x,z,r,h,lip,m=rockMat){
  const pts=[],rows=64;
  for(let i=0;i<=rows;i++){const t=i/rows;
    const foot=Math.exp(-t*7)*.9, cap=lip*Math.exp(-(((t-.86)/.09)**2)), wear=.028*Math.sin(t*26+x)+.012*Math.sin(t*70);
    const top=t>.93?Math.sqrt(Math.max(0,1-((t-.93)/.07)**2)):1;
    pts.push(new T.Vector2(Math.max(.001,r*(.62+foot+cap+wear)*top),t*h))}
  const g=new T.LatheGeometry(pts,56),p=g.attributes.position,c=[],a=rnd()*6;
  for(let i=0;i<p.count;i++){
    const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),th=Math.atan2(Z,X),q=1+.13*Math.sin(th*2+a)+.06*Math.sin(th*5+Y*.12+a);
    p.setX(i,X*q);p.setZ(i,Z*q*.85);
    const b=Math.floor(i%(rows+1)/rows*19),v=[1,1.25,.72,1.1,1.75,.85,1.3][(b*5+Math.floor(a))%7];c.push(v,v>1.7?2.6:v,v>1.7?2.3:v*.94);
  }
  g.setAttribute("color",new T.Float32BufferAttribute(c,3));g.computeVertexNormals();
  const o=mesh(g,m);o.position.set(x,-1.5,z);o.rotation.y=a;return o;
}
rock(-44,-62,7,33,.5);rock(-31,-74,4.4,21,.7);rock(-60,-88,9,47,.32);rock(52,-70,6,26,.62);rock(66,-92,10,41,.4);
[[-150,-250,24,64],[-104,-290,17,88],[-215,-300,34,52],[120,-260,20,58],[182,-310,30,96],[260,-330,42,60],[-20,-340,26,40],[40,-360,15,54],[-300,-360,40,90]].forEach(([x,z,r,h],i)=>rock(x,z,r,h,.2+(i%4)*.14,farMat));
[[-23,14,1.3],[-19.6,17,.6],[24,11,.9],[30,-9,2.1],[-29,-14,2.4]].forEach(([x,z,r])=>{const o=mesh(new T.SphereGeometry(r,24,16),rockMat);o.geometry.setAttribute("color",new T.Float32BufferAttribute(new Array(o.geometry.attributes.position.count*3).fill(1.15),3));o.scale.y=.72;o.position.set(x,r*.35,z)});

// older structures on the plain: something was here first
{
  const dome=mesh(new T.SphereGeometry(13,64,40),BONE);dome.position.set(-92,3,-135);
  const belt=mesh(new T.CylinderGeometry(13.15,13.15,2.2,64,1,true),mat(RUST,{side:T.DoubleSide}));belt.position.set(-92,6,-135);belt.scale.set(.975,1,.975);
  [[84,-150,46],[94,-156,34],[101,-161,22]].forEach(([x,z,h],i)=>{const o=mesh(new T.BoxGeometry(5.5,h,5.5),i?BONE:INK);o.position.set(x,h/2-1,z);o.rotation.y=.5;
    const s=mesh(new T.BoxGeometry(5.6,1.8,5.6),[RUST,OCHRE,TEAL][i]);s.position.set(x,h-5,z);s.rotation.y=.5});
}

/* ---------- the wheel ---------- */

const HUB=13.2, wheel=new T.Group();wheel.position.y=HUB;wheel.rotation.y=.3;scene.add(wheel);
mesh(arc(7.5,10,0,Math.PI*2,1.7,.14),BONE,wheel).position.z=-.85;
mesh(new T.CylinderGeometry(10.2,10.2,.5,128,1,true),mat(RUST,{side:T.DoubleSide}),wheel).rotation.x=Math.PI/2;
const at=(d,r)=>{const a=(180+d)*Math.PI/180;return [r*Math.cos(a),r*Math.sin(a)]};
const GLYPH="♈♉♊♋♌♍♎♏♐♑♒♓";
const plates=[],glyphs=[];
for(let i=0;i<12;i++){
  const a0=(180+i*30+1.1)*Math.PI/180,a1=(180+i*30+28.9)*Math.PI/180;
  plates.push(mesh(arc(8.25,9.75,a0,a1,.12,.03),mat(TINT[i%4]),wheel));plates[i].position.z=.98;
  const g=mesh(new T.PlaneGeometry(1.35,1.35),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,128,(c)=>{c.fillStyle=i%4===1||i%4===2?INK:"#fff3dc";c.font='100px "Noto Sans Symbols","Noto Sans Symbols 2","DejaVu Sans","Segoe UI Symbol",sans-serif';c.textAlign="center";c.textBaseline="middle";c.fillText(GLYPH[i]+"\uFE0E",64,70)})}),wheel,false);
  const [x,y]=at(i*30+15,9);g.position.set(x,y,1.17);glyphs.push(g);
}
{ // 64 ticks, one per hexagram, starting from the December solstice
  const t=new T.InstancedMesh(new T.BoxGeometry(.36,.07,.1),mat(INK),64),m=new T.Object3D();
  for(let i=0;i<64;i++){const d=270+i*5.625,[x,y]=at(d,7.86);m.position.set(x,y,1);m.rotation.z=(180+d)*Math.PI/180;m.scale.set(i%8?1:1.6,i%8?1:2.2,1);m.updateMatrix();t.setMatrixAt(i,m.matrix)}
  wheel.add(t);
}
// cradle and stepped plinth
const rad=x=>x*Math.PI/180;
mesh(arc(10.45,12.1,rad(228),rad(312),3.4,.12),BONE,wheel).position.z=-1.7;
mesh(arc(10.9,11.5,rad(229),rad(311),3.7,.02),RUST,wheel).position.z=-1.85;
[[13,.55],[11,.55],[9,.7]].forEach(([r,h],i)=>{const o=mesh(new T.CylinderGeometry(r,r+.25,h,96),i===1?OCHRE:BONE);o.position.y=.27+i*.55});
[[17,18,.9],[21,21.5,.9]].forEach(([a,b,v])=>{const o=mesh(new T.RingGeometry(a,b,128),mat(BONE,{transparent:true,opacity:v}));o.rotation.x=-Math.PI/2;o.position.y=.04;o.castShadow=false});
// hub
const hub=mesh(new T.SphereGeometry(.85,40,28),INK,wheel);
mesh(new T.TorusGeometry(1.35,.09,12,64),OCHRE,wheel);

const halo=c=>{const s=new T.Sprite(new T.SpriteMaterial({depthWrite:false,transparent:true,fog:false,blending:T.AdditiveBlending,map:paint(256,256,(x)=>{const g=x.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,c+"cc");g.addColorStop(.35,c+"44");g.addColorStop(1,c+"00");x.fillStyle=g;x.fillRect(0,0,256,256)})}));return s};
function marker(ball,c,size,glow){
  const g=new T.Group();wheel.add(g);g.visible=false;
  const b=mesh(new T.SphereGeometry(size,48,32),ball,g,false);b.castShadow=true;
  const h=halo(c);h.scale.setScalar(glow);g.add(h);
  const spoke=mesh(new T.CylinderGeometry(.07,.07,1,10),new T.MeshBasicMaterial({color:c,fog:false}),wheel,false);spoke.visible=false;
  return {g,spoke,d:0,ball:b};
}
const S=marker(new T.MeshBasicMaterial({color:"#ffcf5a",fog:false}),"#ffb03a",1.18,7);
const M=marker(mat("#eef2f0",{emissive:"#8fb4c8",emissiveIntensity:.45}),"#a9d8ea",.92,4.6);
const beam=mesh(new T.CylinderGeometry(.05,.05,1,8),new T.MeshBasicMaterial({color:"#fff6df",transparent:true,opacity:.85,fog:false}),wheel,false);beam.visible=false;
const up=new T.Vector3(0,1,0);
function stretch(o,a,b){const v=b.clone().sub(a),l=v.length();o.position.copy(a).addScaledVector(v,.5);o.scale.set(1,Math.max(l,.001),1);o.quaternion.setFromUnitVectors(up,v.normalize())}
function place(k,d){k.d=d;const [x,y]=at(d,6.1);k.g.position.set(x,y,.9);k.g.visible=k.spoke.visible=true;stretch(k.spoke,new T.Vector3(0,0,.3),k.g.position)}
function join(){beam.visible=S.g.visible&&M.g.visible;if(beam.visible)stretch(beam,S.g.position,M.g.position)}

/* ---------- spacecraft ---------- */

// hull paint: u runs round the body, v from tail to nose
function livery(a,b,c){return paint(1024,1024,(x,w,h)=>{
  const row=(y0,y1,col)=>{x.fillStyle=col;x.fillRect(0,h*(1-y1),w,h*(y1-y0))};
  row(0,1,BONE);row(0,.1,INK);row(.17,.3,a);row(.31,.335,a);row(.35,.36,a);row(.62,.66,b);row(.67,.71,c);row(.72,.76,a);row(.93,1,a);
  for(let i=0;i<32;i++)if(i%2){x.fillStyle=INK;x.fillRect(i*w/32,h*.56,w/32,h*.02);x.fillRect((i-1)*w/32,h*.54,w/32,h*.02)}
  x.strokeStyle="#2c214055";x.lineWidth=2;
  [.42,.5,.81,.88].forEach(y=>{x.beginPath();x.moveTo(0,h*(1-y));x.lineTo(w,h*(1-y));x.stroke()});
  for(let i=0;i<8;i++){x.beginPath();x.moveTo(i*w/8,h*.09);x.lineTo(i*w/8,h*.63);x.stroke()}
  x.fillStyle=INK;for(let i=0;i<26;i++)x.fillRect(w*(i/26),h*.165,14,9);
})}
function ship(a,b,c,kind){
  const g=new T.Group();
  const prof=kind==="hauler"
    ?[[0,-7],[1.25,-7],[1.5,-6.6],[1.5,-5.6],[2.05,-5],[2.25,-2],[2.2,1.5],[1.9,3.6],[1.35,5.4],[.75,6.6],[.3,7.05],[0,7.15]]
    :[[0,-4],[1,-4],[1.7,-3.2],[1.95,-1.6],[1.8,.4],[1.35,2.2],[.7,3.7],[.22,4.4],[0,4.5]];
  const curve=new T.SplineCurve(prof.slice(1,-1).map(p=>new T.Vector2(...p))).getPoints(60);
  const y0=prof[0][1],y1=prof[prof.length-1][1],pts=[new T.Vector2(.001,y0),...curve,new T.Vector2(.001,y1)];
  const geo=new T.LatheGeometry(pts,64),uv=geo.attributes.uv,p=geo.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setY(i,(p.getY(i)-y0)/(y1-y0));
  geo.rotateZ(-Math.PI/2);geo.scale(1,.82,1.06);
  mesh(geo,mat("#fff",{map:livery(a,b,c),roughness:.75}),g);
  const L=kind==="hauler"?1:.68;
  // canopy, dorsal fin, stub wings, belly tanks, engines
  const can=mesh(new T.SphereGeometry(1,32,20),mat("#1c2b45",{roughness:.25,metalness:.1}),g);can.scale.set(1.7*L,.62*L,.8*L);can.position.set(3.4*L,1.28*L,0);
  const fin=mesh(slab([[-6.8,.9],[-3,1.2],[-4.9,4.4],[-6.6,4.4]],.22),a,g);fin.scale.set(L,L,1);
  const tip=mesh(slab([[-6.6,3.5],[-4.36,3.5],[-4.9,4.42],[-6.62,4.42]],.27),INK,g);tip.scale.set(L,L,1);
  for(const s of [-1,1]){
    const wing=mesh(slab([[-5.6,1.2],[.6,1.5],[-2.3,5.6],[-5.2,5.6]],.2),BONE,g);wing.rotation.x=s*Math.PI/2+(s>0?.12:-.12);wing.scale.set(L,L,1);wing.position.y=-.2;
    const mark=mesh(slab([[-5.35,4.1],[-1.3,4.1],[-1.95,5],[-5.28,5]],.26),b,g);mark.rotation.copy(wing.rotation);mark.scale.copy(wing.scale);mark.position.y=-.2;
    const pod=mesh(new T.CapsuleGeometry(.55*L,3.6*L,8,24),c,g);pod.rotation.z=Math.PI/2;pod.position.set(-2.8*L,-1.05*L,s*1.7*L);
    const jet=mesh(new T.CylinderGeometry(.62*L,.82*L,1.6*L,32,1,true),mat(INK,{side:T.DoubleSide}),g);jet.rotation.z=-Math.PI/2;jet.position.set(-6.9*L,-.1,s*1.05*L);
    const hot=mesh(new T.CircleGeometry(.6*L,24),new T.MeshBasicMaterial({color:"#ffd58a",fog:false}),g,false);hot.rotation.y=-Math.PI/2;hot.position.set(-7.2*L,-.1,s*1.05*L);
  }
  scene.add(g);return g;
}
const hero=ship(RUST,OCHRE,TEAL,"hauler");hero.scale.setScalar(1.15);
const landed=ship(TEAL,RUST,OCHRE,"shuttle");landed.scale.setScalar(.8);landed.position.set(-18.5,3.1,-13);landed.rotation.y=-.45;
for(const [x,z] of [[2,0],[-2,1.5],[-2,-1.5]]){const l=mesh(new T.CylinderGeometry(.09,.13,2.7,10),INK,landed);l.position.set(x,-2.35,z);const f=mesh(new T.CylinderGeometry(.5,.6,.16,20),INK,landed);f.position.set(x,-3.72,z)}
// a convoy far off, each with a vapour trail
const convoy=new T.Group();scene.add(convoy);
[[0,0,0],[-26,-6,8],[-44,7,-6]].forEach(([x,y,z],i)=>{const s=ship([OCHRE,RUST,TEAL][i],TEAL,RUST,"hauler");convoy.add(s);s.scale.setScalar(.9);s.position.set(x,y,z);
  const t=new T.Mesh(new T.PlaneGeometry(120,1.1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,fog:false,color:"#fff3dd",map:paint(256,8,(c)=>{const g=c.createLinearGradient(0,0,256,0);g.addColorStop(0,"#fff0");g.addColorStop(1,"#fffb");c.fillStyle=g;c.fillRect(0,0,256,8)})}));t.position.set(x-68,y,z);convoy.add(t)});

// two travellers, for scale
[[-5.6,13,RUST],[-4.2,13.6,OCHRE]].forEach(([x,z,c],i)=>{const g=new T.Group();scene.add(g);g.position.set(x,0,z);g.rotation.y=2.6+i*.4;
  mesh(new T.CapsuleGeometry(.24,.5,6,16),c,g).position.y=1.12;mesh(new T.SphereGeometry(.25,20,16),BONE,g).position.y=1.78;
  const v=mesh(new T.SphereGeometry(.17,16,12),INK,g);v.position.set(0,1.79,.13);
  mesh(new T.BoxGeometry(.4,.55,.24),BONE,g).position.set(0,1.2,-.3);
  for(const s of [-1,1])mesh(new T.CapsuleGeometry(.1,.55,4,10),c,g).position.set(s*.13,.4,0)});

/* ---------- framing ---------- */

// keeps the camera level so verticals stay upright, and slides the view to sit in the free part of the page
const EYE=5.2,view={x:0,y:0,d:60},goal={...view};let W=1,H=1;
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
  scene.fog.near=view.d+15;scene.fog.far=view.d+430;
}

/* ---------- motion ---------- */

let run=null;                     // the cast in progress
const ease=t=>1-(1-t)**4, soft=t=>t*t*(3-2*t);
function settle(sun,moon){place(S,sun);if(moon!=null)place(M,moon);join();glow()}
function glow(){plates.forEach((p,i)=>{const on=[S,M].some(k=>k.g.visible&&Math.floor(k.d/30)===i);p.position.z=on?1.3:.98;glyphs[i].position.z=on?1.5:1.17;p.material.emissive.set(TINT[i%4]);p.material.emissiveIntensity=on?.55:.12;p.scale.setScalar(on?1.035:1)})}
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
  const p=(t*.006+.34)%1;                                    // one slow crossing every few minutes
  hero.position.set(-92+p*200,16.6+Math.sin(t*.35)*.4+p*5,-34-p*10);hero.rotation.set(Math.sin(t*.27)*.05+.22,.2,.06);
  convoy.position.set(230-((t*3.2+150)%560),96,-260);convoy.rotation.y=Math.PI;
  hub.rotation.y=t*.3;S.ball.scale.setScalar(1+Math.sin(t*1.6)*.025);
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
