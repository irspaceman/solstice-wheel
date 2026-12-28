// The six places the wheel can stand: a desert, a plain under a dark planet, an asteroid in its belt, deep space, a misty moor and a summit above the clouds.
// Style homage to Dan McPharlin: black sky, one cold edge of light, sponged shadow, few forms.
(window.VIEWS??={}).build=canvas=>{
const T=THREE,root=document.documentElement,rad=x=>x*Math.PI/180,still=matchMedia("(prefers-reduced-motion:reduce)");
const gl=new T.WebGLRenderer({canvas,antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,1.75));gl.setClearColor("#000");
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
// nothing that casts a shadow moves by itself, so shadows are drawn again only when the wheel turns or the place changes
gl.shadowMap.autoUpdate=false;const reshade=()=>{gl.shadowMap.needsUpdate=true};canvas.addEventListener("webglcontextrestored",reshade);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.5,4000);
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const V=(...a)=>new T.Vector3(...a);
// the thin light along every edge takes its colour from the element of the cast
const EDGE={idle:"#a9dbe4",Fire:"#e6ab88",Earth:"#d6cc98",Air:"#b4c6ee",Water:"#78c4bd"},ELEMENTS=["Fire","Earth","Air","Water"];
const edge=new T.Color(EDGE.idle),edgeFrom=edge.clone(),edgeTo=edge.clone();let mixT=1;
function paint(w,h,fn,data){const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;return t}

const NOISE=`float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;

/* Painted shadow. Light is not faded out smoothly: it breaks up into sponged grain, passes through a cool tint
   and drops to black. Each edge between tones is roughened by noise fixed to the object, so it never shimmers. */
function ink(m,o={}){
  const u={fq:{value:o.freq||1},tint:{value:new T.Color(o.tint||"#3d5a78")},cutA:{value:o.dark??.2},cutB:{value:o.light??.62},rough:{value:o.rough??.5}};
  m.onBeforeCompile=p=>{Object.assign(p.uniforms,u);
    p.vertexShader=p.vertexShader.replace("#include <common>","#include <common>\nvarying vec3 vInk;").replace("#include <begin_vertex>",`#include <begin_vertex>\nvInk=position${o.inst?"+instanceMatrix[3].xyz":""};`);
    p.fragmentShader=p.fragmentShader.replace("#include <common>",`#include <common>\nvarying vec3 vInk;uniform float fq,cutA,cutB,rough;uniform vec3 tint;${NOISE}`).replace("#include <opaque_fragment>",`{
      vec3 q=vInk*fq;float alb=max(dot(diffuseColor.rgb,vec3(.3,.6,.1)),.02),lum=dot(outgoingLight,vec3(.3,.6,.1)),L=lum/alb;
      float far=clamp(1.-max(fwidth(q.x),max(fwidth(q.y),fwidth(q.z)))*9.,.0,1.);          // grain eases off before it could alias
      float sponge=(fbm(q*2.2)-.48)*.9+(fbm(q*13.)-.48)*1.5*far;
      float a=smoothstep(cutA-.07,cutA+.07,L+sponge*rough),b=smoothstep(cutB-.16,cutB+.16,L+sponge*rough*.8);
      vec3 hue=outgoingLight/max(lum,.001)*alb;
      vec3 dim=mix(hue,tint*(alb*1.9+.05),.62)*.42;
      outgoingLight=mix(mix(vec3(.004,.004,.007)+hue*.012,dim,a),hue*min(.78+.3*L,1.7),b);
      outgoingLight*=1.-.2*smoothstep(.1,.35,sponge)*b;outgoingLight+=totalEmissiveRadiance;
    }\n#include <opaque_fragment>`)};
  return m}

/* models from Blender: rows of vertices whose faces are joined up here */
function unpack(d,skip=1){                                            // skip: keep only every nth vertex, for things seen small
  if(skip>1){const p=new Int16Array(Uint8Array.from(atob(d.p),c=>c.charCodeAt(0)).buffer),c=atob(d.c),C=d.cols/skip,N=Math.floor((d.rows-1)/skip)+1,P=[],K=[];
    for(let j=0;j<N;j++)for(let i=0;i<C;i++){const k=(j===N-1?d.rows-1:j*skip)*d.cols+i*skip;P.push(p[k*3],p[k*3+1],p[k*3+2]);K.push(c[k])}
    d={...d,cols:C,rows:N,p:btoa(String.fromCharCode(...new Uint8Array(new Int16Array(P).buffer))),c:btoa(K.join(""))}}
  const buf=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer,g=new T.BufferGeometry(),{cols:C,rows:N}=d,c=new Uint8Array(buf(d.c)),rgb=new Float32Array(c.length*3),ix=[];
  g.setAttribute("position",new T.BufferAttribute(Float32Array.from(new Int16Array(buf(d.p)),v=>v/32767*d.size),3));
  c.forEach((v,i)=>rgb.fill(v/200,i*3,i*3+3));g.setAttribute("color",new T.BufferAttribute(rgb,3));
  for(let j=0;j<(d.wrap?N:N-1);j++)for(let i=0;i<C;i++){const n=(i+1)%C,k=(j+1)%N,a=j*C+i,b=j*C+n,e=k*C+n,f=k*C+i;d.flip?ix.push(a,e,b,a,f,e):ix.push(a,b,e,a,e,f)}
  g.setIndex(ix);g.computeVertexNormals();return g}
const geo=unpack(SKETCH.wheel),rocks=[1,5].flatMap(n=>["rock1","rock2","rock3"].map(k=>unpack(SKETCH[k],n)));
const STONE="#b3a796",wheel=new T.Group();scene.add(wheel);
const ring=new T.Mesh(geo,ink(new T.MeshStandardMaterial({color:STONE,roughness:1,vertexColors:true}),{freq:1.5}));ring.castShadow=ring.receiveShadow=true;wheel.add(ring);
const at=(g,r)=>[r*Math.cos(rad(180+g)),r*Math.sin(rad(180+g))],glyphs=[];
{const cols=1100,r0=7.45,dr=2.6/99,p=geo.attributes.position,face=(x,y)=>{const u=Math.round(((Math.atan2(y,x)/Math.PI/2+1)%1)*cols)%cols,j=Math.round((Math.hypot(x,y)-r0)/dr);return p.getZ(j*cols+u)};
for(let i=0;i<12;i++){const [x,y]=at(i*30+15,8.93),g=new T.PlaneGeometry(1.6,1.6,14,14),q=g.attributes.position;
  for(let k=0;k<q.count;k++){const a=x+q.getX(k),b=y+q.getY(k);q.setXYZ(k,a,b,face(a,b)+.03)}g.computeVertexNormals();
  const art=(back,ink,wide,soft,data)=>paint(256,256,k=>{k.fillStyle=back;k.fillRect(0,0,256,256);k.filter=`blur(${soft}px)`;k.fillStyle=k.strokeStyle=ink;k.lineWidth=wide;k.lineJoin="round";k.font='178px "Noto Sans Symbols","DejaVu Sans","Segoe UI Symbol",sans-serif';k.textAlign="center";k.textBaseline="middle";const c="♈♉♊♋♌♍♎♏♐♑♒♓"[i]+"\uFE0E";k.fillText(c,128,138);k.strokeText(c,128,138)},data);
  const o=new T.Mesh(g,ink(new T.MeshStandardMaterial({color:STONE,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:art("#ccc","#383635",6,3),alphaMap:art("#000","#fff",16,4,true),bumpMap:art("#fff","#000",7,4,true),bumpScale:9,emissive:"#f3dfbd",emissiveIntensity:0,emissiveMap:art("#000","#fff",4,2)}),{freq:1.5}));
  o.receiveShadow=true;wheel.add(o);glyphs.push(o)}}
// the dark sphere: black glass, found only by the thin light round its rim
const hub=new T.Mesh(new T.SphereGeometry(.62,48,32),new T.ShaderMaterial({uniforms:{e:{value:edge}},vertexShader:"varying vec3 n,v;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}",
  fragmentShader:"uniform vec3 e;varying vec3 n,v;void main(){vec3 N=normalize(n);float f=pow(1.-max(dot(N,normalize(v)),0.),2.6);gl_FragColor=vec4(e*f*(.35+.65*smoothstep(-.6,.8,dot(N,normalize(vec3(.5,.7,.2)))))+.006,1.);\n#include <colorspace_fragment>\n}"}));wheel.add(hub);

/* sun and moon markers */
const glowTex=paint(256,256,x=>{const g=x.createRadialGradient(128,128,16,128,128,128);g.addColorStop(0,"#fff9");g.addColorStop(.3,"#fff3");g.addColorStop(1,"#fff0");x.fillStyle=g;x.fillRect(0,0,256,256)});
function marker(c,hal,size,power){const g=new T.Group();g.visible=false;wheel.add(g);g.add(new T.Mesh(new T.SphereGeometry(size,40,28),new T.MeshBasicMaterial({color:c})));
  const s=new T.Sprite(new T.SpriteMaterial({fog:false,map:glowTex,color:hal,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size*8);g.add(s);
  const l=new T.PointLight(hal,power,17,1.5);l.position.z=1.5;g.add(l);
  const line=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:c,transparent:true,opacity:.55,depthWrite:false}));line.visible=false;wheel.add(line);return {g,line,d:0}}
const S=marker("#f6e3a1","#e6b45e",.9,130),M=marker("#dbe9ea","#8fc4d2",.62,60);
function place(k,deg){const [x,y]=at(deg,6.1);k.g.position.set(x,y,.9);k.line.geometry.setFromPoints([V(0,0,.3),k.g.position]);k.d=deg;k.g.visible=k.line.visible=true}
const beam=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:"#efe3cc",transparent:true,opacity:.5,depthWrite:false}));beam.frustumCulled=false;wheel.add(beam);

/* the sky on the wheel: each planet's symbol inside the ring, with a mark at its exact degree */
const signs15=new Map(),leads=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:"#b3a4ea",transparent:true,opacity:.85,depthWrite:false,fog:false}));leads.frustumCulled=false;leads.renderOrder=5.5;wheel.add(leads);   // over any mist, which is drawn up to 5
const symbol=(path,rx)=>paint(256,256,k=>{k.scale(8,8);k.translate(4,4);k.lineCap=k.lineJoin="round";const p=new Path2D(path);k.shadowColor="#000";k.shadowBlur=26;k.strokeStyle="#000d";k.lineWidth=5.5;k.stroke(p);k.stroke(p);k.shadowBlur=0;k.strokeStyle="#fff";k.lineWidth=1.9;k.stroke(p);
  if(rx){const q=new Path2D(RX);k.strokeStyle="#000";k.lineWidth=4;k.stroke(q);k.strokeStyle="#fff";k.lineWidth=1.3;k.stroke(q)}});
function seatSky(){                                                    // symbols that would overlap, or sit on a cast, step inward
  const taken=[S,M].filter(k=>k.g.visible).map(k=>[...at(k.d,6.1),k===S?1.75:1.5]);
  for(const o of [...signs15.values()].sort((a,b)=>!!a.guest-!!b.guest||a.deg-b.deg)){      // guests last, so the chart keeps its places
    let r=6.4;while(r>2.6&&taken.some(([x,y,far])=>Math.hypot(x-at(o.deg,r)[0],y-at(o.deg,r)[1])<far))r-=.5;
    o.goal=r;taken.push([...at(o.deg,r),1.08])}
}
let over=null;
function moveSky(k){
  const p=[];for(const o of signs15.values()){o.g=(o.g+((o.deg-o.g+540)%360-180)*k+360)%360;o.r+=(o.goal-o.r)*k;o.mesh.position.set(...at(o.g,o.r),.75);const m=o.mesh.material;m.opacity+=((!lit||lit.has(o.name)||over===o.name?1:.6)-m.opacity)*k;const big=o.size*(over===o.name?1.4:1),s=o.mesh.scale.x;o.mesh.scale.setScalar(s+(big-s)*Math.min(1,k*3));
    p.push(...at(o.g,7.42),.6,...at(o.g,Math.min(7.1,o.r+.5)),.6)}
  // written over the same numbers each time: a new attribute for every frame would leave its buffer behind on the graphics card
  let a=leads.geometry.attributes.position;
  if(!a||a.array.length<p.length){leads.geometry.dispose();a=new T.BufferAttribute(new Float32Array(Math.max(p.length,150)),3);a.setUsage(T.DynamicDrawUsage);leads.geometry.setAttribute("position",a)}
  a.array.set(p);a.needsUpdate=true;leads.geometry.setDrawRange(0,p.length/3);
}
/* the 64 hexagrams round the outside, line 1 nearest the stone. Between them and the stone runs a scale of six lines to each
   hexagram; whatever stands on a line marks its exact degree there and lights that line. Close to, the scale is numbered and named. */
const FOOT=10.86,RISE=.2,LINE=.9375,RIM=12.1,FACE=1.15;let gua=null;
// flat plates set round the ring: g degree, r radius, w along the ring, h outward, x a shift along it, uv a part of the lettering
function plates(list){
  const P=[],K=[],U=[],ix=[],c=new T.Color();
  list.forEach(({g,r,w,h,x=0,color="#fff",uv=[0,0,1,1],flip},i)=>{const a=rad(180+g),ex=Math.cos(a),ey=Math.sin(a),s=flip?-1:1;c.set(color);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){const p=x+s*(u-.5)*w,q=r+s*(v-.5)*h;P.push(ex*q+ey*p,ey*q-ex*p,FACE);K.push(c.r,c.g,c.b);U.push(uv[0]+(uv[2]-uv[0])*u,uv[1]+(uv[3]-uv[1])*v)}
    ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));g.setIndex(ix);return g}
function plateMesh(list,order,o={}){const m=new T.Mesh(plates(list),new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthTest:false,depthWrite:false,fog:false,...o}));m.renderOrder=order;m.frustumCulled=false;wheel.add(m);return m}
const barOf=(h,line,color,k=1)=>{const o={g:h.from+2.8125,r:FOOT+(line-1)*RISE,h:.11*k,color};return isYang(h.v,line)?[{...o,w:.76}]:[{...o,w:.32,x:-.22},{...o,w:.32,x:.22}]};
function engrave(){                                                    // waits for core.js, which knows the hexagrams
  const six=[1,2,3,4,5,6];
  gua={bars:plateMesh([...HEX_RING.flatMap(h=>six.flatMap(l=>barOf(h,l,"#a79fc4"))),...HEX_RING.map(h=>({g:h.from,r:10.46,w:.018,h:.5,color:"#a79fc4"}))],6,{opacity:.6}),
    lit:plateMesh([],7),fine:[plateMesh(HEX_RING.flatMap(h=>six.slice(1).map(l=>({g:h.from+(l-1)*LINE,r:10.36,w:.007,h:.3,color:"#a79fc4"}))),6)]};
  // a dark band behind it all, so that names stay clear of a bright planet
  const band=new T.Mesh(new T.RingGeometry(10.1,12.85,192),new T.MeshBasicMaterial({color:"#08070b",transparent:true,depthTest:false,depthWrite:false,fog:false}));band.position.z=FACE;band.renderOrder=5;band.userData.o=.78;wheel.add(band);gua.fine.push(band);
  const letter=()=>{                                                   // once the typeface is ready
    const map=paint(2048,2048,k=>{k.fillStyle="#000";k.fillRect(0,0,2048,2048);k.fillStyle="#fff";k.textAlign="center";
      HEX_RING.forEach((h,i)=>{const x=(i%8)*256+128,y=(i>>3)*192,rows=[];k.font='500 32px Jost,sans-serif';
        for(const w of names[h.n-1].split(" ")){const t=rows.length?rows.at(-1)+" "+w:w;if(rows.length&&k.measureText(t).width<=240)rows[rows.length-1]=t;else rows.push(w)}
        rows.forEach((t,j)=>k.fillText(t,x,y+112+j*34,244));k.font='500 72px Jost,sans-serif';k.fillText(h.n,x,y+70)});
      k.font='500 104px Jost,sans-serif';six.forEach(l=>k.fillText(l,l*128-64,1536+100))},true);
    const low=g=>Math.sin(rad(180+g-spinTo))<0, v=y=>1-y/2048;         // turned upright on the lower half
    const words=()=>[...HEX_RING.map((h,i)=>{const g=h.from+2.8125,x=(i%8)/8,y=(i>>3)*192;return {g,r:12.4,w:.98,h:.735,color:"#e6dcc8",flip:low(g),uv:[x,v(y+192),x+.125,v(y)]}}),
      ...HEX_RING.flatMap(h=>six.map(l=>{const g=h.from+(l-.5)*LINE;return {g,r:10.36,w:.15,h:.15,color:"#e6dcc8",flip:low(g),uv:[(l-1)/16,v(1664),l/16,v(1536)]}}))], mesh=plateMesh(words(),8,{alphaMap:map});gua.fine.push(mesh);
    gua.reletter=()=>{mesh.geometry.dispose();mesh.geometry=plates(words())};
    now()};
  document.fonts.load("500 32px Jost").then(letter,letter);
}
function relight(){
  if(!gua)return;
  const moving=k=>run?.legs.some(l=>l[0]===k), on=[...[...signs15.values()].map(o=>[o.deg,o.guest?o.color||"#6fc8ff":"#fff1d6"]),...[[M,"#8fd3ea"],[S,"#f3bd5c"]].filter(([k])=>k.g.visible&&!moving(k)).map(([k,c])=>[k.d,c])];
  gua.lit.geometry.dispose();
  gua.lit.geometry=plates(on.flatMap(([d,c])=>{const {line}=seat(d),h=HEX_RING[Math.floor((d+90)%360/5.625)];
    return [{g:h.from+(line-.5)*LINE,r:10.36,w:.168,h:.3,color:new T.Color(c).multiplyScalar(.22)},...barOf(h,line,c,1.25),{g:d,r:10.3,w:.02,h:.5,color:c}]}));
}
// whole hexagrams lit for a while, each with a line from the degree that led there. list: [{n, color, from}]
let halo=null;const paths=new T.Group();wheel.add(paths);
function shine(list){
  if(!gua)return;
  if(halo){wheel.remove(halo);halo.geometry.dispose();halo.material.dispose();halo=null}
  for(const o of [...paths.children]){paths.remove(o);o.geometry.dispose();o.material.dispose()}
  if(!list.length)return;
  halo=plateMesh(list.flatMap(({n,color})=>{const h=HEX_RING.find(x=>x.n===n);return [{g:h.from+2.8125,r:FOOT+.5,w:.98,h:1.34,color:new T.Color(color).multiplyScalar(.24)},...[1,2,3,4,5,6].flatMap(l=>barOf(h,l,color,1.3))]}),6.5);
  for(const {n,color,from} of list)if(from!=null){const h=HEX_RING.find(x=>x.n===n),a=V(...at(from,7.2),.5),b=V(...at(h.from+2.8125,10.1),FACE),far=a.distanceTo(b),many=Math.max(1,Math.round(far/.5));
    // dashed, so it is not taken for an aspect
    for(let i=0;i<many;i++){const m=new T.Mesh(new T.PlaneGeometry(far/many*.6,.06),new T.MeshBasicMaterial({color,transparent:true,opacity:.8,depthTest:false,depthWrite:false,fog:false}));
      m.position.copy(a).lerp(b,(i+.5)/many);m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);m.renderOrder=6;paths.add(m)}}
}
const reveal=()=>{if(!gua)return;const k=soft(Math.min(1,Math.max(0,(view.r/whole()-1.3)/.9)));for(const m of gua.fine){m.visible=k>0;m.material.opacity=k*(m.userData.o||1)}};
/* a pattern, drawn from degree to degree: cool lines flow, warm lines press */
const soften=paint(4,64,(k,w,h)=>{const g=k.createLinearGradient(0,0,0,h);g.addColorStop(0,"#000");g.addColorStop(.5,"#fff");g.addColorStop(1,"#000");k.fillStyle=g;k.fillRect(0,0,w,h)},true);
const web=new T.Group();wheel.add(web);let lit=null,webT=0;
function weave(p){
  for(const o of [...web.children]){web.remove(o);o.geometry.dispose();o.material.dispose()}
  lit=p?.bodies?new Set([...p.bodies,...(p.guests||[]).map(g=>"~"+g.name)]):null;webT=0;if(!p)return;
  for(const e of p.edges){const a=V(...at(e.from,7.2),.45),b=V(...at(e.to,7.2),.45),l=a.distanceTo(b);
    for(const [w,o] of [[.09,.95],[.7,.3]]){const m=new T.Mesh(new T.PlaneGeometry(l,w),new T.MeshBasicMaterial({color:e.color?e.color:e.hard?"#f0906a":e.minor?"#f0d890":"#8fe0d6",transparent:true,opacity:0,depthWrite:false,fog:false,alphaMap:w>.1?soften:null}));
      m.userData.o=o;m.renderOrder=5.6;m.position.copy(a).lerp(b,.5);m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);web.add(m)}}
}
// the houses of a birth chart: a faint line at each cusp, brighter at the four angles, and a number near the middle
const rooms=new T.Group(),numerals=[];wheel.add(rooms);let roomsOf="";
function furnish(cusps){
  const key=cusps?cusps.map(c=>c.toFixed(3)).join():"";if(key===roomsOf)return;roomsOf=key;
  for(const o of [...rooms.children]){rooms.remove(o);o.geometry.dispose();o.material.dispose()}
  if(!cusps)return;
  for(const main of [true,false]){const l=new T.LineSegments(new T.BufferGeometry().setFromPoints(cusps.flatMap((c,i)=>i%3===0===main?[V(...at(c,1.25),.3),V(...at(c,7.3),.3)]:[])),new T.LineBasicMaterial({color:main?"#e9d9b4":"#a79fc4",transparent:true,opacity:main?.75:.42,depthWrite:false,fog:false}));l.renderOrder=5.4;l.frustumCulled=false;rooms.add(l)}
  cusps.forEach((c,i)=>{
    const map=numerals[i]??=paint(128,128,k=>{k.font="500 84px Jost,sans-serif";k.textAlign="center";k.textBaseline="middle";k.shadowColor="#000";k.shadowBlur=14;k.lineWidth=8;k.strokeStyle="#000c";k.strokeText(i+1,64,68);k.fillStyle="#fff";k.fillText(i+1,64,68)});
    const m=new T.Mesh(new T.PlaneGeometry(.75,.75),new T.MeshBasicMaterial({map,color:"#d8cfe6",transparent:true,depthWrite:false,fog:false}));m.renderOrder=5.5;m.userData.n=i+1;
    m.position.set(...at(c+((cusps[(i+1)%12]-c+360)%360)/2,1.75),.35);rooms.add(m)});
  upright();
}
const showWeb=()=>web.children.forEach(m=>{m.material.opacity=m.userData.o*webT});

/* light, one hard source and almost no fill, so shadow falls to black */
const key=new T.DirectionalLight("#fff",3);key.castShadow=true;key.shadow.mapSize.set(4096,4096);key.shadow.normalBias=.06;key.shadow.bias=-.0006;
Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:120});const fill=new T.HemisphereLight("#7fa6b8","#3a1c16",.35);key.target=wheel;scene.add(key,fill);
let few;{const p=[];for(let i=0;i<260;i++)p.push(...V(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(3000));const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));
few=new T.Points(g,new T.PointsMaterial({color:"#cfe0e2",size:1.5,sizeAttenuation:false,transparent:true,opacity:.5}));scene.add(few)}

/* worlds: sponged paint, a hard terminator, a thin cold edge. The wheel's shadow is worked out per pixel. */
const inv={value:new T.Matrix4()},sun={value:V()};
function world(o){
  const g=new T.Group();g.position.copy(o.at);
  const u={a:{value:new T.Color(o.a)},b:{value:new T.Color(o.b)},e:{value:edge},l:sun,m:inv,k:{value:o.scale},amb:{value:o.amb||0},rim:{value:o.rim??1},cl:{value:o.cloud||0},R:{value:o.r}};
  const vs="varying vec3 w,o,nn;void main(){o=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;nn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}";
  const ball=new T.Mesh(new T.SphereGeometry(o.r,256,160),new T.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:`uniform vec3 a,b,e,l;uniform mat4 m;uniform float k,amb,rim,cl,R;varying vec3 w,o,nn;${NOISE}
  void main(){vec3 N=normalize(nn),E=normalize(cameraPosition-w),q=normalize(o)*k;
    float t=fbm(q+fbm(q*1.7)*1.2),fine=fbm(q*9.),grit=fbm(q*34.);
    float slope=(fbm(q*2.6+l*.05)-fbm(q*2.6))*6.+(fbm(q*11.+l*.12)-fbm(q*11.))*2.2;
    float lit=dot(N,l)+slope*.3;float day=smoothstep(-.04,.34,lit+(grit-.5)*.5);
    vec3 c=mix(b,a,smoothstep(.3,.62,t+(fine-.5)*.35));c*=.72+.5*fine;c*=1.-.5*smoothstep(.56,.68,grit+(.5-t)*.25);
    vec3 p=(m*vec4(w,1.)).xyz,d=(m*vec4(l,0.)).xyz;float s=-p.z/d.z,r=length(p.xy+d.xy*s);
    float sh=s>0.?smoothstep(7.2,7.7,r+(fine-.5)*.3)*(1.-smoothstep(9.8,10.3,r+(fine-.5)*.3)):0.;
    float cloud=cl*smoothstep(.54,.74,fbm(q*vec3(1.3,3.4,1.3)+4.));c=mix(c,vec3(.72,.66,.58),cloud*.6);
    c*=max(day*(1.-.94*sh),amb);
    float f=pow(1.-max(dot(N,E),0.),4.5);c+=e*f*rim*smoothstep(-.25,.45,dot(N,l))*(.6+.8*fine);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`}));g.add(ball);
  const air=new T.Mesh(new T.SphereGeometry(o.r*(1+(o.air||.02)),160,100),new T.ShaderMaterial({uniforms:{...u,H:{value:o.r*(1+(o.air||.02))}},transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,vertexShader:vs.replace("varying vec3 w,o,nn;","varying vec3 w,o,nn;varying vec3 ctr;").replace("o=position;","o=position;ctr=modelMatrix[3].xyz;"),fragmentShader:`uniform vec3 e,l;uniform float R,H,rim;varying vec3 w,ctr;void main(){
    vec3 d=normalize(w-cameraPosition),k=ctr-cameraPosition;float t=dot(k,d);vec3 c=cameraPosition+d*t-ctr;float x=(H-length(c))/(H-R);
    gl_FragColor=vec4(e*pow(clamp(x,0.,1.),3.)*.75*rim*smoothstep(-.25,.5,dot(normalize(c),l)),1.);
    #include <colorspace_fragment>
  }`}));g.add(air);return g}

/* a star breaking over the edge */
const flareTex=paint(512,512,x=>{x.globalCompositeOperation="lighter";const blob=(rx,ry,c)=>{x.save();x.translate(256,256);x.scale(rx,ry);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c+"ff");g.addColorStop(.18,c+"66");g.addColorStop(1,c+"00");x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()};
  blob(130,130,"#4c5a60");blob(16,250,"#6f8088");blob(200,9,"#6f8088");blob(70,70,"#b4c0c4")});
const flare=(p,s)=>{const core=new T.Sprite(new T.SpriteMaterial({fog:false,map:glowTex,blending:T.AdditiveBlending,depthWrite:false})),f=new T.Sprite(new T.SpriteMaterial({fog:false,map:flareTex,blending:T.AdditiveBlending,depthWrite:false}));f.material.color=edge;core.scale.setScalar(.2);f.add(core);
  // brought nearer than the planet but still behind the wheel, so stone hides it and the planet does not
  const c=V(...sets[v].cam);f.position.copy(p).sub(c).multiplyScalar(.7).add(c);f.scale.setScalar(s*.7);return f};

/* ---------- the plain: sponged rust, dark tufts, low blue forms ---------- */
const val=(x,z)=>{const h=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)},i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),w=g*g*(3-2*g);return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-w)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*w};
const fb=(x,z)=>val(x,z)*.5+val(x*2.1+5,z*2.1)*.27+val(x*4.3,z*4.3+9)*.15+val(x*9,z*9)*.08;
const SLABS=[[-13,33,11,2.3],[7,21,9.5,1.9],[-9,6,6.5,1.35],[24,2,5,1.1],[-34,-8,7,1.3]];
function plain(cx){
  const g=new T.Group();
  const m=new T.Mesh(new T.PlaneGeometry(6000,3000).rotateX(-Math.PI/2).translate(0,0,-1400),new T.ShaderMaterial({uniforms:{cx:{value:cx}},vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`uniform float cx;varying vec3 w;${NOISE}void main(){vec3 q=vec3(w.x,0.,w.z);float d=length(w-cameraPosition),near=1.-smoothstep(25.,170.,d);
      float big=fbm(q*.045),mid=fbm(q*vec3(.22,1.,.6)+3.),fine=mix(.48,fbm(q*vec3(2.6,1.,4.5)),near);
      vec3 c=mix(vec3(.25,.055,.028),vec3(.44,.125,.062),smoothstep(.3,.65,big+(fine-.5)*.5));
      c=mix(c,vec3(.40,.15,.10),.45*smoothstep(.55,.7,mid));
      c*=1.-.78*smoothstep(.56,.66,mid*.55+big*.3+fine*.28)*near;                     // sponged dark patches
      c*=mix(1.,.8,smoothstep(300.,40.,d));
      vec2 e=(w.xz-vec2(cx,-34.))/vec2(23.,5.5);                                       // the wheel's shadow, a black sliver
      c*=1.-.97*smoothstep(1.06,.94,length(e)+(fine-.48)*.3);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}));g.add(m);
  // rounded blocks half sunk in the ground: blue above, violet below, sponged away to black at the foot
  for(const [x,z,l,h] of SLABS){
    const b=new T.CapsuleGeometry(1,2,24,48).rotateZ(Math.PI/2);const p=b.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)>0?(p.getX(i)-1)*h*.7+l/2:(p.getX(i)+1)*h*.7-l/2);
    b.computeVertexNormals();const o=new T.Mesh(b,new T.ShaderMaterial({uniforms:{s:{value:x}},vertexShader:"varying vec3 o,w;void main(){o=position;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
      fragmentShader:`uniform float s;varying vec3 o,w;${NOISE}void main(){float y=o.y,k=fbm(w*2.2+s),f=fbm(w*9.),g=y+(k-.48)*.5+(f-.48)*1.1;
        vec3 c=mix(vec3(.05,.045,.16),vec3(.03,.16,.23),smoothstep(.3,.72,g));c=mix(c,vec3(.09,.29,.34),smoothstep(.78,1.02,g)*.7);
        c=mix(vec3(.006,.004,.012),c,smoothstep(.1,.42,g));gl_FragColor=vec4(c*.9,1.);
        #include <colorspace_fragment>
      }`}));o.scale.set(1,h,h*1.1);o.position.set(x+cx*.4,0,z);g.add(o)}
  // tufts: dry strokes of dark paint, gathered in drifts
  const tex=[0,1,2].map(n=>paint(256,256,c=>{c.lineCap="round";for(let i=0;i<95;i++){const x=128+(rnd()+rnd()+rnd()-1.5)*150,H=(.25+rnd()*.75)*220*(1-Math.abs(x-128)/150),k=rnd();
    c.strokeStyle=k<.6?"#12080c":k<.8?"#26162e":k<.93?"#2b2c55":"#5a2a26";c.lineWidth=1.5+rnd()*2;c.beginPath();c.moveTo(x,256);c.quadraticCurveTo(x+(rnd()-.5)*14,256-H*.6,x+(rnd()-.5)*46,256-H);c.stroke()}
    for(let i=0;i<420;i++){c.fillStyle="#12080c";const x=128+(rnd()+rnd()-1)*120;c.fillRect(x,256-rnd()*rnd()*190,2+rnd()*3,2+rnd()*5)}}));
  const spots=[[],[],[]];
  for(let i=0;i<26000;i++){const z=47-190*rnd()**1.5,x=cx+(rnd()-.5)*(70+(52-z)*1.5),k=fb(x*.11+3,z*.17);
    if(k<.5+rnd()*rnd()*.42)continue;if(SLABS.some(([a,b,l,h])=>Math.abs(x-a-cx*.4)<l/2&&z>b-h&&z<b+h*.8))continue;
    if(((x-cx)/25)**2+((z+31)/11)**2<1)continue;spots[i%3].push([x,z,(.3+rnd()**2*.75)*(.55+k)])}
  spots.forEach((l,n)=>{const t=new T.InstancedMesh(new T.PlaneGeometry(1.9,1.25).translate(0,.55,0),new T.MeshBasicMaterial({map:tex[n],alphaTest:.4,side:T.DoubleSide}),l.length),o=new T.Object3D();
    l.forEach(([x,z,s],i)=>{o.position.set(x,0,z);o.scale.set(s*(rnd()<.5?-1:1),s*(.7+rnd()*.6),1);o.updateMatrix();t.setMatrixAt(i,o.matrix)});g.add(t)});
  return g}

/* ---------- the belt ---------- */
const rockMat=ink(new T.MeshStandardMaterial({color:"#7d6a5e",roughness:1,vertexColors:true}),{freq:3.2,tint:"#2f4a63",dark:.26,light:.75,inst:false});
const BELT_SWAY=.12;let creep=0;
function belt(){
  const g=new T.Group();const o=new T.Object3D(),put=[[],[],[],[],[],[]];
  for(let i=0;i<2300;i++){const d=95+1500*rnd()**1.15,a=(rnd()-.5)*1.5,x=Math.sin(a)*d,z=60-Math.cos(a)*d,y=(rnd()+rnd()+rnd()-1.5)*(5+d*.026),s=(.1+rnd()**14*4.6)*(.6+d*.0019);
    if(Math.hypot(x-2,y,z)<19+s*2)continue;put[i%3+(s/d>.012?0:3)].push([x,y-4,z,s])}
  put.forEach((l,n)=>{const m=new T.InstancedMesh(rocks[n],rockMat,l.length);m.frustumCulled=false;l.forEach(([x,y,z,s],i)=>{o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.updateMatrix();m.setMatrixAt(i,o.matrix)});g.add(m)});
  g.rotation.z=-.11;return g}
// the asteroid underfoot: pitted, sharply curved, so the ground falls away into space
function perch(){
  const g=new T.Group();const n=new T.PlaneGeometry(190,110,420,260).rotateX(-Math.PI/2),p=n.attributes.position,pits=[...Array(44)].map(()=>[(rnd()-.5)*110,(rnd()-.6)*70,1+rnd()**3*8]),up=(x,z)=>{
    let y=-(x-14)*(x-14)*.0019-(z<0?z*z*.02:z*z*.001)+(fb(x*.05+2,z*.05)-.5)*7+(fb(x*.22,z*.22+4)-.5)*2.6+(fb(x*.9,z*.9)-.5)*.5;
    for(const [a,b,r] of pits){const q=Math.hypot(x-a,z-b)/r;if(q<1.7)y+=r*(-.3*Math.max(0,1-q*q)+.09*Math.exp(-(((q-1.05)/.2)**2)))}return y};
  for(let i=0;i<p.count;i++)p.setY(i,up(p.getX(i),p.getZ(i)));n.computeVertexNormals();
  const mat=ink(new T.MeshStandardMaterial({color:"#8a5644",roughness:1}),{freq:.75,tint:"#3a3554",dark:.3,light:.8,rough:.7});
  const m=new T.Mesh(n,mat);g.add(m);
  for(let i=0;i<46;i++){const x=(rnd()-.4)*80,z=(rnd()-.65)*46,s=.25+rnd()**5*2.4,b=new T.Mesh(rocks[i%3],mat);b.position.set(x,up(x,z)+s*.15,z);b.scale.setScalar(s);b.rotation.set(rnd()*6,rnd()*6,rnd()*6);g.add(b)}
  g.position.set(0,-3.2,24);return g}

/* ---------- the desert: dunes, wind-cut rock and older things, under the same black sky ---------- */

// these colours follow the element of the cast
const LAND={idle:["#8a4f3e","#7b4637","#8a6350","#1f2f38"],Fire:["#8e4035","#74332d","#96513a","#33181d"],Earth:["#84663c","#6b5238","#82754f","#1e2d27"],Air:["#8a6d77","#6b596d","#8b7d88","#263248"],Water:["#356069","#2f4b5a","#557e7a","#0f2731"]};
const land=LAND.idle.map(c=>new T.Color(c)),[sand,crag,haze,dusk]=land;let landFrom=land.map(c=>c.clone()),landTo=landFrom;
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
const fogTex=paint(1024,256,(c,w,h)=>{for(let i=0;i<150;i++){const x=rnd()*w,y=h*(.45+.4*rnd()),r=30+rnd()*85;for(const o of [-w,0,w]){const g=c.createRadialGradient(x+o,y,0,x+o,y,r);g.addColorStop(0,"#ffffff18");g.addColorStop(1,"#ffffff00");c.fillStyle=g;c.fillRect(x+o-r,y-r,r*2,r*2)}}
  c.globalCompositeOperation="destination-in";const g=c.createLinearGradient(0,0,0,h);g.addColorStop(.05,"#0000");g.addColorStop(.6,"#000");g.addColorStop(.98,"#0000");c.fillStyle=g;c.fillRect(0,0,w,h)});
const wave=(x,z)=>Math.sin(x*.021+z*.012)*Math.sin(z*.034+1.3)+Math.sin(x*.05-z*.03)*.35;
// a shallow basin, with sand banked against the ring
function height(x,z){
  const r=Math.hypot(x,z*1.15),a=Math.atan2(z,x),far=Math.min(1,Math.max(0,(r-34)/90));
  const rim=Math.exp(-(((r-25-2.5*Math.sin(a*3+1))/4.5)**2))*(1.25+.6*Math.sin(a*5+2)+.3*Math.sin(a*11))*(z>4?.45:1);
  const drift=2.3*Math.exp(-(((x-9.5)/5)**2)-((z+1.5)/4)**2)+1.7*Math.exp(-(((x+10)/4)**2)-((z-.5)/3.2)**2);
  const ripple=.07*Math.sin(z*2.1+Math.sin(x*.35)*1.6+x*.3)*(.5+.5*Math.sin(x*.13+z*.09));
  return wave(x,z)*4.4*far-1.2*far+rim+drift+ripple*(1-far)+.18*Math.sin(x*.31+1)*Math.sin(z*.27);
}
const mists=[];
function desert(){
  const g=new T.Group(),add=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true;g.add(o);return o};
  const dome=new T.Mesh(new T.SphereGeometry(2400,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:haze},b:{value:dusk}},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 a,b;varying vec3 d;${NOISE}void main(){vec3 q=normalize(d);float y=q.y+(fbm(q*7.)-.48)*.035+(fbm(q*150.)-.48)*.02;
      vec3 c=mix(mix(a,b,smoothstep(-.01,.15,y)),vec3(0.),smoothstep(.09,.36,y));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}));dome.renderOrder=-10;g.add(dome);
  const p=new T.PlaneGeometry(2,1,300,260),q=p.attributes.position;
  for(let i=0;i<q.count;i++){const u=q.getX(i),t=1-1.5*(.5-q.getY(i)),x=850*(.1*u+.9*u**3),z=-880*(.1*t+.9*t**3);q.setXYZ(i,x,height(x,z),z)}
  p.computeVertexNormals();
  const paintOf=(color,o)=>{const m=ink(new T.MeshStandardMaterial({roughness:1,vertexColors:!!o.v}),o);m.color=color;return m};
  add(p,paintOf(sand,{freq:.55,tint:"#3a3150",dark:.16,light:.62,rough:.55})).castShadow=false;
  const rockM=paintOf(crag,{v:true,freq:.42,tint:"#34405c",dark:.24,light:.72,rough:.6}),oldM=paintOf(new T.Color("#94897b"),{v:true,freq:.8,tint:"#3d5a78",dark:.2,light:.66}),monoM=paintOf(new T.Color("#5f676c"),{v:true,freq:1.6,tint:"#2f5a68",dark:.24,light:.7});
  const put=(n,m,x,z,k,turn,sink,tilt=0)=>{const o=add(model(n),m);o.position.set(x,height(x,z)-sink,z);o.scale.setScalar(k);o.rotation.set(tilt*.6,turn,tilt)};
  [["spire",-37,-92,.85,.4],["butte",-68,-150,.8,1],["stack",-108,-190,.9,2],["spire",-150,-300,1,5],["stack",48,-78,1.05,4.2],["spire",76,-120,1.1,3],["butte",122,-230,1.5,.3],["spire",44,-330,1.3,1.2],["stack",-12,-350,1.7,2],["butte",200,-360,2,4]]
    .forEach(([n,x,z,k,t])=>put(n,rockM,x,z,k,t,2.5*k));
  put("relic",oldM,31,-60,.82,-.75,2.2,.16);
  [[62,-150,4.2,.5,.03],[86,-150,2.1,.35,.2],[-19,-46,1.5,.5,-.09],[47,-44,1.2,-.35,.16]].forEach(([x,z,k,t,l])=>put("mono",monoM,x,z,k,t,k*1.1,l));
  mists.push(...[[-22,8,.2],[-62,15,.4],[-125,26,.5],[-215,40,.6]].map(([z,h,o],i)=>{const t=fogTex.clone();t.wrapS=T.RepeatWrapping;t.repeat.x=1.4;t.offset.x=i*.37;t.needsUpdate=true;
    const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:o,fog:false});m.color=haze;const x=new T.Mesh(new T.PlaneGeometry(420-z*2,h),m);x.position.set(0,h*.3,z);x.renderOrder=5-i;g.add(x);return t}));
  return g}
// A ringed planet. Each pixel of the rings asks whether the globe hides it or keeps the sun from it.
function rings(at,R){
  const o=new T.Mesh(new T.RingGeometry(R*1.34,R*2.05,220,1),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{e:{value:edge},c:{value:at},l:sun},vertexShader:"varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
    fragmentShader:`uniform vec3 e,c,l;varying vec3 w;const float R=${R.toFixed(1)};${NOISE}void main(){vec3 d=normalize(w-cameraPosition),o=c-cameraPosition;float t=dot(o,d),miss=length(o-d*t),front=t-sqrt(max(0.,R*R-miss*miss));
      float seen=length(w-cameraPosition)>front?smoothstep(R-.3,R+.5,miss):1.;vec3 k=c-w;float s=dot(k,l),lit=s>0.?smoothstep(R*.94,R*1.03,length(k-l*s)):1.,r=(length(k)/R-1.34)/.71;
      float g=smoothstep(0.,.05,r)*smoothstep(1.,.9,r)*smoothstep(.02,.035,abs(r-.58))*(.7+.3*sin(r*46.)*sin(r*17.+1.))*(.7+.6*fbm(w*.35));
      gl_FragColor=vec4(mix(e*.55,vec3(.36,.25,.19),.35+.4*r)*lit,seen*g*mix(.75,.4,r)*lit);
      #include <colorspace_fragment>
    }`}));o.position.copy(at);o.rotation.set(-1.27,0,-.32,"ZXY");o.renderOrder=2;o.frustumCulled=false;return o}

/* ---------- deep space: clouds of lit gas, with stars from very far to quite near ---------- */

// The clouds are costly to work out, so they are painted once onto a picture and only shown after that.
function nebula(){
  const size=Math.min(2560,gl.capabilities.maxTextureSize),rt=new T.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:false});
  const m=new T.ShaderMaterial({depthTest:false,vertexShader:"varying vec2 p;void main(){p=position.xy*1.3;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:`varying vec2 p;${NOISE}
    float ridge(vec3 q){float a=.5,s=0.;for(int i=0;i<6;i++){float r=1.-abs(2.*n(q)-1.);s+=a*r*r;q=q*2.07+3.7;a*=.5;}return s;}
    void main(){vec3 q=vec3(p*2.1,1.7);vec3 w=vec3(fbm(q+vec3(0.,0.,4.)),fbm(q+vec3(5.2,1.3,0.)),fbm(q+vec3(9.,2.,7.)))-.48;
      vec3 k=q+w*2.3;float body=fbm(k*1.15),veil=ridge(k*.9+11.),fine=fbm(k*5.+w*4.);
      // one great bank climbs from low on the left to high on the right, with a hollow the wheel hangs in
      float along=dot(p,normalize(vec2(.8,.6))),across=dot(p,normalize(vec2(-.6,.8)));
      float bank=exp(-pow((across+.1+.24*sin(along*2.6+.6)+w.x*.7)/.4,2.));
      float gas=smoothstep(.42,1.,body*.75+veil*.35+bank*.3-.12);gas*=gas*(.05+bank);
      float dust=smoothstep(.47,.66,fbm(k*1.7+vec3(3.,8.,1.))+(fine-.48)*.35);
      float heart=exp(-dot(p-vec2(.4,.2),p-vec2(.4,.2))*9.);
      vec3 rust=vec3(.6,.17,.07),rose=vec3(.36,.085,.13),teal=vec3(.035,.3,.34),cream=vec3(1.,.8,.56);
      vec3 c=mix(rust,rose,smoothstep(.35,.62,fbm(q*1.4+6.)));c=mix(c,teal,smoothstep(.36,.54,fbm(q*.9+w+20.)));
      c=c*gas*(.25+1.1*veil)+cream*gas*heart*.55*veil+teal*.035*bank;
      c+=c*smoothstep(.6,.85,veil)*.7;                                  // lit edges
      c*=1.-.9*dust;c*=.72+.56*fine;
      c*=smoothstep(1.28,.9,max(abs(p.x),abs(p.y)))*(.3+.7*smoothstep(-.42,-.05,p.x));
      gl_FragColor=vec4(sqrt(clamp(c,0.,1.))+(h(vec3(p*911.,1.))-.5)/160.,1.);
    }`});
  const s=new T.Scene(),q=new T.Mesh(new T.PlaneGeometry(2,2),m);q.frustumCulled=false;s.add(q);gl.setRenderTarget(rt);gl.render(s,cam);gl.setRenderTarget(null);q.geometry.dispose();m.dispose();
  return rt.texture}
function starfield(list){                                             // [x, y, z, size in pixels, colour, brightness]
  const g=new T.BufferGeometry(),P=[],K=[],Z=[],c=new T.Color();for(const [x,y,z,s,color,b] of list){P.push(x,y,z);c.set(color).multiplyScalar(b);K.push(c.r,c.g,c.b);Z.push(s)}
  g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("color",new T.Float32BufferAttribute(K,3));g.setAttribute("big",new T.Float32BufferAttribute(Z,1));
  const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{px:{value:gl.getPixelRatio()}},vertexShader:"attribute float big;attribute vec3 color;varying vec3 k;uniform float px;void main(){k=color;gl_PointSize=big*px;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`varying vec3 k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(k*(smoothstep(.5,.1,d)+.35*pow(max(0.,1.-d),2.)),1.);
      #include <colorspace_fragment>
    }`}));m.frustumCulled=false;return m}
const drifting=[];
function deep(){
  const g=new T.Group(),D=2700,map=nebula(),c=sets.deep.cam;
  const sheet=(d,o)=>{const m=new T.Mesh(new T.PlaneGeometry(d*2.6,d*2.6),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{map:{value:map},e:{value:edge},k:{value:o.k},z:{value:new T.Vector4(...o.part)}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform sampler2D map;uniform vec3 e;uniform float k;uniform vec4 z;varying vec2 u;void main(){vec3 c=texture2D(map,z.xy+u*z.zw).rgb;c*=c;vec2 q=abs(u-.5)*2.;
      gl_FragColor=vec4(c*mix(vec3(1.),e*1.5,.38)*k*smoothstep(1.,.7,max(q.x,q.y)),1.);
      #include <colorspace_fragment>
    }`}));m.position.set(c[0],c[1],c[2]-d);m.renderOrder=o.order;g.add(m);return m};
  sheet(D,{k:1.1,part:[0,0,1,1],order:-9});
  // a thinner veil much nearer, so the clouds have depth when the view shifts
  drifting.push(sheet(420,{k:.13,part:[.9,.1,-.55,.55],order:-7}));
  const tones=["#dfeaf0","#dfeaf0","#bcd6e6","#f4dfba","#eab487"],pick=()=>tones[rnd()*tones.length|0],put=(d,s,b)=>{const x=(rnd()-.5)*2.4*d,y=(rnd()-.5)*2.2*d;return [c[0]+x,c[1]+y,c[2]-d,s,pick(),b]},list=[];
  for(let i=0;i<5200;i++)list.push(put(D-100,1.6+rnd()*1.3,.2+rnd()**3*.8));
  for(let i=0;i<1300;i++){const a=(rnd()-.5)*2.4,b=(rnd()+rnd()+rnd()-1.5)*.34-.1;list.push([c[0]+(a*.8-b*.6)*D,c[1]+(a*.6+b*.8)*D,c[2]-D+100,1.3+rnd(),pick(),.15+rnd()**2*.6])}       // thicker along the bank
  for(const [x,y,n,r] of [[.5,-.16,190,.055],[-.12,.36,110,.035]])for(let i=0;i<n;i++){const a=rnd()*6.283,q=r*rnd()**1.7;list.push([c[0]+(x+Math.cos(a)*q)*D,c[1]+(y+Math.sin(a)*q)*D,c[2]-D+100,1.3+rnd()*1.3,pick(),.3+rnd()*.6])}   // two far clusters
  for(let i=0;i<230;i++)list.push(put(600+rnd()*700,2.4+rnd()*2.2,.4+rnd()*.6));
  for(let i=0;i<60;i++)list.push(put(110+rnd()*160,3.4+rnd()*3,.5+rnd()*.5));
  g.add(starfield(list));
  // the near stars, each with its own light
  for(const [x,y,d,s,color] of [[.37,.17,900,230,"#ffe2b0"],[.53,.05,520,54,"#a8d4ec"],[-.2,.31,640,48,"#f0b98c"],[.27,-.22,460,34,"#cfe6f2"],[-.36,-.17,700,60,"#a8d4ec"],[.1,.33,800,50,"#f6e3c0"]]){
    for(const [map,k,o] of [[flareTex,1,.8],[glowTex,.36,1]]){const q=new T.Sprite(new T.SpriteMaterial({fog:false,map,color,opacity:o,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));q.position.set(c[0]+x*d,c[1]+y*d,c[2]-d);q.scale.setScalar(s*k);g.add(q)}}
  // something made, a long way off, which nobody has come back for
  const slab=new T.Mesh(model("mono"),ink(new T.MeshStandardMaterial({color:"#8f9b99",roughness:1,vertexColors:true}),{freq:1.6,tint:"#4f8a98",dark:.1,light:.42}));
  slab.position.set(c[0]+.36*230,c[1]-.06*230,c[2]-230);slab.scale.setScalar(1.15);slab.rotation.set(.5,.7,-.62);g.add(slab);g.userData.slab=slab;
  return g}

/* ---------- the moor: wet grass running out into mist ---------- */

const mist=new T.Color(),pale=new T.Color(),MIST=new T.Color("#555b54");
const AIR=`uniform vec3 mist;vec3 air(vec3 c,vec3 w){float d=length(w-cameraPosition),low=exp(-max(w.y,0.)*.03);
  float f=1.-exp(-pow(max(0.,d-66.)*.00175,1.25)*(1.+1.3*low)),roll=fbm(vec3(w.x*.011,w.y*.03,w.z*.011)+5.);
  return mix(c,mist*(.8+.4*roll),clamp(f*(.75+.6*roll),0.,1.));}`;
const swell=(x,z)=>(fb(x*.02+4,z*.02)-.5)*5*Math.min(1,Math.hypot(x,z)/40)+(fb(x*.13,z*.13+7)-.5)*1.5;
// wet stone, with moss wherever it faces up
const oldStone=()=>new T.ShaderMaterial({uniforms:{mist:{value:mist}},vertexShader:"varying vec3 w,nn;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;nn=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}",
  fragmentShader:`varying vec3 w,nn;${NOISE}${AIR}void main(){vec3 N=normalize(nn),q=w*.32;float mid=fbm(q*4.+2.),grit=mix(.48,fbm(q*17.),clamp(1.-fwidth(q.y)*14.,0.,1.));
    float up=N.y*.5+.5,L=.16+.62*up*up+.22*max(0.,dot(N,normalize(vec3(.55,.3,.5))));vec3 c=mix(vec3(.05,.058,.06),vec3(.17,.18,.17),smoothstep(.3,.7,mid*.6+grit*.4));
    c=mix(c,mix(vec3(.045,.062,.03),vec3(.1,.125,.055),grit*1.3),smoothstep(.5,.78,up+(mid-.48)*.9+(grit-.48)*.6));
    c*=L*(.5+smoothstep(.3,.62,grit)*.75)*2.2;c*=1.-.45*smoothstep(4.,0.,w.y);gl_FragColor=vec4(air(c,w),1.);
    #include <colorspace_fragment>
  }`});
function moor(){
  const g=new T.Group();
  const dome=new T.Mesh(new T.SphereGeometry(2400,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{mist:{value:mist}},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform vec3 mist;varying vec3 d;${NOISE}void main(){vec3 q=normalize(d);float c=fbm(q*vec3(3.,7.,3.)+2.),y=q.y+(c-.48)*.22;
      gl_FragColor=vec4(mist*mix(1.25,.2,smoothstep(.0,.4,y))*(.1+1.75*c),1.);
      #include <colorspace_fragment>
    }`}));dome.renderOrder=-10;g.add(dome);
  // the ground
  const p=new T.PlaneGeometry(2,1,240,240),q=p.attributes.position;
  for(let i=0;i<q.count;i++){const u=q.getX(i),t=1-1.12*(.5-q.getY(i)),x=900*(.1*u+.9*u**3),z=60-960*(.06*(1-(q.getY(i)+.5))+.94*(1-(q.getY(i)+.5))**2.4);q.setXYZ(i,x,swell(x,z),-z+0)}
  // rows run from the viewer's feet to the far mist
  for(let i=0;i<q.count;i++)q.setZ(i,-q.getZ(i));
  for(let i=0,a=p.index.array;i<a.length;i+=3){const b=q,A=a[i],B=a[i+1],C=a[i+2],up=(b.getZ(B)-b.getZ(A))*(b.getX(C)-b.getX(A))-(b.getX(B)-b.getX(A))*(b.getZ(C)-b.getZ(A));if(up<0){a[i+1]=C;a[i+2]=B}}
  p.computeVertexNormals();
  g.add(new T.Mesh(p,new T.ShaderMaterial({uniforms:{mist:{value:mist},foot:{value:new T.Vector3(...sets.moor.ring)}},vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`uniform vec3 foot;varying vec3 w;${NOISE}${AIR}void main(){vec3 q=vec3(w.x,0.,w.z);float d=length(w-cameraPosition),near=1.-smoothstep(30.,190.,d);
      float big=fbm(q*.05),mid=fbm(q*vec3(.4,1.,.8)+3.),fine=mix(.48,fbm(q*vec3(5.,1.,4.)),near);
      vec3 c=mix(vec3(.02,.03,.018),vec3(.06,.074,.034),smoothstep(.3,.7,big*.5+mid*.3+fine*.32));c=mix(c,vec3(.08,.074,.04),.5*smoothstep(.55,.7,mid));
      c*=.45+1.1*smoothstep(.34,.62,fine);
      c*=1.-.72*exp(-dot((w.xz-foot.xz)/vec2(11.,3.4),(w.xz-foot.xz)/vec2(11.,3.4)));
      gl_FragColor=vec4(air(c,w),1.);
      #include <colorspace_fragment>
    }`})));
  const stone=oldStone();
  // a few half-sunk stones
  for(const [x,z,s] of [[-17,9,1.1],[-24,-8,2.1],[19,12,.8],[24,-6,1.7],[33,-22,2.4],[-38,-34,3.2],[13,-30,1.6],[-9,-52,2.6],[27,17,.6]]){const b=new T.Mesh(rocks[Math.abs(x)%3],stone);b.position.set(x,swell(x,z)+s*.1,z);b.scale.set(s*1.3,s*.8,s);b.rotation.set(rnd(),rnd()*6,rnd()*.5);g.add(b)}
  // grass
  const tex=[0,1,2].map(n=>paint(256,256,c=>{c.lineCap="round";for(let i=0;i<150;i++){const x=128+(rnd()+rnd()+rnd()-1.5)*150,H=(.2+rnd()*.8)*215*(1-Math.abs(x-128)/160),k=rnd();
    c.strokeStyle=k<.42?"#0e140d":k<.7?"#1d2718":k<.9?"#323d22":"#565a35";c.lineWidth=1.6+rnd()*2.2;c.beginPath();c.moveTo(x,256);c.quadraticCurveTo(x+(rnd()-.5)*18,256-H*.6,x+(rnd()-.4)*80,256-H);c.stroke()}})),spots=[[],[],[]];
  for(let i=0;i<42000;i++){const z=50-150*rnd()**1.5,x=(rnd()-.5)*(66+(54-z)*1.35),k=fb(x*.12+3,z*.16);if(k<.3+rnd()*.3)continue;spots[i%3].push([x,z,(.28+rnd()**2*.62)*(.6+k)])}
  for(let i=0;i<60;i++){const x=(rnd()-.5)*13;spots[i%3].push([x,sets.moor.ring[2]+1+rnd()*2.4,.5+rnd()*.5])}                // round the foot of the wheel
  spots.forEach((l,n)=>{const m=new T.InstancedMesh(new T.PlaneGeometry(1.9,1.25).translate(0,.52,0),new T.MeshBasicMaterial({map:tex[n],alphaTest:.4,side:T.DoubleSide}),l.length),o=new T.Object3D();
    l.forEach(([x,z,s],i)=>{o.position.set(x,swell(x,z),z);o.scale.set(s*(rnd()<.5?-1:1),s*(.7+rnd()*.7),1);o.updateMatrix();m.setMatrixAt(i,o.matrix)});g.add(m)});
  // mist lying in the valley, bank behind bank
  // each is worked out as it is drawn, so its edges tear and fold as it drifts
  [[0,62,-520,1300,330,.9],[60,34,-300,820,170,.85],[-40,17,-170,520,78,.8],[30,8,-92,320,30,.7],[-14,4.6,-40,210,16,.6],[16,2.6,-14,150,8,.42],[-6,1.6,12,110,5.5,.3]].forEach(([x,y,z,w,h,o],i)=>{
    const s=new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:pale},t:swayed,k:{value:new T.Vector4(w/h,o,i*7.3,w)}},vertexShader:"varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:`uniform vec3 c;uniform float t;uniform vec4 k;varying vec2 u;${NOISE}void main(){vec3 q=vec3(u.x*k.x*.9+t*(.9/k.w+.006),u.y*1.5,k.z+t*.012);float f=fbm(q+vec3(fbm(q*1.6+3.)*1.3,fbm(q*1.3+8.)*.5,0.));
        float top=.42+.42*(fbm(vec3(q.x*.55,k.z,t*.008))-.2),a=smoothstep(.0,.22,u.y)*smoothstep(top+.22,top-.18,u.y)*smoothstep(.36,.6,f+.12*(1.-u.y))*smoothstep(0.,.12,u.x)*smoothstep(1.,.88,u.x);
        gl_FragColor=vec4(c*(.18+1.5*smoothstep(.25,.75,f)),a*k.y);
        #include <colorspace_fragment>
      }`}));s.position.set(x,y,z);s.renderOrder=1+i*.1;g.add(s)});
  return g}

/* ---------- the summit: a ledge above a sea of cloud, just before sunrise ---------- */

const DAWN=[.13,-1500];                                                // how far to the right the sun waits, and how far off the great cloud stands
const TONE={rim:"#fbc39d",warm:"#cf8f92",mid:"#8a7ba6",fold:"#515089",deep:"#30346a"};
const toneU=()=>Object.fromEntries(Object.entries(TONE).map(([k,c])=>[k,{value:new T.Color(c)}]));
const DAWNSKY=`uniform vec3 e;vec3 sky(vec3 q){float y=q.y,az=q.x/max(.2,-q.z)-${DAWN[0].toFixed(2)},near=exp(-az*az*9.);
  vec3 c=mix(vec3(.022,.075,.12),vec3(.008,.014,.05),smoothstep(.08,.34,y));c=mix(c,vec3(.004,.006,.022),smoothstep(.25,.7,y));
  c=mix(vec3(.17,.105,.18)*(.28+.8*near),c,smoothstep(-.01,.15,y));c+=vec3(.52,.175,.125)*exp(-max(y,0.)*(23.-7.*near))*(.1+.9*near);
  c+=vec3(.36,.19,.08)*exp(-max(y,0.)*46.)*near*near;return c*mix(vec3(1.),e*1.45,.16);}`;
// The clouds come from tools/clouds.mjs: one picture each, with how much light there is above and how solid the cloud is below.
function cloudMap(name){
  const {w,h,src}=CLOUDS[name],t=new T.Texture(),i=new Image();t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.userData={w,h};
  i.onload=()=>{t.image=i;t.needsUpdate=true;now()};i.src=src;return t}
let swayed={value:0};
function ledge(){                                                      // the ledge itself: broken rock that stops short, with nothing beyond
  const n=new T.PlaneGeometry(150,67,400,220).rotateX(-Math.PI/2),p=n.attributes.position;
  const lip=x=>-9.5-3.5*fb(x*.09+3,1)-3*fb(x*.33,8)+Math.max(0,x-12)*1.35+Math.max(0,-x-24)*.5,up=(x,z)=>{
    const step=fb(x*.07+9,z*.09)*7,flat=Math.floor(step)+Math.min(1,(step%1)*3.2);
    const calm=Math.min(1,Math.max(0,(Math.hypot(x,z*1.3)-9)/9)),fall=Math.max(0,lip(x)-z);
    return (flat*.62-1.9)*calm+(fb(x*.35,z*.35+4)-.5)*1.7*(.35+.65*calm)+(fb(x*1.3,z*1.3)-.5)*.5-fall*(2.2+2.6*fb(x*.4,z*.2))};
  for(let i=0;i<p.count;i++){p.setZ(i,p.getZ(i)+22.5);p.setY(i,up(p.getX(i),p.getZ(i)))}n.computeVertexNormals();
  const g=new T.Group(),mat=ink(new T.MeshStandardMaterial({color:"#747487",roughness:1}),{freq:.8,tint:"#2c3768",dark:.2,light:.74,rough:.65}),m=new T.Mesh(n,mat);m.receiveShadow=true;g.add(m);
  for(let i=0;i<54;i++){const x=(rnd()-.45)*62,z=lip(x)+1+rnd()**1.4*30,s=.2+rnd()**5*2;if(Math.hypot(x,z)<8&&s>.6)continue;const b=new T.Mesh(rocks[i%3],mat);b.position.set(x,up(x,z)+s*.12,z);b.scale.set(s*1.2,s*.8,s);b.rotation.set(rnd()*6,rnd()*6,rnd()*6);b.castShadow=b.receiveShadow=true;g.add(b)}
  return g}
const MOON=[-.232,.226,.0118];                                        // how far left and up, and how large
function summit(){
  const g=new T.Group(),[,cy,cz]=sets.summit.cam,put=(tan,d)=>[tan*d,cz-d];
  const dome=new T.Mesh(new T.SphereGeometry(2400,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{e:{value:edge},t:swayed},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:`uniform float t;varying vec3 d;${NOISE}${DAWNSKY}void main(){vec3 q=normalize(d),b=q;b.y+=(fbm(q*vec3(5.,30.,5.))-.48)*.018;vec3 c=sky(b);vec2 s=q.xy/max(.2,-q.z);
      // a pale moon, not quite full, lit from the side the sun will rise; its dark edge is only sky
      vec2 m=(s-vec2(${MOON[0]},${MOON[1]}))/${MOON[2]};float r=length(m);if(r<9.){vec3 N=vec3(m,sqrt(max(0.,1.-r*r)));float edge=max(fwidth(r),.02),lit=smoothstep(-.06,.34,dot(N,normalize(vec3(.6,-.12,.8)))),sea=smoothstep(.4,.62,fbm(N*1.9+3.));
        c+=vec3(.5,.55,.58)*(1.-smoothstep(1.-edge,1.+edge,r))*lit*(1.-.34*sea)*.6;c+=vec3(.05,.07,.09)*exp(-max(0.,r-.6)*.7)*.32;}
      // a few thin streaks, low down and catching the light
      float low=smoothstep(.0,.03,s.y)*smoothstep(.17,.07,s.y),near=exp(-pow(s.x-${DAWN[0]},2.)*9.);
      float streak=smoothstep(.56,.74,fbm(vec3(s.x*3.2+t*.0012,s.y*62.,2.))*.6+fbm(vec3(s.x*13.,s.y*150.,7.))*.42)*low;c=mix(c,mix(vec3(.13,.11,.2),vec3(.72,.36,.28),near),streak*.6*(.3+.7*near));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}));dome.position.set(0,cy,cz);dome.renderOrder=-10;g.add(dome);
  const last=[];for(let i=0;i<1150;i++){const x=(rnd()-.5)*2.2,y=.1+rnd()**.8*.85,k=Math.min(1,(y-.08)/.24);if(Math.hypot(x-MOON[0],y-MOON[1])<MOON[2]*2.2)continue;last.push([x*2200,cy+y*2200,cz-2200,1.7+rnd()**4*2.8,rnd()<.7?"#dbe6f8":"#f6e2c8",k*(.3+.95*rnd()**2)])}
  const stars=starfield(last);stars.renderOrder=-9;g.add(stars);
  // a soft floor of cloud far below, drifting
  const sea=new T.Mesh(new T.PlaneGeometry(6000,2380,1,1).rotateX(-Math.PI/2).translate(0,-46,-1130),new T.ShaderMaterial({uniforms:{...toneU(),e:{value:edge},t:swayed},vertexShader:"varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`uniform vec3 warm,mid,fold,deep;uniform float t;varying vec3 w;${NOISE}${DAWNSKY}void main(){vec3 v=w-cameraPosition;float d=length(v),side=v.x/max(1.,-v.z),glow=exp(-pow(side-${DAWN[0]},2.)*9.);
        vec2 p=(w.xz+vec2(t*1.4,0.))*vec2(.0042,.0085);vec3 q=vec3(p,t*.006);float f=fbm(q+vec3(fbm(q*1.7+4.)*1.1,0.,0.)),far=smoothstep(150.,1500.,d),L=f+(fbm(q*4.+9.)-.48)*.3*(1.-far);
        vec3 c=mix(deep*.8,fold,smoothstep(.3,.5,L));c=mix(c,mix(mid,warm,glow*.8),smoothstep(.46,.72,L)*.75);c*=.42+.4*glow;
        c=mix(c,sky(vec3(v.x,0.,v.z)/d),smoothstep(100.,1700.,d));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`}));sea.renderOrder=-8;g.add(sea);
  // The great cloud, and a small one a long way behind it. k dims it, far lets the sky in with distance.
  const cloud=(name,tan,down,d,wide,{k=1,far=0,order,flip})=>{const map=cloudMap(name),w=wide*d,h=w*map.userData.h/map.userData.w,[x,z]=put(tan,d),m=new T.Mesh(new T.PlaneGeometry(w,h).translate(0,h/2,0),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...toneU(),map:{value:map},e:{value:edge},k:{value:new T.Vector3(k,far,flip?1:0)}},vertexShader:"varying vec2 u;varying vec3 w;void main(){u=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader:`uniform sampler2D map;uniform vec3 k,rim,warm,mid,fold,deep;varying vec2 u;varying vec3 w;${NOISE}${DAWNSKY}
      void main(){vec2 p=vec2(mix(u.x,1.-u.x,k.z),clamp(u.y,.002,.998)*.5);float a=texture2D(map,p).r;if(a<.004)discard;
        // broad washes of paint, laid over one another with a slightly dry brush
        float L=texture2D(map,p+vec2(0.,.5)).r,brush=(fbm(vec3(u*vec2(26.,34.),1.))-.48)*.2+(fbm(vec3(u*vec2(120.,150.),5.))-.48)*.07;
        L=L*1.06+brush-.26*smoothstep(.35,.95,mix(u.x,1.-u.x,k.z)+(.4-u.y)*.35)-.05;
        vec3 c=mix(deep,fold,smoothstep(.08,.24,L));c=mix(c,mid,smoothstep(.3,.43,L));c=mix(c,warm,smoothstep(.52,.62,L));c=mix(c,rim,smoothstep(.69,.79,L));c*=k.x*mix(vec3(1.),e*1.45,.12);
        vec3 v=normalize(w-cameraPosition),air=sky(vec3(v.x,.012,v.z))*.85;float foot=smoothstep(.0,.42,u.y+(fbm(vec3(u*7.,3.))-.48)*.16);
        c=mix(air,c,(1.-k.y)*(.3+.7*foot));gl_FragColor=vec4(c,a*smoothstep(.02,.3,foot));
        #include <colorspace_fragment>
      }`}));m.position.set(x,cy+down*d,z);m.renderOrder=order;g.add(m)};
  cloud("heap",-.02,-.01,2050,.15,{k:.8,far:.5,order:-7});
  cloud("tower",.325,-.03,-DAWN[1],.3,{k:.9,far:.03,order:-6});
  g.add(ledge());
  for(const [x,y,z,w,h,o] of [[-6,-9,-15,150,17,.34],[24,-6,-10,90,11,.2]]){const t=fogTex.clone();t.wrapS=T.RepeatWrapping;t.repeat.x=1.2;t.needsUpdate=true;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,color:"#77719c",transparent:true,depthWrite:false,opacity:o,fog:false}));m.position.set(x,y,z);m.renderOrder=1;g.add(m);mists.push(t)}
  return g}

/* ---------- the six places ---------- */

const DARK={a:"#4a3a35",b:"#1d1a1c"};
const sets={
  // span: how much land the wheel's light must shade; sit: how far the horizon falls below the hub, in wheel radii
  ground:{sun:[.5,.62,-.6],key:[-.36,.56,.72],power:3.4,fill:.5,turn:[-.035,.34,0],cam:[0,3.6,62],ring:[0,10.6,0],span:95,sit:.7,big:.31,
    make:()=>{const c=V(134,132,-700);return [desert(),world({r:80,at:c,...DARK,scale:3.4,rim:1.7,amb:.2}),rings(c,80),world({r:9,at:V(-64,236,-700),...DARK,scale:2.4,rim:1.5,amb:.14}),flare(V(187,186,-700),150)]}},
  plain:{sun:[.5,.62,-.6],key:[.05,.85,.6],power:3.3,fill:.12,turn:[-.03,.5,-.1],cam:[0,5.2,68],ring:[0,15.9,0],
    make:()=>[plain(0),world({r:464,at:V(-20,270,-2316),...DARK,scale:3.4,rim:1.7,amb:.16}),world({r:112,at:V(800,235,-2316),...DARK,scale:2.6,rim:1.5,amb:.13}),flare(V(306,600,-2316),560)]},
  asteroid:{sun:[-.62,.42,-.55],key:[-.62,.62,.45],power:3.2,fill:.14,turn:[-.16,-.5,.16],cam:[0,3,66],ring:[0,8,-4],
    make:()=>[belt(),perch(),world({r:70,at:V(128,36,-420),...DARK,scale:3.4,rim:1.6,amb:.14}),flare(V(78,85.5,-420),84)]},
  deep:{sun:[.5,.5,-.4],key:[.3,.5,.85],power:3.2,fill:.3,turn:[-.1,-.42,-.1],cam:[0,8,66],ring:[0,8,0],sit:1.0,make:()=>[deep()]},
  // overcast: a soft high light, and air that thickens with distance
  moor:{sun:[.3,.8,.4],key:[.42,.8,.62],power:2.7,fill:1.1,turn:[-.03,.36,.02],cam:[0,4.4,62],ring:[0,9.3,0],sit:.62,big:.3,air:true,make:()=>[moor()]},
  // cool shadow, with the first warmth coming low from the right
  summit:{sun:[.4,.1,-.9],key:[.93,.2,.42],power:2.5,warmth:"#ffbd9c",fill:2,turn:[-.03,.34,-.02],cam:[0,8,62],ring:[0,9.4,0],sit:.72,big:.29,clear:true,make:()=>[summit()]}
};
let v="plain",active=false;const built={};
function pick(name){
  v=name;const s=sets[v];sun.value.set(...s.sun).normalize();wheel.position.set(...s.ring);wheel.rotation.set(...s.turn);
  key.position.copy(V(...s.key).normalize()).multiplyScalar(s.span?170:50).add(wheel.position);key.intensity=s.power;key.color.set(s.warmth||"#fff0dc");fill.intensity=s.fill;
  const b=s.span||16;Object.assign(key.shadow.camera,{left:-b,right:b,top:b*.75,bottom:-b*.75,far:s.span?420:120});key.shadow.camera.updateProjectionMatrix();
  scene.fog=s.span?new T.Fog(haze,s.cam[2]+5,s.cam[2]+620):null;scene.fog&&(scene.fog.color=haze);if(s.air){scene.fog=new T.Fog(mist,72,560);scene.fog.color=mist}few.visible=!s.air&&!s.clear;
  wheel.updateMatrixWorld(true);inv.value.copy(wheel.matrixWorld).invert();
  if(!built[v]){seed={ground:7,plain:11,asteroid:29,deep:41,moor:5,summit:17}[v];built[v]=new T.Group();s.make().forEach(o=>built[v].add(o));scene.add(built[v])}
  for(const k in built)built[k].visible=k===v;
  reshade();
}

/* ---------- framing: the whole picture is scaled and slid as one, so its composition holds ---------- */

let W=1,H=1;const view={x:0,y:0,r:100},goal={...view},box=id=>document.getElementById(id).getBoundingClientRect();
// close view: the wheel fills the window, turned to face you, and can be enlarged and moved
let near=false,facing=0;const NEAREST=9,whole=()=>Math.min(W,H-90)*.47*10.05/RIM;   // r is the stone's edge; the hexagrams reach RIM
function hold(){goal.r=Math.min(Math.max(goal.r,whole()),whole()*NEAREST);const far=(goal.r-whole())*1.4,mx=W/2,my=(H-70)/2;goal.x=Math.min(Math.max(goal.x,mx-far),mx+far);goal.y=Math.min(Math.max(goal.y,my-far),my+far)}
// The degree at the wheel's left: 0° Aries, or the Ascendant of a birth chart. The whole wheel turns to bring it there; symbols and carvings stay upright.
// level: how far the tilt each place gives the wheel is taken out, so that the Ascendant is seen exactly at the left.
let spin=0,spinTo=0,level=0,levelTo=0;const turning=()=>spin!==spinTo||level!==levelTo;
function upright(){
  for(const o of signs15.values())o.mesh.rotation.z=rad(spin);for(const m of rooms.children)if(m.userData.n)m.rotation.z=rad(spin);
  for(const g of glyphs)for(const k of ["map","alphaMap","bumpMap","emissiveMap"]){const t=g.material[k];t.center.set(.5,.5);t.rotation=rad(spin)}
}
function face(){const k=1-.8*soft(facing),[x,y,z]=sets[v].turn;const even=-Math.atan(Math.sin(y*k)*Math.tan(x*k));wheel.rotation.set(x*k,y*k,z*k+(even-z*k)*level-rad(spin));wheel.updateMatrixWorld(true);inv.value.copy(wheel.matrixWorld).invert();reshade()}
function frame(snap){
  // only for a window of another size: this throws the whole picture away and makes a new one, which can hold up the graphics driver
  if(W!==innerWidth||H!==innerHeight){W=innerWidth;H=innerHeight;gl.setSize(W,H,false);cam.aspect=W/H}
  if(near){hold();if(snap)Object.assign(view,goal);return}
  const read=document.body.classList.contains("read"),menu=box("solids"),page=box("console"),sheet=read?box("sheet").width:0;
  const aside=menu.width+Math.min(52,Math.max(20,W*.034)),k=10.05/RIM;       // where the solids end when they stand at the side
  let x0=0,x1=W,y0=H*.1,y1=H*.8;
  if(W>=900){x0=Math.max(read?aside+(document.body.classList.contains("awaiting")?110:0):W*.16,page.width&&W>=1200?page.right:0);x1=read?W-sheet:W*.84;if(W<1200)y1=H*.92}
  else{y0=H*.14;y1=Math.max(H*.42,menu.top+scrollY-12)}
  goal.x=(x0+x1)/2;
  if(W>=1200){goal.r=Math.min((x1-x0)*.36,H*(sets[v].big||.265));goal.y=H*.7-goal.r*(sets[v].sit||1.05)}
  else{goal.r=Math.min((x1-x0)*.35,(y1-y0)*.35);goal.y=(y0+y1)/2-goal.r*.05}
  // with nothing open the solids float at the wheel's left, and their words to the left of those
  if(W>=900&&!read&&!page.width){const from=menu.width+300;goal.r=Math.min(goal.r,(W-from-16)/2*k);goal.x=Math.min(Math.max(goal.x,from+goal.r/k),W-16-goal.r/k)}
  if(snap)Object.assign(view,goal);
}
const mouse={x:0,y:0,a:0,b:0};addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&!near){mouse.a=e.clientX/innerWidth-.5;mouse.b=e.clientY/innerHeight-.5}});
function aim(){
  const s=sets[v],f=H/2/Math.tan(rad(16)),d=s.cam[2]-s.ring[2];
  cam.zoom=view.r*d/(10.05*f);cam.position.set(mouse.x*5,s.cam[1]-mouse.y*1.5,s.cam[2]);cam.lookAt(0,s.cam[1],0);
  cam.setViewOffset(W,H,0,0,W,H);cam.updateMatrixWorld();
  const p=wheel.position.clone().project(cam);                       // where the hub would fall, then slide it into place
  cam.setViewOffset(W,H,(p.x+1)*W/2-view.x,(1-p.y)*H/2-view.y,W,H);VIEWS.eye(view.x,view.y,view.r*.062);VIEWS.at={x:view.x,y:view.y,r:view.r*RIM/10.05,key:s.key,power:s.power,fill:s.fill,warm:s.warmth||"#fff0dc"};reveal();
}

/* ---------- motion ---------- */

let run=null,last=0,sway=0;const ease=t=>1-(1-t)**4,soft=t=>t*t*(3-2*t),signOf=(a,b)=>ELEMENTS[Math.floor((a??b)/30)%4];
function tint(name){edgeFrom.copy(edge);edgeTo.set(EDGE[name]);landFrom=land.map(c=>c.clone());landTo=LAND[name].map(c=>new T.Color(c));mixT=0;const css=root.style;css.setProperty("--panel","#0b090c");css.setProperty("--ink","#eadfca");css.setProperty("--accent",EDGE[name])}
function join(){beam.visible=S.g.visible&&M.g.visible;if(beam.visible)beam.geometry.setFromPoints([S.g.position,M.g.position]);
  glyphs.forEach((g,i)=>g.material.emissiveIntensity=[S,M].some(k=>k.g.visible&&Math.floor(k.d/30)===i)?1.1:0)}
const clear=(...ks)=>ks.forEach(k=>k.g.visible=k.line.visible=false);
function settle(a,b){if(a!=null)place(S,a);if(b!=null)place(M,b);join();seatSky();relight()}
function draw(){aim();gl.render(scene,cam)}
function blend(t){edge.lerpColors(edgeFrom,edgeTo,t);land.forEach((c,i)=>c.lerpColors(landFrom[i],landTo[i],t));mist.copy(MIST).lerp(edge,.07);pale.copy(mist).multiplyScalar(1.75)}
function step(dt){
  if(mixT<1){mixT=Math.min(1,mixT+dt/2.8);blend(soft(mixT))}
  if(run){run.t=Math.min(1,run.t+dt/3.1);for(const [k,a,span] of run.legs)place(k,(a+span*ease(run.t))%360);join();if(run.t>=1)run.end()}
  const k=1-Math.exp(-dt*2.6),q=near?1-Math.exp(-dt*9):k;for(const n in goal)view[n]+=(goal[n]-view[n])*q;
  if(facing!==+near){facing=near?Math.min(1,facing+dt/1.1):Math.max(0,facing-dt/1.1);face()}
  if(turning()){const far=(spinTo-spin+540)%360-180, more=levelTo-level;if(Math.abs(far)<.02&&Math.abs(more)<.002){spin=spinTo;level=levelTo;gua?.reletter?.()}else{spin=(spin+far*k+360)%360;level+=more*k}upright();face()}
  moveSky(k);if(web.children.length&&webT<1){webT=Math.min(1,webT+dt/.9);showWeb()}
  mouse.x+=(mouse.a-mouse.x)*k;mouse.y+=(mouse.b-mouse.y)*k;
  mists.forEach((m,i)=>m.offset.x+=dt*(.0011-.0002*i));
  // the belt creeps past, then slowly back: carried all the way round, its rocks would come between the wheel and whoever is looking
  if(built.asteroid)built.asteroid.children[0].rotation.y=BELT_SWAY*Math.sin((creep+=dt)*.0016/BELT_SWAY);
  if(v==="summit"||v==="moor")swayed.value+=dt;
  if(v==="deep"&&built.deep){const g=built.deep.children[0];drifting[0].position.x=Math.sin(sway+=dt*.02)*16;g.userData.slab.rotation.y+=dt*.012}
}
const covered=()=>W<900&&!near&&scrollY>H*.95;                         // on a phone the reading hides the wheel, so rest
let loop=0;                                                            // only the newest loop may draw
// At rest only mist, cloud and stars drift, too slowly for anyone to see the difference at 20 frames a second. Anything else is drawn every frame.
const REST=48;let drawn=0,busyTill=0;
const moving=()=>run||mixT<1||turning()||facing!==+near||web.children.length&&webT<1||["x","y","r"].some(n=>Math.abs(goal[n]-view[n])>.05)||Math.abs(mouse.a-mouse.x)+Math.abs(mouse.b-mouse.y)>.0005
  ||[...signs15.values()].some(o=>Math.abs((o.deg-o.g+540)%360-180)>.01||Math.abs(o.goal-o.r)>.002||Math.abs((!lit||lit.has(o.name)||over===o.name?1:.6)-o.mesh.material.opacity)>.004||Math.abs(o.size*(over===o.name?1.4:1)-o.mesh.scale.x)>.002);
function tick(now,mine){
  if(!active||still.matches||mine!==loop)return;
  step(Math.min(.05,(now-last)/1000));last=now;
  if(moving())busyTill=now+250;
  if(!covered()&&(now<busyTill||now-drawn>=REST-2)){draw();drawn=now}
  requestAnimationFrame(t=>tick(t,mine))}
function start(){const mine=++loop;if(still.matches){mixT=1;blend(1);frame(true);draw()}else requestAnimationFrame(t=>{last=t;tick(t,mine)})}
const now=()=>{if(active&&still.matches){facing=+near;if(turning()){spin=spinTo;level=levelTo;gua?.reletter?.()}upright();face();webT=1;showWeb();moveSky(1);Object.assign(view,goal);draw()}};   // without motion, go straight to the result
const api={
  stop(){if(run)run.end();active=false;loop++},                          // nothing more is drawn until show()
  // left: the degree to stand exactly at the left, or null for the usual place, with 0° Aries there. cusps: of twelve houses, or null
  sky(list,natal,left=null,cusps=null){spinTo=left??0;levelTo=+(left!==null);furnish(cusps);for(const [n,o] of signs15)if(!list.some(x=>x.name===n)){wheel.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.map.dispose();o.mesh.material.dispose();signs15.delete(n)}
    for(const {name,deg,path,small,color,rx=false,guest=false} of list){let o=signs15.get(name);
      if(!o){const mesh=new T.Mesh(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({map:symbol(path,rx),color:small?"#c9d3d2":"#fff1d6",transparent:true,depthWrite:false,fog:false}));mesh.renderOrder=10;                             // above every line
        mesh.scale.setScalar(small?.86:1);wheel.add(mesh);signs15.set(name,o={name,mesh,rx,guest,size:small?.86:1});if(guest){mesh.material.opacity=0;mesh.scale.setScalar(.3)}}
      if(o.rx!==rx){o.rx=rx;o.mesh.material.map.dispose();o.mesh.material.map=symbol(path,rx)}
      o.mesh.material.color.set(color?color:natal?small?"#d9b79c":"#ffcf9e":small?"#c9d3d2":"#fff1d6");o.color=color;o.deg=deg}
    if(!gua)engrave();relight();seatSky();for(const o of signs15.values())if(o.g===undefined){o.g=o.deg;o.r=o.goal}upright();moveSky(0);now()},
  pattern(p){weave(p);now()},
  glow(list){shine(list);now()},
  where(n){const h=HEX_RING.find(x=>x.n===n),p=wheel.localToWorld(V(...at(h.from+2.8125,FOOT+.5),FACE)).project(cam);return [(p.x+1)*W/2,(1-p.y)*H/2]},
  point(name){if(over===name)return;over=name;now()},                    // one symbol, raised under the pointer
  close(on){near=on;if(on){mouse.a=mouse.b=0;goal.r=whole();goal.x=W/2;goal.y=(H-70)/2}frame();now()},
  zoom(k,x=W/2,y=H/2,direct){if(!near)return;const r=goal.r;goal.r*=k;hold();const f=goal.r/r;goal.x=x-(x-goal.x)*f;goal.y=y-(y-goal.y)*f;hold();if(direct)Object.assign(view,goal);now()},
  pan(x,y){if(!near)return;goal.x+=x;goal.y+=y;hold();Object.assign(view,goal);now()},
  near(x,y){let best=null,d=Math.max(14,view.r*.075);for(const o of signs15.values()){const p=o.mesh.getWorldPosition(V()).project(cam),e=Math.hypot((p.x+1)*W/2-x,(1-p.y)*H/2-y);if(e<d){d=e;best=o.guest?{guest:o.name.slice(1)}:{body:o.name}}}
    if(best)return best;
    for(const [k,cast,size] of [[S,"Yang",.09],[M,"Yin",.062]])if(k.g.visible){const p=k.g.getWorldPosition(V()).project(cam);if(Math.hypot((p.x+1)*W/2-x,(1-p.y)*H/2-y)<view.r*size)return {cast}}
    // the hexagrams: on the scale the line is told by the degree, among the bars by the height, and on a name it is all six
    const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),cam);const m=wheel.matrixWorld.clone().invert(),o=ray.ray.origin.clone().applyMatrix4(m),q=ray.ray.direction.clone().transformDirection(m),t=(FACE-o.z)/q.z,X=o.x+q.x*t,Y=o.y+q.y*t,r=Math.hypot(X,Y),deg=((Math.atan2(Y,X)/Math.PI*180-180)%360+360)%360;
    if(r<7.5||r>12.8)return null;
    if(r<10.15)return {sign:Math.floor(deg/30)%12,deg};
    const arc=(deg+90)%360/5.625,ring=Math.floor(arc);
    return {ring,deg,line:r<FOOT-RISE/2?Math.floor((arc-ring)*6)+1:r<FOOT+5.5*RISE?Math.floor((r-FOOT)/RISE+.5)+1:null}},
  cast(a,b,fresh){
    if(run)run.end();
    // Yin (b) goes first and Yang (a) sets out from where it lies. An older cast may hold Yang alone.
    const all=[[M,b],[S,a]],go=all.filter(x=>x[1]!=null),from=go[0][0].g.visible?go[0][0].d:0;
    if(fresh)clear(...all.filter(x=>x[1]==null).map(x=>x[0]));join();tint(signOf(a,b));
    if(still.matches){mixT=1;blend(1);settle(a,b);draw();return Promise.resolve()}
    return new Promise(done=>{
      const move=(fresh?go:go.slice(1)).map(([k,to])=>[k,from,to]);
      run={t:0,legs:move.map(([k,p,q])=>[k,p,((q-p)%360+360)%360+720]),end(){clearTimeout(run.guard);run=null;settle(a,b);done()}};
      relight();
      run.guard=setTimeout(()=>run&&run.end(),4200);                  // a hidden tab draws nothing, so never wait on it
    })},
  show(a,b,name){active=true;pick(name);tint(a==null&&b==null?"idle":signOf(a,b));mixT=1;blend(1);clear(S,M);if(a!=null||b!=null)settle(a,b);else{join();seatSky();relight()}face();frame(true);moveSky(1);draw();start()}
};
const resize=snap=>{if(!active)return;frame(snap||still.matches);if(still.matches)draw()};
new ResizeObserver(()=>resize()).observe(document.getElementById("console"));new ResizeObserver(()=>resize()).observe(document.getElementById("solids"));
new MutationObserver(()=>resize()).observe(document.body,{attributes:true,attributeFilter:["class"]});
addEventListener("resize",()=>resize(true));still.addEventListener("change",()=>active&&start());

// film grain, reshuffled about nine times a second
const film=paint(256,256,c=>{const d=c.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const n=Math.random()+Math.random()-1;d.data[i]=n>0?255:0;d.data[i+1]=n>0?244:0;d.data[i+2]=n>0?228:0;d.data[i+3]=Math.abs(n)*27}c.putImageData(d,0,0)}),fg=document.getElementById("film");
fg.style.backgroundImage=`url(${film.image.toDataURL()})`;
setInterval(()=>{if(active&&!still.matches)fg.style.backgroundPosition=`${Math.random()*256|0}px ${Math.random()*256|0}px`},110);
return api;
};
