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
  // Compute the minimum permissible distance to the text-facing arrow
  // edge from each text-side border. Then choose the largest requirement
  // independently for the left-text and right-text groups.
  const arrowColumns={left:{offsetX:0,hasLegend:false},right:{offsetX:0,hasLegend:false}};
  for(const row of rows){
    const hasText=row.legends.length>0;
    row.textSide=row.destination.textSide==="left"?"left":"right";
    row.arrowGapX=hasText?arrowCitySpacingX:S.textToArrowSpacingX;
    const required=hasText?row.textWidthX+row.arrowGapX:row.routeWidthX?row.routeWidthX+row.arrowGapX:0;
    const column=arrowColumns[row.textSide];
    column.offsetX=Math.max(column.offsetX,required);
    if(hasText||row.routeWidthX) column.hasLegend=true;
  }
  // Every arrow in a group uses that one shared alignment edge. The widest
  // actual arrow/route extension then determines the sign width.
  for(const row of rows){
    const column=arrowColumns[row.textSide];
    row.arrowOffsetX=column.offsetX;
    row.alignToColumn=column.hasLegend;
    row.widthX=row.arrowOffsetX+row.size.widthX;
    if(row.legends.length&&row.routeWidthX) row.widthX+=S.textToArrowSpacingX+row.routeWidthX;
  }
  const widthX=Math.max(0,...rows.map(row=>row.widthX))+2*marginX;
  const heightX=rows.reduce((s,row)=>s+row.rowHeightX,0)+Math.max(0,rows.length-1)*S.rowGapX+2*marginY;
  const elements=[];
  let yX=marginY;
  for(const row of rows){
    const {destination,arrow,size,rowHeightX}=row;
    const rowStartIndex=elements.length;
    const hasText=row.legends.length>0;
    const textOnLeft=destination.textSide==="left";
    // Work from the left inner-border clearance in canonical text-left order.
    // Every legend starts at the same x, even with different language widths.
    const textX=marginX;
    const arrowX=marginX+row.arrowOffsetX;
    elements.push({id:destination.id+"-arrow",type:"arrow",arrowCode:arrow.code,
      xX:arrowX,yX:yX+(rowHeightX-size.heightX)/2,
      widthX:size.widthX,heightX:size.heightX,provisional:size.provisional,raisedDepthX});
    let textY=yX+(rowHeightX-row.textHeightX)/2;
    for(const l of row.legends){
      elements.push({id:destination.id+"-"+l.language,type:"text",label:l.label,words:l.words,language:l.language,
        xX:textX,yX:textY,widthX:l.widthX,heightX:l.heightX,
        baselineX:l.baselineX,fontSizeX:l.fontSizeX,fill:"white",raisedDepthX});
      textY+=l.heightX+S.rowGapX;
    }
    if(row.routeWidthX){
      // A route shield cannot occupy the border-to-city or city-to-arrow
      // clearance, so when a city is present it follows the arrow.
      const routeX=hasText?arrowX+size.widthX+S.textToArrowSpacingX:textX;
      elements.push({id:destination.id+"-route",type:"route",label:row.route.label,words:row.route.words,language:"english",
        xX:routeX,yX:yX+(rowHeightX-row.routeHeightX)/2,widthX:row.routeWidthX,heightX:row.routeHeightX,
        baselineX:L.english.baselineToTop,fontSizeX:L.english.uppercaseHeight,raisedDepthX});
    }
    // Mirror coordinates only: right-side words share their right edge.
    // If a group has a legend, even arrow-only rows use its alignment line.
    // For an entirely arrow-only group, preserve the opposite-border position.
    const reflect=row.alignToColumn?!textOnLeft:textOnLeft;
    if(reflect){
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
