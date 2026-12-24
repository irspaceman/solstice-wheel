// The two views from space: a plain under a dark planet, and an asteroid in its belt.
// Style homage to Dan McPharlin: black sky, one cold edge of light, sponged shadow, few forms.
(window.VIEWS??={}).space=canvas=>{
const T=THREE,root=document.documentElement,rad=x=>x*Math.PI/180,still=matchMedia("(prefers-reduced-motion:reduce)");
const gl=new T.WebGLRenderer({canvas,antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,1.75));gl.setClearColor("#000");
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.5,4000);
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const V=(...a)=>new T.Vector3(...a);
// the thin light along every edge takes its colour from the element of the cast
const EDGE={idle:"#a9dbe4",Fire:"#e6ab88",Earth:"#d6cc98",Air:"#b4c6ee",Water:"#78c4bd"},ELEMENTS=["Fire","Earth","Air","Water"];
const edge=new T.Color(EDGE.idle),edgeFrom=edge.clone(),edgeTo=edge.clone();let mixT=1;
function paint(w,h,fn,data){const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"));const t=new T.CanvasTexture(c);t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;return t}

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
function unpack(d){
  const buf=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer,g=new T.BufferGeometry(),{cols:C,rows:N}=d,c=new Uint8Array(buf(d.c)),rgb=new Float32Array(c.length*3),ix=[];
  g.setAttribute("position",new T.BufferAttribute(Float32Array.from(new Int16Array(buf(d.p)),v=>v/32767*d.size),3));
  c.forEach((v,i)=>rgb.fill(v/200,i*3,i*3+3));g.setAttribute("color",new T.BufferAttribute(rgb,3));
  for(let j=0;j<(d.wrap?N:N-1);j++)for(let i=0;i<C;i++){const n=(i+1)%C,k=(j+1)%N,a=j*C+i,b=j*C+n,e=k*C+n,f=k*C+i;d.flip?ix.push(a,e,b,a,f,e):ix.push(a,b,e,a,e,f)}
  g.setIndex(ix);g.computeVertexNormals();return g}
const geo=unpack(SKETCH.wheel),rocks=["rock1","rock2","rock3"].map(k=>unpack(SKETCH[k]));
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
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:hal,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size*8);g.add(s);
  const l=new T.PointLight(hal,power,17,1.5);l.position.z=1.5;g.add(l);
  const line=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:c,transparent:true,opacity:.55}));line.visible=false;wheel.add(line);return {g,line,d:0}}
const S=marker("#f6e3a1","#e6b45e",.9,130),M=marker("#dbe9ea","#8fc4d2",.62,60);
function place(k,deg){const [x,y]=at(deg,6.1);k.g.position.set(x,y,.9);k.line.geometry.setFromPoints([V(0,0,.3),k.g.position]);k.d=deg;k.g.visible=k.line.visible=true}
const beam=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:"#efe3cc",transparent:true,opacity:.5}));beam.frustumCulled=false;wheel.add(beam);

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
const flare=(p,s)=>{const core=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false})),f=new T.Sprite(new T.SpriteMaterial({map:flareTex,blending:T.AdditiveBlending,depthWrite:false}));f.material.color=edge;core.scale.setScalar(.2);f.add(core);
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
  const g=new T.Group();const o=new T.Object3D(),put=[[],[],[]];
  for(let i=0;i<2300;i++){const d=95+1500*rnd()**1.15,a=(rnd()-.5)*1.5,x=Math.sin(a)*d,z=60-Math.cos(a)*d,y=(rnd()+rnd()+rnd()-1.5)*(5+d*.026),s=(.1+rnd()**14*4.6)*(.6+d*.0019);
    if(Math.hypot(x-2,y,z)<19+s*2)continue;put[i%3].push([x,y-4,z,s])}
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

/* ---------- the two places ---------- */

const DARK={a:"#4a3a35",b:"#1d1a1c"};
const sets={
  plain:{sun:[.5,.62,-.6],key:[.05,.85,.6],power:3.3,fill:.12,turn:[-.03,.5,-.1],cam:[0,5.2,68],ring:[0,15.9,0],
    make:()=>[plain(0),world({r:464,at:V(-20,270,-2316),...DARK,scale:3.4,rim:1.7,amb:.16}),world({r:112,at:V(800,235,-2316),...DARK,scale:2.6,rim:1.5,amb:.13}),flare(V(306,600,-2316),560)]},
  asteroid:{sun:[-.62,.42,-.55],key:[-.62,.62,.45],power:3.2,fill:.14,turn:[-.16,-.5,.16],cam:[0,3,66],ring:[0,8,-4],
    make:()=>[belt(),perch(),world({r:70,at:V(128,36,-420),...DARK,scale:3.4,rim:1.6,amb:.14}),flare(V(78,85.5,-420),84)]}
};
let v="plain",active=false;const built={};
function pick(name){
  v=name;const s=sets[v];sun.value.set(...s.sun).normalize();wheel.position.set(...s.ring);wheel.rotation.set(...s.turn);
  key.position.copy(V(...s.key).normalize()).multiplyScalar(50).add(wheel.position);key.intensity=s.power;key.color.set("#fff0dc");fill.intensity=s.fill;
  wheel.updateMatrixWorld(true);inv.value.copy(wheel.matrixWorld).invert();
  if(!built[v]){seed=v==="plain"?11:29;built[v]=new T.Group();s.make().forEach(o=>built[v].add(o));scene.add(built[v])}
  for(const k in built)built[k].visible=k===v;
}

/* ---------- framing: the whole picture is scaled and slid as one, so its composition holds ---------- */

let W=1,H=1;const view={x:0,y:0,r:100},goal={...view},box=id=>document.getElementById(id).getBoundingClientRect();
function frame(snap){
  W=innerWidth;H=innerHeight;gl.setSize(W,H,false);cam.aspect=W/H;
  const read=document.body.classList.contains("read"),c=box("console"),sheet=read?box("sheet").width:0;
  let x0=0,x1=W,y0=H*.1,y1=H*.8;
  if(W>=1200){x0=read?c.right:W*.22;x1=read?W-sheet:W*.84}
  else if(W>=900){x1=W-sheet;y1=Math.max(H*.58,H-c.height-40)}
  else{y0=H*.14;y1=Math.max(H*.5,H-c.height-20)}
  goal.x=(x0+x1)/2;
  if(W>=1200){goal.r=Math.min((x1-x0)*.42,H*.265);goal.y=H*.7-goal.r*1.05}
  else{goal.r=Math.min((x1-x0)*.41,(y1-y0)*.42);goal.y=(y0+y1)/2-goal.r*.05}
  if(snap)Object.assign(view,goal);
}
const mouse={x:0,y:0,a:0,b:0};addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){mouse.a=e.clientX/innerWidth-.5;mouse.b=e.clientY/innerHeight-.5}});
function aim(){
  const s=sets[v],f=H/2/Math.tan(rad(16)),d=s.cam[2]-s.ring[2];
  cam.zoom=view.r*d/(10.05*f);cam.position.set(mouse.x*5,s.cam[1]-mouse.y*1.5,s.cam[2]);cam.lookAt(0,s.cam[1],0);
  cam.setViewOffset(W,H,0,0,W,H);cam.updateMatrixWorld();
  const p=wheel.position.clone().project(cam);                       // where the hub would fall, then slide it into place
  cam.setViewOffset(W,H,(p.x+1)*W/2-view.x,(1-p.y)*H/2-view.y,W,H);VIEWS.eye(view.x,view.y,view.r*.062);
}

/* ---------- motion ---------- */

let run=null,last=0;const ease=t=>1-(1-t)**4,soft=t=>t*t*(3-2*t),signOf=(a,b)=>ELEMENTS[Math.floor((b??a)/30)%4];
function tint(name){edgeFrom.copy(edge);edgeTo.set(EDGE[name]);mixT=0;const css=root.style;css.setProperty("--panel","#0b090c");css.setProperty("--ink","#eadfca");css.setProperty("--accent",EDGE[name])}
function join(){beam.visible=S.g.visible&&M.g.visible;if(beam.visible)beam.geometry.setFromPoints([S.g.position,M.g.position]);
  glyphs.forEach((g,i)=>g.material.emissiveIntensity=[S,M].some(k=>k.g.visible&&Math.floor(k.d/30)===i)?1.1:0)}
const clear=(...ks)=>ks.forEach(k=>k.g.visible=k.line.visible=false);
function settle(a,b){place(S,a);if(b!=null)place(M,b);join()}
function draw(){aim();gl.render(scene,cam)}
function step(dt){
  if(mixT<1){mixT=Math.min(1,mixT+dt/2.8);edge.lerpColors(edgeFrom,edgeTo,soft(mixT))}
  if(run){run.t=Math.min(1,run.t+dt/3.1);for(const [k,a,span] of run.legs)place(k,(a+span*ease(run.t))%360);join();if(run.t>=1)run.end()}
  const k=1-Math.exp(-dt*2.6);for(const n in goal)view[n]+=(goal[n]-view[n])*k;
  mouse.x+=(mouse.a-mouse.x)*k;mouse.y+=(mouse.b-mouse.y)*k;
  if(built.asteroid)built.asteroid.children[0].rotation.y+=dt*.0016;     // the belt creeps past
}
function tick(now){if(!active||still.matches)return;step(Math.min(.05,(now-last)/1000));last=now;draw();requestAnimationFrame(tick)}
function start(){if(still.matches){mixT=1;edge.copy(edgeTo);frame(true);draw()}else requestAnimationFrame(t=>{last=t;tick(t)})}
const api={
  cast(a,b,fresh){
    if(run)run.end();if(fresh)clear(M);join();tint(signOf(a,b));
    if(still.matches){mixT=1;edge.copy(edgeTo);settle(a,b);draw();return Promise.resolve()}
    return new Promise(done=>{
      const move=[];if(fresh)move.push([S,S.g.visible?S.d:0,a]);if(b!=null)move.push([M,S.d,b]);
      run={t:0,legs:move.map(([k,p,q])=>[k,p,((q-p)%360+360)%360+720]),end(){clearTimeout(run.guard);run=null;settle(a,b);done()}};
      run.guard=setTimeout(()=>run&&run.end(),4200);                  // a hidden tab draws nothing, so never wait on it
    })},
  show(a,b,name){active=true;pick(name);tint(a==null?"idle":signOf(a,b));mixT=1;edge.copy(edgeTo);clear(S,M);if(a!=null)settle(a,b);else join();frame(true);draw();start()},
  hide(){active=false}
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
