import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { defaultSettings, sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { createProject, parseProject, projectFilename, readLibrary, saveLibraryProject, removeLibraryProject, LIBRARY_KEY } from "../js/lib/signProject.js";
import { buildStandaloneHTML, readEmbeddedProject } from "../js/lib/standaloneProject.js";

const settings={...defaultSettings,xHeightMM:315,signColor:"blue",layoutType:"4-11",arrowCitySpacingX:1.35,sharedArrowIncreaseFactor:1.8,boardThicknessX:0.7,raisedDepthX:0.09};
const destinations=sampleDestinations.map((d,i)=>({...d,english:i?"MAROTA CITY":"KAFAR SUSEH",arabic:i?"ماروتا سيتي":"كفر سوسة",routeNumber:i?"":"123",textSide:"left",showArrow:i?"no":"yes",arrowCode:i?"510-L":"506"}));
const project=createProject("Kafar – ماروتا",settings,destinations);

test("editable JSON round-trips every current input and regenerates the identical layout",()=>{
  const restored=parseProject(JSON.stringify(project));
  assert.deepEqual(restored,project);
  assert.deepEqual(generateSignLayout(restored.destinations,restored.settings),generateSignLayout(destinations,settings));
  assert.equal(projectFilename(project.name),"Kafar – ماروتا.json");
  assert.equal(projectFilename("a/b: c","html"),"a-b- c.html");
});

test("missing optional newer settings default safely; malformed/legacy layout exports do not overwrite state",()=>{
  const older=JSON.parse(JSON.stringify(project));
  delete older.settings.sharedArrowIncreaseFactor;
  assert.equal(parseProject(JSON.stringify(older)).settings.sharedArrowIncreaseFactor,1);
  for(const invalid of [
    {layout:{},model:{}},{...project,version:999},{...project,destinations:[]},
    {...project,settings:{...settings,xHeightMM:-2}},
    {...project,settings:{...settings,signColor:'"><img src=x>'}},
    {...project,settings:{...settings,sharedArrowIncreaseFactor:0.5}},
    {...project,destinations:[{...destinations[0],arrowCode:"unknown"}]}
  ]) assert.throws(()=>parseProject(JSON.stringify(invalid)));
});

test("local save, overwrite, copy, load and delete preserve independent project inputs",()=>{
  const map=new Map(),storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};
  assert.deepEqual(readLibrary(storage),[]);
  saveLibraryProject(storage,project,"A","2026-12-19T10:00:00Z");
  const modified=createProject("Renamed",settings,[{...destinations[0],english:"NEW"}]);
  saveLibraryProject(storage,modified,"A","2026-12-19T11:00:00Z");
  assert.equal(readLibrary(storage).length,1);
  saveLibraryProject(storage,project,"B");
  assert.equal(readLibrary(storage).length,2);
  assert.deepEqual(readLibrary(storage).find(e=>e.id==="A").project,modified);
  assert.deepEqual(readLibrary(storage).find(e=>e.id==="B").project,project);
  removeLibraryProject(storage,"A");
  assert.deepEqual(readLibrary(storage).map(e=>e.id),["B"]);
  map.set(LIBRARY_KEY,"broken");
  assert.throws(()=>saveLibraryProject(storage,project,"C"));
  assert.equal(map.get(LIBRARY_KEY),"broken");
});

test("standalone embeds editor modules, styles and safe JSON including script-like text",async()=>{
  const modules={};
  async function walk(directory){
    for(const entry of await readdir(directory,{withFileTypes:true})){
      const path=directory+"/"+entry.name;
      if(entry.isDirectory())await walk(path);
      else if(path.endsWith(".js"))modules[path]=await readFile(path,"utf8");
    }
  }
  await walk("js");
  const assets={html:await readFile("index.html","utf8"),css:await readFile("css/styles.css","utf8"),modules};
  const special=createProject("</script><script>alert(1)</script>",settings,destinations);
  const html=buildStandaloneHTML(assets,special);
  assert.ok(html.includes("<style>"));
  assert.ok(html.includes('type="module">import "data:text/javascript;base64,'));
  assert.ok(!html.includes('src="./js/app.js"'));
  assert.ok(!html.includes('</script><script>alert(1)</script>'));
  const embedded=html.match(/id="standalone-project">([^<]+)<\/script>/)[1];
  assert.deepEqual(readEmbeddedProject({getElementById:()=>({textContent:embedded})}),special);
  const cachedAssets=html.match(/id="standalone-editor-assets">([^<]+)<\/script>/)[1];
  assert.deepEqual(JSON.parse(cachedAssets),assets);
});

test("standalone entry boots the actual editor from embedded modules without fetching any assets",async()=>{
  const modules={};
  async function walk(directory){
    for(const entry of await readdir(directory,{withFileTypes:true})){
      const path=directory+"/"+entry.name;
      if(entry.isDirectory())await walk(path);
      else if(path.endsWith(".js"))modules[path]=await readFile(path,"utf8");
    }
  }
  await walk("js");
  const assets={html:await readFile("index.html","utf8"),css:await readFile("css/styles.css","utf8"),modules};
  const html=buildStandaloneHTML(assets,project);
  const entry=html.match(/<script type="module">import "([^"]+)";<\/script>/)[1];
  const oldDocument=globalThis.document,oldFetch=globalThis.fetch;
  const roots={};
  const control=()=>({addEventListener(type,handler){this[type]=handler;}});
  const inputPanel={querySelector(){return control();},querySelectorAll(){return [];}};
  globalThis.document={
    getElementById(id){
      if(id==="standalone-project")return {textContent:JSON.stringify(project)};
      if(id==="project-panel")return null;
      if(id==="input-panel")return inputPanel;
      return roots[id]??=control();
    },
    createElement(){return {getContext(){return null;}};}
  };
  globalThis.fetch=()=>{throw new Error("Standalone editor must not fetch");};
  try{
    await import(entry);
    assert.match(inputPanel.innerHTML,/KAFAR SUSEH/);
    assert.match(inputPanel.innerHTML,/value="1.8"/);
    assert.match(roots["sign-preview-2d"].innerHTML,/fill="#0029a6"/);
    assert.match(roots["sign-preview-2d"].innerHTML,/KAFAR/);
    assert.match(roots["sign-preview-3d"].innerHTML,/MAROTA/);
  }finally{
    if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
    globalThis.fetch=oldFetch;
  }
});

test("project controls save, copy, reload and import without changing other project files",async()=>{
  const {initProjectManager}=await import("../js/components/projectManager.js");
  const map=new Map(),storage={getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)};
  const controls={};
  function control(){
    return {value:"",textContent:"",dataset:{},children:[],
      addEventListener(type,fn){this[type]=fn;},
      replaceChildren(){this.children=[];this.value="";},
      append(option){this.children.push(option);}
    };
  }
  const root={querySelector(sel){return controls[sel]??=control();}};
  const oldWindow=globalThis.window,oldDocument=globalThis.document;
  let allow=true,confirmations=0;
  globalThis.window={localStorage:storage,confirm(){confirmations++;return allow;},prompt(){return "Copied sign";},addEventListener(){}};
  globalThis.document={createElement:control};
  let state={settings:{...settings},destinations:destinations.map(d=>({...d}))};
  try{
    const manager=initProjectManager(root,{getState:()=>state,replaceState(p){state={settings:p.settings,destinations:p.destinations};},newSign(){state={settings:defaultSettings,destinations:[{...sampleDestinations[0],english:""}]};}});
    controls["#project-name"].value="First sign";
    controls["#project-name"].input();
    controls["#save-sign"].click();
    const first=readLibrary(storage)[0];
    assert.equal(first.project.name,"First sign");
    assert.match(controls["#project-status"].textContent,/Saved on this device/);
    controls["#save-sign-as"].click();
    assert.equal(readLibrary(storage).length,2);
    const copy=readLibrary(storage).find(e=>e.id!==first.id);
    assert.equal(copy.project.name,"Copied sign");
    state.destinations[0].english="CHANGED";
    manager.markChanged();
    controls["#save-sign"].click();
    assert.equal(readLibrary(storage).find(e=>e.id===first.id).project.destinations[0].english,"KAFAR SUSEH");
    assert.equal(readLibrary(storage).find(e=>e.id===copy.id).project.destinations[0].english,"CHANGED");
    controls["#saved-signs"].value=first.id;
    controls["#load-saved-sign"].click();
    assert.equal(state.destinations[0].english,"KAFAR SUSEH");
    manager.markChanged();allow=false;
    controls["#new-sign"].click();
    assert.equal(state.destinations[0].english,"KAFAR SUSEH");
    assert.equal(confirmations,1);
    allow=true;
    controls["#new-sign"].click();
    assert.equal(state.destinations[0].english,"");
    controls["#project-file"].files=[{size:1000,text:async()=>JSON.stringify(project)}];
    await controls["#project-file"].change();
    assert.deepEqual(state.settings,project.settings);
    assert.deepEqual(state.destinations,project.destinations);
    assert.equal(controls["#project-name"].value,project.name);
    controls["#project-file"].files=[{size:1000,text:async()=>"{bad"}];
    await controls["#project-file"].change();
    assert.deepEqual(state.destinations,project.destinations);
    assert.equal(controls["#project-status"].dataset.error,"true");
  }finally{
    if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;
    if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;
  }
});


test("old shared factor migrates only to its actual arrow and new per-arrow values round-trip independently",()=>{
  const oldRows=[...destinations,{...destinations[0],id:"c",english:"THIRD",arrowCode:"511",showArrow:"yes"}];
  const old={format:"directional-sign-project",version:1,name:"Old project",settings,destinations:oldRows};
  const migrated=parseProject(JSON.stringify(old));
  assert.deepEqual(migrated.destinations.map(d=>d.arrowIncreaseFactor),[1.8,1,1]);
  assert.deepEqual(generateSignLayout(migrated.destinations,migrated.settings),generateSignLayout(oldRows,settings));
  const changed=createProject("New project",settings,migrated.destinations.map((d,i)=>({...d,arrowIncreaseFactor:[1.25,4,2.8][i]})));
  assert.deepEqual(parseProject(JSON.stringify(changed)),changed);
  for(const invalid of [0.5,-1,"2",null])assert.throws(()=>createProject("Invalid",settings,[{...destinations[0],arrowIncreaseFactor:invalid}]));
});
