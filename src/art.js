// Flat pieces for the still view, in folded paper shapes. Each hangs beside the wheel on the same paper.
// Drawn for this page after the manner of Dan McPharlin's geometric work. Every piece fits a square of 100.
const ART=(()=>{
  const fill=(c,...paths)=>paths.map(d=>`<path fill="${c}" d="${d}"/>`).join("");
  return {
    horizon:{name:"Horizon",says:"",draw:""},
    fold:{name:"Fold",says:"A folded ribbon in greens and teal",draw:
      fill("#0d3a2b","M4 12H58L76 30H4Z")+fill("#1f7d55","M58 30H76V84L58 66Z","M22 48H40V66Z")+fill("#7fa83f","M76 30L94 48H76Z","M4 30H22V48Z")+fill("#1d6479","M40 48H58V66H40Z")+fill("#1f7d55","M22 30H58V48H22Z")+fill("#0d3a2b","M40 66H58L76 84V94H40Z")+fill("#7fa83f","M40 66V94L22 76V48Z")},
    gate:{name:"Gate",says:"A stepped doorway in rust and sand",draw:
      fill("#6f2b22","M8 92V38L26 20V92Z")+fill("#b4532f","M26 20H74V38H44V92H26Z")+fill("#d98d47","M74 20L92 38V92H74Z")+fill("#35201f","M44 38H74V92H62V56H44Z")+fill("#e3b769","M44 56H62V92L44 74Z")+fill("#6f2b22","M26 20L44 8H92L74 20Z")},
    stair:{name:"Stair",says:"Steps going down, in coral and ink",draw:
      fill("#22344a","M6 14H34V36H56V58H78V80H94V94H6Z")+fill("#d5674f","M34 14L48 28V36H34Z","M56 36L70 50V58H56Z","M78 58L92 72V80H78Z")+fill("#3f6f86","M6 14L34 42V94H6Z")+fill("#e7a77f","M34 64L56 86V94H34Z")+fill("#121d2c","M34 42L56 64V86L34 64Z")},
    eclipse:{name:"Eclipse",says:"One disc passing before another",draw:
      `<circle cx="60" cy="38" r="32" fill="#c98a4b"/>`+fill("#e8d3a6","M60 6A32 32 0 0 1 60 70Z")+`<circle cx="43" cy="44" r="25" fill="#0a141b"/>`+fill("#7b3c2e","M4 70H68L52 86H4Z")+fill("#2f6a74","M68 70H96V86H52Z")+fill("#e8d3a6","M52 86H74L66 94H44Z")}
  };
})();
let art="horizon";
function hang(name){                                                   // puts a piece up, and its paper behind everything
  art=Object.hasOwn(ART,name)?name:"horizon";const {draw}=ART[art];
  document.documentElement.dataset.art=art;$("stillart").innerHTML=draw?`<svg viewBox="0 0 100 100" aria-hidden="true">${draw}</svg>`:"";
  for(const b of document.querySelectorAll("#arts button"))b.setAttribute("aria-pressed",b.value===art);
}
$("arts").innerHTML=Object.entries(ART).map(([k,{name,says,draw}])=>`<button type="button" class="quiet" value="${k}" data-paper="${k}" aria-label="${name}${says?`: ${says}`:""}" title="${name}">${draw?`<svg viewBox="0 0 100 100" aria-hidden="true">${draw}</svg>`:""}</button>`).join("");
$("arts").onclick=e=>{const b=e.target.closest("button");if(b){hang(b.value);remember("wheelArt",art)}};
hang(recall("wheelArt"));
