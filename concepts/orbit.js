// Rough sketches for a version of the wheel seen from high up or from space.
// orbit.html#a to #d picks one; add "r" (#ar) to see it with a reading open.
(()=>{
const T=THREE,cv=document.getElementById("c"),root=document.documentElement,rad=x=>x*Math.PI/180;
const gl=new T.WebGLRenderer({canvas:cv,antialias:true});gl.setPixelRatio(Math.min(devicePixelRatio,1.75));gl.setClearColor("#000");
gl.shadowMap.enabled=true;gl.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.5,4000);
let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const V=(...a)=>new T.Vector3(...a);
function paint(w,h,fn,data){const c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"));const t=new T.CanvasTexture(c);t.colorSpace=data?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;return t}

/* the stone wheel, as in the ground version */
const d=MODELS.ring,buf=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0)).buffer,geo=new T.BufferGeometry();
geo.setAttribute("position",new T.BufferAttribute(Float32Array.from(new Int16Array(buf(d.p)),v=>v/32767*d.size),3));
geo.setAttribute("color",new T.BufferAttribute(Float32Array.from(new Uint8Array(buf(d.c)),v=>v/200),3));
geo.setIndex(new T.BufferAttribute(new Uint16Array(buf(d.i)),1));geo.computeVertexNormals();
const STONE="#a3988b",wheel=new T.Group();scene.add(wheel);
const ring=new T.Mesh(geo,new T.MeshStandardMaterial({color:STONE,roughness:1,vertexColors:true}));ring.castShadow=ring.receiveShadow=true;wheel.add(ring);
const at=(g,r)=>[r*Math.cos(rad(180+g)),r*Math.sin(rad(180+g))],glyphs=[];
{const [cols,r0,dr]=d.face,p=geo.attributes.position,face=(x,y)=>{const u=Math.round(((Math.atan2(y,x)/Math.PI/2+1)%1)*cols)%cols,j=Math.round((Math.hypot(x,y)-r0)/dr);return p.getZ(j*cols+u)};
for(let i=0;i<12;i++){const [x,y]=at(i*30+15,8.93),g=new T.PlaneGeometry(1.6,1.6,14,14),q=g.attributes.position;
  for(let k=0;k<q.count;k++){const a=x+q.getX(k),b=y+q.getY(k);q.setXYZ(k,a,b,face(a,b)+.03)}g.computeVertexNormals();
  const art=(back,ink,wide,soft,data)=>paint(256,256,k=>{k.fillStyle=back;k.fillRect(0,0,256,256);k.filter=`blur(${soft}px)`;k.fillStyle=k.strokeStyle=ink;k.lineWidth=wide;k.lineJoin="round";k.font='178px "Noto Sans Symbols","DejaVu Sans","Segoe UI Symbol",sans-serif';k.textAlign="center";k.textBaseline="middle";const c="♈♉♊♋♌♍♎♏♐♑♒♓"[i]+"\uFE0E";k.fillText(c,128,138);k.strokeText(c,128,138)},data);
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color:STONE,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,map:art("#ccc","#383635",6,3),alphaMap:art("#000","#fff",16,4,true),bumpMap:art("#fff","#000",7,4,true),bumpScale:9,emissive:"#f3dfbd",emissiveIntensity:0,emissiveMap:art("#000","#fff",4,2)}));
  o.receiveShadow=true;wheel.add(o);glyphs.push(o)}}
const hub=new T.Mesh(new T.SphereGeometry(.62,40,28),new T.MeshStandardMaterial({color:"#0b0b10",roughness:.22}));wheel.add(hub);

/* sun and moon markers, slowly travelling */
const glowTex=paint(256,256,x=>{const g=x.createRadialGradient(128,128,16,128,128,128);g.addColorStop(0,"#fff9");g.addColorStop(.3,"#fff3");g.addColorStop(1,"#fff0");x.fillStyle=g;x.fillRect(0,0,256,256)});
function marker(c,hal,size,power){const g=new T.Group();wheel.add(g);g.add(new T.Mesh(new T.SphereGeometry(size,40,28),new T.MeshBasicMaterial({color:c})));
  const s=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:hal,blending:T.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size*8);g.add(s);
  const l=new T.PointLight(hal,power,17,1.5);l.position.z=1.5;g.add(l);
  const line=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineBasicMaterial({color:c,transparent:true,opacity:.55}));wheel.add(line);return {g,line}}
const S=marker("#f6e3a1","#e6b45e",.9,130),M=marker("#dbe9ea","#8fc4d2",.62,60);
function place(k,deg){const [x,y]=at(deg,6.1);k.g.position.set(x,y,.9);k.line.geometry.setFromPoints([V(0,0,.3),k.g.position]);k.deg=((deg%360)+360)%360}

/* light, one hard source and almost no fill, so shadow falls to black */
const key=new T.DirectionalLight("#fff",3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.06;key.shadow.bias=-.0006;
Object.assign(key.shadow.camera,{left:-16,right:16,top:16,bottom:-16,near:1,far:120});const fill=new T.HemisphereLight("#7fa6b8","#3a1c16",.35);scene.add(key,fill);
{const p=[];for(let i=0;i<260;i++)p.push(...V(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(3000));const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));
scene.add(new T.Points(g,new T.PointsMaterial({color:"#cfe0e2",size:1.5,sizeAttenuation:false,transparent:true,opacity:.5})))}

/* worlds: sponged paint, a hard terminator, a thin cold edge. The wheel's shadow is worked out per pixel. */
const NOISE=`float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const inv={value:new T.Matrix4()},sun={value:V()};
function world(o){
  const g=new T.Group();g.position.copy(o.at);
  const u={a:{value:new T.Color(o.a)},b:{value:new T.Color(o.b)},e:{value:new T.Color(o.edge||"#a9dbe4")},l:sun,m:inv,k:{value:o.scale},amb:{value:o.amb||0},rim:{value:o.rim??1},cl:{value:o.cloud||0},R:{value:o.r}};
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
  }`}));g.add(air);scene.add(g);return g}

/* a star breaking over the edge */
const flareTex=paint(512,512,x=>{x.globalCompositeOperation="lighter";const blob=(rx,ry,c)=>{x.save();x.translate(256,256);x.scale(rx,ry);const g=x.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,c+"ff");g.addColorStop(.18,c+"66");g.addColorStop(1,c+"00");x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore()};
  blob(130,130,"#2f6f8c");blob(16,250,"#3f8fb0");blob(200,9,"#3f8fb0");blob(70,70,"#8fd0e0");blob(30,30,"#ffffff");blob(22,22,"#ffffff")});
const flare=(p,s)=>{const f=new T.Sprite(new T.SpriteMaterial({map:flareTex,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));f.position.copy(p);f.scale.setScalar(s);scene.add(f);return f};

/* ---------- the four sketches ---------- */
const DARK={a:"#4a3a35",b:"#1d1a1c"},RUST={a:"#96543f",b:"#552a28"};
const sets={
  a:{sun:[.52,.5,-.69],key:[.75,.55,.5],power:1.5,fill:.22,turn:[.04,.42,0],cam:[0,0,64],look:[0,0,0],shift:[0,.1],read:[0,.23,1.75],
     make:()=>[world({r:50,at:V(-37,-17,-160),...DARK,scale:3.2,rim:1.5,amb:.13}),world({r:11,at:V(74,2,-170),...DARK,scale:2.6,rim:1.3,amb:.1}),flare(V(-1.5,19,-158),62)]},
  b:{sun:[-.5,.62,.42],power:3.4,fill:.4,turn:[-1.02,0,.1],cam:[0,17,60],look:[0,-7.5,0],shift:[.04,.02],read:[-.12,-.1,1.15],
     make:()=>[world({r:300,at:V(0,-325,-30),...RUST,scale:17,rim:.75,air:.022,cloud:.5}),world({r:16,at:V(120,62,-420),...DARK,scale:2.6,rim:1.4,amb:.12})]},
  c:{sun:[-.76,.4,.5],power:3.3,fill:.3,turn:[-.1,.1,0],cam:[0,0,66],look:[0,0,0],shift:[.13,0],read:[.13,0,1],
     make:()=>[world({r:62,at:V(17,-13,-67),...RUST,scale:7,rim:.9,air:.03,cloud:.35})]},
  d:{sun:[.62,.5,-.42],key:[.66,.6,.12],power:3.2,fill:.3,turn:[-.8,0,.25],cam:[0,2,50],look:[0,0,0],shift:[0,-.02],read:[0,-.02,1.25],
     make:()=>[world({r:3.1,at:V(),...RUST,scale:3.4,rim:1.5,air:.05,amb:.05,cloud:.3}),world({r:9,at:V(-88,38,-200),...DARK,scale:2.4,rim:1.4,amb:.1}),flare(V(84,51,-200),42)]}
};
let v="a",open=false,things=[],W=1,H=1;const zoom={x:0,y:0,k:1};
function pick(id,read){
  things.forEach(t=>scene.remove(t));v=id;open=read;const s=sets[v];sun.value.set(...s.sun).normalize();
  key.position.copy(s.key?V(...s.key).normalize():sun.value).multiplyScalar(50);key.intensity=s.power;key.color.set(v==="a"?"#b9d6dc":"#fff0dc");fill.intensity=s.fill;
  wheel.rotation.set(...s.turn);wheel.updateMatrixWorld(true);inv.value.copy(wheel.matrixWorld).invert();hub.visible=v!=="d";things=s.make();
  root.dataset.v=v;document.body.classList.toggle("show",open);
  document.querySelectorAll("[data-go]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.go===v));document.getElementById("r").setAttribute("aria-pressed",open);
  const [x,y]=s.shift,r=s.read;Object.assign(zoom,open?{x:r[0],y:r[1],k:r[2]}:{x,y,k:1});
}
const mouse={x:0,y:0,a:0,b:0};addEventListener("pointermove",e=>{mouse.a=e.clientX/W-.5;mouse.b=e.clientY/H-.5});
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>location.hash=b.dataset.go+(open?"r":""));
document.getElementById("r").onclick=()=>location.hash=v+(open?"":"r");
const route=()=>{const m=/^#([a-d])(r?)(x?)$/.exec(location.hash);pick(m?m[1]:"a",!!(m&&m[2]));document.body.classList.toggle("bare",!!(m&&m[3]))};addEventListener("hashchange",route);
const calm=matchMedia("(prefers-reduced-motion:reduce)");
function tick(ms){
  const t=calm.matches?0:ms/1000;if(W!==innerWidth||H!==innerHeight){W=innerWidth;H=innerHeight;gl.setSize(W,H,false);cam.aspect=W/H}
  mouse.x+=(mouse.a-mouse.x)*.04;mouse.y+=(mouse.b-mouse.y)*.04;
  const s=sets[v];cam.position.set(...s.cam).multiplyScalar(zoom.k);cam.position.x+=mouse.x*5;cam.position.y-=mouse.y*4;cam.lookAt(...s.look);cam.setViewOffset(W,H,-zoom.x*W,zoom.y*H,W,H);
  place(S,250+t*1.6);place(M,340-t*1.1);glyphs.forEach((g,i)=>g.material.emissiveIntensity=[S,M].some(k=>Math.floor(k.deg/30)===i)?1.1:0);
  gl.render(scene,cam);requestAnimationFrame(tick)}
route();requestAnimationFrame(tick);
})();
