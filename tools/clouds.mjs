// Paints the summit's two clouds and writes them to src/clouds.js. Only needed to reshape them:
//   node tools/clouds.mjs [browser, such as brave or chromium]
// Each is a body of rounds roughened by noise, with light followed through it, too slow to do while the page runs.
// The picture holds how much light there is (upper half) and how solid the cloud is (lower half); space.js adds the colours.
import {spawn} from "node:child_process";
import {writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";

// rounds: [x, y, z, radius], in a frame one unit wide with its foot at 0
const KINDS={
  tower:{w:1280,h:1280,seed:3.1,rounds:[[.52,.07,0,.15],[.36,.06,.05,.11],[.68,.06,.04,.12],[.22,.05,.02,.075],[.82,.045,0,.075],[.1,.03,0,.045],[.93,.025,0,.04],
      [.56,.22,0,.15],[.43,.21,.06,.1],[.7,.2,.05,.095],[.31,.18,.07,.065],[.5,.36,.02,.125],[.63,.35,.03,.105],[.37,.37,.03,.085],[.28,.4,.01,.062],[.24,.36,.03,.045],[.745,.34,.02,.055],
      [.56,.5,0,.12],[.45,.52,.04,.082],[.67,.52,.01,.078],[.75,.55,.02,.058],[.81,.53,.02,.036],[.52,.66,.01,.1],[.61,.68,.02,.075],[.42,.65,.02,.055],[.57,.8,0,.08],[.5,.8,.03,.055],[.64,.81,.02,.048],[.56,.89,.01,.045]],
    wisps:[[.11,.33,.055,.007],[.86,.37,.075,.008],[.3,.66,.035,.006],[.74,.72,.04,.006],[.2,.19,.09,.009],[.88,.2,.07,.009]]},
  heap:{w:1280,h:640,seed:11.7,rounds:[[.5,.07,0,.12],[.36,.06,.02,.1],[.64,.06,.02,.105],[.23,.045,0,.07],[.77,.045,0,.07],[.45,.17,0,.1],[.57,.15,.03,.085],[.41,.25,.02,.062],[.5,.27,0,.065],[.33,.14,.03,.06],[.69,.13,.02,.055],[.13,.03,0,.04],[.88,.03,0,.045]],
    wisps:[[.2,.2,.07,.006],[.75,.24,.08,.007],[.62,.32,.05,.005],[.9,.13,.05,.006]]}
};
const page=async K=>{
  const out={};
  for(const [name,k] of Object.entries(K)){
    const c=document.createElement("canvas");c.width=c.height=128;const g=c.getContext("webgl2",{preserveDrawingBuffer:true}),f=x=>x.toFixed(4);
    const src=`#version 300 es
precision highp float;out vec4 o;uniform vec2 res,at;
float h1(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
// round swellings that meet in creases
float puff(vec3 x){vec3 i=floor(x),f=fract(x);float d=9.;for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=vec3(a,b,c),r=g+h3(i+g)*.9-f;d=min(d,dot(r,r));}return 1.-min(d,1.);}
const vec4 R[${k.rounds.length}]=vec4[](${k.rounds.map(r=>`vec4(${r.map(f)})`)});const vec4 S[${k.wisps.length}]=vec4[](${k.wisps.map(r=>`vec4(${r.map(f)})`)});
const float sd=${f(k.seed)};
float body(vec3 p){float d=0.;for(int i=0;i<${k.rounds.length};i++)d+=exp(-(length((p-R[i].xyz)*vec3(1.,1.06,1.))-R[i].w)*64.);return -log(max(d,1e-9))/64.;}
float dens(vec3 p,bool fine){float d=body(p);if(d>.075)return 0.;
  vec3 w=p+(vec3(fbm(p*5.+sd),fbm(p*5.+sd+9.),0.)-.48)*.07;
  d-=(puff(w*8.5+sd)-.5)*.085+(puff(w*19.+sd)-.5)*.036;
  if(fine)d-=(puff(w*43.+sd)-.5)*.015;
  d+=(fbm(p*vec3(26.,34.,26.)+sd)-.48)*.034;
  float soft=mix(.03,.0065,smoothstep(.02,.24,p.y));                    // crisp crowns, a melting foot
  return smoothstep(soft,-soft,d)*smoothstep(-.02,.13,p.y+(fbm(p*9.)-.48)*.12);}
void main(){vec2 u=(gl_FragCoord.xy+at)/res;bool solid=u.y<.5;u.y=fract(u.y*2.);vec2 q=vec2(u.x,u.y*${f(k.h/k.w)});
  vec3 L=normalize(vec3(-.62,.62,.48));float T=1.,lit=0.,sum=0.;float jit=h1(vec3(gl_FragCoord.xy+at,3.));
  const int N=150;float st=.62/float(N);
  for(int i=0;i<N;i++){vec3 p=vec3(q,.31-(float(i)+jit)*st);float a=dens(p,true);if(a<.004)continue;
    float od=0.,s=.007;vec3 l=p;for(int j=0;j<9;j++){l+=L*s;od+=dens(l,j<4)*s;s*=1.42;}
    float sky=0.;for(int j=1;j<4;j++)sky+=dens(p+vec3(0.,.035,.012)*float(j),false);
    float e=.78*exp(-od*75.)+.3*exp(-od*13.)+.17*exp(-sky*1.1);
    float step=exp(-a*st*210.);lit+=T*(1.-step)*e;sum+=T*(1.-step);T*=step;if(T<.01)break;}
  float al=1.-T,v=sum>0.?lit/sum:0.;
  for(int i=0;i<${k.wisps.length};i++){vec2 r=(q-S[i].xy);r.y+=(fbm(vec3(q*9.,sd))-.48)*.05;float m=exp(-pow(r.x/S[i].z,2.)-pow(r.y/S[i].w,2.))*smoothstep(.4,.62,fbm(vec3(q*vec2(16.,75.),sd+4.)))*1.1;m=min(m,.8)*(1.-al);v=mix(v,.62,m/max(al+m,.001));al+=m;}
  o=vec4(vec3(solid?al:clamp(v/1.3,0.,1.)),1.);}`;
    const mk=(t,s)=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(x));return x},p=g.createProgram();
    g.attachShader(p,mk(g.VERTEX_SHADER,"#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0.,1.);}"));g.attachShader(p,mk(g.FRAGMENT_SHADER,src));g.linkProgram(p);g.useProgram(p);
    g.uniform2f(g.getUniformLocation(p,"res"),k.w,k.h*2);const at=g.getUniformLocation(p,"at"),whole=document.createElement("canvas"),art=whole.getContext("2d");whole.width=k.w;whole.height=k.h*2;
    // a small tile at a time, so the graphics card is never held for long
    for(let y=0;y<whole.height;y+=128)for(let x=0;x<k.w;x+=128){g.uniform2f(at,x,y);g.drawArrays(g.TRIANGLES,0,3);art.drawImage(c,x,whole.height-y-128);if(x%512===0)await new Promise(r=>setTimeout(r))}
    if(g.getError()||g.isContextLost())throw new Error("the graphics card gave up on "+name);
    out[name]={w:k.w,h:k.h,src:whole.toDataURL("image/webp",.82)};
  }
  return out;
};
const wait=ms=>new Promise(r=>setTimeout(r,ms)), dir=mkdtempSync(join(tmpdir(),"clouds-")), port=9377+process.pid%500;
const b=spawn(process.argv[2]||"brave",["--headless=new","--use-angle=gl","--enable-gpu","--ignore-gpu-blocklist",`--remote-debugging-port=${port}`,`--user-data-dir=${dir}`,"--no-first-run","about:blank"],{stdio:"ignore"});
try{
  let t;for(let i=0;i<80&&!t;i++){await wait(150);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==="page")}catch{}}
  const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
  const m=await new Promise(r=>{ws.onmessage=e=>r(JSON.parse(e.data));ws.send(JSON.stringify({id:1,method:"Runtime.evaluate",params:{expression:`(${page})(${JSON.stringify(KINDS)})`,awaitPromise:true,returnByValue:true}}))});
  if(m.result.exceptionDetails)throw new Error(m.result.exceptionDetails.exception.description);
  const text="// Generated by tools/clouds.mjs. Do not edit by hand.\nwindow.CLOUDS="+JSON.stringify(m.result.result.value)+";\n";
  writeFileSync(new URL("../src/clouds.js",import.meta.url),text);console.log(`src/clouds.js: ${Math.round(text.length/1000)} KB`);
}finally{const gone=new Promise(r=>b.once("exit",r));b.kill();await gone;rmSync(dir,{recursive:true,force:true,maxRetries:5})}
