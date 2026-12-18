import { getArrowGeometry } from "../lib/arrowGeometry.js";
const items=[
  ["501","Straight Up","UP"],
  ["502","Straight Left","LEFT"],
  ["503","Straight Right","RIGHT"],
  ["504","Diagonal Up Left","UP_LEFT"],
  ["505","Diagonal Up Right","UP_RIGHT"],
  ["506","Sharp Right Turn","CURVE_RIGHT"],
  ["507","Sharp Left Turn","CURVE_LEFT"],
  ["508","U-turn (provisional)","U_TURN"],
  ["509","Roundabout (provisional)","ROUNDABOUT"],
  ["510-L","Large Diagonal Up Left","UP_LEFT"],
  ["510-R","Large Diagonal Up Right","UP_RIGHT"],
  ["511","Downward Lane Indication","DOWN"]
];
export const kuwaitArrows=items.map(([code,name,direction])=>{
  const g=getArrowGeometry(code);
  return {code,name,direction,unit:g.unit,
    ...(g.unit==="mm"?{widthMM:g.width,heightMM:g.height}:{widthX:g.width,heightX:g.height}),
    provisional:!!g.provisional};
});
export function getArrowByCode(code){
  return kuwaitArrows.find(a=>a.code===(String(code)==="510"?"510-R":String(code)))||kuwaitArrows[0];
}
