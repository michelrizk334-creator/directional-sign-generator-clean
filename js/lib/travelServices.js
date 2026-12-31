import { services } from "../data/serviceCatalog.js";
import { SIGN_COLORS } from "../data/signColors.js";

export const travelOptions=services.filter(s=>Number(s.code)>=530&&Number(s.code)<=541);
export const arrangements={
  1:[1],2:[2,1],3:[3,1],4:[2,4],5:[3],6:[3,2]
};
export function newTravel(defaultSettings){
  return {settings:{...defaultSettings,signType:"travel",columns:3,
    symbols:["530-green","532-green","535-green","534-green","537-green","540-green"]},destinations:[]};
}
export function travelFields(s){
  const symbols=s.symbols;
  if(!Array.isArray(symbols)||symbols.length<1||symbols.length>6||
    !arrangements[symbols.length].includes(s.columns)||
    !symbols.every(v=>travelOptions.some(o=>v===o.code+"-blue"||v===o.code+"-green")))
    throw Error("Choose 1–6 Travel Services symbols and a valid arrangement.");
  return {signType:"travel",columns:s.columns,symbols:symbols.slice()};
}

export function travelLayout(s){
  const {symbols,columns}=travelFields(s);
  const rows=Math.ceil(symbols.length/columns);
  const x=s.xHeightMM;
  const widthMM=300+columns*600+(columns-1)*150;
  const heightMM=300+rows*600+(rows-1)*100;
  const elements=symbols.map((style,i)=>{
    const row=Math.floor(i/columns),col=i%columns;
    const count=Math.min(columns,symbols.length-row*columns);
    const left=150+375*(columns-count)+750*col;
    const label=travelOptions.find(o=>o.code===style.slice(0,3)).name;
    return {id:"travel-"+i,type:"route",routeStyle:style,label,
      xX:left/x,yX:(150+700*row)/x,widthX:600/x,heightX:600/x,
      symbolBorderMM:15,raisedDepthX:s.shapeDepthX};
  });
  return {layoutType:"Travel Services · "+(symbols.length===5?"3 + 2":columns+" × "+rows),
    signType:"travel",widthMM,heightMM,widthX:widthMM/x,heightX:heightMM/x,xHeightMM:x,
    signColor:s.signColor,backgroundHex:SIGN_COLORS[s.signColor].face,
    borderWidthX:50/x,cornerRadiusX:100/x,outerRimX:0,
    boardThicknessX:s.boardThicknessX,boardThicknessMM:s.boardThicknessX*x,
    raisedDepthX:s.raisedDepthX,raisedDepthMM:s.raisedDepthX*x,
    shapeDepthX:s.shapeDepthX,borderDepthX:s.borderDepthX,rowHeightX:600/x,elements,warnings:[]};
}
