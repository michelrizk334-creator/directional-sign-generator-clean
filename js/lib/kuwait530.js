import { roundedRectangle } from "./cadGeometry.js";
import { marker513A } from "./kuwait513A.js";

export const mosqueMM=600;
export const mosqueStyles=["530-blue","530-green"];
export const mosqueInk=style=>mosqueStyles.includes(style)?marker513A.inks[style.replace("530","513A")]:null;

// Trace in the drawing's 184-unit outer frame, origin at its top left.
const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function arch(radius,y,bottom){
  return [[92-radius,bottom],...Array.from({length:49},(_,i)=>{
    const t=Math.PI*i/48;
    return [92-radius*Math.cos(t),y-radius*Math.sin(t)];
  }),[92+radius,bottom]];
}
const shapes=[
  [box(31,98,122,71),box(44,117,17.5,16),box(122.5,117,17.5,16),arch(13,126,153)],
  [arch(46.5,85.5,94)],
  [[[90,39],[90,36],[87,36],[87,31],[90,31],[90,27],[94,27],[94,31],[97,31],[97,36],[94,36],[94,39]]],
  [[[92,15],[89,16],[87.5,18],[87,21],[88,23],[90,25],[94,26],[97,24],[98,22],[95,23],[92,22],[90.5,20],[90.5,18]]]
];
export function mosqueSVG(e,ink){
  const paths=shapes.map(loops=>loops.map(loop=>"M"+loop.map(p=>p.join(",")).join("L")+"Z").join("")).join("");
  return `<g data-route="530" transform="translate(${e.xX} ${e.yX}) scale(${e.widthX/184})"><rect width="184" height="184" rx="16" fill="${ink}"/><rect x="4" y="4" width="176" height="176" rx="12" fill="white"/><path fill="${ink}" fill-rule="evenodd" d="${paths}"/></g>`;
}
export function mosqueCAD(e,layout){
  const x=layout.xHeightMM,left=e.xX*x,top=(layout.heightX-e.yX)*x,k=mosqueMM/184;
  const rect=d=>roundedRectangle(left+d*k,top-mosqueMM+d*k,mosqueMM-2*d*k,mosqueMM-2*d*k,(16-d)*k);
  return {face:rect(0),details:[[rect(0),rect(4)],...shapes.map(loops=>loops.map(loop=>loop.map(([u,v])=>[left+u*k,top-v*k,0])))]};
}
