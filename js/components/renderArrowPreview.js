import { getArrowByCode } from "../data/kuwaitArrows.js";
import { getArrowGeometry } from "../lib/arrowGeometry.js";

export function arrowPreviewSVG(code,options={}){
  const arrow=getArrowByCode(code),g=getArrowGeometry(arrow.code);
  const label=options.label===false?"":'<text x="50" y="97" text-anchor="middle" font-size="10" font-weight="800">'+arrow.code+'</text>';
  return '<svg viewBox="0 0 100 100" role="img" aria-label="Arrow '+arrow.code+' '+arrow.name+'">'+
    '<svg x="7" y="4" width="86" height="80" viewBox="'+g.viewBox+'" preserveAspectRatio="xMidYMid meet"><path d="'+g.path+'" fill="#0a2d1c"/></svg>'+label+'</svg>';
}
