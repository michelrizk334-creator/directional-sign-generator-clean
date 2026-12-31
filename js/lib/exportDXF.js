import { symbolInk, symbolCAD } from "../lib/kuwait530.js";
import { airportInk, airportCAD } from "../lib/kuwait519.js";
import { cardinalFor, cardinalLines, cardinalCAD } from "../lib/kuwaitCardinals.js";
import { ink513A, lines513A, plate513A, is514, ringCAD514 } from "./kuwait513A.js";
import { shieldCAD, shieldLines } from "./kuwait512.js";
import { DXF_PREFIX, DXF_SUFFIX, MODEL_SPACE_HANDLE } from "../data/dxfTemplate.js";
import { SIGN_COLORS, getSignColor } from "../data/signColors.js";
import { spacingRules as S } from "./spacingRules.js";
import { arrowPolyline, roundedRectangle } from "./cadGeometry.js";
import { sarbCADPlacement } from "./sarbText.js";

// Closed polylines and non-associative solid hatches share the same boundary.
// Coordinates are full-precision millimetres, in CAD modelspace (Y up).
const n=value=>{
  if(!Number.isFinite(value))throw new Error("Invalid CAD coordinate");
  return String(Math.abs(value)<1e-10?0:Number(value.toFixed(9)));
};
const safeText=value=>String(value??"").replace(/[\r\n\u0000-\u001f]/g," ");

export function exportDXF(layout) {
  const parts=[];
  let nextHandle=0x1000;
  const add=(...pairs)=>parts.push(...pairs.map(String));
  let trueColor=null;
  const entity=(type,layer,subclass)=>{
    add(0,type,5,(nextHandle++).toString(16).toUpperCase(),330,MODEL_SPACE_HANDLE,
      100,"AcDbEntity",8,layer,...(trueColor===null?[]:[420,trueColor]),100,subclass);
  };
  const polyline=(vertices,layer)=>{
    entity("LWPOLYLINE",layer,"AcDbPolyline");
    add(90,vertices.length,70,1,43,0);
    for(const [x,y,b] of vertices)add(10,n(x),20,n(y),42,n(b||0));
  };
  const hatch=(boundaries,layer)=>{
    entity("HATCH",layer,"AcDbHatch");
    add(10,0,20,0,30,0,210,0,220,0,230,1,2,"SOLID",70,1,71,0,91,boundaries.length);
    boundaries.forEach((vertices,i)=>{
      add(92,i===0?3:2,72,1,73,1,93,vertices.length);
      for(const [x,y,b] of vertices)add(10,n(x),20,n(y),42,n(b||0));
      add(97,0);
    });
    add(75,0,76,1,98,0);
  };
  const filled=(boundaries,layer)=>{
    hatch(boundaries,layer);
    for(const boundary of boundaries)polyline(boundary,layer);
  };
  const txt=(label,left,right,baseline,height,layer,style)=>{
    if(!label||!(right>left)||!(height>0))return;
    entity("TEXT",layer,"AcDbText");
    // FIT justification uses two alignment points and preserves the nominal
    // height while fitting the editable word to its allocated horizontal span.
    add(10,n(left),20,n(baseline),30,0,40,n(height),1,safeText(label),50,0,
      41,1,7,style,72,5,11,n(right),21,n(baseline),31,0,100,"AcDbText",73,0);
  };

  // SARB is a negative-advance legacy font. A native TEXT entity at the
  // calculated right-side origin preserves its true writing direction.
  const sarbText=(placement,baseline,layer)=>{
    entity("TEXT",layer,"AcDbText");
    add(10,n(placement.insertX*x),20,n(baseline),30,0,40,n(placement.heightX*x),
      1,safeText(placement.text),50,0,41,n(placement.widthFactor),7,"SIGN_ARABIC",72,0,100,"AcDbText",73,0);
    // SARB's final/isolated Yeh is dotless. Match the preview's supplemental
    // marks with filled, closed CAD geometry on the same legend layer.
    for(const polygon of placement.marks){
      filled([polygon.map(([px,py])=>[px*x,baseline+py*x,0])],layer);
    }
  };
  const x=layout.xHeightMM,width=layout.widthX*x,height=layout.heightX*x;
  const color=getSignColor(layout.signColor);
  const face=SIGN_COLORS[color].face;
  if(!(x>0&&width>0&&height>0))throw new Error("Invalid sign dimensions");
  const radius=(layout.cornerRadiusX??S.cornerRadiusX)*x,rim=(layout.outerRimX??S.outerRimX)*x,border=(layout.borderWidthX??S.borderWidthX)*x;
  const rectAt=inset=>roundedRectangle(inset,inset,width-2*inset,height-2*inset,Math.max(0,radius-rim-inset));
  // Nominal panel and white border at (0,0). The extra colored ring sits
  // outside the nominal K.x extents on a separate optional CAD layer.
  const nominal=rectAt(0),outer=rectAt(-rim);
  if(rim>0){
    hatch([outer,nominal],"SIGN_RIM");
    polyline(outer,"SIGN_RIM");
  }
  filled([nominal],"SIGN_PANEL");
  filled([nominal,rectAt(border)],"SIGN_BORDER");

  let context;
  try{context=typeof document!=="undefined"?document.createElement("canvas").getContext("2d"):null;}catch{}
  function calibratedHeight(element){
    // Same cap/Alef-height constraint as the preview. The CAD viewer's
    // actual glyph metrics depend on its installed TrueType font.
    const target=element.fontSizeX||1.4;
    if(context){
      try{
        const arabic=element.language==="arabic";
        context.font=arabic?"800 100px Tahoma, Noto Sans Arabic, Arial, sans-serif":"800 100px Arial, Helvetica, sans-serif";
        context.direction=arabic?"rtl":"ltr";
        context.textAlign="center";context.textBaseline="alphabetic";
        const ref=context.measureText(arabic?"ا":"H");
        const glyph=ref.actualBoundingBoxAscent+ref.actualBoundingBoxDescent;
        const measured=context.measureText(element.label);
        if(glyph>0){
          const above=measured.actualBoundingBoxAscent*target/glyph;
          const below=measured.actualBoundingBoxDescent*target/glyph;
          return target*Math.min(1,element.baselineX/Math.max(above,1e-9),(element.heightX-element.baselineX)/Math.max(below,1e-9))*x;
        }
      }catch{}
    }
    return target*x;
  }

  function legend(element,layer){
    const arabic=element.language==="arabic",style=arabic?"SIGN_ARABIC_UNICODE":"SIGN_ENGLISH";
    const baseline=(layout.heightX-element.yX-element.baselineX)*x;
    const words=element.words||[{label:element.label,widthX:element.widthX}];
    let cursor=arabic?element.xX+element.widthX:element.xX;
    const nominalHeight=calibratedHeight(element);
    for(const word of words){
      if(!(word.widthX>0))continue;
      const left=arabic?cursor-word.widthX:cursor;
      const placement=arabic?sarbCADPlacement(word,element,left):null;
      if(placement)sarbText(placement,baseline,layer);
      else txt(word.label,left*x,(left+word.widthX)*x,baseline,nominalHeight,layer,style);
      cursor+=(arabic?-1:1)*(word.widthX+S.wordSpacingX);
    }
  }

  for(const element of layout.elements){
    if(element.type==="arrow"){
      filled([arrowPolyline(element,layout)],"SIGN_ARROW");
    }else if(element.type==="text"){
      legend(element,element.language==="arabic"?"SIGN_TEXT_AR":"SIGN_TEXT_EN");
    }else if(element.type==="route"){
      const symbolColor=symbolInk(element.routeStyle);
      if(symbolColor){
        const {face,details}=symbolCAD(element,layout);
        trueColor=0xffffff;
        filled([face],"SIGN_ROUTE");
        trueColor=parseInt(symbolColor.slice(1),16);
        for(const loops of details)filled(loops,"SIGN_ROUTE");
        trueColor=null;
        continue;
      }
      const planeColor=airportInk(element.routeStyle);
      if(planeColor){
        const [face,plane]=airportCAD(element,layout);
        trueColor=0xffffff;
        filled([face],"SIGN_ROUTE");
        trueColor=parseInt(planeColor.slice(1),16);
        filled([plane],"SIGN_ROUTE");
        trueColor=null;
        continue;
      }
      const c=cardinalFor(element.routeStyle);
      if(c){
        const [face,divider]=cardinalCAD(element,layout);
        trueColor=0xffffff;
        filled([face],"SIGN_ROUTE");
        trueColor=parseInt(c.ink.slice(1),16);
        filled([divider],"SIGN_ROUTE");
        for(const line of cardinalLines(element,c))legend(line,"SIGN_ROUTE");
        trueColor=null;
        continue;
      }
      const ink=ink513A(element.routeStyle);
      if(ink){
        trueColor=0xffffff;
        filled([plate513A(element,layout)],"SIGN_ROUTE");
        trueColor=parseInt(ink.slice(1),16);
        if(is514(element.routeStyle))filled(ringCAD514(element,layout),"SIGN_ROUTE");
        for(const line of lines513A(element))legend(line,"SIGN_ROUTE");
        trueColor=null;
        continue;
      }
      if(element.routeStyle==="512"){
        filled(shieldCAD(element,layout),"SIGN_ROUTE");
        for(const line of shieldLines(element))legend(line,"SIGN_ROUTE");
        continue;
      }
      const left=element.xX*x,bottom=(layout.heightX-element.yX-element.heightX)*x;
      const w=element.widthX*x,h=element.heightX*x,halfStroke=0.04*x,rr=0.18*x;
      filled([
        roundedRectangle(left-halfStroke,bottom-halfStroke,w+2*halfStroke,h+2*halfStroke,rr+halfStroke),
        roundedRectangle(left+halfStroke,bottom+halfStroke,w-2*halfStroke,h-2*halfStroke,rr-halfStroke)
      ],"SIGN_ROUTE");
      legend({...element,xX:element.xX+0.25,widthX:element.widthX-0.5},"SIGN_ROUTE");
    }
  }
  const values={
    "__HANDSEED__":(nextHandle+1).toString(16).toUpperCase(),
    "__WIDTH__":n(width),"__HEIGHT__":n(height),
    "__EXT_MIN__":n(-rim),"__EXT_WIDTH__":n(width+rim),"__EXT_HEIGHT__":n(height+rim),
    "__VIEW_X__":n(width/2),"__VIEW_Y__":n(height/2),
    "__VIEW_HEIGHT__":n(Math.max(height+2*rim,(width+2*rim)/1.34)*1.15),
    "__ACI__":color==="blue"?"5":"3",
    "__COLOR__":String(parseInt(face.slice(1),16))
  };
  const prefix=DXF_PREFIX.replace(/__[A-Z_]+__/g,key=>values[key]??key);
  return prefix+parts.join("\n")+"\n"+DXF_SUFFIX;
}

export function downloadTextFile(filename, content, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
