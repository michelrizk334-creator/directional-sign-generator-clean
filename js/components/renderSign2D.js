import { getSignColor, SIGN_COLORS } from "../data/signColors.js";
import { getArrowGeometry } from "../lib/arrowGeometry.js";
import { spacingRules as S } from "../lib/spacingRules.js";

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
    const attrs=' text-anchor="middle" font-size="'+fontSize+'" font-family="'+family+'" font-weight="'+weight+'" fill="white" direction="'+(arabic?"rtl":"ltr")+'"';
    if(arabic){
      // Scale a fully joined word as one unit. SVG textLength can break
      // Arabic shaping in some renderers; canvas keeps the contextual glyphs intact.
      let scale=1,offset=0;
      if(ctx){
        ctx.font=weight+" 100px "+family;
        ctx.direction="rtl";
        ctx.textAlign="center";
        const metrics=ctx.measureText(word.label);
        const left=metrics.actualBoundingBoxLeft,right=metrics.actualBoundingBoxRight;
        const visualWidth=(left+right)*fontSize/100;
        if(Number.isFinite(visualWidth)&&visualWidth>0){
          scale=word.widthX/visualWidth;
          offset=(left-right)*fontSize/200;
        }else if(metrics.width>0) scale=word.widthX/(metrics.width*fontSize/100);
      }
      return '<g transform="translate('+center+' '+baseline+') scale('+scale+' 1)"><text x="'+offset+'" y="0"'+attrs+'>'+escapeText(word.label)+'</text></g>';
    }
    return '<text x="'+center+'" y="'+baseline+'"'+attrs+' textLength="'+word.widthX+'" lengthAdjust="spacingAndGlyphs">'+escapeText(word.label)+'</text>';
  }).join("");
}
function routeElement(element){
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
  const b=S.borderWidthX,r=S.cornerRadiusX;
  const face=SIGN_COLORS[getSignColor(layout.signColor)].face;
  root.innerHTML='<div class="preview-2d"><svg viewBox="0 0 '+layout.widthX+' '+layout.heightX+'" class="sign-svg" role="img" aria-label="Generated directional sign front preview">'+
    '<rect x="0" y="0" width="'+layout.widthX+'" height="'+layout.heightX+'" rx="'+r+'" fill="'+face+'"/>'+
    '<rect x="'+b/2+'" y="'+b/2+'" width="'+(layout.widthX-b)+'" height="'+(layout.heightX-b)+'" rx="'+Math.max(0,r-b/2)+'" fill="none" stroke="white" stroke-width="'+b+'"/>'+elements+'</svg></div>';
}
