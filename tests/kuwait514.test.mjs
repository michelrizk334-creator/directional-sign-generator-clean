import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { lines513A,ringCAD514 } from "../js/lib/kuwait513A.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { sarbWord } from "../js/lib/sarbText.js";
import { SARB_CAP_HEIGHT } from "../js/data/sarbEncoding.js";

for(const routeStyle of ["514-blue","514-green"])test(routeStyle,()=>{
  for(const x of [150,300]){
    const p=createProject("514",{...defaultSettings,xHeightMM:x},[{...sampleDestinations[0],routeStyle,routeNumber:"6"}]);
    const {destinations,settings}=parseProject(JSON.stringify(p));
    const layout=generateSignLayout(destinations,settings);
    const e=layout.elements.find(el=>el.type==="route");
    assert.deepEqual([e.widthX,e.heightX],[2.5,2.5]);
    const [ar,num]=lines513A(e),m=sarbWord(ar.label),scale=ar.fontSizeX/SARB_CAP_HEIGHT;
    assert.deepEqual([ar.label,num.label,num.baselineX,num.fontSizeX],["طريق","6",2.2,1]);
    assert.ok(Math.abs(ar.baselineX-m.maxY*scale-.30)<1e-9);
    assert.ok(Math.abs(ar.baselineX-m.minY*scale-.93)<1e-9);
    const [outer,inner]=ringCAD514(e,layout);
    assert.ok(Math.abs(outer[0][0]-outer[2][0]-2.30*x)<1e-6);
    assert.ok(Math.abs(outer[0][0]-inner[0][0]-.05*x)<1e-6);
    const root={};
    renderSign2D(root,layout);
    const ink=routeStyle==="514-blue"?"00478A":"03C605";
    assert.ok(root.innerHTML.includes('r="1.125" stroke="#'+ink+'" stroke-width="0.05"'));
    assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(ink,16)+"\n"));
  }
});
