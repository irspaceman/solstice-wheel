// what is at a point of the window on a flat wheel: {body}, {cast}, {sign, deg} or {ring, line, deg}, as World.near gives
function flatNear(svg,px,py){
  const m=svg?.getScreenCTM();if(!m)return null;
  const {x,y}=new DOMPoint(px,py).matrixTransform(m.inverse());let best=null,d=Math.max(6,Math.min(9,16/m.a));
  for(const e of svg.querySelectorAll("[data-hit]")){const [a,b]=e.dataset.at.split(" "),far=Math.hypot(a-x,b-y);if(far<d){d=far;const [kind,name]=e.dataset.hit.split(":");best={[kind]:name}}}
  const r=Math.hypot(x-100,y-100);if(best||r<88||r>134)return best;
  const deg=mod(Math.atan2(100-y,x-100)*180/Math.PI-180+ +(svg.dataset.left||0));if(r<100)return {sign:Math.floor(deg/30)%12,deg};
  const arc=mod(deg+90)/5.625, ring=Math.floor(arc);
  return {ring,deg,line:r<106.7?Math.floor((arc-ring)*6)+1:r<120?Math.min(6,Math.max(1,Math.round((r-105.6)/2.2))):null};
}
// The close view of the flat wheel, with the same controls as the 3D one: close, zoom, pan and near.
// It only draws when something changes, so it stays as cool as the still view itself.
const Flat=(()=>{
  const HALF=136, MOST=9, view={k:1,x:100,y:100};let on=false;
  const across=()=>HALF*2/Math.min(innerWidth,innerHeight-90)/view.k;              // wheel units in one pixel
  const spot=(x,y)=>[view.x+(x-innerWidth/2)*across(),view.y+(y-(innerHeight-70)/2)*across()];
  function aim(){
    const svg=$("stillclose").firstElementChild;if(!on||!svg)return;
    const far=HALF*(1-1/view.k), keep=v=>Math.min(100+far,Math.max(100-far,v));view.x=keep(view.x);view.y=keep(view.y);
    const [x,y]=spot(0,0), u=across();svg.setAttribute("viewBox",[x,y,innerWidth*u,innerHeight*u].join(" "));svg.classList.toggle("near",view.k>1.7);
  }
  addEventListener("resize",aim);
  return {
    draw(){if(!on)return;const st=stage();$("stillclose").innerHTML=flatWheel(st.sun,st.moon,onWheel(),drawn(),true).replace(' id="flat"',"").replace(/<title>.*?<\/title>/g,"");aim()},
    close(open){on=open;$("stillclose").hidden=!open;Object.assign(view,{k:1,x:100,y:100});if(open)this.draw();else $("stillclose").innerHTML=""},
    zoom(f,x=innerWidth/2,y=(innerHeight-70)/2){const [a,b]=spot(x,y);view.k=Math.min(MOST,Math.max(1,view.k*f));const [c,d]=spot(x,y);view.x+=a-c;view.y+=b-d;aim()},
    pan(x,y){view.x-=x*across();view.y-=y*across();aim()},
    near(x,y){return flatNear($("stillclose").firstElementChild,x,y)}};
})();
