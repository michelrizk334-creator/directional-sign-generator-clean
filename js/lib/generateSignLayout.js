import { getSignColor, SIGN_COLORS } from "../data/signColors.js";
import { getArrowByCode } from "../data/kuwaitArrows.js";
import { arrowSizeX } from "./arrowGeometry.js";
import { LETTERING_RULES_X as L } from "../data/letteringRules.js";
import { spacingRules as S, toMM } from "./spacingRules.js";
import { measureLegend } from "./textMeasure.js";

export function generateSignLayout(destinations,settings){
  const requested=Number(settings.xHeightMM);
  const xHeightMM=Number.isFinite(requested)&&requested>0?requested:1;
  const requestedGap=Number(settings.arrowCitySpacingX ?? S.textToArrowSpacingX);
  const arrowCitySpacingX=Number.isFinite(requestedGap)&&requestedGap>=0&&settings.arrowCitySpacingX!==""?requestedGap:S.textToArrowSpacingX;
  const marginX=S.borderWidthX+S.verticalBorderSpacingX;
  const marginY=S.borderWidthX+S.horizontalBorderSpacingX;
  const raisedDepthX=Math.max(0,Number(settings.raisedDepthX)||0);
  const boardThicknessX=Math.max(0,Number(settings.boardThicknessX)||0);
  const warnings=new Set();
  const rows=destinations.map((destination)=>{
    const arrow=getArrowByCode(destination.arrowCode),size=arrowSizeX(arrow.code,xHeightMM);
    if(size.provisional) warnings.add("Arrow "+arrow.code+" uses provisional geometry; review before CAD/fabrication.");
    const legends=[];
    for(const language of ["arabic","english"]){
      const measured=measureLegend(destination[language],language);
      if(!measured.label) continue;
      if(measured.missing.length) warnings.add("Approximate width for unsupported "+language+" character(s): "+measured.missing.join(" "));
      const arabic=language==="arabic";
      legends.push({...measured,language,
        heightX:arabic?L.arabic.drawingGridHeight:L.english.tileHeight,
        baselineX:arabic?L.arabic.baselineToTop:L.english.baselineToTop,
        fontSizeX:arabic?L.arabic.alefHeight:L.english.uppercaseHeight});
    }
    const textWidthX=Math.max(0,...legends.map(l=>l.widthX));
    const textHeightX=legends.reduce((s,l)=>s+l.heightX,0)+Math.max(0,legends.length-1)*S.rowGapX;
    const route=measureLegend(destination.routeNumber,"english");
    if(route.missing.length) warnings.add("Approximate width for unsupported route character(s): "+route.missing.join(" "));
    const routeWidthX=route.label?route.widthX+0.5:0,routeHeightX=route.label?L.english.tileHeight:0;
    return {destination,arrow,size,legends,textWidthX,textHeightX,route,routeWidthX,routeHeightX,
      rowHeightX:Math.max(size.heightX,textHeightX,routeHeightX)};
  });
  // Measure the existing stacked-bilingual layout, then reflect row positions for left-side text.
  const arrowZoneX=Math.max(0,...rows.map(row=>row.size.widthX));
  for(const row of rows){
    const hasText=row.legends.length>0;
    // The manual standard is still used for route-only rows without a city name.
    row.arrowGapX=hasText?arrowCitySpacingX:S.textToArrowSpacingX;
    row.widthX=hasText||row.routeWidthX?arrowZoneX+row.arrowGapX:arrowZoneX;
    if(hasText) row.widthX+=row.textWidthX;
    if(row.routeWidthX) row.widthX+=(hasText?S.textToNumeralSpacingX:0)+row.routeWidthX;
  }
  const widthX=Math.max(0,...rows.map(row=>row.widthX))+2*marginX;
  const heightX=rows.reduce((s,row)=>s+row.rowHeightX,0)+Math.max(0,rows.length-1)*S.rowGapX+2*marginY;
  const elements=[];
  let yX=marginY;
  for(const row of rows){
    const {destination,arrow,size,rowHeightX}=row;
    const rowStartIndex=elements.length;
    const textX=marginX+arrowZoneX+row.arrowGapX;
    elements.push({id:destination.id+"-arrow",type:"arrow",arrowCode:arrow.code,
      xX:marginX+(arrowZoneX-size.widthX),yX:yX+(rowHeightX-size.heightX)/2,
      widthX:size.widthX,heightX:size.heightX,provisional:size.provisional,raisedDepthX});
    let textY=yX+(rowHeightX-row.textHeightX)/2;
    for(const l of row.legends){
      elements.push({id:destination.id+"-"+l.language,type:"text",label:l.label,words:l.words,language:l.language,
        xX:textX+(row.textWidthX-l.widthX)/2,yX:textY,widthX:l.widthX,heightX:l.heightX,
        baselineX:l.baselineX,fontSizeX:l.fontSizeX,fill:"white",raisedDepthX});
      textY+=l.heightX+S.rowGapX;
    }
    if(row.routeWidthX){
      elements.push({id:destination.id+"-route",type:"route",label:row.route.label,words:row.route.words,language:"english",
        xX:textX+(row.textWidthX?row.textWidthX+S.textToNumeralSpacingX:0),
        yX:yX+(rowHeightX-row.routeHeightX)/2,widthX:row.routeWidthX,heightX:row.routeHeightX,
        baselineX:L.english.baselineToTop,fontSizeX:L.english.uppercaseHeight,raisedDepthX});
    }
    if(destination.textSide==="left"){
      // Change only positions, not glyphs, arrow orientation, size, or spacing.
      // The route shield stays outside the bilingual text, away from the arrow.
      for(let i=rowStartIndex;i<elements.length;i++){
        const e=elements[i];
        e.xX=widthX-e.xX-e.widthX;
      }
    }
    yX+=rowHeightX+S.rowGapX;
  }
  const signColor=getSignColor(settings.signColor);
  return {layoutType:settings.layoutType,signColor,backgroundHex:SIGN_COLORS[signColor].face,arrowCitySpacingX,xHeightMM,widthX,heightX,widthMM:toMM(widthX,xHeightMM),heightMM:toMM(heightX,xHeightMM),
    boardThicknessX,boardThicknessMM:toMM(boardThicknessX,xHeightMM),raisedDepthX,raisedDepthMM:toMM(raisedDepthX,xHeightMM),
    rowHeightX:Math.max(0,...rows.map(row=>row.rowHeightX)),warnings:[...warnings],elements};
}
