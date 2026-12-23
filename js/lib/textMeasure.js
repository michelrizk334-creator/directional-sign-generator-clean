import { ENGLISH_CHARACTER_WIDTHS_X as EN } from "../data/englishCharacters.js";
import { ARABIC_CHARACTER_WIDTHS_X as AR } from "../data/arabicCharacters.js";
import { SIGN_SPACING_RULES_X as S } from "../data/letteringRules.js";

const rightOnly=new Set([..."اأإآدذرزوؤىة","لا","لأ","لإ","لآ"]);
const dual=new Set([..."بتثجحخسشصضطظعغفقكلمنهيئـ"]);
const joinsPrevious=c=>rightOnly.has(c)||dual.has(c);
const joinsNext=c=>dual.has(c);
function measureWord(word,language,missing){
  if(language==="english") return [...word].reduce((sum,c)=>{
    if(typeof EN[c]==="number") return sum+EN[c];
    missing.add(c);return sum+1.4;
  },0);
  // Arabic shaping follows actual joinability, not just letter index.
  // Preserve lam-alef combinations from the supplied table.
  const clean=word.replace(/\p{M}/gu,"");
  const tokens=clean.match(/ل[اأإآ]|./gu)||[];
  return tokens.reduce((sum,c,i)=>{
    const prev=i>0&&joinsNext(tokens[i-1])&&joinsPrevious(c);
    const next=i+1<tokens.length&&joinsNext(c)&&joinsPrevious(tokens[i+1]);
    const form=prev?(next?"medial":"final"):(next?"initial":"isolated");
    const width=AR[c]?.[form];
    if(typeof width==="number") return sum+width;
    if(typeof EN[c]==="number") return sum+EN[c];
    missing.add(c);return sum+1.4;
  },0);
}
export function measureLegend(text,language){
  const raw=String(text??"").trim().normalize("NFKC");
  const label=raw; // Preserve the user-entered case; character widths are case-sensitive.
  const missing=new Set(), words=label.split(/\s+/u).filter(Boolean).map(label=>({label,widthX:measureWord(label,language,missing)}));
  return {label,words,widthX:words.reduce((s,w)=>s+w.widthX,0)+Math.max(0,words.length-1)*S.sameLanguageWords,missing:[...missing]};
}
export function measureEnglishTextX(text){return measureLegend(text,"english").widthX;}
export function measureArabicTextX(text){return measureLegend(text,"arabic").widthX;}
