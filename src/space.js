// The three places the wheel can stand: a desert, a plain under a dark planet, and an asteroid in its belt.
// Style homage to Dan McPharlin: black sky, one cold edge of light, sponged shadow, few forms.
(window.VIEWS??={}).build=canvas=>{
const T=THREE,root=document.documentElement,rad=x=>x*Math.PI/180,still=matchMedia("(prefers-reduced-motion:reduce)");
const gl=new T.WebGLRenderer({canvas,antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,1.75));gl.setClearColor("#000");
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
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
const signs15=new Map(),leads=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:"#b3a4ea",transparent:true,opacity:.85,depthWrite:false,fog:false}));leads.frustumCulled=false;wheel.add(leads);
const symbol=path=>paint(256,256,k=>{k.scale(8,8);k.translate(4,4);k.lineCap=k.lineJoin="round";const p=new Path2D(path);k.shadowColor="#000";k.shadowBlur=26;k.strokeStyle="#000d";k.lineWidth=5.5;k.stroke(p);k.stroke(p);k.shadowBlur=0;k.strokeStyle="#fff";k.lineWidth=1.9;k.stroke(p)});
function seatSky(){                                                    // symbols that would overlap, or sit on a cast, step inward
  const taken=[S,M].filter(k=>k.g.visible).map(k=>[...at(k.d,6.1),k===S?1.75:1.5]);
  for(const o of [...signs15.values()].sort((a,b)=>a.deg-b.deg)){
    let r=6.4;while(r>2.6&&taken.some(([x,y,far])=>Math.hypot(x-at(o.deg,r)[0],y-at(o.deg,r)[1])<far))r-=.5;
    o.goal=r;taken.push([...at(o.deg,r),1.08])}
}
let over=null;
function moveSky(k){
  const p=[];for(const o of signs15.values()){o.g=(o.g+((o.deg-o.g+540)%360-180)*k+360)%360;o.r+=(o.goal-o.r)*k;o.mesh.position.set(...at(o.g,o.r),.75);const m=o.mesh.material;m.opacity+=((!lit||lit.has(o.name)||over===o.name?1:.6)-m.opacity)*k;const big=o.size*(over===o.name?1.4:1),s=o.mesh.scale.x;o.mesh.scale.setScalar(s+(big-s)*Math.min(1,k*3));
    p.push(...at(o.g,7.42),.6,...at(o.g,Math.min(7.1,o.r+.5)),.6)}
  leads.geometry.setAttribute("position",new T.Float32BufferAttribute(p,3));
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
    const low=g=>Math.sin(rad(180+g))<0, v=y=>1-y/2048;                // turned upright on the lower half
    gua.fine.push(plateMesh([...HEX_RING.map((h,i)=>{const g=h.from+2.8125,x=(i%8)/8,y=(i>>3)*192;return {g,r:12.4,w:.98,h:.735,color:"#e6dcc8",flip:low(g),uv:[x,v(y+192),x+.125,v(y)]}}),
      ...HEX_RING.flatMap(h=>six.map(l=>{const g=h.from+(l-.5)*LINE;return {g,r:10.36,w:.15,h:.15,color:"#e6dcc8",flip:low(g),uv:[(l-1)/16,v(1664),l/16,v(1536)]}}))],8,{alphaMap:map}));
    now()};
  document.fonts.load("500 32px Jost").then(letter,letter);
}
function relight(){
  if(!gua)return;
  const moving=k=>run?.legs.some(l=>l[0]===k), on=[...[...signs15.values()].map(o=>[o.deg,"#fff1d6"]),...[[M,"#8fd3ea"],[S,"#f3bd5c"]].filter(([k])=>k.g.visible&&!moving(k)).map(([k,c])=>[k.d,c])];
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
  for(const {n,color,from} of list)if(from!=null){const h=HEX_RING.find(x=>x.n===n),a=V(...at(from,7.2),.5),b=V(...at(h.from+2.8125,10.1),FACE),m=new T.Mesh(new T.PlaneGeometry(a.distanceTo(b),.06),new T.MeshBasicMaterial({color,transparent:true,opacity:.8,depthTest:false,depthWrite:false,fog:false}));
    m.position.copy(a).lerp(b,.5);m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);m.renderOrder=6;paths.add(m)}
}
const reveal=()=>{if(!gua)return;const k=soft(Math.min(1,Math.max(0,(view.r/whole()-1.3)/.9)));for(const m of gua.fine){m.visible=k>0;m.material.opacity=k*(m.userData.o||1)}};
/* a pattern, drawn from degree to degree: cool lines flow, warm lines press */
const soften=paint(4,64,(k,w,h)=>{const g=k.createLinearGradient(0,0,0,h);g.addColorStop(0,"#000");g.addColorStop(.5,"#fff");g.addColorStop(1,"#000");k.fillStyle=g;k.fillRect(0,0,w,h)},true);
const web=new T.Group();wheel.add(web);let lit=null,webT=0;
function weave(p){
  for(const o of [...web.children]){web.remove(o);o.geometry.dispose();o.material.dispose()}
  lit=p?new Set(p.bodies):null;webT=0;if(!p)return;
  for(const e of p.edges){const a=V(...at(e.from,7.2),.45),b=V(...at(e.to,7.2),.45),l=a.distanceTo(b);
    for(const [w,o] of [[.09,.95],[.7,.3]]){const m=new T.Mesh(new T.PlaneGeometry(l,w),new T.MeshBasicMaterial({color:e.hard?"#f0906a":e.minor?"#f0d890":"#8fe0d6",transparent:true,opacity:0,depthWrite:false,fog:false,alphaMap:w>.1?soften:null}));
      m.userData.o=o;m.position.copy(a).lerp(b,.5);m.rotation.z=Math.atan2(b.y-a.y,b.x-a.x);web.add(m)}}
}
const showWeb=()=>web.children.forEach(m=>{m.material.opacity=m.userData.o*webT});

/* light, one hard source and almost no fill, so shadow falls to black */
const key=new T.DirectionalLight("#fff",3);key.castShadow=true;key.shadow.mapSize.set(4096,4096);key.shadow.normalBias=.06;key.shadow.bias=-.0006;
Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:120});const fill=new T.HemisphereLight("#7fa6b8","#3a1c16",.35);key.target=wheel;scene.add(key,fill);
{const p=[];for(let i=0;i<260;i++)p.push(...V(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(3000));const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));
scene.add(new T.Points(g,new T.PointsMaterial({color:"#cfe0e2",size:1.5,sizeAttenuation:false,transparent:true,opacity:.5})))}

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

/* ---------- the three places ---------- */

const DARK={a:"#4a3a35",b:"#1d1a1c"};
const sets={
  // span: how much land the wheel's light must shade; sit: how far the horizon falls below the hub, in wheel radii
  ground:{sun:[.5,.62,-.6],key:[-.36,.56,.72],power:3.4,fill:.5,turn:[-.035,.34,0],cam:[0,3.6,62],ring:[0,10.6,0],span:95,sit:.7,big:.31,
    make:()=>{const c=V(134,132,-700);return [desert(),world({r:80,at:c,...DARK,scale:3.4,rim:1.7,amb:.2}),rings(c,80),world({r:9,at:V(-64,236,-700),...DARK,scale:2.4,rim:1.5,amb:.14}),flare(V(187,186,-700),150)]}},
  plain:{sun:[.5,.62,-.6],key:[.05,.85,.6],power:3.3,fill:.12,turn:[-.03,.5,-.1],cam:[0,5.2,68],ring:[0,15.9,0],
    make:()=>[plain(0),world({r:464,at:V(-20,270,-2316),...DARK,scale:3.4,rim:1.7,amb:.16}),world({r:112,at:V(800,235,-2316),...DARK,scale:2.6,rim:1.5,amb:.13}),flare(V(306,600,-2316),560)]},
  asteroid:{sun:[-.62,.42,-.55],key:[-.62,.62,.45],power:3.2,fill:.14,turn:[-.16,-.5,.16],cam:[0,3,66],ring:[0,8,-4],
    make:()=>[belt(),perch(),world({r:70,at:V(128,36,-420),...DARK,scale:3.4,rim:1.6,amb:.14}),flare(V(78,85.5,-420),84)]}
};
let v="plain",active=false;const built={};
function pick(name){
  v=name;const s=sets[v];sun.value.set(...s.sun).normalize();wheel.position.set(...s.ring);wheel.rotation.set(...s.turn);
  key.position.copy(V(...s.key).normalize()).multiplyScalar(s.span?170:50).add(wheel.position);key.intensity=s.power;key.color.set("#fff0dc");fill.intensity=s.fill;
  const b=s.span||16;Object.assign(key.shadow.camera,{left:-b,right:b,top:b*.75,bottom:-b*.75,far:s.span?420:120});key.shadow.camera.updateProjectionMatrix();
  scene.fog=s.span?new T.Fog(haze,s.cam[2]+5,s.cam[2]+620):null;scene.fog&&(scene.fog.color=haze);
  wheel.updateMatrixWorld(true);inv.value.copy(wheel.matrixWorld).invert();
  if(!built[v]){seed={ground:7,plain:11,asteroid:29}[v];built[v]=new T.Group();s.make().forEach(o=>built[v].add(o));scene.add(built[v])}
  for(const k in built)built[k].visible=k===v;
}

/* ---------- framing: the whole picture is scaled and slid as one, so its composition holds ---------- */

let W=1,H=1;const view={x:0,y:0,r:100},goal={...view},box=id=>document.getElementById(id).getBoundingClientRect();
// close view: the wheel fills the window, turned to face you, and can be enlarged and moved
let near=false,facing=0;const NEAREST=9,whole=()=>Math.min(W,H-90)*.47*10.05/RIM;   // r is the stone's edge; the hexagrams reach RIM
function hold(){goal.r=Math.min(Math.max(goal.r,whole()),whole()*NEAREST);const far=(goal.r-whole())*1.4,mx=W/2,my=(H-70)/2;goal.x=Math.min(Math.max(goal.x,mx-far),mx+far);goal.y=Math.min(Math.max(goal.y,my-far),my+far)}
function face(){const k=1-.8*soft(facing),[x,y,z]=sets[v].turn;wheel.rotation.set(x*k,y*k,z*k);wheel.updateMatrixWorld(true);inv.value.copy(wheel.matrixWorld).invert()}
function frame(snap){
  W=innerWidth;H=innerHeight;gl.setSize(W,H,false);cam.aspect=W/H;
  if(near){hold();if(snap)Object.assign(view,goal);return}
  const read=document.body.classList.contains("read"),c=box("console"),sheet=read?box("sheet").width:0;
  let x0=0,x1=W,y0=H*.1,y1=H*.8;
  if(W>=1200){x0=read?c.right:W*.22;x1=read?W-sheet:W*.84}
  else if(W>=900){x1=W-sheet;y1=Math.max(H*.58,H-c.height-40)}
  else{y0=H*.14;y1=Math.max(H*.5,H-c.height-20)}
  goal.x=(x0+x1)/2;
  if(W>=1200){goal.r=Math.min((x1-x0)*.36,H*(sets[v].big||.265));goal.y=H*.7-goal.r*(sets[v].sit||1.05)}
  else{goal.r=Math.min((x1-x0)*.35,(y1-y0)*.35);goal.y=(y0+y1)/2-goal.r*.05}
  if(snap)Object.assign(view,goal);
}
const mouse={x:0,y:0,a:0,b:0};addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&!near){mouse.a=e.clientX/innerWidth-.5;mouse.b=e.clientY/innerHeight-.5}});
function aim(){
  const s=sets[v],f=H/2/Math.tan(rad(16)),d=s.cam[2]-s.ring[2];
  cam.zoom=view.r*d/(10.05*f);cam.position.set(mouse.x*5,s.cam[1]-mouse.y*1.5,s.cam[2]);cam.lookAt(0,s.cam[1],0);
  cam.setViewOffset(W,H,0,0,W,H);cam.updateMatrixWorld();
  const p=wheel.position.clone().project(cam);                       // where the hub would fall, then slide it into place
  cam.setViewOffset(W,H,(p.x+1)*W/2-view.x,(1-p.y)*H/2-view.y,W,H);VIEWS.eye(view.x,view.y,view.r*.062);reveal();
}

/* ---------- motion ---------- */

let run=null,last=0;const ease=t=>1-(1-t)**4,soft=t=>t*t*(3-2*t),signOf=(a,b)=>ELEMENTS[Math.floor((a??b)/30)%4];
function tint(name){edgeFrom.copy(edge);edgeTo.set(EDGE[name]);landFrom=land.map(c=>c.clone());landTo=LAND[name].map(c=>new T.Color(c));mixT=0;const css=root.style;css.setProperty("--panel","#0b090c");css.setProperty("--ink","#eadfca");css.setProperty("--accent",EDGE[name])}
function join(){beam.visible=S.g.visible&&M.g.visible;if(beam.visible)beam.geometry.setFromPoints([S.g.position,M.g.position]);
  glyphs.forEach((g,i)=>g.material.emissiveIntensity=[S,M].some(k=>k.g.visible&&Math.floor(k.d/30)===i)?1.1:0)}
const clear=(...ks)=>ks.forEach(k=>k.g.visible=k.line.visible=false);
function settle(a,b){if(a!=null)place(S,a);if(b!=null)place(M,b);join();seatSky();relight()}
function draw(){aim();gl.render(scene,cam)}
function blend(t){edge.lerpColors(edgeFrom,edgeTo,t);land.forEach((c,i)=>c.lerpColors(landFrom[i],landTo[i],t))}
function step(dt){
  if(mixT<1){mixT=Math.min(1,mixT+dt/2.8);blend(soft(mixT))}
  if(run){run.t=Math.min(1,run.t+dt/3.1);for(const [k,a,span] of run.legs)place(k,(a+span*ease(run.t))%360);join();if(run.t>=1)run.end()}
  const k=1-Math.exp(-dt*2.6),q=near?1-Math.exp(-dt*9):k;for(const n in goal)view[n]+=(goal[n]-view[n])*q;
  if(facing!==+near){facing=near?Math.min(1,facing+dt/1.1):Math.max(0,facing-dt/1.1);face()}
  moveSky(k);if(web.children.length&&webT<1){webT=Math.min(1,webT+dt/.9);showWeb()}
  mouse.x+=(mouse.a-mouse.x)*k;mouse.y+=(mouse.b-mouse.y)*k;
  mists.forEach((m,i)=>m.offset.x+=dt*(.0011-.0002*i));
  if(built.asteroid)built.asteroid.children[0].rotation.y+=dt*.0016;     // the belt creeps past
}
const covered=()=>W<900&&!near&&scrollY>H*.95;                         // on a phone the reading hides the wheel, so rest
let loop=0;                                                            // only the newest loop may draw
function tick(now,mine){if(!active||still.matches||mine!==loop)return;step(Math.min(.05,(now-last)/1000));last=now;if(!covered())draw();requestAnimationFrame(t=>tick(t,mine))}
function start(){const mine=++loop;if(still.matches){mixT=1;blend(1);frame(true);draw()}else requestAnimationFrame(t=>{last=t;tick(t,mine)})}
const now=()=>{if(active&&still.matches){facing=+near;face();webT=1;showWeb();moveSky(1);Object.assign(view,goal);draw()}};   // without motion, go straight to the result
const api={
  stop(){if(run)run.end();active=false;loop++},                          // nothing more is drawn until show()
  sky(list,natal){for(const [n,o] of signs15)if(!list.some(x=>x.name===n)){wheel.remove(o.mesh);o.mesh.geometry.dispose();o.mesh.material.map.dispose();o.mesh.material.dispose();signs15.delete(n)}
    for(const {name,deg,path,small} of list){let o=signs15.get(name);
      if(!o){const mesh=new T.Mesh(new T.PlaneGeometry(1.5,1.5),new T.MeshBasicMaterial({map:symbol(path),color:small?"#c9d3d2":"#fff1d6",transparent:true,depthWrite:false,fog:false}));mesh.renderOrder=10;                             // above every line
        mesh.scale.setScalar(small?.86:1);wheel.add(mesh);signs15.set(name,o={name,mesh,size:small?.86:1})}
      o.mesh.material.color.set(natal?small?"#d9b79c":"#ffcf9e":small?"#c9d3d2":"#fff1d6");o.deg=deg}
    if(!gua)engrave();relight();seatSky();for(const o of signs15.values())if(o.g===undefined){o.g=o.deg;o.r=o.goal}moveSky(0);now()},
  pattern(p){weave(p);now()},
  glow(list){shine(list);now()},
  where(n){const h=HEX_RING.find(x=>x.n===n),p=wheel.localToWorld(V(...at(h.from+2.8125,FOOT+.5),FACE)).project(cam);return [(p.x+1)*W/2,(1-p.y)*H/2]},
  point(name){if(over===name)return;over=name;now()},                    // one symbol, raised under the pointer
  close(on){near=on;if(on){mouse.a=mouse.b=0;goal.r=whole();goal.x=W/2;goal.y=(H-70)/2}frame();now()},
  zoom(k,x=W/2,y=H/2,direct){if(!near)return;const r=goal.r;goal.r*=k;hold();const f=goal.r/r;goal.x=x-(x-goal.x)*f;goal.y=y-(y-goal.y)*f;hold();if(direct)Object.assign(view,goal);now()},
  pan(x,y){if(!near)return;goal.x+=x;goal.y+=y;hold();Object.assign(view,goal);now()},
  near(x,y){let best=null,d=Math.max(14,view.r*.075);for(const o of signs15.values()){const p=o.mesh.getWorldPosition(V()).project(cam),e=Math.hypot((p.x+1)*W/2-x,(1-p.y)*H/2-y);if(e<d){d=e;best={body:o.name}}}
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
new ResizeObserver(()=>resize()).observe(document.getElementById("console"));
new MutationObserver(()=>resize()).observe(document.body,{attributes:true,attributeFilter:["class"]});
addEventListener("resize",()=>resize(true));still.addEventListener("change",()=>active&&start());

// film grain, reshuffled about nine times a second
const film=paint(256,256,c=>{const d=c.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const n=Math.random()+Math.random()-1;d.data[i]=n>0?255:0;d.data[i+1]=n>0?244:0;d.data[i+2]=n>0?228:0;d.data[i+3]=Math.abs(n)*27}c.putImageData(d,0,0)}),fg=document.getElementById("film");
fg.style.backgroundImage=`url(${film.image.toDataURL()})`;
setInterval(()=>{if(active&&!still.matches)fg.style.backgroundPosition=`${Math.random()*256|0}px ${Math.random()*256|0}px`},110);
return api;
};
