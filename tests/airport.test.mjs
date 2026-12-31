import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { buildSolidProfiles } from "../js/lib/exportSolidProfiles.js";

for(const [airport,color] of [["519-blue","00478A"],["519-green","03C605"]])test(airport,()=>{
 const row={...sampleDestinations[0],airport,routeNumber:"",showArrow:"no",english:"",arabic:""};
 const p=parseProject(JSON.stringify(createProject("Airport",defaultSettings,[row])));
 const layout=generateSignLayout(p.destinations,p.settings);
 const root={};
 renderSign2D(root,layout);
 assert.ok(root.innerHTML.includes('rx="0.2"')&&root.innerHTML.includes('#'+color));
 assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(color,16)+"\n"));
 const plane=buildSolidProfiles(layout).find(s=>s.layer==="SIGN_AIRPORT");
 assert.equal(plane.color,color);
 assert.ok(plane.loops[0].length>80);
 for(const textSide of ["left","right"]){
   const l=generateSignLayout([{...sampleDestinations[0],airport,cardinal:"515-blue",textSide}],defaultSettings);
   const e=l.elements.find(v=>v.routeStyle===airport);
   assert.deepEqual([e.widthX,e.heightX],[2.5,2.5]);
   assert.ok(e.xX>=.749 && e.xX+2.5<=l.widthX-.749);
   const c=l.elements.find(v=>v.routeStyle==="515-blue");
   assert.ok(Math.abs(Math.max(e.xX,c.xX)-Math.min(e.xX+2.5,c.xX+5)-.5)<1e-6);
 }
});
