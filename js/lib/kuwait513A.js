import { sarbWord } from "./sarbText.js";
import { SARB_CAP_HEIGHT } from "../data/sarbEncoding.js";
import { measureEnglishTextX } from "./textMeasure.js";
import { roundedRectangle } from "./cadGeometry.js";

// Approximate ink colours sampled from the supplied Kuwait 513A examples.
export const marker513A={side:2.5,radius:.25,inks:{"513A-blue":"#00478A","513A-green":"#03C605"}};
export const ink513A=style=>Object.hasOwn(marker513A.inks,style)?marker513A.inks[style]:null;

export function lines513A(e){
  const label="طريق",m=sarbWord(label),scale=.63/(m.maxY-m.minY);
  function line(language,label,widthX,baselineX,fontSizeX){
    return {language,label,widthX,heightX:2.5,xX:e.xX+(2.5-widthX)/2,yX:e.yX,
      words:[{label,widthX}],baselineX,fontSizeX};
  }
  return [line("arabic",label,1.52,.25+m.maxY*scale,SARB_CAP_HEIGHT*scale),
    line("english",e.label,Math.min(2,measureEnglishTextX(e.label)/1.4),2.25,1)];
}
export function plate513A(e,layout){
  const x=layout.xHeightMM;
  return roundedRectangle(e.xX*x,(layout.heightX-e.yX-e.heightX)*x,e.widthX*x,e.heightX*x,marker513A.radius*x);
}
