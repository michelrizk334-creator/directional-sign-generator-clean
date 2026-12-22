// Read the original, locally selected font files without uploading, bundling,
// converting or modifying the font files. Only the visible word is rendered.
function reader(buffer){
  const v=new DataView(buffer);
  if(v.byteLength>5000000)throw Error("Font file too large.");
  return {v,u8:p=>v.getUint8(p),i8:p=>v.getInt8(p),u16:p=>v.getUint16(p),i16:p=>v.getInt16(p),u32:p=>v.getUint32(p)};
}
const f=n=>Number(n.toFixed(4));

export function readSarbSHX(buffer){
  const {v,u8,i8}=reader(buffer);
  const bytes=new Uint8Array(buffer);
  const magic=new TextDecoder().decode(bytes.subarray(0,24));
  if(magic!=="AutoCAD-86 shapes 1.0\r\n\x1a")throw Error("Expected the supplied SARB legacy SHX font.");
  const count=v.getUint16(28,true);let offset=30+count*4;
  if(count<50||count>1000||offset>bytes.length)throw Error("Invalid SHX index.");
  const shapes=new Map();
  for(let i=0;i<count;i++){
    const index=30+i*4,id=v.getUint16(index,true),length=v.getUint16(index+2,true);
    const end=offset+length;
    if(end>bytes.length)throw Error("Truncated SHX glyph.");
    let p=offset;while(p<end&&u8(p)!==0)p++;
    if(p===end)throw Error("Invalid SHX record.");
    shapes.set(id,[p+1,end]);offset=end;
  }
  if(new TextDecoder().decode(bytes.subarray(offset,offset+3))!=="EOF")throw Error("Invalid SHX terminator.");
  const glyphs=new Map();
  function glyph(code){
    if(glyphs.has(code))return glyphs.get(code);
    let x=0,y=0,pen=true,ops=0,path=[],stack=[];
    function run(id,depth){
      if(depth>12||!shapes.has(id))throw Error("Unsupported SHX subshape.");
      const [start,end]=shapes.get(id);let p=start;pen=true;
      function next(){if(p>=end||++ops>50000)throw Error("Invalid SHX glyph.");return u8(p++);}
      function signed(){const n=next();return n>127?n-256:n;}
      function move(dx,dy){const x0=x,y0=y;x+=dx;y+=dy;if(pen)path.push('M'+f(x0)+' '+f(y0)+'L'+f(x)+' '+f(y));}
      while(p<end){
        const op=next();
        if(op===0)return;
        if(op===1)pen=true;
        else if(op===2)pen=false;
        else if(op===5)stack.push([x,y]);
        else if(op===6){if(!stack.length)throw Error("Invalid SHX stack.");[x,y]=stack.pop();}
        else if(op===7)run(next(),depth+1);
        else if(op===8)move(signed(),signed());
        else if(op===9){for(;;){const dx=signed(),dy=signed();if(!dx&&!dy)break;move(dx,dy);}}
        else throw Error("This SHX variant is not supported.");
      }
    }
    run(code,0);
    const result={path:path.join(""),advance:x};
    glyphs.set(code,result);return result;
  }
  // Validate the specific right-to-left font, not any SHX with the same name.
  if(glyph(72).advance!==-61||glyph(114).advance!==-81||glyph(104).advance!==-54)throw Error("This is not the matching SARB font.");
  return {glyph};
}

export function readSansTTF(buffer){
  const {v,u8,i8,u16,i16,u32}=reader(buffer);
  if(u32(0)!==0x00010000)throw Error("Expected a TrueType font.");
  const tables=new Map(),count=u16(4);
  if(count>100)throw Error("Invalid font table directory.");
  for(let i=0;i<count;i++){
    const p=12+i*16,tag=String.fromCharCode(u8(p),u8(p+1),u8(p+2),u8(p+3)),start=u32(p+8),length=u32(p+12);
    if(start+length>v.byteLength)throw Error("Invalid font table.");
    tables.set(tag,[start,length]);
  }
  const table=name=>{if(!tables.has(name))throw Error("Missing TrueType table.");return tables.get(name)[0];};
  const cmap=table("cmap"),head=table("head"),loca=table("loca"),glyf=table("glyf"),hmtx=table("hmtx"),hhea=table("hhea"),maxp=table("maxp");
  const name=table("name"),names=new Uint8Array(buffer,name,tables.get("name")[1]);
  // Match the supplied symbol-encoded face; do not accidentally load any TTF.
  const nameText=new TextDecoder("utf-16be").decode(names);
  const nameAscii=new TextDecoder("latin1").decode(names);
  if(!nameText.includes("SansSerif")&&!nameAscii.includes("SansSerif")&&!nameAscii.replace(/\0/g,"").includes("SansSerif"))throw Error("Choose SANSSB__.TTF (SansSerif Bold).");
  let map=-1;
  for(let i=0;i<u16(cmap+2);i++){
    const p=cmap+4+i*8,sub=cmap+u32(p+4);
    if(u16(p)===3&&u16(p+2)===0&&u16(sub)===4){map=sub;break;}
  }
  if(map<0)throw Error("Expected the SansSerif symbol character map.");
  const segCount=u16(map+6)/2,ends=map+14,starts=ends+2*segCount+2,deltas=starts+2*segCount,ranges=deltas+2*segCount;
  function lookup(c){
    const code=0xf000+c;
    for(let i=0;i<segCount;i++)if(code<=u16(ends+2*i)){
      const first=u16(starts+2*i);if(code<first)return 0;
      const delta=i16(deltas+2*i),range=u16(ranges+2*i);
      if(!range)return (code+delta)&65535;
      const id=u16(ranges+2*i+range+2*(code-first));return id?(id+delta)&65535:0;
    }
    return 0;
  }
  const long=i16(head+50)===1,num=u16(maxp+4),nMetrics=u16(hhea+34),unitsPerEm=u16(head+18),cache=new Map();
  const loc=id=>long?u32(loca+id*4):2*u16(loca+id*2);
  function glyph(c){
    if(cache.has(c))return cache.get(c);
    const id=lookup(c.codePointAt(0));
    if(!id||id>=num)return null;
    const start=glyf+loc(id),end=glyf+loc(id+1),advance=u16(hmtx+4*Math.min(id,nMetrics-1));
    if(start===end)return {path:"",advance,minX:0,minY:0,maxX:0,maxY:0};
    const contours=i16(start);
    if(contours<1||contours>100)return null; // composite glyphs: explicit fallback
    const minX=i16(start+2),minY=i16(start+4),maxX=i16(start+6),maxY=i16(start+8);
    let p=start+10;const ends=[];for(let i=0;i<contours;i++,p+=2)ends.push(u16(p));
    const n=ends.at(-1)+1;if(n>10000)throw Error("Too many glyph points.");
    p+=2+u16(p);const flags=[];
    while(flags.length<n){const flag=u8(p++);flags.push(flag);if(flag&8){let repeat=u8(p++);while(repeat--)flags.push(flag);}}
    if(flags.length!==n)throw Error("Invalid glyph flags.");
    const pts=[];let x=0,y=0;
    for(const flag of flags){x+=flag&2?(flag&16?1:-1)*u8(p++):flag&16?0:(p+=2,i16(p-2));pts.push({x,on:!!(flag&1)});}
    for(let i=0;i<n;i++){const flag=flags[i];y+=flag&4?(flag&32?1:-1)*u8(p++):flag&32?0:(p+=2,i16(p-2));pts[i].y=y;}
    if(p>end)throw Error("Truncated glyph points.");
    const midpoint=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,on:true});
    const pair=a=>f(a.x)+" "+f(a.y);
    let path="",first=0;
    for(const last of ends){
      const seq=pts.slice(first,last+1);first=last+1;
      const start=seq[0].on?seq.shift():seq.at(-1).on?seq.pop():midpoint(seq[0],seq.at(-1));
      path+="M"+pair(start);
      let index=0;
      while(index<seq.length){
        const a=seq[index++];
        if(a.on)path+="L"+pair(a);
        else{
          const b=seq[index]||start,finish=b.on?b:midpoint(a,b);
          path+="Q"+pair(a)+" "+pair(finish);
          if(b.on)index++;
        }
      }
      path+="Z";
    }
    const result={path,advance,minX,minY,maxX,maxY};cache.set(c,result);return result;
  }
  const cap=glyph("H");
  if(!cap||!cap.path||unitsPerEm!==1000)throw Error("The font is not the supplied SansSerif Bold.");
  return {glyph,capHeight:cap.maxY-cap.minY};
}
