import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings, sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { shieldLines, shieldCAD } from "../js/lib/kuwait512.js";
import { createProject, parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";

for(const [routeNumber,expected] of [["A12",["12","A"]],["80 L",["80","L"]],["70M",["70","M"]],["40",["40"]]]){
  test("Kuwait 512 "+routeNumber,()=>{
    for(const xHeightMM of [150,200,300]){
      const p=createProject("512",{...defaultSettings,xHeightMM},[{...sampleDestinations[0],routeStyle:"512",routeNumber}]);
      const {destinations,settings}=parseProject(JSON.stringify(p));
      const layout=generateSignLayout(destinations,settings);
      const e=layout.elements.find(el=>el.type==="route");
      assert.equal(e.routeStyle,"512");
      assert.deepEqual(shieldLines(e).map(l=>l.label),expected);
      const [outer,inner]=shieldCAD(e,layout);
      assert.ok(Math.abs(outer[2][0]-outer[6][0]-900)<1e-6);
      assert.ok(Math.abs(outer[0][1]-outer[4][1]-837)<1e-6);
      assert.equal(outer[0][1]-inner[0][1],20);
      const root={};
      renderSign2D(root,layout);
      assert.match(root.innerHTML,/A360 360/);
      const dxf=exportDXF(layout);
      for(const value of expected)assert.ok(dxf.replaceAll("\r","").includes("\n1\n"+value+"\n"));
    }
  });
}
