import { sarbWord } from "./sarbText.js";
import { SARB_CAP_HEIGHT } from "../data/sarbEncoding.js";
import { measureEnglishTextX } from "./textMeasure.js";
import { roundedRectangle } from "./cadGeometry.js";

// Approximate ink colours sampled from the supplied Kuwait 513A examples.
export const marker513A={side:2.5,radius:.25,inks:{"513A-blue":"#00478A","513A-green":"#03C605"}};
// 513B uses the same plate, lettering heights and inks as 513A.
export const is513B=style=>style==="513B-blue"||style==="513B-green";
export const is514=style=>style==="514-blue"||style==="514-green";
export function ink513A(style){
  if(is514(style))return marker513A.inks[style.replace("514","513A")];
  const key=is513B(style)?style.replace("513B","513A"):style;
  return Object.hasOwn(marker513A.inks,key)?marker513A.inks[key]:null;
}

export function lines513A(e){
  const circular=is514(e.routeStyle);
  const label="طريق",m=sarbWord(label),scale=.63/(m.maxY-m.minY);
  function line(language,label,widthX,baselineX,fontSizeX){
    return {language,label,widthX,heightX:2.5,xX:e.xX+(2.5-widthX)/2,yX:e.yX,
      words:[{label,widthX}],baselineX,fontSizeX};
  }
  // The 306 example spans about 2.18x across the 2.5x plate.
  return [line("arabic",label,1.52,(circular ? .30:.25)+m.maxY*scale,SARB_CAP_HEIGHT*scale),
    line("english",e.label,circular ? .67:Math.min(is513B(e.routeStyle)?2.18:2,measureEnglishTextX(e.label)/1.4),circular?2.20:2.25,1)];
}
export function plate513A(e,layout){
  const x=layout.xHeightMM;
  return roundedRectangle(e.xX*x,(layout.heightX-e.yX-e.heightX)*x,e.widthX*x,e.heightX*x,marker513A.radius*x);
}

// 514 ring has 0.10x clearance and 0.05x radial thickness.
export const ring514={outer:1.15,inner:1.10};
export function ringCAD514(e,layout){
  const x=layout.xHeightMM,cx=(e.xX+1.25)*x,cy=(layout.heightX-e.yX-1.25)*x;
  const b=Math.SQRT2-1;
  return [ring514.outer,ring514.inner].map(radius=>{
    const r=radius*x;
    return [[cx+r,cy,b],[cx,cy+r,b],[cx-r,cy,b],[cx,cy-r,b]];
  });
}
