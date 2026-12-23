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
  near(measureEnglishTextX("stadium A"),9.77);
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
  assert.equal(blue.backgroundHex,"#0029a6");
  assert.deepEqual(green.elements,blue.elements);
  assert.equal(green.widthX,blue.widthX);
  assert.equal(green.heightX,blue.heightX);
  const root={};
  renderSign2D(root,green);
  assert.match(root.innerHTML,/fill="#006b3a"/);
  renderSign2D(root,blue);
  assert.match(root.innerHTML,/fill="#0029a6"/);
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
    assert.match(root.innerHTML,/--sign-side-color: #001c73/);
    assert.match(root.innerHTML,/fill="#0029a6"/);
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

test("a single shared arrow centers on all bilingual text tiles, whichever city owns it",()=>{
  const input=[
    {id:"a",arrowCode:"505",arabic:"كفر سوسة",english:"KAFAR SUSEH",routeNumber:""},
    {id:"b",arrowCode:"505",arabic:"ماروتا سيتي",english:"MAROTA CITY LONG DESTINATION",routeNumber:""},
    {id:"c",arrowCode:"505",arabic:"مدينة الكويت",english:"KUWAIT CITY",routeNumber:""}
  ];
  for(const side of ["left","right"])for(const owner of [0,1,2]){
    const rows=input.map((r,i)=>({...r,textSide:side,showArrow:i===owner?"yes":"no",arrowCode:i===owner?"505":"509"}));
    const l=generateSignLayout(rows,{...defaultSettings,arrowCitySpacingX:1.3});
    const arrows=l.elements.filter(e=>e.type==="arrow");
    const texts=l.elements.filter(e=>e.type==="text");
    assert.equal(arrows.length,1);
    assert.equal(arrows[0].id,rows[owner].id+"-arrow");
    assert.equal(arrows[0].arrowCode,"505");
    assert.equal(texts.length,6);
    const top=Math.min(...texts.map(e=>e.yX)),bottom=Math.max(...texts.map(e=>e.yX+e.heightX));
    near(arrows[0].yX+arrows[0].heightX/2,(top+bottom)/2);
    const clearance=side==="left"?arrows[0].xX-Math.max(...texts.map(e=>e.xX+e.widthX)):Math.min(...texts.map(e=>e.xX))-arrows[0].xX-arrows[0].widthX;
    near(clearance,1.3);
    for(const e of texts) near(side==="left"?e.xX:l.widthX-e.xX-e.widthX,0.75);
    assert.equal(l.warnings.length,0,"hidden provisional arrow must not warn");
  }
});
test("multiple visible arrows delimit consecutive shared groups and align by critical clearance",()=>{
  const rows=[
    {id:"a",arrowCode:"501",english:"ONE",arabic:"",routeNumber:"",textSide:"left",showArrow:"yes"},
    {id:"b",arrowCode:"509",english:"THE LONGEST TEXT",arabic:"",routeNumber:"",textSide:"left",showArrow:"no"},
    {id:"c",arrowCode:"506",english:"THREE",arabic:"",routeNumber:"40",textSide:"left",showArrow:"yes"},
    {id:"d",arrowCode:"511",english:"FOUR",arabic:"",routeNumber:"",textSide:"left",showArrow:"no"},
    {id:"e",arrowCode:"509",english:"OTHER SIDE",arabic:"",routeNumber:"",textSide:"right",showArrow:"no"}
  ];
  const l=generateSignLayout(rows,{...defaultSettings,arrowCitySpacingX:1.2});
  const arrows=l.elements.filter(e=>e.type==="arrow");
  assert.deepEqual(arrows.map(e=>e.id),["a-arrow","c-arrow"]);
  near(arrows[0].xX,arrows[1].xX);
  const byId=id=>l.elements.find(e=>e.id===id);
  for(const [i,ids] of [[0,["a-english","b-english"]],[1,["c-english","d-english"]]]){
    const text=ids.map(byId),arrow=arrows[i];
    near(arrow.yX+arrow.heightX/2,(Math.min(...text.map(e=>e.yX))+Math.max(...text.map(e=>e.yX+e.heightX)))/2);
    const gap=arrow.xX-Math.max(...text.map(e=>e.xX+e.widthX));
    if(i===0)near(gap,1.2);else assert.ok(gap>1.2);
  }
  near(l.widthX-byId("e-english").xX-byId("e-english").widthX,0.75);
  near(byId("c-route").xX-(arrows[1].xX+arrows[1].widthX),1);
  for(const e of l.elements) assert.ok(e.xX>=0.75-1e-8&&e.yX>=0.75-1e-8&&e.xX+e.widthX<=l.widthX-0.75+1e-8&&e.yX+e.heightX<=l.heightX-0.75+1e-8);
  for(let i=0;i<l.elements.length;i++)for(let j=i+1;j<l.elements.length;j++){
    const a=l.elements[i],b=l.elements[j];
    assert.ok(a.xX+a.widthX<=b.xX+1e-8||b.xX+b.widthX<=a.xX+1e-8||a.yX+a.heightX<=b.yX+1e-8||b.yX+b.heightX<=a.yX+1e-8);
  }
});
test("no selected arrows produces a text-only sign; tall shared arrows expand sign height",()=>{
  const rows=[
    {id:"a",arrowCode:"509",arabic:"",english:"ONE",routeNumber:"",textSide:"left",showArrow:"no"},
    {id:"b",arrowCode:"511",arabic:"",english:"TWO",routeNumber:"",textSide:"left",showArrow:"no"},
    {id:"empty",arrowCode:"501",arabic:"",english:"",routeNumber:"",textSide:"left",showArrow:"no"}
  ];
  const without=generateSignLayout(rows,defaultSettings);
  assert.equal(without.elements.length,2);
  near(without.widthX,Math.max(measureEnglishTextX("ONE"),measureEnglishTextX("TWO"))+1.5);
  near(without.heightX,2+2+1.5);
  const tall=generateSignLayout([{...rows[0],showArrow:"yes",arrowCode:"511"},rows[1]],{...defaultSettings,xHeightMM:15});
  const arrow=tall.elements.find(e=>e.type==="arrow"),text=tall.elements.filter(e=>e.type==="text");
  near(arrow.heightX*15,550);
  near(arrow.yX+arrow.heightX/2,(Math.min(...text.map(e=>e.yX))+Math.max(...text.map(e=>e.yX+e.heightX)))/2);
  near(tall.heightX,550/15+1.5);
});
test("Show arrow input defaults to Yes and hides the arrow code when No",()=>{
  const root={querySelector(){return {addEventListener(){}};},querySelectorAll(){return [];}};
  renderInputs(root,{settings:defaultSettings,destinations:[{id:"a",arrowCode:"501",arabic:"",english:"A",routeNumber:"",showArrow:"no"},{id:"b",arrowCode:"501",arabic:"",english:"B",routeNumber:""}]},{});
  assert.match(root.innerHTML,/<select data-field="showArrow" data-index="0">\s*<option value="yes" >Yes<\/option>\s*<option value="no" selected>No/);
  assert.match(root.innerHTML,/<select data-field="arrowCode" data-index="0" disabled>/);
  assert.match(root.innerHTML,/<select data-field="showArrow" data-index="1">\s*<option value="yes" selected>Yes/);
});

test("a 0.05x coloured rim surrounds the white border without consuming legend clearance",()=>{
  const row={id:"a",arrowCode:"501",arabic:"",english:"STADIUM",routeNumber:"",textSide:"left"};
  for(const color of ["green","blue"]){
    const l=generateSignLayout([row],{...defaultSettings,signColor:color,xHeightMM:200});
    near(l.outerRimX,0.05);
    const text=l.elements.find(e=>e.type==="text");
    near(text.xX-0.25,0.5);
    const root={};renderSign2D(root,l);
    const border=root.innerHTML.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" rx="([^"]+)" fill="none" stroke="white" stroke-width="([^"]+)"/);
    assert.ok(border);
    const [,x,y,w,h,r,b]=border.map(Number);
    near(x-b/2,0);near(y-b/2,0);
    near(l.widthX-x-w-b/2,0);near(l.heightX-y-h-b/2,0);
    near(b,0.25);near(r+x,0.70);
    const view=root.innerHTML.match(/class="preview-2d"><svg viewBox="([^"]+)"/);
    assert.ok(view);
    const [vx,vy,vw,vh]=view[1].split(" ").map(Number);
    near(vx,-0.05);near(vy,-0.05);near(vw,l.widthX+0.1);near(vh,l.heightX+0.1);
    const face=root.innerHTML.match(/<rect x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" rx="([^"]+)" fill="#[^"]+"\/>/);
    assert.ok(face);
    const [,fx,fy,fw,fh,fr]=face.map(Number);
    near(fx,-0.05);near(fy,-0.05);near(fw,l.widthX+0.1);near(fh,l.heightX+0.1);near(fr,0.75);
  }
});

test("increase factor scales only shared city arrows uniformly and preserves gaps, centering and alignment",()=>{
  for(const side of ["left","right"])for(const {code} of kuwaitArrows){
    const rows=[
      {id:"a",arrowCode:code,english:"ONE",arabic:"مدينة",routeNumber:"40",textSide:side,showArrow:"yes"},
      {id:"b",arrowCode:"501",english:"THE LONGEST DESTINATION",arabic:"ماروتا سيتي",routeNumber:"",textSide:side,showArrow:"no"},
      {id:"c",arrowCode:"506",english:"THREE",arabic:"ثلاثة",routeNumber:"",textSide:side,showArrow:"yes"},
      {id:"d",arrowCode:"501",english:"",arabic:"",routeNumber:"",textSide:side,showArrow:"no"}
    ];
    const settings={...defaultSettings,xHeightMM:150,arrowCitySpacingX:1.35};
    const original=generateSignLayout(rows,settings);
    for(const factor of [1,1.5,2.25,8]){
      const l=generateSignLayout(rows,{...settings,sharedArrowIncreaseFactor:factor});
      const byId=id=>l.elements.find(e=>e.id===id);
      const a=byId("a-arrow"),c=byId("c-arrow"),originalArrow=original.elements.find(e=>e.id===a.id);
      near(a.widthX,originalArrow.widthX*factor);
      near(a.heightX,originalArrow.heightX*factor);
      near(c.widthX,3);near(c.heightX,3.5);
      assert.equal(a.arrowCode,code);
      const texts=l.elements.filter(e=>e.type==="text"&&/^[ab]-/.test(e.id));
      const top=Math.min(...texts.map(e=>e.yX)),bottom=Math.max(...texts.map(e=>e.yX+e.heightX));
      near(a.yX+a.heightX/2,(top+bottom)/2);
      near(side==="left"?a.xX-Math.max(...texts.map(e=>e.xX+e.widthX)):Math.min(...texts.map(e=>e.xX))-a.xX-a.widthX,1.35);
      near(side==="left"?a.xX:a.xX+a.widthX,side==="left"?c.xX:c.xX+c.widthX);
      for(const e of l.elements){
        assert.ok(e.xX>=0.75-1e-8&&e.yX>=0.75-1e-8&&e.xX+e.widthX<=l.widthX-0.75+1e-8&&e.yX+e.heightX<=l.heightX-0.75+1e-8);
        if(e.type==="text")near(side==="left"?e.xX:l.widthX-e.xX-e.widthX,0.75);
      }
      for(let i=0;i<l.elements.length;i++)for(let j=i+1;j<l.elements.length;j++){
        const u=l.elements[i],v=l.elements[j];
        assert.ok(u.xX+u.widthX<=v.xX+1e-8||v.xX+v.widthX<=u.xX+1e-8||u.yX+u.heightX<=v.yX+1e-8||v.yX+v.heightX<=u.yX+1e-8);
      }
      assert.ok(l.widthX>=original.widthX-1e-8&&l.heightX>=original.heightX-1e-8);
      const root={};renderSign2D(root,l);
      assert.ok(root.innerHTML.includes('width="'+a.widthX+'" height="'+a.heightX+'" viewBox="'+getArrowGeometry(code).viewBox+'"'));
    }
  }
});

test("increase factor defaults to one, rejects invalid input and does not count languages as cities",()=>{
  const rows=[
    {id:"a",arrowCode:"511",english:"ONE",arabic:"مدينة",routeNumber:"",textSide:"left",showArrow:"yes"},
    {id:"b",english:"",arabic:"",routeNumber:"40",textSide:"left",showArrow:"no"}
  ];
  const base=generateSignLayout(rows,defaultSettings);
  for(const factor of [undefined,"",null,0,-1,0.9,NaN,Infinity,"bad",2.5]){
    const l=generateSignLayout(rows,{...defaultSettings,sharedArrowIncreaseFactor:factor});
    assert.deepEqual(l.elements,base.elements);
    near(l.widthX,base.widthX);near(l.heightX,base.heightX);
    if(factor!==2.5)near(l.sharedArrowIncreaseFactor,1);
  }
  const shared=[rows[0],{...rows[1],english:"TWO"}];
  for(const factor of ["",0.5,-1,NaN,Infinity]){
    assert.deepEqual(generateSignLayout(shared,{...defaultSettings,sharedArrowIncreaseFactor:factor}),generateSignLayout(shared,defaultSettings));
  }
});

test("each arrow has its own increase factor below the arrow code; decimal edits and invalid values",()=>{
  const control=(index)=>({dataset:{field:"arrowIncreaseFactor",index:String(index)},addEventListener(type,fn){this[type]=fn;}});
  const fields=[control(0),control(1),control(2)],controls={};
  const destinations=[{arrowCode:"501",arrowIncreaseFactor:1.7},{arrowCode:"506",arrowIncreaseFactor:1.2},{arrowCode:"505",showArrow:"no",arrowIncreaseFactor:2}];
  const root={querySelector(sel){return controls[sel]??={addEventListener(type,fn){this[type]=fn;}};},querySelectorAll(sel){return sel==="[data-field]"?fields:[];}};
  const updates=[];
  renderInputs(root,{settings:defaultSettings,destinations},{updateDestination(i,field,value){updates.push([i,field,value]);},addDestination(){}});
  assert.ok(!root.innerHTML.includes('id="shared-arrow-increase-factor"'));
  assert.equal((root.innerHTML.match(/Increase factor/g)||[]).length,3);
  assert.match(root.innerHTML,/Arrow code[\s\S]*?Increase factor[\s\S]*?data-field="arrowIncreaseFactor" data-index="0" type="number" min="1" step="any" value="1.7"/);
  assert.match(root.innerHTML,/data-field="arrowIncreaseFactor" data-index="2"[^>]*disabled/);
  fields[1].change({target:{...fields[1],value:"2.35"}});
  assert.deepEqual(updates,[[1,"arrowIncreaseFactor",2.35]]);
  for(const value of ["","0.5","-1","Infinity"]){
    const target={...fields[0],value};fields[0].change({target});
    near(Number(target.value),1.7);
    assert.equal(updates.length,1);
  }
});

test("independent explicit factors scale each arrow uniformly, including single-city and shared arrows",()=>{
  for(const side of ["left","right"])for(const {code} of kuwaitArrows){
    const rows=[
      {id:"a",arrowCode:code,arrowIncreaseFactor:1.6,english:"ONE",arabic:"مدينة",routeNumber:"40",textSide:side,showArrow:"yes"},
      {id:"b",arrowCode:"501",arrowIncreaseFactor:10,english:"THE LONGEST DESTINATION",arabic:"ماروتا سيتي",textSide:side,showArrow:"no"},
      {id:"c",arrowCode:"506",arrowIncreaseFactor:2.75,english:"THREE",arabic:"ثلاثة",textSide:side,showArrow:"yes"},
      {id:"d",arrowCode:"511",arrowIncreaseFactor:1,english:"FOUR",textSide:side,showArrow:"yes"}
    ];
    const settings={...defaultSettings,xHeightMM:150,arrowCitySpacingX:1.35,sharedArrowIncreaseFactor:5};
    const l=generateSignLayout(rows,settings);
    const base=generateSignLayout(rows.map(r=>({...r,arrowIncreaseFactor:1})),settings);
    for(const [id,factor] of [["a-arrow",1.6],["c-arrow",2.75],["d-arrow",1]]){
      const arrow=l.elements.find(e=>e.id===id),original=base.elements.find(e=>e.id===id);
      near(arrow.widthX,original.widthX*factor);near(arrow.heightX,original.heightX*factor);
      near(arrow.arrowIncreaseFactor,factor);
    }
    assert.ok(!l.elements.find(e=>e.id==="b-arrow"));
    const arrows=l.elements.filter(e=>e.type==="arrow");
    const edge=e=>side==="left"?e.xX:e.xX+e.widthX;
    for(const e of arrows)near(edge(e),edge(arrows[0]));
    for(const e of l.elements)assert.ok(e.xX>=0.75-1e-8&&e.yX>=0.75-1e-8&&e.xX+e.widthX<=l.widthX-0.75+1e-8&&e.yX+e.heightX<=l.heightX-0.75+1e-8);
    for(let i=0;i<l.elements.length;i++)for(let j=i+1;j<l.elements.length;j++){
      const a=l.elements[i],b=l.elements[j];
      assert.ok(a.xX+a.widthX<=b.xX+1e-8||b.xX+b.widthX<=a.xX+1e-8||a.yX+a.heightX<=b.yX+1e-8||b.yX+b.heightX<=a.yX+1e-8);
    }
    assert.ok(l.widthX>=base.widthX-1e-8&&l.heightX>=base.heightX-1e-8);
  }
});

test("lowercase widths are exact, case is preserved, and mixed-case labels share the English tile",()=>{
  const widths=[1.11,1.17,1.03,1.19,1.09,0.75,1.14,1.12,0.54,0.58,1.08,0.62,1.64,1.12,1.18,1.18,1.18,0.73,0.97,0.81,1.15,0.98,1.47,1.04,0.97,0.97];
  [..."abcdefghijklmnopqrstuvwxyz"].forEach((c,i)=>near(measureEnglishTextX(c),widths[i]));
  near(measureEnglishTextX("Stadium"),7.81);
  for(const side of ["left","right"]){
    const rows=[{id:"case",arrowCode:"501",arabic:"",english:"Stadium City",routeNumber:"",textSide:side,showArrow:"no"}];
    const layout=generateSignLayout(rows,{...defaultSettings,xHeightMM:150});
    const e=layout.elements.find(e=>e.type==="text");
    assert.equal(e.label,"Stadium City");
    assert.deepEqual(e.words.map(w=>w.label),["Stadium","City"]);
    near(e.widthX,7.81+1+1.48+0.54+0.81+0.97);
    near(e.heightX,2);near(e.baselineX,1.5);near(e.fontSizeX,1.4);
    near(e.heightX-e.baselineX,0.5);
    near(e.xX,0.75);near(e.yX,0.75);
    near(layout.widthX-e.widthX,1.5);near(layout.heightX-e.heightX,1.5);
    const root={};renderSign2D(root,layout);
    assert.match(root.innerHTML,/>Stadium<\/text>/);assert.match(root.innerHTML,/>City<\/text>/);
  }
});

test("bilingual city legend tiles stack directly, retaining border clearance and rim",()=>{
  const x=200;
  for(const side of ["left","right"]){
    const rows=[
      {id:"a",arabic:"كفر سوسة",english:"Kafar Suseh",routeNumber:"",arrowCode:"501",showArrow:"yes",textSide:side},
      {id:"b",arabic:"ماروتا سيتي",english:"Marota City",routeNumber:"",arrowCode:"501",showArrow:"no",textSide:side}
    ];
    for(const separate of [false,true]){
      rows[1].showArrow=separate?"yes":"no";
      const layout=generateSignLayout(rows,{...defaultSettings,xHeightMM:x,arrowCitySpacingX:1});
      const tiles=layout.elements.filter(e=>e.type==="text").sort((a,b)=>a.yX-b.yX);
      assert.deepEqual(tiles.map(t=>t.heightX),[2.8,2,2.8,2]);
      near(tiles[0].yX,0.25+0.5);
      for(let i=1;i<tiles.length;i++)near(tiles[i].yX,tiles[i-1].yX+tiles[i-1].heightX);
      near(layout.heightX-(tiles.at(-1).yX+tiles.at(-1).heightX),0.75);
      near(layout.heightX,11.1);assert.equal(layout.heightMM,2220);
      near(layout.widthX,16.78);assert.equal(layout.widthMM,3356);
      const arrows=layout.elements.filter(e=>e.type==="arrow");
      for(const a of arrows){near(a.widthX,2.5);near(a.heightX,3);}
      if(!separate)near(arrows[0].yX+arrows[0].heightX/2,layout.heightX/2);
    }
  }
});

test("no additional gap at a text-side change; symbol-only groups retain their spacing",()=>{
  const rows=[
    {id:"a",arabic:"",english:"One",showArrow:"no",textSide:"left"},
    {id:"b",arabic:"مدينة",english:"",showArrow:"no",textSide:"right"}
  ];
  const layout=generateSignLayout(rows,defaultSettings);
  const a=layout.elements[0],b=layout.elements[1];
  near(b.yX,a.yX+a.heightX);
  near(layout.heightX,2+2.8+1.5);
  const arrows=generateSignLayout([
    {id:"a",arrowCode:"501",showArrow:"yes",textSide:"left"},
    {id:"b",arrowCode:"501",showArrow:"yes",textSide:"left"}
  ],defaultSettings);
  near(arrows.elements[1].yX-arrows.elements[0].yX-arrows.elements[0].heightX,0.5);
});
