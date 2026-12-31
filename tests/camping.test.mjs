import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { buildSolidProfiles } from "../js/lib/exportSolidProfiles.js";

for(const [style,color] of [["539-blue","00478A"],["539-green","03C605"]])test(style,()=>{
 const row={...sampleDestinations[0],services:["538-blue",style],routeNumber:"",showArrow:"no",english:"",arabic:""};
 for(const xHeightMM of [150,200,300]){
  const p=parseProject(JSON.stringify(createProject("Camping",{...defaultSettings,xHeightMM},[row])));
  const layout=generateSignLayout(p.destinations,p.settings);
  const e=layout.elements.find(v=>v.routeStyle===style);
  assert.equal(e.widthX*xHeightMM,600);
  assert.equal(e.heightX*xHeightMM,600);
  const root={};
  renderSign2D(root,layout);
  assert.ok(root.innerHTML.includes('data-route="539"')&&root.innerHTML.includes('#'+color));
  assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(color,16)+"\n"));
  const tent=buildSolidProfiles(layout).find(s=>s.layer==="SIGN_CAMPING"&&s.loops[0].length===7);
  assert.equal(tent.color,color);
  assert.deepEqual(tent.loops.map(l=>l.length),[7,3]);
 }
});
