import test from "node:test";
import assert from "node:assert/strict";
import { createCivil3DPackage, zipStored } from "../js/lib/civil3dPackage.js";
import { createProject } from "../js/lib/signProject.js";
import { defaultSettings, sampleDestinations } from "../js/data/sampleSign.js";
import { generateSignLayout } from "../js/lib/generateSignLayout.js";
import { exportDXF } from "../js/lib/exportDXF.js";
function readStored(bytes){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const files=new Map();let o=0;
  while(v.getUint32(o,true)===0x04034b50){
    assert.equal(v.getUint16(o+8,true),0);
    const size=v.getUint32(o+18,true),len=v.getUint16(o+26,true),extra=v.getUint16(o+28,true);
    const name=new TextDecoder().decode(bytes.slice(o+30,o+30+len));
    const start=o+30+len+extra;
    files.set(name,bytes.slice(start,start+size));o=start+size;
  }
  assert.equal(v.getUint32(o,true),0x02014b50);
  assert.equal(v.getUint32(bytes.length-22,true),0x06054b50);
  assert.equal(v.getUint32(bytes.length-6,true),o);
  assert.equal(v.getUint16(bytes.length-12,true),files.size);
  return files;
}
test("Civil 3D package preserves original DXF and project and local font bytes",()=>{
  const p=createProject("Test sign",defaultSettings,sampleDestinations);
  const layout=generateSignLayout(p.destinations,p.settings);
  const en=Uint8Array.of(0,1,2,255),ar=Uint8Array.of(4,5,6);
  const files=readStored(createCivil3DPackage(layout,p,[{name:"sanssb__.ttf",bytes:en},{name:"sarb.shx",bytes:ar}]));
  assert.equal(files.size,5);
  assert.equal(new TextDecoder().decode(files.get("directional-sign.dxf")),exportDXF(layout));
  assert.deepEqual(JSON.parse(new TextDecoder().decode(files.get("sign-project.json"))),p);
  assert.deepEqual(files.get("sanssb__.ttf"),en);
  assert.deepEqual(files.get("sarb.shx"),ar);
});
test("ZIP rejects duplicate and unsafe filenames",()=>{
  const bytes=new Uint8Array(0);
  assert.throws(()=>zipStored([{name:"../evil",bytes}]));
  assert.throws(()=>zipStored([{name:"a",bytes},{name:"A",bytes}]));
});
