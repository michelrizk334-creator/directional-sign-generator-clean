import { picnicInk, hospitalInk, refreshmentsInk, restaurantInk, lodgingInk, repairInk, fuelInk, crescentInk, mosqueMM, mosqueInk } from "../lib/kuwait530.js";
import { airport, airportInk } from "../lib/kuwait519.js";
import { cardinalFor, plate } from "../lib/kuwaitCardinals.js";
import { marker513A, ink513A, is513B, is514 } from "./kuwait513A.js";
import { shield512 } from "./kuwait512.js";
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
  const requestedIncrease=Number(settings.sharedArrowIncreaseFactor ?? 1);
  const sharedArrowIncreaseFactor=Number.isFinite(requestedIncrease)&&requestedIncrease>=1?requestedIncrease:1;
  // Nominal dimensions end at the outside edge of the white border.
  // The colored contour is drawn externally and is not counted in K.x.
  const marginX=S.borderWidthX+S.verticalBorderSpacingX;
  const marginY=S.borderWidthX+S.horizontalBorderSpacingX;
  const raisedDepthX=Math.max(0,Number(settings.raisedDepthX)||0);
  const boardThicknessX=Math.max(0,Number(settings.boardThicknessX)||0);
  const warnings=new Set();
  const rows=destinations.map((destination)=>{
    const showArrow=destination.showArrow!=="no";
    const arrow=showArrow?getArrowByCode(destination.arrowCode):null;
    const size=arrow?arrowSizeX(arrow.code,xHeightMM):null;
    if(size?.provisional) warnings.add("Arrow "+arrow.code+" uses provisional geometry; review before CAD/fabrication.");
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
    // The language-specific tiles already include their vertical buffers.
    const textHeightX=legends.reduce((s,l)=>s+l.heightX,0);
    const route=measureLegend(destination.routeNumber,"english");
    if(route.missing.length) warnings.add("Approximate width for unsupported route character(s): "+route.missing.join(" "));
    const is512=destination.routeStyle==="512";
    const hasSquarePlate=ink513A(destination.routeStyle);
    if(is514(destination.routeStyle)){
      if(route.label && !/^[0-9]$/.test(route.label))warnings.add("514 expects one digit, for example 6.");
    }else if(is513B(destination.routeStyle)){
      if(route.label && !/^[0-9]{3}$/.test(route.label))warnings.add("513B expects three digits, for example 306.");
    }else if(hasSquarePlate && route.label && !/^[0-9]+$/.test(route.label)) warnings.add("513A expects a route number, for example 40.");
    const badgeWidth=route.label?hasSquarePlate?marker513A.side:(is512?shield512.width/xHeightMM:route.widthX+0.5):0;
    const routeHeightX=route.label?hasSquarePlate?marker513A.side:(is512?shield512.height/xHeightMM:L.english.tileHeight):0;
    const cardinal=cardinalFor(destination.cardinal);
    const otherWidth=badgeWidth+(cardinal?plate.width+(badgeWidth?plate.gap:0):0);
    const hasAirport=!!airportInk(destination.airport);
    const airportOffset=otherWidth+(otherWidth?plate.gap:0);
    const priorWidth=hasAirport?airportOffset+airport.side:otherWidth;
    const mosqueSide=mosqueInk(destination.mosque)?mosqueMM/xHeightMM:0;
    const mosqueOffset=priorWidth+(priorWidth?plate.gap:0);
    const withMosque=mosqueSide?mosqueOffset+mosqueSide:priorWidth;
    const crescentSide=crescentInk(destination.crescent)?mosqueMM/xHeightMM:0;
    const crescentOffset=withMosque+(withMosque?plate.gap:0);
    const withCrescent=crescentSide?crescentOffset+crescentSide:withMosque;
    const fuelSide=fuelInk(destination.fuel)?mosqueMM/xHeightMM:0;
    const fuelOffset=withCrescent+(withCrescent?plate.gap:0);
    const withFuel=fuelSide?fuelOffset+fuelSide:withCrescent;
    const repairSide=repairInk(destination.repair)?mosqueMM/xHeightMM:0;
    const repairOffset=withFuel+(withFuel?plate.gap:0);
    const withRepair=repairSide?repairOffset+repairSide:withFuel;
    const lodgingSide=lodgingInk(destination.lodging)?mosqueMM/xHeightMM:0;
    const lodgingOffset=withRepair+(withRepair?plate.gap:0);
    const withLodging=lodgingSide?lodgingOffset+lodgingSide:withRepair;
    const restaurantSide=restaurantInk(destination.restaurant)?mosqueMM/xHeightMM:0;
    const restaurantOffset=withLodging+(withLodging?plate.gap:0);
    const withRestaurant=restaurantSide?restaurantOffset+restaurantSide:withLodging;
    const refreshmentsSide=refreshmentsInk(destination.refreshments)?mosqueMM/xHeightMM:0;
    const refreshmentsOffset=withRestaurant+(withRestaurant?plate.gap:0);
    const withRefreshments=refreshmentsSide?refreshmentsOffset+refreshmentsSide:withRestaurant;
    const hospitalSide=hospitalInk(destination.hospital)?mosqueMM/xHeightMM:0;
    const hospitalOffset=withRefreshments+(withRefreshments?plate.gap:0);
    const withHospital=hospitalSide?hospitalOffset+hospitalSide:withRefreshments;
    const picnicSide=picnicInk(destination.picnic)?mosqueMM/xHeightMM:0;
    const picnicOffset=withHospital+(withHospital?plate.gap:0);
    const routeWidthX=picnicSide?picnicOffset+picnicSide:withHospital;
    return {picnicSide,picnicOffset,hospitalSide,hospitalOffset,refreshmentsSide,refreshmentsOffset,restaurantSide,restaurantOffset,lodgingSide,lodgingOffset,repairSide,repairOffset,fuelSide,fuelOffset,crescentSide,crescentOffset,mosqueSide,mosqueOffset,hasAirport,airportOffset,destination,arrow,size,legends,textWidthX,textHeightX,route,routeWidthX,routeHeightX,badgeWidth,cardinal,
      textSide:destination.textSide==="left"?"left":"right",
      contentHeightX:Math.max(textHeightX,routeHeightX,picnicSide,hospitalSide,refreshmentsSide,restaurantSide,lodgingSide,repairSide,fuelSide,crescentSide,mosqueSide,hasAirport?airport.side:0,cardinal?plate.height:0)};
  }).filter(row=>row.arrow||row.legends.length||row.routeWidthX);

  // A visible arrow begins a group; following arrowless destinations on
  // that same side share it until the next visible arrow or a side change.
  // Leading arrowless rows share the first visible arrow in a same-side run.
  const groups=[];
  let active=null,pending=[],currentSide=null;
  const flushPending=()=>{
    if(pending.length) groups.push({side:currentSide,arrowRow:null,rows:pending});
    pending=[];
  };
  for(const row of rows){
    if(row.textSide!==currentSide){
      flushPending();
      active=null;currentSide=row.textSide;
    }
    if(row.arrow){
      active={side:currentSide,arrowRow:row,rows:[...pending,row]};
      groups.push(active);
      pending=[];
    }else if(active){
      active.rows.push(row);
    }else{
      pending.push(row);
    }
  }
  flushPending();

  // Shared arrow clearance considers EVERY associated legend, including
  // destinations whose own arrow is switched off. Separate alignment
  // columns are retained for left-text and right-text groups.
  const arrowColumns={left:{offsetX:0,hasLegend:false},right:{offsetX:0,hasLegend:false}};
  for(const g of groups){
    if(!g.arrowRow) continue;
    const column=arrowColumns[g.side];
    for(const row of g.rows){
      const hasText=row.legends.length>0;
      const required=hasText?row.textWidthX+arrowCitySpacingX:row.routeWidthX?row.routeWidthX+S.textToArrowSpacingX:0;
      column.offsetX=Math.max(column.offsetX,required);
      if(hasText||row.routeWidthX) column.hasLegend=true;
    }
  }

  // Measure horizontal space and the complete vertical Arabic+English stack.
  for(const g of groups){
    const originalSize=g.arrowRow?.size;
    // Each arrow owner's explicit multiplier applies to that arrow only.
    // Legacy projects without a per-arrow field retain the old shared-only
    // multiplier until they are normalized by the project loader.
    const explicit=g.arrowRow?.destination.arrowIncreaseFactor;
    const legacy=g.rows.filter(row=>row.legends.length>0).length>1?sharedArrowIncreaseFactor:1;
    const increase=explicit===undefined?legacy:
      typeof explicit==="number"&&Number.isFinite(explicit)&&explicit>=1?explicit:1;
    g.arrowSize=originalSize?{...originalSize,widthX:originalSize.widthX*increase,heightX:originalSize.heightX*increase,increaseFactor:increase}:null;
    const size=g.arrowSize;
    const column=arrowColumns[g.side];
    g.arrowOffsetX=size?column.offsetX:0;
    g.alignToColumn=!!size&&column.hasLegend;
    g.widthX=size?g.arrowOffsetX+size.widthX:0;
    let cursor=0,previousContent=null,textTop=Infinity,textBottom=-Infinity;
    for(const row of g.rows){
      if(row.contentHeightX>0){
        // No extra gap between consecutive city-name tiles. Preserve the
        // existing stack spacing for non-legend-only content (e.g. route rows).
        if(previousContent&&(!previousContent.legends.length||!row.legends.length)) cursor+=S.rowGapX;
        row.localY=cursor;
        cursor+=row.contentHeightX;
        previousContent=row;
      }else row.localY=cursor;
      if(row.legends.length){
        const textY=row.localY+(row.contentHeightX-row.textHeightX)/2;
        textTop=Math.min(textTop,textY);
        textBottom=Math.max(textBottom,textY+row.textHeightX);
      }
      if(size){
        if(row.legends.length&&row.routeWidthX)
          g.widthX=Math.max(g.widthX,g.arrowOffsetX+size.widthX+S.textToArrowSpacingX+row.routeWidthX);
      }else{
        const contentWidth=row.textWidthX+row.routeWidthX+(row.legends.length&&row.routeWidthX?S.textToNumeralSpacingX:0);
        g.widthX=Math.max(g.widthX,contentWidth);
      }
    }
    // Center on the union of the text tiles (all languages and cities),
    // not the arrow owner's row. If an arrow is taller, expand the group
    // above/below as required without shifting the text-to-arrow center.
    g.arrowCenterY=(Number.isFinite(textTop)?(textTop+textBottom)/2:cursor/2);
    const arrowTop=size?g.arrowCenterY-size.heightX/2:0;
    const arrowBottom=size?g.arrowCenterY+size.heightX/2:0;
    const minY=Math.min(0,arrowTop),maxY=Math.max(cursor,arrowBottom);
    g.shiftY=-minY;
    g.heightX=maxY-minY;
  }

  // Adjacent groups with text at their meeting edges also stack tile-to-tile.
  // Keep the former gap for arrow-only/route-only groups.
  const groupGapAfter=(index)=>{
    const a=groups[index],b=groups[index+1];
    if(!b)return 0;
    const last=a.rows.filter(row=>row.contentHeightX>0).at(-1);
    const first=b.rows.find(row=>row.contentHeightX>0);
    return last?.legends.length&&first?.legends.length?0:S.rowGapX;
  };
  const widthX=Math.max(0,...groups.map(g=>g.widthX))+2*marginX;
  const heightX=groups.reduce((s,g,index)=>s+g.heightX+groupGapAfter(index),0)+2*marginY;
  const elements=[];
  let yX=marginY;
  for(const [groupIndex,g] of groups.entries()){
    const groupStartIndex=elements.length;
    const owner=g.arrowRow;
    const size=g.arrowSize;
    const textX=marginX,arrowX=marginX+g.arrowOffsetX;
    const baseY=yX+g.shiftY;
    if(owner){
      elements.push({id:owner.destination.id+"-arrow",type:"arrow",arrowCode:owner.arrow.code,
        xX:arrowX,yX:baseY+g.arrowCenterY-size.heightX/2,
        widthX:size.widthX,heightX:size.heightX,arrowIncreaseFactor:size.increaseFactor,provisional:size.provisional,raisedDepthX});
    }
    for(const row of g.rows){
      const rowY=baseY+row.localY;
      const hasText=row.legends.length>0;
      let textY=rowY+(row.contentHeightX-row.textHeightX)/2;
      for(const l of row.legends){
        elements.push({id:row.destination.id+"-"+l.language,type:"text",label:l.label,words:l.words,language:l.language,
          xX:textX,yX:textY,widthX:l.widthX,heightX:l.heightX,
          baselineX:l.baselineX,fontSizeX:l.fontSizeX,fill:"white",raisedDepthX});
        textY+=l.heightX;
      }
      if(row.routeWidthX){
        // Preserve route placement beyond an arrow; with no shared arrow,
        // put a route after its city using the normal text-to-numeral gap.
        const routeX=hasText?(size?arrowX+size.widthX+S.textToArrowSpacingX:textX+row.textWidthX+S.textToNumeralSpacingX):textX;
        if(row.picnicSide)elements.push({id:row.destination.id+"-picnic",type:"route",routeStyle:row.destination.picnic,
          label:"Picnic area",xX:routeX+row.picnicOffset,yX:rowY+(row.contentHeightX-row.picnicSide)/2,
          widthX:row.picnicSide,heightX:row.picnicSide,raisedDepthX});
        if(row.hospitalSide)elements.push({id:row.destination.id+"-hospital",type:"route",routeStyle:row.destination.hospital,
          label:"Hospital",xX:routeX+row.hospitalOffset,yX:rowY+(row.contentHeightX-row.hospitalSide)/2,
          widthX:row.hospitalSide,heightX:row.hospitalSide,raisedDepthX});
        if(row.refreshmentsSide)elements.push({id:row.destination.id+"-refreshments",type:"route",routeStyle:row.destination.refreshments,
          label:"Refreshments",xX:routeX+row.refreshmentsOffset,yX:rowY+(row.contentHeightX-row.refreshmentsSide)/2,
          widthX:row.refreshmentsSide,heightX:row.refreshmentsSide,raisedDepthX});
        if(row.restaurantSide)elements.push({id:row.destination.id+"-restaurant",type:"route",routeStyle:row.destination.restaurant,
          label:"Restaurant",xX:routeX+row.restaurantOffset,yX:rowY+(row.contentHeightX-row.restaurantSide)/2,
          widthX:row.restaurantSide,heightX:row.restaurantSide,raisedDepthX});
        if(row.lodgingSide)elements.push({id:row.destination.id+"-lodging",type:"route",routeStyle:row.destination.lodging,
          label:"Lodging",xX:routeX+row.lodgingOffset,yX:rowY+(row.contentHeightX-row.lodgingSide)/2,
          widthX:row.lodgingSide,heightX:row.lodgingSide,raisedDepthX});
        if(row.repairSide)elements.push({id:row.destination.id+"-repair",type:"route",routeStyle:row.destination.repair,
          label:"Repair service",xX:routeX+row.repairOffset,yX:rowY+(row.contentHeightX-row.repairSide)/2,
          widthX:row.repairSide,heightX:row.repairSide,raisedDepthX});
        if(row.fuelSide)elements.push({id:row.destination.id+"-fuel",type:"route",routeStyle:row.destination.fuel,
          label:"Fuel station",xX:routeX+row.fuelOffset,yX:rowY+(row.contentHeightX-row.fuelSide)/2,
          widthX:row.fuelSide,heightX:row.fuelSide,raisedDepthX});
        if(row.crescentSide)elements.push({id:row.destination.id+"-crescent",type:"route",routeStyle:row.destination.crescent,
          label:"Crescent",xX:routeX+row.crescentOffset,yX:rowY+(row.contentHeightX-row.crescentSide)/2,
          widthX:row.crescentSide,heightX:row.crescentSide,raisedDepthX});
        if(row.mosqueSide)elements.push({id:row.destination.id+"-mosque",type:"route",routeStyle:row.destination.mosque,
          label:"Mosque",xX:routeX+row.mosqueOffset,yX:rowY+(row.contentHeightX-row.mosqueSide)/2,
          widthX:row.mosqueSide,heightX:row.mosqueSide,raisedDepthX});
        if(row.hasAirport)elements.push({id:row.destination.id+"-airport",type:"route",routeStyle:row.destination.airport,
          label:"Airport",xX:routeX+row.airportOffset,yX:rowY+(row.contentHeightX-airport.side)/2,
          widthX:airport.side,heightX:airport.side,raisedDepthX});
        if(row.cardinal)elements.push({id:row.destination.id+"-cardinal",type:"route",routeStyle:row.cardinal.key,
          label:row.cardinal.en+" "+row.cardinal.ar,xX:routeX+(row.badgeWidth?row.badgeWidth+plate.gap:0),
          yX:rowY+(row.contentHeightX-plate.height)/2,widthX:plate.width,heightX:plate.height,raisedDepthX});
        if(row.badgeWidth)elements.push({id:row.destination.id+"-route",type:"route",routeStyle:row.destination.routeStyle||"standard",label:row.route.label,words:row.route.words,language:"english",
          xX:routeX,yX:rowY+(row.contentHeightX-row.routeHeightX)/2,widthX:row.badgeWidth,heightX:row.routeHeightX,
          baselineX:L.english.baselineToTop,fontSizeX:L.english.uppercaseHeight,raisedDepthX});
      }
    }
    // Mirror positions only: never flip Arabic/English glyphs or arrow shapes.
    // Arrow-only groups still sit on the opposite side from the chosen text side.
    const reflect=size&&!g.alignToColumn?g.side==="left":g.side==="right";
    if(reflect){
      for(let i=groupStartIndex;i<elements.length;i++){
        const e=elements[i];
        e.xX=widthX-e.xX-e.widthX;
      }
    }
    yX+=g.heightX+groupGapAfter(groupIndex);
  }
  const signColor=getSignColor(settings.signColor);
  return {layoutType:settings.layoutType,signColor,backgroundHex:SIGN_COLORS[signColor].face,arrowCitySpacingX,sharedArrowIncreaseFactor,outerRimX:S.outerRimX,xHeightMM,widthX,heightX,widthMM:toMM(widthX,xHeightMM),heightMM:toMM(heightX,xHeightMM),
    boardThicknessX,boardThicknessMM:toMM(boardThicknessX,xHeightMM),raisedDepthX,raisedDepthMM:toMM(raisedDepthX,xHeightMM),
    shapeDepthX:Math.max(0,Number(settings.shapeDepthX ?? raisedDepthX)||0),borderDepthX:Math.max(0,Number(settings.borderDepthX ?? raisedDepthX)||0),
    rowHeightX:Math.max(0,...groups.map(g=>g.heightX)),warnings:[...warnings],elements};
}
