import test from "node:test";
import assert from "node:assert/strict";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { arrowPolyline, roundedRectangle } from "../js/lib/cadGeometry.js";
import { kuwaitArrows } from "../js/data/kuwaitArrows.js";
import { defaultSettings } from "../js/data/sampleSign.js";

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+" != "+b);
const rows=side=>[
  {id:"a",arrowCode:"506",arabic:"كفر سوسة",english:"KAFAR SUSEH",routeNumber:"40",textSide:side,showArrow:"yes"},
  {id:"b",arrowCode:"501",arabic:"ماروتا سيتي",english:"MAROTA CITY",routeNumber:"",textSide:side,showArrow:"no"},
  {id:"c",arrowCode:"511",arabic:"",english:"CITY",routeNumber:"",textSide:side,showArrow:"yes"}
];

function parse(text){
  const lines=text.trimEnd().split(/\r?\n/),pairs=[];
  assert.equal(lines.length%2,0);
  for(let i=0;i<lines.length;i+=2)pairs.push([Number(lines[i]),lines[i+1]]);
  return pairs;
}
const group=(entity,code)=>entity.find(g=>g[0]===code)?.[1];
function entities(pairs){
  const start=pairs.findIndex(p=>p[0]===2&&p[1]==="ENTITIES")+1;
  const end=pairs.findIndex((p,i)=>i>start&&p[0]===0&&p[1]==="ENDSEC");
  const output=[];
  for(const p of pairs.slice(start,end)){
    if(p[0]===0)output.push([]);
    output.at(-1).push(p);
  }
  return output;
}

test("DXF R2007 uses millimetres and real CAD entities instead of placeholders",()=>{
  for(const side of ["left","right"]){
    const l=generateSignLayout(rows(side),{...defaultSettings,signColor:side==="left"?"blue":"green",sharedArrowIncreaseFactor:1.75});
    const dxf=exportDXF(l),pairs=parse(dxf),es=entities(pairs);
    const varValue=name=>pairs[pairs.findIndex(p=>p[0]===9&&p[1]===name)+1][1];
    assert.equal(varValue("$ACADVER"),"AC1021");
    assert.equal(varValue("$INSUNITS"),"4");
    assert.ok(!dxf.includes("ARROW_PLACEHOLDER"));
    assert.ok(!/__([A-Z_]+)__/.test(dxf));
    assert.ok(dxf.includes("sanssb__.ttf")&&dxf.includes("sarb.shx"));
    const panel=es.filter(e=>group(e,8)==="SIGN_PANEL");
    assert.deepEqual(panel.map(e=>group(e,0)),["HATCH","LWPOLYLINE"]);
    const border=es.filter(e=>group(e,8)==="SIGN_BORDER");
    assert.equal(group(border[0],91),"2");
    assert.equal(border.filter(e=>group(e,0)==="LWPOLYLINE").length,2);
    const expected=l.elements.filter(e=>e.type==="arrow");
    const arrows=es.filter(e=>group(e,8)==="SIGN_ARROW"&&group(e,0)==="LWPOLYLINE");
    assert.equal(arrows.length,expected.length);
    for(const a of arrows){assert.equal(group(a,70),"1");assert.ok(a.some(g=>g[0]===42&&Number(g[1])!==0));}
    const text=es.filter(e=>group(e,0)==="TEXT");
    for(const t of text){
      assert.ok(Number(group(t,40))>0);
      if(group(t,7)==="SIGN_ARABIC"){
        assert.equal(group(t,72),"0");assert.ok(Number(group(t,41))>0);
      }else{assert.equal(group(t,72),"5");assert.ok(Number(group(t,11))>Number(group(t,10)));}
    }
    assert.ok(text.some(t=>group(t,1)===":œv"&&group(t,7)==="SIGN_ARABIC"));
    assert.ok(text.some(t=>group(t,1)==="KAFAR"&&group(t,7)==="SIGN_ENGLISH"));
    assert.ok(text.some(t=>group(t,1)==="40"&&group(t,8)==="SIGN_ROUTE"));
    const handles=es.map(e=>group(e,5));assert.equal(new Set(handles).size,handles.length);
    const layerIndex=pairs.findIndex(p=>p[0]===2&&p[1]==="SIGN_PANEL");
    const rgb=pairs.slice(layerIndex,layerIndex+12).find(p=>p[0]===420);
    assert.equal(Number(rgb[1]),parseInt(l.backgroundHex.slice(1),16));
  }
});

test("CAD rim is a separate external layer; panel dimensions exclude it and corner radii remain circular",()=>{
  const x=200,l=generateSignLayout(rows("left"),{...defaultSettings,xHeightMM:x});
  const pairs=parse(exportDXF(l)),es=entities(pairs);
  const outlines=es.filter(e=>group(e,0)==="LWPOLYLINE"&&["SIGN_RIM","SIGN_PANEL","SIGN_BORDER"].includes(group(e,8)));
  assert.deepEqual(outlines.map(e=>group(e,8)),["SIGN_RIM","SIGN_PANEL","SIGN_BORDER","SIGN_BORDER"]);
  const rim=es.find(e=>group(e,8)==="SIGN_RIM"&&group(e,0)==="HATCH");
  assert.equal(group(rim,91),"2");
  for(const [key,expected] of [["$EXTMIN",[-10,-10]],["$EXTMAX",[l.widthX*x+10,l.heightX*x+10]],["$LIMMIN",[0,0]],["$LIMMAX",[l.widthX*x,l.heightX*x]]]){
    const i=pairs.findIndex(p=>p[0]===9&&p[1]===key);
    near(Number(pairs[i+1][1]),expected[0]);near(Number(pairs[i+2][1]),expected[1]);
  }
  for(const [index,inset,radius] of [[0,-10,150],[1,0,140],[2,0,140],[3,50,90]]){
    const e=outlines[index],xs=e.filter(p=>p[0]===10).map(p=>Number(p[1])),ys=e.filter(p=>p[0]===20).map(p=>Number(p[1]));
    near(Math.min(...xs),inset);near(Math.min(...ys),inset);
    near(Math.max(...xs),l.widthX*x-inset);near(Math.max(...ys),l.heightX*x-inset);
    near(xs[0]-inset,radius);
    const bulges=e.filter(p=>p[0]===42).map(p=>Number(p[1])).filter(Boolean);
    assert.equal(bulges.length,4);for(const b of bulges)near(b,Math.tan(Math.PI/8));
  }
  assert.equal(roundedRectangle(0,0,100,100,0).length,4);
});

test("all catalog arrows export closed contours at layout positions; 509 alone flattens Beziers",()=>{
  for(const side of ["left","right"])for(const x of [15,200,450])for(const {code} of kuwaitArrows){
    const input=rows(side);input[0].arrowCode=code;
    const l=generateSignLayout(input,{...defaultSettings,xHeightMM:x,sharedArrowIncreaseFactor:1.75});
    const a=l.elements.find(e=>e.id==="a-arrow");
    const vertices=arrowPolyline(a,l);
    assert.ok(vertices.length>=3);
    for(const v of vertices){
      assert.ok(v.every(Number.isFinite));
      assert.ok(v[0]>=a.xX*x-0.005&&v[0]<=(a.xX+a.widthX)*x+0.005);
      assert.ok(v[1]>=(l.heightX-a.yX-a.heightX)*x-0.005&&v[1]<=(l.heightX-a.yX)*x+0.005);
    }
    if(code==="509"){assert.ok(vertices.length>40);assert.ok(vertices.every(v=>v[2]===0));}
    else assert.ok(vertices.some(v=>v[2]!==0));
    const es=entities(parse(exportDXF(l)));
    const arrow=es.find(e=>group(e,0)==="LWPOLYLINE"&&group(e,8)==="SIGN_ARROW");
    assert.equal(Number(group(arrow,90)),vertices.length);
  }
});

test("mixed-case English DXF words remain editable, with native cap-height and specified widths",()=>{
  const x=150, l=generateSignLayout([{id:"a",english:"Stadium City",arabic:"",routeNumber:"",showArrow:"no",textSide:"left"}],{...defaultSettings,xHeightMM:x});
  const e=l.elements.find(e=>e.type==="text");
  const texts=entities(parse(exportDXF(l))).filter(t=>group(t,0)==="TEXT"&&group(t,7)==="SIGN_ENGLISH");
  assert.deepEqual(texts.map(t=>group(t,1)),["Stadium","City"]);
  for(let i=0;i<texts.length;i++){
    const t=texts[i];
    near(Number(group(t,40)),1.4*x);
    near(Number(group(t,20)),(l.heightX-e.yX-e.baselineX)*x);
    near(Number(group(t,11))-Number(group(t,10)),e.words[i].widthX*x);
  }
  near(Number(group(texts[1],10))-Number(group(texts[0],11)),x);
});
