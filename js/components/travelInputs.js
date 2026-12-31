import { travelOptions, arrangements } from "../lib/travelServices.js";

export function typeSelector(travel){
  return `<label style="grid-column:1/-1"><span style="font-size:1.25rem">Sign type</span>
    <select id="sign-type"><option value="directional">Directional Sign</option>
    <option value="travel" ${travel?"selected":""}>Travel Services</option></select></label>`;
}
const option=(value,label,selected)=>`<option value="${value}" ${value===selected?"selected":""}>${label}</option>`;
const colors=value=>option("green","Green",value)+option("blue","Blue",value);
export function renderTravel(root,state,handlers){
  const s=state.settings,n=s.symbols.length;
  const fields=[["xHeightMM","x for thickness and extrusion (mm)",1],["boardThicknessX","Panel thickness (x)",0],
    ["raisedDepthX","Letter extrusion (x)",0],["shapeDepthX","Symbol extrusion (x)",0],["borderDepthX","White border extrusion (x)",0]];
  root.innerHTML=`<div class="panel-heading"><p class="eyebrow">Input</p><h2>Travel Services</h2>
    <p>Choose symbols in reading order, from left to right and top to bottom.</p></div>
    <div class="settings-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))">
    <label style="grid-column:1/-1"><span style="font-size:1.25rem">Highway code</span><select id="highway-code"><option>Kuwait Code</option></select></label>
    ${typeSelector(true)}
    <label>Number of symbols<select id="travel-count">${[1,2,3,4,5,6].map(i=>option(i,i,n)).join("")}</select></label>
    <label>Arrangement<select id="travel-columns">${arrangements[n].map(c=>option(c,
      n===5?"3 + 2 centred":n===1?"Single":c===n?"Horizontal":c===1?"Vertical":c+" columns × "+n/c+" rows",s.columns)).join("")}</select></label>
    <label>Panel colour<select id="travel-color">${colors(s.signColor)}</select></label>
    </div>
    <h3>Service symbols</h3>
    <div class="settings-grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)">${s.symbols.map((v,i)=>`
      <label>Symbol ${i+1}<select data-travel-code="${i}">${travelOptions.map(o=>option(o.code,o.code+" – "+o.name,v.slice(0,3))).join("")}</select></label>
      <label>Colour ${i+1}<select data-travel-ink="${i}">${colors(v.slice(4))}</select></label>`).join("")}</div>
    <h3>Panel and extrusion</h3>
    <p>Each tile stays 600 × 600 mm. Travel Services exports need no fonts. Letter depth does not affect these symbols.</p>
    <div class="settings-grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr))">${fields.map(([key,label,min])=>`<label>${label}<input type="number" min="${min}" step="any" id="travel-${key}" value="${s[key]}"></label>`).join("")}</div>`;
  const on=(id,fn)=>root.querySelector("#"+id).addEventListener("change",e=>fn(e.target.value,e.target));
  on("sign-type",handlers.switchType);
  on("travel-count",raw=>{
    const count=Number(raw);
    const symbols=state.settings.symbols.slice(0,count);
    while(symbols.length<count){
      const next=travelOptions.find(o=>!symbols.some(v=>v.startsWith(o.code+"-")));
      symbols.push(next.code+"-"+state.settings.signColor);
    }
    handlers.updateSettings({symbols,columns:arrangements[count][0]},true);
  });
  on("travel-columns",v=>handlers.updateSettings({columns:Number(v)}));
  on("travel-color",v=>handlers.updateSettings({signColor:v}));
  for(const [key,,min] of fields)on("travel-"+key,(v,input)=>{
    if(v.trim()&&Number.isFinite(+v)&&+v>=min)handlers.updateSettings({[key]:+v});
    else input.value=state.settings[key];
  });
  root.querySelectorAll("[data-travel-code],[data-travel-ink]").forEach(el=>el.addEventListener("change",()=>{
    const symbols=state.settings.symbols.slice(),i=Number(el.dataset.travelCode??el.dataset.travelInk);
    const [code,ink]=symbols[i].split("-");
    symbols[i]=el.dataset.travelCode!==undefined?el.value+"-"+ink:code+"-"+el.value;
    handlers.updateSettings({symbols});
  }));
}
