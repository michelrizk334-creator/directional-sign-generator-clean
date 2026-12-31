import { roundedRectangle } from "./cadGeometry.js";
import { sarbWord } from "./sarbText.js";
import { SARB_CAP_HEIGHT } from "../data/sarbEncoding.js";
import { marker513A } from "./kuwait513A.js";

// Widths of visible letters estimated from the four drawings.
const directions=[
  ["515","East","E","شرق",.71,2.14],
  ["516","West","W","غرب",1,2.27],
  ["517","North","N","شمال",.76,2.44],
  ["518","South","S","جنوب",.74,2.70]
];
export const cardinals=directions.flatMap(([id,name,en,ar,enWidth,arWidth])=>
  ["blue","green"].map(color=>({key:id+"-"+color,id,name,en,ar,enWidth,arWidth,color,ink:marker513A.inks["513A-"+color]})));
export const cardinalFor=key=>cardinals.find(c=>c.key===key);
export const plate={width:5,height:2,radius:.2,split:1.55,divider:.1,gap:.5};

export function cardinalLines(e,c){
  const m=sarbWord(c.ar),scale=Math.min(1/SARB_CAP_HEIGHT,1.4/(m.maxY-m.minY));
  const line=(language,label,center,widthX,baselineX,fontSizeX)=>({
    language,label,widthX,heightX:2,xX:e.xX+center-widthX/2,yX:e.yX,
    baselineX,fontSizeX,words:[{label,widthX}]
  });
  return [line("english",c.en,.775,c.enWidth,1.5,1),
    line("arabic",c.ar,3.325,c.arWidth,1+(m.maxY+m.minY)*scale/2,scale*SARB_CAP_HEIGHT)];
}
export function cardinalCAD(e,layout){
  const x=layout.xHeightMM,left=e.xX*x,bottom=(layout.heightX-e.yX-plate.height)*x;
  return [roundedRectangle(left,bottom,plate.width*x,plate.height*x,plate.radius*x),
    roundedRectangle(left+plate.split*x,bottom,plate.divider*x,plate.height*x,0)];
}
