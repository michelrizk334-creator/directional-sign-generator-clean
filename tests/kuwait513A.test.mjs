import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings,sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { lines513A,plate513A } from "../js/lib/kuwait513A.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderSign2D } from "../js/components/renderSign2D.js";
import { exportDXF } from "../js/lib/exportDXF.js";
import { sarbWord } from "../js/lib/sarbText.js";
import { SARB_CAP_HEIGHT } from "../js/data/sarbEncoding.js";

for(const [routeStyle,color] of [["513B-blue","#00478A"],["513B-green","#03C605"],["513A-blue","#00478A"],["513A-green","#03C605"]]){
  test(routeStyle+" renders and exports independently of panel colour",()=>{
    for(const xHeightMM of [150,300]){
      const number=routeStyle.startsWith("513B")?"306":"40";
      const p=createProject("513A",{...defaultSettings,xHeightMM},[{...sampleDestinations[0],routeStyle,routeNumber:number}]);
      const {destinations,settings}=parseProject(JSON.stringify(p));
      const layout=generateSignLayout(destinations,settings);
      const e=layout.elements.find(el=>el.type==="route");
      assert.deepEqual([e.widthX,e.heightX],[2.5,2.5]);
      const [ar,num]=lines513A(e);
      assert.deepEqual([ar.label,num.label,num.baselineX,num.fontSizeX],["طريق",number,2.25,1]);
      if(number==="306"){
        assert.ok(Math.abs(num.widthX-2.18)<1e-6);
        assert.ok(Math.abs(num.xX-e.xX-.16)<1e-6);
        assert.ok(!layout.warnings.some(w=>w.includes("513B")));
      }
      const m=sarbWord(ar.label),scale=ar.fontSizeX/SARB_CAP_HEIGHT;
      assert.ok(Math.abs(ar.baselineX-m.maxY*scale-.25)<1e-9);
      assert.ok(Math.abs(ar.baselineX-m.minY*scale-.88)<1e-9);
      const xs=plate513A(e,layout).map(v=>v[0]);
      assert.ok(Math.abs(Math.max(...xs)-Math.min(...xs)-2.5*xHeightMM)<1e-6);
      const root={};
      renderSign2D(root,layout);
      assert.ok(root.innerHTML.includes(color)&&root.innerHTML.includes("طريق"));
      assert.ok(exportDXF(layout).replaceAll("\r","").includes("\n420\n"+parseInt(color.slice(1),16)+"\n"));
    }
  });
}
