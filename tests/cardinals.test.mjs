import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { cardinals,cardinalCAD } from "../js/lib/kuwaitCardinals.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";

for(const c of cardinals)test(c.key,()=>{
 for(const textSide of ["left","right"])for(const routeNumber of ["","40"]){
  const p=createProject("Test",defaultSettings,[{...sampleDestinations[0],textSide,cardinal:c.key,routeStyle:"513A-blue",routeNumber}]);
  const {destinations,settings}=parseProject(JSON.stringify(p));
  const layout=generateSignLayout(destinations,settings);
  const e=layout.elements.find(el=>el.routeStyle===c.key);
  assert.deepEqual([e.widthX,e.heightX],[5,2]);
  assert.ok(e.xX>=.749 && e.xX+5<=layout.widthX-.749);
  if(routeNumber){
    const r=layout.elements.find(el=>el.routeStyle==="513A-blue");
    assert.ok(Math.abs(Math.max(e.xX,r.xX)-Math.min(e.xX+5,r.xX+2.5)-.5)<1e-6);
  }
  const [,d]=cardinalCAD(e,layout);
  assert.ok(Math.abs(d[1][0]-d[0][0]-.1*layout.xHeightMM)<1e-6);
  const root={};
  renderSign2D(root,layout);
  assert.ok(root.innerHTML.includes(c.ar)&&root.innerHTML.includes(c.ink));
  assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(c.ink.slice(1),16)+"\n"));
 }
});
