import { ARROW_DIMENSIONS as DATA } from "../data/arrowDimensions.js";

// Clockwise contours consisting of straight tangents and true circular arcs.
// Positive radius = convex corner, negative radius = concave corner.
const TAU = 2 * Math.PI;
const p = (x,y,r=0)=>({x,y,r});
const fmt = n => String(Math.round(n*1e8)/1e8);
const pair = a => fmt(a.x)+" "+fmt(a.y);
const mod = a => (a%TAU+TAU)%TAU;
function contour(nodes) {
  const tangents = nodes.map((a,i)=>{
    const b=nodes[(i+1)%nodes.length], dx=b.x-a.x, dy=b.y-a.y;
    const len=Math.hypot(dx,dy), k=(a.r-b.r)/len;
    if (!(len>0) || Math.abs(k)>1+1e-8) throw new Error("Invalid arrow tangent");
    const ux=dx/len, uy=dy/len, q=Math.sqrt(Math.max(0,1-k*k));
    const nx=ux*k+uy*q, ny=uy*k-ux*q;
    return {a:p(a.x+a.r*nx,a.y+a.r*ny), b:p(b.x+b.r*nx,b.y+b.r*ny)};
  });
  const bounds=[];
  const arcInfo=nodes.map((n,i)=>{
    const a=tangents[(i+nodes.length-1)%nodes.length].b, b=tangents[i].a;
    bounds.push(a,b);
    if (!n.r) return {a,b,angle:0};
    const a0=Math.atan2(a.y-n.y,a.x-n.x), a1=Math.atan2(b.y-n.y,b.x-n.x);
    const angle=n.r>0?mod(a1-a0):mod(a0-a1);
    for(let j=0;j<4;j++){
      const t=j*Math.PI/2;
      if((n.r>0?mod(t-a0):mod(a0-t))<=angle+1e-9)
        bounds.push(p(n.x+Math.abs(n.r)*Math.cos(t),n.y+Math.abs(n.r)*Math.sin(t)));
    }
    return {a,b,angle};
  });
  const minX=Math.min(...bounds.map(a=>a.x)), minY=Math.min(...bounds.map(a=>a.y));
  const maxX=Math.max(...bounds.map(a=>a.x)), maxY=Math.max(...bounds.map(a=>a.y));
  const loc=a=>pair(p(a.x-minX,a.y-minY));
  let path="M "+loc(arcInfo[0].a);
  nodes.forEach((n,i)=>{
    const {a,b,angle}=arcInfo[i];
    if(i) path+=" L "+loc(a);
    if(n.r && angle>1e-9) path+=" A "+fmt(Math.abs(n.r))+" "+fmt(Math.abs(n.r))+" 0 "+(angle>Math.PI?1:0)+" "+(n.r>0?1:0)+" "+loc(b);
  });
  return {path:path+" Z",width:maxX-minX,height:maxY-minY,unit:"x"};
}
const rotate=(nodes,deg)=>{
  const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return nodes.map(n=>p(n.x*c-n.y*s,n.x*s+n.y*c,n.r));
};
const mirror=nodes=>nodes.map(n=>p(-n.x,n.y,n.r)).reverse();
function straight(d,rTip,rWing,baseWidth,neckWidth) {
  const w=d.overallWidth??d.transverseWidth,h=d.overallHeight??d.axialLength;
  const head=d.headHeight??d.headAxialLength, shoulder=head-d.shoulderOffset;
  return [p((w-neckWidth)/2,shoulder),
    p(rWing,head-rWing,rWing),p(w/2,rTip,rTip),p(w-rWing,head-rWing,rWing),
    p((w+neckWidth)/2,shoulder),p((w+baseWidth)/2,h),p((w-baseWidth)/2,h)];
}
function elbow(){
  const d=DATA["506"].specified,r=d.dimensionedHeadCornerRadius, ri=DATA["506"].derived.innerBendRadius;
  const mid=d.headHeight/2, bendX=d.overallWidth-d.outerBendRadius;
  const shoulderX=d.headWidth-d.shoulderOffset, upper=mid-d.shaftWidth/2, lower=mid+d.shaftWidth/2;
  const bendY=upper+d.outerBendRadius;
  return [p(d.overallWidth-d.shaftWidth,d.overallHeight),p(bendX,bendY,-ri),
    p(shoulderX,lower),p(d.headWidth-r,d.headHeight-r,r),p(r,mid,r),
    p(d.headWidth-r,r,r),p(shoulderX,upper),p(bendX,bendY,d.outerBendRadius),
    p(d.overallWidth,d.overallHeight)];
}
function uTurn(){
  const d=DATA["508"].specified,ri=DATA["508"].derived.innerBendRadius,r=0.1;
  // Preserve overall 4x and bend radii; tangency puts the stem at 2.45x.
  const cx=d.overallWidth-d.outerBendRadius,cy=d.outerBendRadius;
  const left=cx-d.outerBendRadius,rightLeft=cx-ri,headRear=d.topToHeadRear,shoulder=headRear+d.shoulderOffset;
  return [p(d.overallWidth,d.overallHeight),p(d.overallWidth-d.shaftWidth,d.overallHeight),
    p(cx,cy,-ri),p(rightLeft,shoulder),p(d.headWidth-r,headRear+r,r),
    p(d.headWidth/2,d.overallHeight-r,r),p(r,headRear+r,r),p(left,shoulder),
    p(cx,cy,d.outerBendRadius)];
}
function roundabout(){
  // Provisional trace of the supplied reference drawing; no exact oval axes or exit angles were supplied.
  // Image-coordinate path is normalized using 30.8 reference pixels per x (1x branch width).
  const path="M 106 435 L 107 414 L 175 358 C 181 311 201 267 234 230 Q 239 224 232 214 L 199 157 L 204 137 L 225 141 L 255 193 Q 261 204 270 195 C 306 172 346 153 390 162 Q 398 165 400 154 L 415 93 L 433 82 L 445 99 L 428 169 Q 425 178 433 184 C 488 225 482 304 447 367 Q 440 378 452 379 L 508 385 L 520 401 L 503 416 L 417 406 C 390 431 361 453 332 467 L 332 547 L 301 547 L 301 484 Q 301 477 292 477 C 267 477 245 475 227 463 L 250 437 C 285 460 352 438 404 369 C 440 324 453 267 429 225 C 406 184 360 177 307 207 C 255 237 218 285 208 337 C 200 372 211 404 224 417 L 202 443 L 186 413 Q 180 395 168 408 L 128 437 Z";
  return {path,width:414/30.8,height:465/30.8,unit:"x",viewBox:"106 82 414 465",provisional:true};
}
const cache=new Map();
export function getArrowGeometry(code){
  code=String(code)==="510"?"510-R":String(code);
  if(cache.has(code)) return cache.get(code);
  let g;
  if(code==="509") g=roundabout();
  else if(code==="506"||code==="507") g=contour(code==="506"?mirror(elbow()):elbow());
  else if(code==="508") g={...contour(uTurn()),provisional:true};
  else if(code==="510-R"||code==="510-L"){
    const d=DATA["510-R"].specified, r=d.dimensionedHeadCornerRadius;
    g=contour(rotate(straight(d,r,r,d.shaftBaseWidth,d.shaftNeckWidth),code==="510-R"?45:-45));
  } else if(code==="511"){
    const d=DATA["511"].specified;
    g={...contour(rotate(straight(d,0,d.lateralCornerRadius,d.shaftWidth,d.shaftWidth),180)),unit:"mm"};
  } else {
    const d=DATA["501"].specified;
    const nodes=straight(d,d.upperTipRadius,DATA["501"].assumptions.lateralTipRadius,d.shaftWidth,d.shaftWidth);
    const degrees={"501":0,"502":-90,"503":90,"504":-45,"505":45};
    g=contour(rotate(nodes,degrees[code]??0));
  }
  if(!g.viewBox) g.viewBox="0 0 "+fmt(g.width)+" "+fmt(g.height);
  if (["502","503","504","505"].includes(code)) g.derivedFrom="501";
  cache.set(code,g);
  return g;
}
export function arrowSizeX(code,xHeightMM){
  const g=getArrowGeometry(code), factor=g.unit==="mm"?1/xHeightMM:1;
  return {widthX:g.width*factor,heightX:g.height*factor,provisional:!!g.provisional};
}
