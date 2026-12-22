import { readSansTTF, readSarbSHX } from "./localFontGlyphs.js";
import { sarbWord, sarbScaleY } from "./sarbText.js";

const fonts={english:null,arabic:null};
const fontBytes={english:null,arabic:null};
const files={english:"sanssb__.ttf",arabic:"sarb.shx"};
const key="directional-sign-local-font-v1-";
const parser={english:readSansTTF,arabic:readSarbSHX};
let statusNode=null,notice="";
function decode(s){const binary=atob(s);return Uint8Array.from(binary,c=>c.charCodeAt(0)).buffer;}
function encode(b){const bytes=new Uint8Array(b);let binary="";for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary);}
export function setLocalSignFont(language,buffer){
  if(!Object.hasOwn(parser,language))throw Error("Unknown font.");
  fonts[language]=parser[language](buffer);
  fontBytes[language]=buffer.slice(0);
}
export function getLocalFontFiles(){
  return Object.keys(files).filter(lang=>fontBytes[lang]).map(lang=>({name:files[lang],bytes:new Uint8Array(fontBytes[lang].slice(0))}));
}
function englishWord(label){
  const font=fonts.english;if(!font)return null;
  let pos=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,path="";
  for(const c of label){
    const g=font.glyph(c);if(!g)return null;
    if(g.path){
      minX=Math.min(minX,pos+g.minX);maxX=Math.max(maxX,pos+g.maxX);
      minY=Math.min(minY,g.minY);maxY=Math.max(maxY,g.maxY);
      path+='<path transform="translate('+pos+' 0)" d="'+g.path+'"/>';
    }
    pos+=g.advance;
  }
  if(!path||!(maxX>minX))return null;
  return {minX,maxX,minY,maxY,path};
}
function englishScaleY(element){
  const font=fonts.english;
  let above=0,below=0;
  for(const w of element.words||[{label:element.label}]){
    const m=englishWord(w.label);
    if(m){above=Math.max(above,m.maxY);below=Math.max(below,-m.minY);}
  }
  return Math.min((element.fontSizeX||1.4)/font.capHeight,
    element.baselineX/Math.max(above,1e-9),(element.heightX-element.baselineX)/Math.max(below,1e-9));
}

export function localLegendWord(element,word,left,baseline){
  if(element.language==="arabic"){
    if(!fonts.arabic)return null;
    const m=sarbWord(word.label);
    if(!m||!(m.maxX>m.minX))return null;
    const sx=word.widthX/(m.maxX-m.minX),sy=sarbScaleY(element);
    let cursor=0,path="";
    for(const c of m.codes){
      const glyph=fonts.arabic.glyph(c);
      path+='<path transform="translate('+cursor+' 0)" d="'+glyph.path+'"/>';cursor+=glyph.advance;
    }
    for(const polygon of m.marks){
      path+='<polygon points="'+polygon.map(p=>p.join(",")).join(" ")+'" fill="white" stroke="none" data-yeh-dot="true"/>';
    }
    // SARB is a stroke font with dense internal strokes, not filled TTF contours.
    return '<g transform="translate('+(left-m.minX*sx)+' '+baseline+') scale('+sx+' '+(-sy)+')" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-label="SARB">'+path+'</g>';
  }
  if(!fonts.english)return null;
  const m=englishWord(word.label);if(!m)return null;
  const sx=word.widthX/(m.maxX-m.minX),sy=englishScaleY(element);
  return '<g transform="translate('+(left-m.minX*sx)+' '+baseline+') scale('+sx+' '+(-sy)+')" fill="white" fill-rule="nonzero" aria-label="SansSerif Bold">'+m.path+'</g>';
}

export function updateFontStatus(layout){
  if(!statusNode)return;
  const text=Object.keys(fonts).map(lang=>(lang==="english"?"English":"Arabic")+": "+(fonts[lang]?"exact local font":"preview fallback")+" ("+files[lang]+")");
  const unsupported=new Set();
  for(const e of layout?.elements||[]){
    if(e.language!=="arabic"||e.type!=="text")continue;
    for(const w of e.words||[{label:e.label}])if(!sarbWord(w.label))unsupported.add(w.label);
  }
  statusNode.textContent=text.join(" · ")+(unsupported.size?" · Unicode fallback in DXF for unsupported SARB word(s): "+[...unsupported].join(", "):"")+(notice?" · "+notice:"");
}

export function initLocalFonts(doc,onChange){
  const input=doc.getElementById("local-font-files"),clear=doc.getElementById("clear-local-fonts"),load=doc.getElementById("load-local-fonts");
  statusNode=doc.getElementById("local-font-status");
  if(!input||!clear||!load||!statusNode)return;
  load.addEventListener("click",()=>input.click());
  for(const lang of Object.keys(fonts)){
    try{
      const saved=localStorage.getItem(key+lang);
      if(saved)setLocalSignFont(lang,decode(saved));
    }catch{}
  }
  input.addEventListener("change",async()=>{
    notice="";
    for(const file of Array.from(input.files||[])){
      const lang=Object.keys(files).find(l=>files[l]===file.name.toLowerCase());
      if(!lang){notice="Choose SANSSB__.TTF and/or sarb.shx.";continue;}
      try{
        const buffer=await file.arrayBuffer();setLocalSignFont(lang,buffer);
        try{localStorage.setItem(key+lang,encode(buffer));}catch{notice="Font loaded for this session only.";}
      }catch(error){notice=String(error.message||error);}
    }
    input.value="";onChange();
  });
  clear.addEventListener("click",()=>{
    for(const lang of Object.keys(fonts)){
      fonts[lang]=null;fontBytes[lang]=null;try{localStorage.removeItem(key+lang);}catch{}
    }
    notice="Local font files removed.";onChange();
  });
}
