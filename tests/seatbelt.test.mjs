import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { buildSolidProfiles } from "../js/lib/exportSolidProfiles.js";

for(const [style,color] of [["541-blue","00478A"],["541-green","03C605"]])test(style,()=>{
 const row={...sampleDestinations[0],services:["538-blue",style],routeNumber:"",showArrow:"no",english:"",arabic:""};
 for(const xHeightMM of [150,200,300]){
  const p=parseProject(JSON.stringify(createProject("Seat belt",{...defaultSettings,xHeightMM},[row])));
  const layout=generateSignLayout(p.destinations,p.settings);
  const e=layout.elements.find(v=>v.routeStyle===style);
  assert.equal(e.widthX*xHeightMM,600);
  assert.equal(e.heightX*xHeightMM,600);
  const root={};
  renderSign2D(root,layout);
  assert.ok(root.innerHTML.includes('data-route="541"')&&root.innerHTML.includes('#'+color));
  assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(color,16)+"\n"));
  const parts=buildSolidProfiles(layout).filter(s=>s.layer==="SIGN_SEATBELT"&&s.loops.length===1);
  assert.equal(parts.length,6);
  const edges=parts.flatMap(part=>part.loops[0].map((v,i,l)=>[v,l[(i+1)%l.length]]));
  const cross=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
  for(const [a,b] of edges)for(const [c,d] of edges){
    assert.ok(cross(a,b,c)*cross(a,b,d)>=0||cross(c,d,a)*cross(c,d,b)>=0);
  }
  assert.ok(parts.every(s=>s.color===color));
  assert.deepEqual(parts.map(s=>s.loops[0].length),[60,12,13,4,4,4]);
 }
});
