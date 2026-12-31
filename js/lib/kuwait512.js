import { measureEnglishTextX } from "./textMeasure.js";

// Figure 512, millimetres. Work from the outer contour and offset it
// inward by 20 mm. Both concave shoulders and the bottom have R360.
export const shield512 = { width:900, height:837 };
function contour(d) {
  const r=360+d, slope=87.6/(477-Math.sqrt(360**2-270**2));
  const intercept=87.6+d*Math.hypot(1,slope);
  // Intersect the inset sloping edge with the shoulder circle.
  const k=intercept+270-477*slope;
  const dy=(Math.sqrt((1+slope*slope)*r*r-k*k)-slope*k)/(1+slope*slope);
  const y=477-dy, x=intercept-slope*y, top=intercept-slope*d;
  const b=Math.tan(Math.asin(dy/r)/4), q=Math.SQRT2-1;
  // Clockwise screen coordinates, bulges expressed in CAD's y-up system.
  return [[top,d,0],[900-top,d,0],[900-x,y,b],[810-d,477,-q],
    [450,837-d,-q],[90+d,477,b],[x,y,0]];
}
const loops=[contour(0),contour(20)];
export function shieldCAD(e,layout){
  const x=layout.xHeightMM;
  return loops.map(loop=>loop.map(([u,v,b])=>[e.xX*x+u,(layout.heightX-e.yX)*x-v,b]));
}
export function shieldSVG(e){
  const path=loops.map((loop,i)=>{
    const d=i*20;
    return loop.map(([u,v],j)=>{
      const cmd=["M","L","L","A"+(360+d)+" "+(360+d)+" 0 0 0 ",
        "A"+(360-d)+" "+(360-d)+" 0 0 1 ","A"+(360-d)+" "+(360-d)+" 0 0 1 ",
        "A"+(360+d)+" "+(360+d)+" 0 0 0 "][j];
      return cmd+u+" "+v;
    }).join(" ")+"Z";
  }).join(" ");
  return '<path fill="white" fill-rule="evenodd" transform="translate('+e.xX+' '+e.yX+') scale('+e.widthX/900+')" d="'+path+'"/>';
}
export function shieldLines(e){
  const unit=e.widthX/900, raw=e.label.toUpperCase().replace(/\s+/g,"");
  const parts=raw.match(/^([A-Z]+)([0-9]+)$/) || raw.match(/^([0-9]+)([A-Z]+)$/);
  const lines=parts?[raw.match(/[0-9]+/)[0],raw.match(/[A-Z]+/)[0]]:[raw];
  return lines.map((label,i)=>{
    const height=i?200:225, baseline=lines.length===1?531:i?677:369;
    const width=Math.min(i?470:620,measureEnglishTextX(label)*height/1.4);
    return {language:"english",label,words:[{label,widthX:width*unit}],
      xX:e.xX+(900-width)*unit/2,yX:e.yX,widthX:width*unit,heightX:e.heightX,
      baselineX:baseline*unit,fontSizeX:height*unit};
  });
}
