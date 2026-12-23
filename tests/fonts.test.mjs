import test from "node:test";
import assert from "node:assert/strict";
import { sarbWord,sarbCADPlacement } from "../js/lib/sarbText.js";
import { SARB_CODES,SARB_METRICS,SARB_SHX_ABOVE } from "../js/data/sarbEncoding.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { defaultSettings } from "../js/data/sampleSign.js";
import { exportDXF } from "../js/lib/exportDXF.js";

test("reference DXF destination strings match exactly, using logical input direction",()=>{
  assert.equal(sarbWord("قطنا").encoded,"r'kh");
  assert.equal(sarbWord("القنيطرة").encoded,"Hgrkd'vM");
  assert.equal(sarbWord("قطنا").advance,-348);
  assert.deepEqual(sarbWord("لا").codes,[66]);
  assert.deepEqual(sarbWord("بلا").codes,[102,98]);
  assert.deepEqual(sarbWord("123").codes,[49,50,51]);
  assert.equal(sarbWord("أ1"),null);
  assert.equal(sarbWord("پ"),null);
});
test("SARB CAD text bounds fit allocated word span and vertical tile on both sides",()=>{
  for(const side of ["left","right"]){
    const layout=generateSignLayout([{id:"a",arabic:"قطنا القنيطرة",english:"QATANA",textSide:side,arrowCode:"501",showArrow:"yes"}],defaultSettings);
    const e=layout.elements.find(e=>e.language==="arabic");let right=e.xX+e.widthX;
    for(const word of e.words){
      const left=right-word.widthX,m=sarbWord(word.label),p=sarbCADPlacement(word,e,left);
      const sy=p.heightX/SARB_SHX_ABOVE,sx=sy*p.widthFactor;
      assert.ok(Math.abs(p.insertX+m.minX*sx-left)<1e-8);
      assert.ok(Math.abs(p.insertX+m.maxX*sx-right)<1e-8);
      assert.ok(e.baselineX-m.maxY*sy>=-1e-8);
      assert.ok(e.baselineX-m.minY*sy<=e.heightX+1e-8);
      right=left-1;
    }
    const dxf=exportDXF(layout);
    assert.ok(dxf.includes("\n1\nr'kh\n"));
    assert.ok(dxf.includes("\n1\nHgrkd'vM\n"));
  }
});
test("known contextual codes have metrics; unsupported words get an explicitly named fallback",()=>{
  for(const codes of Object.values(SARB_CODES))for(const c of codes)if(c!==null)assert.ok(SARB_METRICS[c]);
  const l=generateSignLayout([{id:"a",arabic:"پ",english:"A",textSide:"left",showArrow:"no"}],defaultSettings);
  const dxf=exportDXF(l);
  assert.match(dxf,/\n1\nپ\n[\s\S]*?\n7\nSIGN_ARABIC_UNICODE\n/);
});

test("invalid font files are rejected; original fonts can be tested locally without redistribution",async()=>{
  const {readSansTTF,readSarbSHX}=await import("../js/lib/localFontGlyphs.js");
  assert.throws(()=>readSansTTF(new ArrayBuffer(32)));
  assert.throws(()=>readSarbSHX(new ArrayBuffer(32)));
  if(!process.env.SIGN_FONTS_DIR)return;
  const {readFile}=await import("node:fs/promises");
  const buf=async name=>{const b=await readFile(process.env.SIGN_FONTS_DIR+"/"+name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
  const sarb=readSarbSHX(await buf("sarb.shx")),english=readSansTTF(await buf("SANSSB__.TTF"));
  for(const [id,m] of Object.entries(SARB_METRICS)){
    const g=sarb.glyph(Number(id));
    assert.equal(g.advance,m[0]);
    const points=[...g.path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(v=>[+v[1],+v[2]]);
    assert.deepEqual([Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),
      Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],m.slice(1));
  }
  for(const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-()")assert.ok(english.glyph(c)?.path);
  // The original local TTF uses a shared cap reference and has shorter
  // lowercase bodies, ascenders, and descenders. All fit the supplied tile.
  const scale=1.4/english.capHeight;
  for(const c of "abcdefghijklmnopqrstuvwxyz"){
    const glyph=english.glyph(c);
    assert.ok(glyph.maxY*scale<=1.5+1e-8,c);
    assert.ok(glyph.minY*scale>=-0.5-1e-8,c);
  }
  assert.ok(english.glyph("a").maxY<english.glyph("H").maxY);
  assert.ok(english.glyph("g").minY<0);
  const {setLocalSignFont,localLegendWord}=await import("../js/lib/signFonts.js");
  setLocalSignFont("english",await buf("SANSSB__.TTF"));
  setLocalSignFont("arabic",await buf("sarb.shx"));
  const l=generateSignLayout([{id:"a",arabic:"قطنا سيتي ي ى",english:"Qatana City",textSide:"right",showArrow:"no"}],defaultSettings);
  for(const e of l.elements.filter(e=>e.type==="text")){
    const w=e.words[0],markup=localLegendWord(e,w,e.xX,e.yX+e.baselineX);
    assert.match(markup,/<path/);
    assert.match(markup,e.language==="arabic"?/SARB/:/SansSerif Bold/);
    if(e.language==="english"){
      assert.equal(e.label,"Qatana City");
      assert.match(localLegendWord(e,e.words[1],e.xX,e.yX+e.baselineX),/SansSerif Bold/);
    }
    if(e.language==="arabic"){
      const count=word=>(localLegendWord(e,word,e.xX,e.yX+e.baselineX).match(/data-yeh-dot/g)||[]).length;
      assert.deepEqual(e.words.map(count),[0,2,2,0]);
    }
  }
});

test("SARB final and isolated Yeh get exactly two dots; Alef Maqsura and joined forms stay unchanged",()=>{
  for(const [word,count] of [["سيتي",2],["ي",2],["دبي",2],["يحيى",0],["يحيي",2],["سيتي ي",4],["سيتيى",0],["ى",0],["علي",2],["يي",2]]){
    // Per-word shaping, as used by the layout.
    const words=word.split(" ").map(sarbWord);
    assert.equal(words.reduce((n,w)=>n+w.marks.length,0),count,word);
  }
  const m=sarbWord("سيتي");
  assert.deepEqual(m.codes,[115,100,106,229]);
  assert.equal(m.encoded,"sdjå");assert.equal(m.maxX,0);
  assert.equal(m.minY,-116);
  // Isolated Yeh is different from the connected final form.
  assert.deepEqual(sarbWord("ي").codes,[68]);
  assert.deepEqual(sarbWord("بي").codes,[102,229]);
  assert.deepEqual(sarbWord("يوم").codes,[100,44,76]);
  assert.deepEqual(sarbWord("فى").codes,[116,229]);
  assert.equal(sarbWord("فى").marks.length,0);
  for(const poly of m.marks){
    assert.equal(poly.length,4);
    for(const [x,y] of poly){
      assert.ok(x>=m.minX&&x<=m.maxX&&y>=m.minY&&y<=m.maxY);
    }
  }
});

test("DXF preserves SARB TEXT and adds precisely two closed filled dots to a final Yeh",()=>{
  for(const side of ["left","right"]){
    const l=generateSignLayout([{id:"a",arabic:"سيتي",english:"CITY",textSide:side,arrowCode:"501",showArrow:"yes"}],defaultSettings);
    const e=l.elements.find(e=>e.language==="arabic");
    const m=sarbCADPlacement(e.words[0],e,e.xX);
    assert.equal(m.marks.length,2);
    const x=l.xHeightMM,baseline=(l.heightX-e.yX-e.baselineX)*x;
    for(const polygon of m.marks)for(const [px,py] of polygon){
      assert.ok(px>=e.xX-1e-8&&px<=e.xX+e.widthX+1e-8);
      assert.ok(baseline+py*x>=(l.heightX-e.yX-e.heightX)*x-1e-8);
    }
    const dxf=exportDXF(l);
    assert.ok(dxf.includes("\n1\nsdjå\n"));
    const lines=dxf.trimEnd().split("\n"),entities=[];
    for(let i=0;i<lines.length;i+=2){
      const code=+lines[i],value=lines[i+1];
      if(code===0)entities.push({type:value,layer:""});
      else if(code===8&&entities.length)entities.at(-1).layer=value;
    }
    const arabic=entities.filter(entity=>entity.layer==="SIGN_TEXT_AR");
    assert.equal(arabic.filter(entity=>entity.type==="TEXT").length,1);
    assert.equal(arabic.filter(entity=>entity.type==="HATCH").length,2);
    assert.equal(arabic.filter(entity=>entity.type==="LWPOLYLINE").length,2);
  }
});
