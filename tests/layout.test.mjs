import test from "node:test";
import assert from "node:assert/strict";
import { getArrowGeometry } from "../js/lib/arrowGeometry.js";
import { kuwaitArrows } from "../js/data/kuwaitArrows.js";
import { measureEnglishTextX,measureArabicTextX } from "../js/lib/textMeasure.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { defaultSettings } from "../js/data/sampleSign.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { renderSign3D } from "../js/components/renderSign3D.js";
import { renderInputs } from "../js/components/renderInputs.js";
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

test("green and blue change only the face colour, not geometry",()=>{
  const rows=[{id:"a",arrowCode:"501",arabic:"",english:"STADIUM",routeNumber:""}];
  const green=generateSignLayout(rows,{...defaultSettings,signColor:"green"});
  const blue=generateSignLayout(rows,{...defaultSettings,signColor:"blue"});
  assert.equal(green.backgroundHex,"#006b3a");
  assert.equal(blue.backgroundHex,"#0055a4");
  assert.deepEqual(green.elements,blue.elements);
  assert.equal(green.widthX,blue.widthX);
  assert.equal(green.heightX,blue.heightX);
  const root={};
  renderSign2D(root,green);
  assert.match(root.innerHTML,/fill="#006b3a"/);
  renderSign2D(root,blue);
  assert.match(root.innerHTML,/fill="#0055a4"/);
  assert.match(root.innerHTML,/fill="white"/);
});

test("sign colour selector updates settings and 3D side matches the face",()=>{
  const inputs={};
  const controlRoot={querySelector(sel){return inputs[sel]??=( {addEventListener(type,fn){this[type]=fn;}} );},querySelectorAll(){return [];}};
  let selected;
  const handlers={updateSettings:patch=>{selected=patch.signColor;},addDestination(){}};
  renderInputs(controlRoot,{settings:{...defaultSettings,signColor:"blue"},destinations:[]},handlers);
  assert.match(controlRoot.innerHTML,/<option value="blue" selected>Blue<\/option>/);
  inputs["#sign-color"].change({target:{value:"green"}});
  assert.equal(selected,"green");
  const prev=globalThis.document;
  globalThis.document={createElement(tag){return tag==="canvas"?{getContext(){return null;}}:{};}};
  try{
    const root={};
    const layout=generateSignLayout([{id:"a",arrowCode:"501",arabic:"",english:"A",routeNumber:""}],{...defaultSettings,signColor:"blue"});
    renderSign3D(root,layout,{depthMM:20});
    assert.match(root.innerHTML,/--sign-side-color: #003975/);
    assert.match(root.innerHTML,/fill="#0055a4"/);
  }finally{
    if(prev===undefined) delete globalThis.document; else globalThis.document=prev;
  }
});

test("user-controlled arrow-to-city clearance is in x and resizes the sign",()=>{
  const rows=[{id:"a",arrowCode:"501",arabic:"مدينة الكويت",english:"KUWAIT CITY",routeNumber:""},
    {id:"b",arrowCode:"506",arabic:"",english:"SALMIYA",routeNumber:""}];
  const original=generateSignLayout(rows,defaultSettings);
  for(const factor of [0,0.75,1,1.2,1.3,2.375]){
    const l=generateSignLayout(rows,{...defaultSettings,arrowCitySpacingX:factor});
    near(l.arrowCitySpacingX,factor);
    near(l.widthX,original.widthX+factor-1);
    near(l.heightX,original.heightX);
    for(const id of ["a","b"]){
      const a=l.elements.find(e=>e.id===id+"-arrow");
      const legends=l.elements.filter(e=>e.type==="text"&&e.id.startsWith(id+"-"));
      const clearance=Math.min(...legends.map(t=>t.xX))-(a.xX+a.widthX);
      assert.ok(clearance>=factor-1e-8);
      if(id==="a") near(clearance,factor);
      else assert.ok(clearance>factor);
    }
  }
});
test("spacing accepts a decimal field value and leaves route-only rows unchanged",()=>{
  const inputs={};
  const root={querySelector(sel){return inputs[sel]??={addEventListener(type,fn){this[type]=fn;}};},querySelectorAll(){return [];}};
  let patch;
  renderInputs(root,{settings:defaultSettings,destinations:[]},{updateSettings(p){patch=p;},addDestination(){}});
  assert.match(root.innerHTML,/Spacing between Arrows and City Name \(x\)/);
  assert.match(root.innerHTML,/id="arrow-city-spacing" type="number" min="0" step="any" value="1"/);
  inputs["#arrow-city-spacing"].change({target:{value:"1.35"}});
  assert.deepEqual(patch,{arrowCitySpacingX:1.35});
  const invalid={value:"-1"};
  inputs["#arrow-city-spacing"].change({target:invalid});
  assert.equal(Number(invalid.value),1);
  const rows=[{id:"route",arrowCode:"501",arabic:"",english:"",routeNumber:"40"}];
  const a=generateSignLayout(rows,defaultSettings);
  const b=generateSignLayout(rows,{...defaultSettings,arrowCitySpacingX:2.5});
  near(a.widthX,b.widthX);
  assert.deepEqual(a.elements,b.elements);
});

test("text side is selectable per destination; opposite arrow keeps its shape and clearance",()=>{
  const rows=[{id:"a",arrowCode:"506",arabic:"مدينة الكويت",english:"KUWAIT CITY",routeNumber:"40",textSide:"right"},
    {id:"b",arrowCode:"510-L",arabic:"",english:"SALMIYA",routeNumber:"",textSide:"right"}];
  const settings={...defaultSettings,arrowCitySpacingX:1.35};
  const original=generateSignLayout(rows,settings);
  const mixed=generateSignLayout([{...rows[0],textSide:"left"},rows[1]],settings);
  near(mixed.heightX,original.heightX);
  for(const e of original.elements){
    const positioned=mixed.elements.find(x=>x.id===e.id);
    assert.deepEqual({...positioned,xX:e.xX},e);
  }
  const arrow=mixed.elements.find(e=>e.id==="a-arrow");
  const texts=mixed.elements.filter(e=>e.type==="text"&&e.id.startsWith("a-"));
  near(arrow.xX-Math.max(...texts.map(e=>e.xX+e.widthX)),1.35);
  const route=mixed.elements.find(e=>e.id==="a-route");
  near(route.xX-(arrow.xX+arrow.widthX),1);
  for(const e of mixed.elements) assert.ok(e.xX>=0.75-1e-8&&e.xX+e.widthX<=mixed.widthX-0.75+1e-8);
});
test("text-position dropdown defaults to Right and can select Left",()=>{
  const inputRoot={querySelector(){return {addEventListener(){}};},querySelectorAll(){return [];}};
  const rows=[{id:"a",arrowCode:"501",arabic:"",english:"A",routeNumber:"",textSide:"left"},{id:"b",arrowCode:"501",arabic:"",english:"B",routeNumber:""}];
  renderInputs(inputRoot,{settings:defaultSettings,destinations:rows},{});
  assert.match(inputRoot.innerHTML,/<select data-field="textSide" data-index="0">\s*<option value="left" selected>Left/);
  assert.match(inputRoot.innerHTML,/<select data-field="textSide" data-index="1">\s*<option value="left" >Left<\/option>\s*<option value="right" selected>Right/);
});

test("all bilingual text blocks align to their chosen sign border",()=>{
  const rows=[
    {id:"a",arrowCode:"505",arabic:"كفر سوسة",english:"KAFAR SUSEH",routeNumber:"",textSide:"left"},
    {id:"b",arrowCode:"510-R",arabic:"ماروتا سيتي",english:"MAROTA CITY",routeNumber:"",textSide:"left"},
    {id:"c",arrowCode:"501",arabic:"مدينة الكويت",english:"KUWAIT CITY",routeNumber:"40",textSide:"right"},
    {id:"d",arrowCode:"506",arabic:"السالمية",english:"SALMIYA",routeNumber:"",textSide:"right"}];
  const factor=1.3;
  const l=generateSignLayout(rows,{...defaultSettings,arrowCitySpacingX:factor});
  for(const row of rows){
    const texts=l.elements.filter(e=>e.type==="text"&&e.id.startsWith(row.id+"-"));
    const arrow=l.elements.find(e=>e.id===row.id+"-arrow");
    for(const e of texts){
      if(row.textSide==="left") near(e.xX,0.75);
      else near(l.widthX-e.xX-e.widthX,0.75);
    }
    const clearance=row.textSide==="left"?arrow.xX-Math.max(...texts.map(e=>e.xX+e.widthX)):Math.min(...texts.map(e=>e.xX))-(arrow.xX+arrow.widthX);
    assert.ok(clearance>=factor-1e-8);
    assert.equal(arrow.arrowCode,row.arrowCode);
  }
  // Overall width is based on the widest complete row, not the widest arrow
  // plus the widest legend from different rows.
  let widest=0;
  for(const row of rows){
    const es=l.elements.filter(e=>e.id.startsWith(row.id+"-"));
    const occupied=Math.max(...es.map(e=>e.xX+e.widthX))-Math.min(...es.map(e=>e.xX));
    widest=Math.max(widest,occupied);
  }
  near(l.widthX,widest+1.5);
});

test("English and Arabic visible ink shares exactly the same left or right edge",()=>{
  // Deliberately asymmetric side bearings for each word: glyph advance/center
  // alone cannot align these two languages.
  const ink={"KAFAR":[127,101],"SUSEH":[118,136],"كفر":[68,87],"سوسة":[103,75],"MAROTA":[157,129],"CITY":[85,104],"ماروتا":[119,88],"سيتي":[69,102]};
  const prev=globalThis.document;
  globalThis.document={createElement(){return {getContext(){return {
    measureText(value){const [left,right]=ink[value]??[40,37];
      return {actualBoundingBoxLeft:left,actualBoundingBoxRight:right,width:left+right+9,actualBoundingBoxAscent:72,actualBoundingBoxDescent:0};
    }
  };}};}};
  try{
    for(const side of ["left","right"]){
      const rows=[{id:"a",arrowCode:"505",arabic:"كفر سوسة",english:"KAFAR SUSEH",routeNumber:"",textSide:side},
        {id:"b",arrowCode:"510-R",arabic:"ماروتا سيتي",english:"MAROTA CITY",routeNumber:"",textSide:side}];
      const l=generateSignLayout(rows,defaultSettings);
      const root={};renderSign2D(root,l);
      const groups=[...root.innerHTML.matchAll(/<g transform="translate\(([^ ]+) ([^ ]+)\) scale\(([^ ]+) ([^ ]+)\)"><text x="([^"]+)" y="0" font-size="100"[^>]*>([^<]+)<\/text><\/g>/g)];
      assert.equal(groups.length,8);
      const bounds=new Map(groups.map(match=>{
        const [,center,,scaleX,,offset,word]=match;
        const [left,right]=ink[word];
        return [word,[Number(center)+Number(scaleX)*(Number(offset)-left),Number(center)+Number(scaleX)*(Number(offset)+right)]];
      }));
      for(const e of l.elements.filter(e=>e.type==="text")){
        const eBounds=e.words.map(w=>bounds.get(w.label));
        const left=Math.min(...eBounds.map(b=>b[0])),right=Math.max(...eBounds.map(b=>b[1]));
        near(left,e.xX);near(right,e.xX+e.widthX);
        near(side==="left"?left:l.widthX-right,0.75);
      }
    }
  }finally{
    if(prev===undefined)delete globalThis.document;else globalThis.document=prev;
  }
});

test("critical arrow fixes the common vertical alignment; all other gaps are at least the requested minimum",()=>{
  const rows=[
    {id:"la",arrowCode:"501",arabic:"مدينة الكويت",english:"KUWAIT INTERNATIONAL AIRPORT",routeNumber:"",textSide:"left"},
    {id:"lb",arrowCode:"511",arabic:"",english:"CITY",routeNumber:"",textSide:"left"},
    {id:"lc",arrowCode:"506",arabic:"",english:"PARK",routeNumber:"40",textSide:"left"},
    {id:"ra",arrowCode:"507",arabic:"ماروتا سيتي",english:"MAROTA CITY",routeNumber:"",textSide:"right"},
    {id:"rb",arrowCode:"510-R",arabic:"",english:"CITY",routeNumber:"",textSide:"right"},
    {id:"rc",arrowCode:"501",arabic:"",english:"",routeNumber:"",textSide:"right"}
  ];
  for(const gap of [0,1,1.35,2.5]){
    const l=generateSignLayout(rows,{...defaultSettings,xHeightMM:150,arrowCitySpacingX:gap});
    for(const side of ["left","right"]){
      const group=rows.filter(r=>r.textSide===side);
      const coordinates=group.map(row=>{
        const a=l.elements.find(e=>e.id===row.id+"-arrow");
        return side==="left"?a.xX:a.xX+a.widthX;
      });
      for(const c of coordinates) near(c,coordinates[0]);
      const clearances=group.filter(row=>row.english||row.arabic).map(row=>{
        const a=l.elements.find(e=>e.id===row.id+"-arrow");
        const texts=l.elements.filter(e=>e.id.startsWith(row.id+"-")&&e.type==="text");
        return side==="left"?a.xX-Math.max(...texts.map(e=>e.xX+e.widthX)):Math.min(...texts.map(e=>e.xX))-(a.xX+a.widthX);
      });
      near(Math.min(...clearances),gap);
      assert.ok(Math.max(...clearances)>gap);
      for(const row of group){
        const a=l.elements.find(e=>e.id===row.id+"-arrow");
        assert.equal(a.arrowCode,row.arrowCode);
      }
    }
    for(const e of l.elements) assert.ok(e.xX>=0.75-1e-8&&e.xX+e.widthX<=l.widthX-0.75+1e-8);
    const b=l.elements.find(e=>e.id==="lb-arrow");
    near(b.widthX*150,800);
    const route=l.elements.find(e=>e.id==="lc-route");
    const arrow=l.elements.find(e=>e.id==="lc-arrow");
    near(route.xX-(arrow.xX+arrow.widthX),1);
  }
});
