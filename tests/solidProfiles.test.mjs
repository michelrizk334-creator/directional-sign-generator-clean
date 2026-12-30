import test from "node:test";
import assert from "node:assert/strict";
import { maskContours,groupContours,buildSolidProfiles,serializeSolidProfiles } from "../js/lib/exportSolidProfiles.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { defaultSettings } from "../js/data/sampleSign.js";
import { createProject } from "../js/lib/signProject.js";
import { createCivil3DModelPackage } from "../js/lib/civil3dPackage.js";

test("binary outlines preserve holes and separate islands",()=>{
  const w=16,h=16,m=new Uint8Array(w*h);
  for(let y=2;y<12;y++)for(let x=2;x<12;x++)if(!(x>=5&&x<9&&y>=5&&y<9))m[y*w+x]=1;
  m[13*w+13]=1;m[14*w+14]=1;
  const g=groupContours(maskContours(m,w,h));
  assert.deepEqual(g.map(p=>p.length).sort(),[1,1,2]);
});
test("separate depths are measured in millimetres from the front panel, not the back",()=>{
  const settings={...defaultSettings,xHeightMM:200,boardThicknessX:.1,raisedDepthX:.025,shapeDepthX:.03,borderDepthX:.01};
  const destinations=[{id:"a",arrowCode:"501",showArrow:"yes",textSide:"right"}];
  const layout=generateSignLayout(destinations,settings),p=buildSolidProfiles(layout);
  assert.deepEqual(p.map(s=>[s.layer,s.z,s.depth]),[["SIGN_PANEL",0,20],["SIGN_RIM",0,20],["SIGN_BORDER",20,2],["SIGN_ARROW",20,6]]);
  assert.equal(p[2].loops.length,2);
  assert.ok(p[3].loops[0].some(v=>v[2]!==0));
  const recipe=serializeSolidProfiles(p);
  assert.match(recipe,/^SIGN3D\t1/);assert.match(recipe,/PROFILE\tSIGN_ARROW\tFFFFFF\t20\t6/);
  const project=createProject("3D",settings,destinations);assert.equal(project.settings.shapeDepthX,.03);assert.equal(project.settings.borderDepthX,.01);
  const zip=createCivil3DModelPackage(layout,project);
  const contents=new TextDecoder().decode(zip);
  assert.match(contents,/directional-sign-3d.txt/);assert.doesNotMatch(contents,/directional-sign\.dxf/);
  assert.throws(()=>buildSolidProfiles({...layout,boardThicknessX:0}),/positive panel thickness/);
});
