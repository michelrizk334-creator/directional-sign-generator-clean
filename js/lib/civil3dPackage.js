import { exportDXF } from "./exportDXF.js";
import { buildSolidProfiles, serializeSolidProfiles } from "./exportSolidProfiles.js";

const encoder = new TextEncoder();
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let i=0;i<8;i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function header(length) {
  const bytes = new Uint8Array(length);
  const view = new DataView(bytes.buffer);
  return {bytes, s:(i,n)=>view.setUint16(i,n,true), l:(i,n)=>view.setUint32(i,n,true)};
}
// ZIP32, stored entries, UTF-8 names, standard CRC and central directory.
export function zipStored(entries) {
  const local=[], central=[];
  let offset=0, directorySize=0;
  if(entries.length>65535) throw new Error("Too many package files.");
  const names=new Set();
  for (const {name,bytes} of entries) {
    if(!/^[A-Za-z0-9_.-]+$/.test(name)||name==="."||name===".."||names.has(name.toLowerCase())) throw new Error("Invalid package entry.");
    names.add(name.toLowerCase());
    const n=encoder.encode(name); const crc=crc32(bytes);
    const h=header(30); h.l(0,0x04034b50);h.s(4,20);h.s(6,0x800);h.s(12,0x21);h.l(14,crc);h.l(18,bytes.length);h.l(22,bytes.length);h.s(26,n.length);
    const c=header(46); c.l(0,0x02014b50);c.s(4,20);c.s(6,20);c.s(8,0x800);c.s(14,0x21);c.l(16,crc);c.l(20,bytes.length);c.l(24,bytes.length);c.s(28,n.length);c.l(42,offset);
    local.push(h.bytes,n,bytes); central.push(c.bytes,n);
    offset+=30+n.length+bytes.length;directorySize+=46+n.length;
    if(offset+directorySize+22>0xffffffff)throw new Error("Package too large.");
  }
  const end=header(22);end.l(0,0x06054b50);end.s(8,entries.length);end.s(10,entries.length);end.l(12,directorySize);end.l(16,offset);
  const out=new Uint8Array(offset+directorySize+22);let pos=0;
  for(const b of [...local,...central,end.bytes]){out.set(b,pos);pos+=b.length;}
  return out;
}
export function createCivil3DPackage(layout,project,fonts=[]) {
  const entries=[
    {name:"directional-sign.dxf",bytes:encoder.encode(exportDXF(layout))},
    {name:"sign-project.json",bytes:encoder.encode(JSON.stringify(project,null,2))},
    {name:"README.txt",bytes:encoder.encode("Directional Sign - Civil 3D package\r\nUse NETLOAD with the DLL matching your Civil 3D year, then IMPORTSIGN. Select this ZIP and choose a new DWG filename. The DLL saves a separate DWG in millimetres. It does not edit the current drawing.\r\nFonts are user-supplied licensed files. Install sanssb__.ttf in Windows and add the folder containing sarb.shx to AutoCAD's Support File Search Path if required. Do not redistribute fonts without permission.\r\nThe JSON file can be opened in the sign generator to edit the inputs.\r\n")}
  ];
  for(const f of fonts){
    const name=f.name.toLowerCase();
    if(name!=="sanssb__.ttf"&&name!=="sarb.shx")throw new Error("Unexpected font.");
    entries.push({name,bytes:f.bytes});
  }
  return zipStored(entries);
}
export function downloadPackage(filename, bytes) {
  const url=URL.createObjectURL(new Blob([bytes],{type:"application/zip"}));
  const a=document.createElement("a");a.href=url;a.download=filename;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

// Deliberately omit the 2D DXF: an old importer must reject this package
// rather than silently return a flat drawing. Fonts stay on the user's device.
export function createCivil3DModelPackage(layout,project,fonts=[]){
  const recipe=serializeSolidProfiles(buildSolidProfiles(layout,fonts));
  return zipStored([
    {name:"directional-sign-3d.txt",bytes:encoder.encode(recipe)},
    {name:"sign-project.json",bytes:encoder.encode(JSON.stringify(project,null,2))},
    {name:"README.txt",bytes:encoder.encode("Use the updated DirectionalSignImporter DLL and IMPORTSIGN. Select this ZIP; save a new native 3D DWG. Millimetres: panel back at Z=0, panel front at Z=panel thickness. Raised profiles start on the front. Zero depth gives a flat region. Text is traced geometry, not editable CAD text; edit the project JSON in the sign generator. No fonts are needed to display the 3D geometry. Nominal dimensions exclude the optional coloured rim. Inspect the sign before engineering use.")}
  ]);
}
