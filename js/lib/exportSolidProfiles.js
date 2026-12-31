// 3D recipe: geometry is generated from the same x-based layout and locally
// selected font glyphs as the preview. No font is needed in the receiving DWG.
import { symbolInk, symbolCAD } from "../lib/kuwait530.js";
import { airportInk, airportCAD } from "../lib/kuwait519.js";
import { cardinalFor, cardinalLines, cardinalCAD } from "../lib/kuwaitCardinals.js";
import { ink513A, lines513A, plate513A, is514, ringCAD514 } from "./kuwait513A.js";
import { shieldCAD, shieldLines } from "./kuwait512.js";
import { arrowPolyline, roundedRectangle } from "./cadGeometry.js";
import { spacingRules as S } from "./spacingRules.js";
import { getSignColor, SIGN_COLORS } from "../data/signColors.js";
import { readSansTTF, readSarbSHX } from "./localFontGlyphs.js";
import { sarbWord, sarbScaleY } from "./sarbText.js";

const area=p=>p.reduce((a,v,i)=>{const w=p[(i+1)%p.length];return a+v[0]*w[1]-v[1]*w[0]},0)/2;
function inside(p,poly){
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit;
  }
  return hit;
}
// Trace marching-square contours on a padded binary canvas. Ambiguous
// diagonal contacts are split (4-connected foreground), not self-intersected.
export function maskContours(mask,w,h){
  const adj=new Map(),edges=[];
  const key=(x,y)=>y*(2*w+1)+x;
  function edge(a,b){
    const id=edges.length;edges.push([a,b,false]);
    for(const p of [a,b]){const k=key(...p);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(id);}
  }
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const i=y*w+x,c=(mask[i]?1:0)|(mask[i+1]?2:0)|(mask[i+w+1]?4:0)|(mask[i+w]?8:0);
    if(c===0||c===15)continue;
    const t=[2*x+1,2*y],r=[2*x+2,2*y+1],b=[2*x+1,2*y+2],l=[2*x,2*y+1];
    switch(c){
      case 1:case 14:edge(l,t);break;case 2:case 13:edge(t,r);break;
      case 3:case 12:edge(l,r);break;case 4:case 11:edge(r,b);break;
      case 6:case 9:edge(t,b);break;case 7:case 8:edge(l,b);break;
      case 5:edge(l,t);edge(r,b);break;case 10:edge(t,r);edge(l,b);break;
    }
  }
  const loops=[];
  for(const e of edges){
    if(e[2])continue;
    const start=e[0],startKey=key(...start);let p=e[1],loop=[start];
    e[2]=true;
    while(key(...p)!==startKey){
      loop.push(p);
      const next=(adj.get(key(...p))||[]).map(i=>edges[i]).find(v=>!v[2]);
      if(!next)throw Error("An open 3D text outline was detected.");
      next[2]=true;p=key(...next[0])===key(...p)?next[1]:next[0];
    }
    // Remove collinear points without changing the traced contour.
    loop=loop.filter((v,i)=>{
      const a=loop[(i+loop.length-1)%loop.length],b=loop[(i+1)%loop.length];
      return (v[0]-a[0])*(b[1]-v[1])!==(v[1]-a[1])*(b[0]-v[0]);
    });
    if(loop.length>=3&&Math.abs(area(loop))>0){
      // Remove sub-pixel stair steps while preserving the original mask
      // topology: simplify only with less than half a pixel tolerance.
      const points=loop.map(([x,y])=>[x/2+0.5,y/2+0.5]);
      loops.push(simplifyClosed(points,.49));
    }
  }
  return loops;
}
function simplifyClosed(points,tolerance){
  if(points.length<8)return points;
  const p=points[0];let far=1,best=0;
  for(let i=1;i<points.length;i++){const d=(points[i][0]-p[0])**2+(points[i][1]-p[1])**2;if(d>best){best=d;far=i;}}
  const lineDistance=(a,b,c)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],d=dx*dx+dy*dy;
    const t=d?Math.max(0,Math.min(1,((c[0]-a[0])*dx+(c[1]-a[1])*dy)/d)):0;
    return (c[0]-a[0]-dx*t)**2+(c[1]-a[1]-dy*t)**2;
  };
  function simplify(seq){
    const keep=new Set([0,seq.length-1]),stack=[[0,seq.length-1]];
    while(stack.length){
      const [l,r]=stack.pop();let max=tolerance*tolerance,index=-1;
      for(let i=l+1;i<r;i++){const d=lineDistance(seq[l],seq[r],seq[i]);if(d>max){max=d;index=i;}}
      if(index>=0){keep.add(index);stack.push([l,index],[index,r]);}
    }
    return seq.filter((_,i)=>keep.has(i));
  }
  const a=simplify(points.slice(0,far+1)),b=simplify([...points.slice(far),p]);
  const out=[...a.slice(0,-1),...b.slice(0,-1)];
  return out.length>=3&&Math.sign(area(out))===Math.sign(area(points))?out:points;
}
// Pair holes with their direct outer contour, preserving nested islands.
export function groupContours(loops){
  const sorted=loops.map(loop=>({loop,a:Math.abs(area(loop)),parent:-1,depth:0})).sort((a,b)=>b.a-a.a);
  for(let i=0;i<sorted.length;i++){
    for(let j=i-1;j>=0;j--)if(inside(sorted[i].loop[0],sorted[j].loop)){sorted[i].parent=j;sorted[i].depth=sorted[j].depth+1;break;}
  }
  return sorted.flatMap((v,i)=>v.depth%2?[]:[[v.loop,...sorted.filter(a=>a.parent===i).map(a=>a.loop)]]);
}
function englishWord(font,label){
  let pos=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,glyphs=[];
  for(const c of label){
    const g=font.glyph(c);
    if(!g)throw Error("Unsupported English 3D glyph: "+c+" in "+label);
    if(g.path){glyphs.push({path:g.path,pos});minX=Math.min(minX,pos+g.minX);maxX=Math.max(maxX,pos+g.maxX);minY=Math.min(minY,g.minY);maxY=Math.max(maxY,g.maxY);}
    pos+=g.advance;
  }
  if(!(maxX>minX))throw Error("Empty English outline: "+label);
  return {glyphs,minX,maxX,minY,maxY};
}
function wordProfiles(element,word,font,left,baseline,x,canvasFactory){
  const arabic=element.language==="arabic";
  const m=arabic?sarbWord(word.label):englishWord(font,word.label);
  if(!m||!(m.maxX>m.minX))throw Error("Unsupported Arabic 3D word: "+word.label+". Use a word supported by the loaded SARB font.");
  let sy;
  if(arabic)sy=sarbScaleY(element);
  else{
    const all=(element.words||[word]).map(w=>englishWord(font,w.label));
    const above=Math.max(...all.map(w=>w.maxY)),below=Math.max(...all.map(w=>-w.minY));
    sy=Math.min((element.fontSizeX||1.4)/font.capHeight,element.baselineX/Math.max(above,1e-9),(element.heightX-element.baselineX)/Math.max(below,1e-9));
  }
  const sx=word.widthX/(m.maxX-m.minX);
  const pad=.04, minX=left-pad, minY=sy*m.minY-pad,maxY=sy*m.maxY+pad;
  // At normal word lengths sample at 512 px/x (0.39 mm at x=200).
  // Bound memory for unusually long words, and reject rather than degrade below 128 px/x.
  const resolution=Math.floor(Math.min(512,10000/(word.widthX+2*pad),Math.sqrt(8e6/((word.widthX+2*pad)*(maxY-minY)))));
  if(resolution<128)throw Error("3D text word is too wide to trace reliably: "+word.label);
  const w=Math.ceil((word.widthX+2*pad)*resolution)+4,h=Math.ceil((maxY-minY)*resolution)+4;
  const canvas=canvasFactory(w,h);const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw Error("Canvas needed for 3D font outlines.");
  const ox=2+(left-m.minX*sx-minX)*resolution,oy=2+maxY*resolution;
  ctx.setTransform(sx*resolution,0,0,-sy*resolution,ox,oy);
  ctx.fillStyle="white";ctx.strokeStyle="white";ctx.lineWidth=2.5;ctx.lineCap="round";ctx.lineJoin="round";
  if(arabic){
    let cursor=0;
    for(const code of m.codes){
      const g=font.glyph(code);ctx.save();ctx.translate(cursor,0);ctx.stroke(new Path2D(g.path));ctx.restore();cursor+=g.advance;
    }
    for(const poly of m.marks){ctx.beginPath();poly.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.fill();}
  }else for(const g of m.glyphs){ctx.save();ctx.translate(g.pos,0);ctx.fill(new Path2D(g.path),"nonzero");ctx.restore();}
  ctx.setTransform(1,0,0,1,0,0);
  const rgba=ctx.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++) mask[i]=rgba[4*i+3]>=128?1:0;
  // Ensure no clipped strokes are accepted silently.
  for(let i=0;i<w;i++)if(mask[i]||mask[(h-1)*w+i])throw Error("3D glyph clipped vertically.");
  for(let i=0;i<h;i++)if(mask[i*w]||mask[i*w+w-1])throw Error("3D glyph clipped horizontally.");
  const loops=maskContours(mask,w,h).map(loop=>loop.map(([px,py])=>[(minX+(px-2)/resolution)*x,(baseline+maxY-(py-2)/resolution)*x,0]));
  if(!loops.length)throw Error("No 3D outline for "+word.label);
  return groupContours(loops);
}
const toBuffer=bytes=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
export function buildSolidProfiles(layout,fonts=[],canvasFactory=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;}){
  const x=layout.xHeightMM,w=layout.widthX*x,h=layout.heightX*x;
  const board=layout.boardThicknessX*x,letters=layout.raisedDepthX*x,shapes=(layout.shapeDepthX??layout.raisedDepthX)*x,borderDepth=(layout.borderDepthX??layout.raisedDepthX)*x;
  if(![x,w,h,board,letters,shapes,borderDepth].every(Number.isFinite)||Math.min(x,w,h,board)<=0||Math.min(letters,shapes,borderDepth)<0)throw Error("3D export needs a positive panel thickness and nonnegative raised depths.");
  const face=SIGN_COLORS[getSignColor(layout.signColor)].face.slice(1).toUpperCase(),white="FFFFFF",profiles=[];
  const add=(layer,color,z,depth,loops)=>profiles.push({layer,color,z,depth,loops});
  const radius=(layout.cornerRadiusX??S.cornerRadiusX)*x,rim=(layout.outerRimX??S.outerRimX)*x,border=(layout.borderWidthX??S.borderWidthX)*x;
  const rect=inset=>roundedRectangle(inset,inset,w-2*inset,h-2*inset,Math.max(0,radius-rim-inset));
  const nominal=rect(0);
  add("SIGN_PANEL",face,0,board,[nominal]);
  if(rim>0)add("SIGN_RIM",face,0,board,[rect(-rim),nominal]);
  add("SIGN_BORDER",white,board,borderDepth,[nominal,rect(border)]);
  const loaded={};
  function font(language){
    if(!loaded[language]){
      const arabic=language==="arabic",file=fonts.find(f=>f.name.toLowerCase()===(arabic?"sarb.shx":"sanssb__.ttf"));
      if(!file)throw Error("Load the matching local CAD fonts before 3D export.");
      loaded[language]=(arabic?readSarbSHX:readSansTTF)(toBuffer(file.bytes));
    }
    return loaded[language];
  }
  function legend(e,layer,color=white,z=board){
    const arabic=e.language==="arabic",baseline=layout.heightX-e.yX-e.baselineX;
    let cursor=arabic?e.xX+e.widthX:e.xX;
    for(const word of e.words||[{label:e.label,widthX:e.widthX}]){
      if(!(word.widthX>0))continue;
      const left=arabic?cursor-word.widthX:cursor;
      for(const loops of wordProfiles(e,word,font(e.language),left,baseline,x,canvasFactory))add(layer,color,z,letters,loops);
      cursor+=(arabic?-1:1)*(word.widthX+S.wordSpacingX);
    }
  }
  for(const e of layout.elements){
    if(e.type==="arrow")add("SIGN_ARROW",white,board,shapes,[arrowPolyline(e,layout)]);
    else if(e.type==="text")legend(e,e.language==="arabic"?"SIGN_TEXT_AR":"SIGN_TEXT_EN");
    else if(e.type==="route"){
      const symbolColor=symbolInk(e.routeStyle);
      if(symbolColor){
        const {face,details}=symbolCAD(e,layout);
        add("SIGN_ROUTE",white,board,shapes,[face]);
        for(const loops of details)add(e.routeStyle.startsWith("541-")?"SIGN_SEATBELT":e.routeStyle.startsWith("540-")?"SIGN_TELEPHONE":e.routeStyle.startsWith("539-")?"SIGN_CAMPING":e.routeStyle.startsWith("538-")?"SIGN_PICNIC":e.routeStyle.startsWith("537-")?"SIGN_HOSPITAL":e.routeStyle.startsWith("536-")?"SIGN_REFRESHMENTS":e.routeStyle.startsWith("535-")?"SIGN_RESTAURANT":e.routeStyle.startsWith("534-")?"SIGN_LODGING":e.routeStyle.startsWith("533-")?"SIGN_REPAIR":e.routeStyle.startsWith("532-")?"SIGN_FUEL":e.routeStyle.startsWith("531-")?"SIGN_CRESCENT":"SIGN_MOSQUE",symbolColor.slice(1),board+shapes,shapes,loops);
        continue;
      }
      const planeColor=airportInk(e.routeStyle);
      if(planeColor){
        const [face,plane]=airportCAD(e,layout);
        add("SIGN_ROUTE",white,board,shapes,[face]);
        add("SIGN_AIRPORT",planeColor.slice(1),board+shapes,shapes,[plane]);
        continue;
      }
      const c=cardinalFor(e.routeStyle);
      if(c){
        const [face,divider]=cardinalCAD(e,layout),color=c.ink.slice(1);
        add("SIGN_ROUTE",white,board,shapes,[face]);
        add("SIGN_ROUTE_DIVIDER",color,board+shapes,letters,[divider]);
        for(const line of cardinalLines(e,c))legend(line,"SIGN_ROUTE_TEXT",color,board+shapes);
        continue;
      }
      const ink=ink513A(e.routeStyle);
      if(ink){
        add("SIGN_ROUTE",white,board,shapes,[plate513A(e,layout)]);
        if(is514(e.routeStyle))add("SIGN_ROUTE_RING",ink.slice(1),board+shapes,letters,ringCAD514(e,layout));
        for(const line of lines513A(e))legend(line,"SIGN_ROUTE_TEXT",ink.slice(1),board+shapes);
        continue;
      }
      if(e.routeStyle==="512"){
        add("SIGN_ROUTE",white,board,shapes,shieldCAD(e,layout));
        for(const line of shieldLines(e))legend(line,"SIGN_ROUTE_TEXT");
        continue;
      }
      const left=e.xX*x,bottom=(layout.heightX-e.yX-e.heightX)*x,wr=e.widthX*x,hr=e.heightX*x,half=.04*x,rr=.18*x;
      add("SIGN_ROUTE",white,board,shapes,[roundedRectangle(left-half,bottom-half,wr+2*half,hr+2*half,rr+half),roundedRectangle(left+half,bottom+half,wr-2*half,hr-2*half,rr-half)]);
      legend({...e,xX:e.xX+.25,widthX:e.widthX-.5},"SIGN_ROUTE_TEXT");
    }
  }
  return profiles;
}
export function serializeSolidProfiles(profiles){
  const n=v=>{if(!Number.isFinite(v))throw Error("Invalid 3D coordinate");return Number(v.toFixed(8)).toString();};
  const lines=["SIGN3D\t1"];
  for(const p of profiles){
    lines.push(["PROFILE",p.layer,p.color,n(p.z),n(p.depth),p.loops.length].join("\t"));
    for(const loop of p.loops){
      // Give every loop a +Z orientation before Region creation; reverse
      // segment bulges along with the vertex order.
      const oriented=area(loop)<0?loop.map((_,i)=>{const j=loop.length-1-i;return [loop[j][0],loop[j][1],-(loop[(j+loop.length-1)%loop.length][2]||0)];}):loop;
      lines.push("LOOP\t"+oriented.length);for(const [px,py,b] of oriented)lines.push([n(px),n(py),n(b||0)].join("\t"));
    }
  }
  lines.push("END");return lines.join("\n")+"\n";
}
