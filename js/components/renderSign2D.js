import { symbolInk, symbolSVG } from "../lib/kuwait530.js";
import { airport, airportInk, aircraft } from "../lib/kuwait519.js";
import { cardinalFor, cardinalLines, plate as compass } from "../lib/kuwaitCardinals.js";
import { marker513A, ink513A, lines513A, is514, ring514 } from "../lib/kuwait513A.js";
import { shieldSVG, shieldLines } from "../lib/kuwait512.js";
import { getSignColor, SIGN_COLORS } from "../data/signColors.js";
import { getArrowGeometry } from "../lib/arrowGeometry.js";
import { spacingRules as S } from "../lib/spacingRules.js";
import { localLegendWord } from "../lib/signFonts.js";

function escapeText(value){return String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
let ctx;
function fontSizeFor(element,family,weight){
  const target=element.fontSizeX||1.4;
  // The available browser fonts are approximations, but calibrate visible cap/Alef height.
  try{
    if(!ctx) ctx=document.createElement("canvas").getContext("2d");
    if(ctx){
      ctx.font=weight+" 100px "+family;
      ctx.direction=element.language==="arabic"?"rtl":"ltr";
      ctx.textAlign="center";
      ctx.textBaseline="alphabetic";
      const ref=ctx.measureText(element.language==="arabic"?"ا":"H");
      const glyphH=ref.actualBoundingBoxAscent+ref.actualBoundingBoxDescent;
      if(glyphH>0){
        const fontSize=target*100/glyphH;
        const measured=ctx.measureText(element.label);
        const above=measured.actualBoundingBoxAscent*fontSize/100;
        const below=measured.actualBoundingBoxDescent*fontSize/100;
        const baseline=element.baselineX;
        // Prevent unusually tall accents or descenders from escaping the tile.
        return fontSize*Math.min(1,baseline/Math.max(above,1e-9),(element.heightX-baseline)/Math.max(below,1e-9));
      }
    }
  }catch{}
  return target/0.73;
}

function legend(element){
  const arabic=element.language==="arabic",family=arabic?"Tahoma, Noto Sans Arabic, Arial, sans-serif":"Arial, Helvetica, sans-serif",weight=800;
  const fontSize=fontSizeFor(element,family,weight),baseline=element.yX+element.baselineX;
  const words=element.words||[{label:element.label,widthX:element.widthX}];
  let cursor=arabic?element.xX+element.widthX:element.xX;
  return words.map(word=>{
    if(!(word.widthX>0)) return "";
    const center=cursor+(arabic?-1:1)*word.widthX/2;
    cursor+=(arabic?-1:1)*(word.widthX+S.wordSpacingX);
    const local=localLegendWord(element,word,center-word.widthX/2,baseline);
    if(local)return local;
    const dir=arabic?"rtl":"ltr";
    const attrs=' text-anchor="middle" font-family="'+family+'" font-weight="'+weight+'" fill="white" direction="'+dir+'"';
    // Both languages use the SAME visible-ink fitting method. The layout width
    // is a word's allocated width, not the font's advance width. Side bearings
    // must not move the visible first/last letter away from the common edge.
    if(ctx){
      ctx.font=weight+" 100px "+family;
      ctx.direction=dir;
      ctx.textAlign="center";
      ctx.textBaseline="alphabetic";
      const metrics=ctx.measureText(word.label);
      const left=metrics.actualBoundingBoxLeft,right=metrics.actualBoundingBoxRight;
      const inkWidth=left+right;
      if(Number.isFinite(inkWidth)&&inkWidth>0){
        const scaleX=word.widthX/inkWidth;
        const offset=(left-right)/2;
        // Use the same nominal 100px font for measuring and drawing, avoiding
        // sub-pixel font metrics at the tiny x-unit SVG font sizes.
        return '<g transform="translate('+center+' '+baseline+') scale('+scaleX+' '+(fontSize/100)+')"><text x="'+offset+'" y="0" font-size="100"'+attrs+'>'+escapeText(word.label)+'</text></g>';
      }
      if(Number.isFinite(metrics.width)&&metrics.width>0){
        return '<g transform="translate('+center+' '+baseline+') scale('+(word.widthX/metrics.width)+' '+(fontSize/100)+')"><text x="0" y="0" font-size="100"'+attrs+'>'+escapeText(word.label)+'</text></g>';
      }
    }
    // Non-browser SVG exporters may not offer canvas ink metrics.
    const fallbackLength=arabic?"":' textLength="'+word.widthX+'" lengthAdjust="spacingAndGlyphs"';
    return '<text x="'+center+'" y="'+baseline+'" font-size="'+fontSize+'"'+attrs+fallbackLength+'>'+escapeText(word.label)+'</text>';
  }).join("");
}
function routeElement(element){
  const symbolColor=symbolInk(element.routeStyle);
  if(symbolColor)return symbolSVG(element,symbolColor);
  const planeColor=airportInk(element.routeStyle);
  if(planeColor)return `<g data-route="519" transform="translate(${element.xX} ${element.yX})"><rect width="${airport.side}" height="${airport.side}" rx="${airport.radius}" fill="white"/><polygon points="${aircraft.map(p=>p.join(",")).join(" ")}" fill="${planeColor}"/></g>`;
  const c=cardinalFor(element.routeStyle);
  if(c){
    const {xX:x,yX:y}=element;
    const text=cardinalLines(element,c).map(legend).join("").replaceAll('="white"', '="'+c.ink+'"');
    return `<g data-route="${c.id}"><rect x="${x}" y="${y}" width="5" height="2" rx="${compass.radius}" fill="white"/><rect x="${x+compass.split}" y="${y}" width="${compass.divider}" height="2" fill="${c.ink}"/>${text}</g>`;
  }
  const ink=ink513A(element.routeStyle);
  if(ink){
    const plate=`<rect x="${element.xX}" y="${element.yX}" width="${element.widthX}" height="${element.heightX}" rx="${marker513A.radius}" fill="white"/>`;
    const ring=is514(element.routeStyle)?`<circle cx="${element.xX+1.25}" cy="${element.yX+1.25}" r="${(ring514.outer+ring514.inner)/2}" stroke="${ink}" stroke-width="0.05" fill="none"/>`:"";
    const text=lines513A(element).map(legend).join("").replaceAll('="white"', '="'+ink+'"');
    return `<g data-route="${element.routeStyle.split("-")[0]}">`+plate+ring+text+'</g>';
  }
  if(element.routeStyle==="512")return shieldSVG(element)+shieldLines(element).map(legend).join("");
  const inset=0.25;
  return '<g><rect x="'+element.xX+'" y="'+element.yX+'" width="'+element.widthX+'" height="'+element.heightX+'" rx="0.18" fill="none" stroke="white" stroke-width="0.08"/>'+
    legend({...element,xX:element.xX+inset,widthX:element.widthX-2*inset})+'</g>';
}
function arrowElement(element){
  const g=getArrowGeometry(element.arrowCode);
  return '<svg x="'+element.xX+'" y="'+element.yX+'" width="'+element.widthX+'" height="'+element.heightX+'" viewBox="'+g.viewBox+'" preserveAspectRatio="xMidYMid meet"><path d="'+g.path+'" fill="white"/></svg>';
}
export function renderSign2D(root,layout){
  const elements=layout.elements.map(e=>e.type==="text"?legend(e):e.type==="route"?routeElement(e):e.type==="arrow"?arrowElement(e):"").join("");
  const b=layout.borderWidthX??S.borderWidthX,r=layout.cornerRadiusX??S.cornerRadiusX,rim=layout.outerRimX??S.outerRimX;
  const inset=b/2;
  const visualWidth=layout.widthX+2*rim,visualHeight=layout.heightX+2*rim;
  const face=SIGN_COLORS[getSignColor(layout.signColor)].face;
  root.innerHTML='<div class="preview-2d"><svg viewBox="'+(-rim)+' '+(-rim)+' '+visualWidth+' '+visualHeight+'" class="sign-svg" role="img" aria-label="Generated directional sign front preview">'+
    '<rect x="'+(-rim)+'" y="'+(-rim)+'" width="'+visualWidth+'" height="'+visualHeight+'" rx="'+r+'" fill="'+face+'"/>'+
    '<rect x="'+inset+'" y="'+inset+'" width="'+(layout.widthX-2*inset)+'" height="'+(layout.heightX-2*inset)+'" rx="'+Math.max(0,r-rim-inset)+'" fill="none" stroke="white" stroke-width="'+b+'"/>'+elements+'</svg></div>';
}
