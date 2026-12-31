import { fuelShapes } from "./kuwait532.js";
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
// 531 shares the 530 plate. Fit two circular arcs through the tips and
// left extrema in the same 184-unit frame. CAD uses two bulges per arc.
export const crescentStyles=["531-blue","531-green"];
export const crescentInk=style=>crescentStyles.includes(style)?marker513A.inks[style.replace("531","513A")]:null;
export const fuelStyles=["532-blue","532-green"];
export const fuelInk=style=>fuelStyles.includes(style)?marker513A.inks[style.replace("532","513A")]:null;
export const symbolInk=style=>fuelInk(style)||crescentInk(style)||mosqueInk(style);
const symbolShapes=e=>fuelInk(e.routeStyle)?fuelShapes:shapes;
const arcRadius=span=>(span*span+46*46)/(2*span);
const outer=arcRadius(123),inner=arcRadius(95);
const crescentPath=`M154 46 A${outer} ${outer} 0 1 0 154 138 A${inner} ${inner} 0 1 1 154 46Z`;
export function symbolSVG(e,ink){
  const crescent=crescentInk(e.routeStyle);
  const paths=crescent?crescentPath:symbolShapes(e).map(loops=>loops.map(loop=>"M"+loop.map(p=>p.join(",")).join("L")+"Z").join("")).join("");
  return `<g data-route="${e.routeStyle.slice(0,3)}" transform="translate(${e.xX} ${e.yX}) scale(${e.widthX/184})"><rect width="184" height="184" rx="16" fill="${ink}"/><rect x="4" y="4" width="176" height="176" rx="12" fill="white"/><path fill="${ink}" fill-rule="evenodd" d="${paths}"/></g>`;
}
export function symbolCAD(e,layout){
  const x=layout.xHeightMM,left=e.xX*x,top=(layout.heightX-e.yX)*x,k=mosqueMM/184;
  const rect=d=>roundedRectangle(left+d*k,top-mosqueMM+d*k,mosqueMM-2*d*k,mosqueMM-2*d*k,(16-d)*k);
  if(crescentInk(e.routeStyle)){
    const a=Math.tan(Math.atan2(123,46)/2),b=-Math.tan(Math.atan2(95,46)/2);
    const loop=[[154,46,a],[31,92,a],[154,138,b],[59,92,b]].map(([u,v,t])=>[left+u*k,top-v*k,t]);
    return {face:rect(0),details:[[rect(0),rect(4)],[loop]]};
  }
  return {face:rect(0),details:[[rect(0),rect(4)],...symbolShapes(e).map(loops=>loops.map(loop=>loop.map(([u,v])=>[left+u*k,top-v*k,0])))]};
}
