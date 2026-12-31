import test from "node:test";
import assert from "node:assert/strict";
import { newTravel, travelLayout,travelOptions } from "../js/lib/travelServices.js";
import { defaultSettings } from "../js/data/sampleSign.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { buildSolidProfiles } from "../js/lib/exportSolidProfiles.js";
import { createCivil3DModelPackage,createCivil3DPackage } from "../js/lib/civil3dPackage.js";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
for(const [n,c,w,h] of [[1,1,900,900],[2,2,1650,900],[2,1,900,1600],[3,3,2400,900],[3,1,900,2300],[4,2,1650,1600],[4,4,3150,900],[5,3,2400,1600],[6,3,2400,1600],[6,2,1650,2300]]){
 test("travel "+n+" in "+c+" columns",()=>{
  for(const x of [150,200,315]){
   const {settings:s}=newTravel(defaultSettings);
   s.xHeightMM=x;s.symbols=s.symbols.slice(0,n);s.columns=c;
   const p=createProject("Test",s,[]);
   assert.deepEqual(parseProject(JSON.stringify(p)),p);
   const l=travelLayout(p.settings);
   assert.deepEqual([l.widthMM,l.heightMM,l.elements.length],[w,h,n]);
   for(const [i,e] of l.elements.entries()){
    near(e.widthX*x,600);near(e.heightX*x,600);
    near(e.xX*x,150+(i%c)*750+(n===5&&i>=3?375:0));near(e.yX*x,150+Math.floor(i/c)*700);
   }
   const solids=buildSolidProfiles(l);
   const panel=solids.find(v=>v.layer==="SIGN_PANEL");
   near(panel.depth,x*s.boardThicknessX);near(panel.loops[0][0][0],100);
   const border=solids.find(v=>v.layer==="SIGN_BORDER");
   near(border.depth,x*s.borderDepthX);near(border.loops[1][0][1],50);
   const frame=solids.find(v=>v.layer==="SIGN_MOSQUE");
   near(frame.depth,x*s.shapeDepthX);near(frame.z,x*(s.boardThicknessX+s.shapeDepthX));
   near(frame.loops[1][0][1]-frame.loops[0][0][1],15);
  }
 });
}
test("both travel CAD packages and previews cover all twelve symbols without fonts",()=>{
 for(const offset of [0,6]){
  const {settings:s}=newTravel(defaultSettings);
  s.symbols=travelOptions.slice(offset,offset+6).map(o=>o.code+"-blue");
  const l=travelLayout(s),root={},p=createProject("test",s,[]);
  renderSign2D(root,l);
  for(const v of s.symbols)assert.ok(root.innerHTML.includes('data-route="'+v.slice(0,3)+'"'));
  assert.ok(!exportDXF(l).includes("NaN"));
  for(const pack of [createCivil3DModelPackage(l,p,[]),createCivil3DPackage(l,p,[])])assert.ok(pack.length||pack.size||pack.byteLength);
 }
});
test("travel rejects airport, empty panels and incompatible arrangements",()=>{
 for(const symbols of [["519-blue"],[],["530-green"],Array(7).fill("531-blue")]){
  const {settings}=newTravel(defaultSettings);
  assert.throws(()=>createProject("bad",{...settings,symbols},[]));
 }
});

test("switching editors isolates unsaved settings, project names and saved IDs",async()=>{
 const map=new Map(),controls={};
 const control=()=>({value:"",dataset:{},addEventListener(t,fn){this[t]=fn;},append(){},replaceChildren(){},getContext(){return null;}});
 const get=key=>controls[key]??=control();
 const input=get("input-panel"),panel=get("project-panel");
 panel.querySelector=input.querySelector=key=>get(key.slice(1));
 input.querySelectorAll=()=>[];
 const oldWindow=globalThis.window,oldDoc=globalThis.document;
 globalThis.document={getElementById:id=>id==="standalone-project"?null:get(id),createElement:control};
 globalThis.window={localStorage:{getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)},addEventListener(){},confirm:()=>true};
 function change(id,value,event="change"){get(id).value=value;get(id)[event]({target:get(id)});}
 try{
  await import("../js/app.js?isolation");
  change("project-name","Road","input");change("board-thickness","0.6","input");
  get("save-sign").click();
  change("sign-type","travel");
  assert.match(input.innerHTML,/Number of symbols/);
  assert.doesNotMatch(input.innerHTML,/519 – Airport/);
  change("project-name","Stops","input");
  change("travel-count","2");change("travel-columns","1");
  change("travel-boardThicknessX","0.3");change("travel-color","blue");
  const preview=get("sign-preview-2d").innerHTML;
  assert.match(get("output-dimensions").innerHTML,/1?600 mm/);
  change("sign-type","directional");
  assert.equal(get("project-name").value,"Road");
  assert.match(input.innerHTML,/id="board-thickness"[^>]*value="0.6"/);
  change("sign-type","travel");
  assert.equal(get("project-name").value,"Stops");
  assert.equal(get("sign-preview-2d").innerHTML,preview);
  get("save-sign").click();
  change("sign-type","directional");change("board-thickness","0.7","input");get("save-sign").click();
  const saved=JSON.parse([...map.values()][0]);
  assert.equal(saved.length,2);
  assert.equal(saved.find(i=>i.project.name==="Road").project.settings.boardThicknessX,.7);
  assert.equal(saved.find(i=>i.project.name==="Stops").project.settings.boardThicknessX,.3);
  const travel=saved.find(i=>i.project.name==="Stops");
  change("saved-signs",travel.id);get("load-saved-sign").click();
  assert.equal(get("sign-preview-2d").innerHTML,preview);
  assert.equal(get("project-name").value,"Stops");
 }finally{globalThis.window=oldWindow;globalThis.document=oldDoc;}
});
