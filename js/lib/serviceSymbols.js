import { airport } from "./kuwait519.js";
import { mosqueMM } from "./kuwait530.js";

// Legacy field order matches the original placement order from the route outwards.
export const services=[
  ["519","airport","Airport"],["530","mosque","Mosque"],["531","crescent","Crescent"],
  ["532","fuel","Fuel station"],["533","repair","Repair service"],["534","lodging","Lodging"],
  ["535","restaurant","Restaurant"],["536","refreshments","Refreshments"],
  ["537","hospital","Hospital"],["538","picnic","Picnic area"],["539","camping","Camping"],["540","telephone","Telephone"],["541","seatbelt","Seat belt"]
].map(([code,field,name])=>({code,field,name}));

export function serviceStyles(d){
  if(d.services===undefined){
    return services.flatMap(({field,code})=>{
      const value=d[field];
      if(value===undefined||value==="none")return [];
      if(value!==code+"-blue"&&value!==code+"-green")throw Error("Invalid service symbol for "+field);
      return [value];
    });
  }
  if(!Array.isArray(d.services)||!d.services.every(v=>services.some(s=>v===s.code+"-blue"||v===s.code+"-green")))
    throw Error("Invalid service symbol or colour.");
  return d.services.slice();
}

export function serviceLayout(d,x,initialWidth,gap){
  let width=initialWidth,height=0;
  const counts=new Map();
  const items=serviceStyles(d).map(style=>{
    const {code,name,field}=services.find(s=>s.code===style.slice(0,3));
    const side=code==="519"?airport.side:mosqueMM/x;
    const offset=width+(width?gap:0);
    width=offset+side;
    height=Math.max(height,side);
    const n=(counts.get(field)||0)+1;
    counts.set(field,n);
    return {style,name,side,offset,key:n===1?field:field+"-"+n};
  });
  return {width,height,items};
}
