import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { buildSolidProfiles } from "../js/lib/exportSolidProfiles.js";

for(const [hospital,color] of [["537-blue","00478A"],["537-green","03C605"]])test(hospital,()=>{
 const row={...sampleDestinations[0],hospital,routeNumber:"",showArrow:"no",english:"",arabic:""};
 const p=parseProject(JSON.stringify(createProject("Hospital",defaultSettings,[row])));
 const layout=generateSignLayout(p.destinations,p.settings);
 for(const xHeightMM of [150,200,300]){const l=generateSignLayout([row],{...defaultSettings,xHeightMM});const e=l.elements[0];assert.equal(e.widthX*xHeightMM,600);assert.equal(e.heightX*xHeightMM,600);}
 const root={};
 renderSign2D(root,layout);
 assert.ok(root.innerHTML.includes('rx="16"')&&root.innerHTML.includes('#'+color));
 assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(color,16)+"\n"));
 const glyph=buildSolidProfiles(layout).find(s=>s.layer==="SIGN_HOSPITAL"&&s.loops.length===1);
 assert.equal(glyph.color,color);
 const points=glyph.loops[0];
 const span=i=>Math.max(...points.map(p=>p[i]))-Math.min(...points.map(p=>p[i]));
 assert.ok(Math.abs(span(0)-400)<1e-6 && Math.abs(span(1)-500)<1e-6);
 assert.ok(buildSolidProfiles(layout).some(s=>s.layer==="SIGN_HOSPITAL"&&s.loops.length===1&&s.loops[0].length===12));
 for(const textSide of ["left","right"]){
   const l=generateSignLayout([{...sampleDestinations[0],hospital,cardinal:"515-blue",textSide}],defaultSettings);
   const e=l.elements.find(v=>v.routeStyle===hospital);
   assert.deepEqual([e.widthX,e.heightX],[3,3]);
   assert.ok(e.xX>=.749 && e.xX+3<=l.widthX-.749);
   const c=l.elements.find(v=>v.routeStyle==="515-blue");
   assert.ok(Math.abs(Math.max(e.xX,c.xX)-Math.min(e.xX+3,c.xX+5)-.5)<1e-6);
 }
});
