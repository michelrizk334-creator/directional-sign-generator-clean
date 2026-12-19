import { getArrowGeometry } from "./arrowGeometry.js";

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const cornerBulge=Math.tan(Math.PI/8);

// Counterclockwise closed polyline with exact quarter-circle corners.
export function roundedRectangle(x,y,width,height,radius){
  const r=Math.max(0,Math.min(radius,width/2,height/2));
  if(r===0)return [[x,y,0],[x+width,y,0],[x+width,y+height,0],[x,y+height,0]];
  return [[x+r,y,0],[x+width-r,y,cornerBulge],[x+width,y+r,0],
    [x+width,y+height-r,cornerBulge],[x+width-r,y+height,0],[x+r,y+height,cornerBulge],
    [x,y+height-r,0],[x,y+r,cornerBulge]];
}

// Flatness bound in CAD millimetres. Used only by the provisional 509
// roundabout, whose source contour contains Bezier curves, not circles.
function pointLineDistance(p,a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
  if(d===0)return distance(p,a);
  const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/d));
  return distance(p,[a[0]+t*dx,a[1]+t*dy]);
}
function flattenBezier(points,tolerance,emit,depth=0){
  const a=points[0],b=points.at(-1);
  if(depth>=20||points.slice(1,-1).every(p=>pointLineDistance(p,a,b)<=tolerance)){
    emit(b);return;
  }
  let level=points,left=[a],right=[b];
  while(level.length>1){
    level=level.slice(1).map((p,i)=>midpoint(level[i],p));
    left.push(level[0]);right.unshift(level.at(-1));
  }
  flattenBezier(left,tolerance,emit,depth+1);
  flattenBezier(right,tolerance,emit,depth+1);
}

// The SVG source and the CAD exporter use the exact same arrow contour.
// All circular SVG A segments become native DXF bulges. The CAD Y axis
// points up, so the signed sweep is inverted from the SVG Y-down system.
export function arrowPolyline(element,layout,tolerance=0.05){
  const geometry=getArrowGeometry(element.arrowCode);
  const [vx,vy,vw,vh]=geometry.viewBox.split(/\s+/).map(Number);
  const x=layout.xHeightMM, width=element.widthX*x,height=element.heightX*x;
  const scale=Math.min(width/vw,height/vh);
  const offsetX=element.xX*x+(width-vw*scale)/2;
  const offsetY=element.yX*x+(height-vh*scale)/2;
  const convert=p=>[offsetX+(p[0]-vx)*scale,layout.heightX*x-offsetY-(p[1]-vy)*scale];
  const tokens=geometry.path.match(/[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi)||[];
  const vertices=[];
  let i=0,current=null,closed=false;
  const next=()=>Number(tokens[i++]);
  const point=()=>[next(),next()];
  function append(p){
    const previous=vertices.at(-1);
    if(!previous||distance(previous,p)>1e-9)vertices.push([p[0],p[1],0]);
  }
  while(i<tokens.length){
    const command=tokens[i++];
    if(command==="M"||command==="L"){
      current=point();append(convert(current));
    }else if(command==="A"){
      const rx=next(),ry=next(),rotation=next(),large=next(),sweep=next(),end=point();
      if(Math.abs(rx-ry)>1e-8||rotation!==0||!(rx>0))throw new Error("Unexpected noncircular arrow arc");
      const chord=distance(current,end);
      if(chord>1e-10){
        const minor=2*Math.asin(Math.min(1,chord/(2*rx)));
        const angle=large?2*Math.PI-minor:minor;
        vertices.at(-1)[2]=(sweep?-1:1)*Math.tan(angle/4);
        append(convert(end));
      }
      current=end;
    }else if(command==="C"||command==="Q"){
      const controls=[convert(current),convert(point())];
      if(command==="C")controls.push(convert(point()));
      current=point();controls.push(convert(current));
      flattenBezier(controls,tolerance,append);
    }else if(command==="Z"){closed=true;}
    else throw new Error("Unsupported arrow contour command: "+command);
  }
  if(vertices.length>1&&distance(vertices[0],vertices.at(-1))<=1e-9)vertices.pop();
  if(!closed||vertices.length<3||vertices.some(v=>v.some(p=>!Number.isFinite(p))))throw new Error("Invalid arrow outline");
  return vertices;
}
