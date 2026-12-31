import test from "node:test";
import assert from "node:assert/strict";
import { defaultSettings, sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { createProject,parseProject } from "../js/lib/signProject.js";
import { renderInputs } from "../js/components/renderInputs.js";

test("old combined services preserve colours, order and spacing after save",()=>{
  const d={...sampleDestinations[0],airport:"519-green",hospital:"537-blue",picnic:"538-green"};
  const legacy=createProject("Old",defaultSettings,[d]);
  delete legacy.destinations[0].services;
  Object.assign(legacy.destinations[0],d);
  const p=parseProject(JSON.stringify(legacy));
  assert.deepEqual(p.destinations[0].services,["519-green","537-blue","538-green"]);
  const layout=generateSignLayout(p.destinations,p.settings);
  assert.deepEqual(layout,generateSignLayout([d],p.settings));
  const items=layout.elements.filter(e=>p.destinations[0].services.includes(e.routeStyle));
  assert.equal(items.length,3);
  for(let i=1;i<3;i++)assert.ok(Math.abs(Math.max(items[i].xX,items[i-1].xX)-Math.min(...items.slice(i-1,i+1).map(e=>e.xX+e.widthX))-.5)<1e-6);
  assert.deepEqual(parseProject(JSON.stringify(p)),p);
});

test("one selector, add a second, change colour, remove, and clear",()=>{
  const panel={dataset:{services:"0"},querySelectorAll:()=>[],addEventListener(k,v){this[k]=v;}};
  const root={querySelector:()=>({addEventListener(){}}),querySelectorAll:q=>q==="[data-services]"?[panel]:[]};
  const d={...sampleDestinations[0]};
  renderInputs(root,{settings:defaultSettings,destinations:[d]},{updateDestination(i,k,v){d[k]=v;}});
  assert.equal(root.innerHTML.match(/data-service="code"/g).length,1);
  assert.equal(root.innerHTML.match(/<option value="5(?:19|3[0-9]|4[01])"/g).length,13);
  const change=(row,service,value)=>panel.change({target:{dataset:{row,service},value}});
  const click=i=>panel.click({target:{hasAttribute:k=>k===(i===undefined?"data-add-service":"data-remove-service"),dataset:{removeService:i}}});
  change(0,"code","538");change(0,"color","green");click();change(1,"code","519");
  assert.deepEqual(d.services,["538-green","519-blue"]);
  click(0);assert.deepEqual(d.services,["519-blue"]);
  change(0,"code","");assert.deepEqual(d.services,[]);
});
