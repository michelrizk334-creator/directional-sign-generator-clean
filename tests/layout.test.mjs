import test from "node:test";
import assert from "node:assert/strict";
import { getArrowGeometry } from "../js/lib/arrowGeometry.js";
import { kuwaitArrows } from "../js/data/kuwaitArrows.js";
import { measureEnglishTextX,measureArabicTextX } from "../js/lib/textMeasure.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { defaultSettings } from "../js/data/sampleSign.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+" != "+b);
test("drawing dimensions, rotations and mirrors",()=>{
  for(const [id,w,h] of [["501",2.5,3],["502",3,2.5],["503",3,2.5],["506",3,3.5],["507",3,3.5],["508",4,4],["511",800,550]]){
    const g=getArrowGeometry(id);near(g.width,w);near(g.height,h);
  }
  for(const a of kuwaitArrows){
    const g=getArrowGeometry(a.code);
    assert.ok(g.width>0&&g.height>0&&!g.path.includes("NaN"));
  }
  near(getArrowGeometry("510-L").width,getArrowGeometry("510-R").width);
});
test("stored character widths and contextual joining",()=>{
  near(measureEnglishTextX("STADIUM"),9.47);
  near(measureEnglishTextX("stadium A"),11.83);
  near(measureArabicTextX("ببب"),0.84+0.7+1.96);
  near(measureArabicTextX("اب"),0.42+2.1);
  near(measureArabicTextX("لا"),1.12);
});
test("all arrows and four x values: inside sign, no overlap, fixed 511 size",()=>{
  for(const x of [15,150,200,450])for(const arrow of kuwaitArrows){
    const rows=[{id:"a",arrowCode:arrow.code,arabic:"مدينة الكويت",english:"KUWAIT CITY",routeNumber:"1234"},
      {id:"b",arrowCode:"501",arabic:"",english:"",routeNumber:""}];
    const l=generateSignLayout(rows,{...defaultSettings,xHeightMM:x});
    for(const e of l.elements){
      assert.ok(e.xX>=0.75-1e-8&&e.yX>=0.75-1e-8&&e.xX+e.widthX<=l.widthX-0.75+1e-8&&e.yX+e.heightX<=l.heightX-0.75+1e-8);
    }
    for(let i=0;i<l.elements.length;i++)for(let j=i+1;j<l.elements.length;j++){
      const a=l.elements[i],b=l.elements[j];
      assert.ok(a.xX+a.widthX<=b.xX+1e-8||b.xX+b.widthX<=a.xX+1e-8||a.yX+a.heightX<=b.yX+1e-8||b.yX+b.heightX<=a.yX+1e-8);
    }
    if(arrow.code==="511"){near(l.elements[0].widthX*x,800);near(l.elements[0].heightX*x,550);}
    if(arrow.provisional) assert.ok(l.warnings.length);
  }
});
test("rendering includes filled arrow, escaped text, and no empty legends",()=>{
  const l=generateSignLayout([{id:"1",arrowCode:"501",arabic:"",english:"A&B",routeNumber:""}],defaultSettings);
  const root={};renderSign2D(root,l);
  assert.match(root.innerHTML,/<path d="[^"]+" fill="white"/);
  assert.match(root.innerHTML,/A&amp;B/);
  assert.equal(l.elements.length,2);
});
