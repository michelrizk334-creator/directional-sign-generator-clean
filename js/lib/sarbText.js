import { SARB_CODES, SARB_METRICS, SARB_CAP_HEIGHT, SARB_SHX_ABOVE } from "../data/sarbEncoding.js";

const rightOnly=new Set([... "اأإآدذرزوؤىة","لا","لأ","لإ","لآ"]);
const dual=new Set([... "بتثجحخسشصضطظعغفقكلمنهيئـ"]);
const joinsPrevious=c=>rightOnly.has(c)||dual.has(c);
const joinsNext=c=>dual.has(c);

// SARB glyphs have negative X advances for Arabic; do not reverse the
// logical input. The legacy bytes above 127 are interpreted under ANSI 1252.
const ansi1252=new TextDecoder("windows-1252");
const byteCharacter=code=>ansi1252.decode(Uint8Array.of(code));

export function sarbWord(word){
  const clean=String(word).normalize("NFKC");
  const tokens=clean.match(/ل[اأإآ]|./gu)||[];
  const codes=[];
  for(let i=0;i<tokens.length;i++){
    const c=tokens[i],prev=i>0&&joinsNext(tokens[i-1])&&joinsPrevious(c);
    const next=i+1<tokens.length&&joinsNext(c)&&joinsPrevious(tokens[i+1]);
    const code=SARB_CODES[c]?.[prev?(next?3:1):(next?2:0)];
    if(code==null)return null;
    codes.push(code);
  }
  if(!codes.length)return null;
  // Digit glyphs advance left-to-right. Do not combine opposing advances in
  // one CAD TEXT entity: use the explicitly identified Unicode fallback.
  if(codes.some(c=>SARB_METRICS[c][0]>0)&&codes.some(c=>SARB_METRICS[c][0]<0))return null;
  let cursor=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const c of codes){
    const [advance,l,b,r,t]=SARB_METRICS[c];
    minX=Math.min(minX,cursor+l);maxX=Math.max(maxX,cursor+r);
    minY=Math.min(minY,b);maxY=Math.max(maxY,t);cursor+=advance;
  }
  return {codes,encoded:codes.map(byteCharacter).join(""),minX,minY,maxX,maxY,advance:cursor};
}

export function sarbScaleY(element){
  const words=element.words||[{label:element.label}];
  let above=0,below=0;
  for(const w of words){
    const m=sarbWord(w.label);
    if(m){above=Math.max(above,m.maxY);below=Math.max(below,-m.minY);}
  }
  return Math.min((element.fontSizeX||1.4)/SARB_CAP_HEIGHT,
    element.baselineX/Math.max(above,1e-9),
    (element.heightX-element.baselineX)/Math.max(below,1e-9));
}

export function sarbCADPlacement(word,element,leftX){
  const m=sarbWord(word.label);
  if(!m||!(word.widthX>0)||!(m.maxX>m.minX))return null;
  const sx=word.widthX/(m.maxX-m.minX),sy=sarbScaleY(element);
  return {text:m.encoded,insertX:leftX-m.minX*sx,heightX:sy*SARB_SHX_ABOVE,widthFactor:sx/sy};
}
