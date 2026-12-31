import { fuelShapes } from "./kuwait532.js";
import { roundedRectangle } from "./cadGeometry.js";
import { marker513A } from "./kuwait513A.js";

export const mosqueMM=600;
export const mosqueStyles=["530-blue","530-green"];
export const mosqueInk=style=>mosqueStyles.includes(style)?marker513A.inks[style.replace("530","513A")]:null;

// Trace in the drawing's 184-unit outer frame, origin at its top left.
const box=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
function arch(radius,y,bottom){
  return [[92-radius,bottom],...Array.from({length:49},(_,i)=>{
    const t=Math.PI*i/48;
    return [92-radius*Math.cos(t),y-radius*Math.sin(t)];
  }),[92+radius,bottom]];
}
const shapes=[
  [box(31,98,122,71),box(44,117,17.5,16),box(122.5,117,17.5,16),arch(13,126,153)],
  [arch(46.5,85.5,94)],
  [[[90,39],[90,36],[87,36],[87,31],[90,31],[90,27],[94,27],[94,31],[97,31],[97,36],[94,36],[94,39]]],
  [[[92,15],[89,16],[87.5,18],[87,21],[88,23],[90,25],[94,26],[97,24],[98,22],[95,23],[92,22],[90.5,20],[90.5,18]]]
];
// 531 shares the 530 plate. Fit two circular arcs through the tips and
// left extrema in the same 184-unit frame. CAD uses two bulges per arc.
export const crescentStyles=["531-blue","531-green"];
export const crescentInk=style=>crescentStyles.includes(style)?marker513A.inks[style.replace("531","513A")]:null;
export const fuelStyles=["532-blue","532-green"];
export const fuelInk=style=>fuelStyles.includes(style)?marker513A.inks[style.replace("532","513A")]:null;
// 533 open jaw and round-ended handle traced in the shared 184-unit frame.
const wrench=[[83.5,25],[85.5,40],[92,41.5],[99,38],[97,23]];
function bend(a,b,c,d,x,y){
  const [u,v]=wrench.at(-1);
  for(let i=1;i<=16;i++){
    const t=i/16,s=1-t;
    wrench.push([u*s**3+3*a*s*s*t+3*c*s*t*t+x*t**3,v*s**3+3*b*s*s*t+3*d*s*t*t+y*t**3]);
  }
}
bend(106,25,111,32,111,40);
bend(111,49,99,51,99,58);
wrench.push([99,155]);
bend(99,163,85,163,85,155);
wrench.push([85,58]);
bend(85,51,73.5,50,73.5,41);
bend(73.5,34,78,28,83.5,25);
wrench.pop(); // Closed by the SVG and CAD renderers.
export const repairStyles=["533-blue","533-green"];
export const repairInk=style=>repairStyles.includes(style)?marker513A.inks[style.replace("533","513A")]:null;
// 534 lodging. Coordinates traced in the shared 184-unit service frame.
const bed=[[15,57],[27,57],[27,92],[157,92],[157,71],[169,71],[169,120],
  [157,120],[157,108],[27,108],[27,120],[15,120]];
const head=Array.from({length:64},(_,i)=>[41+9*Math.cos(i*Math.PI/32),78+9*Math.sin(i*Math.PI/32)]);
const cover=[70,137].flatMap((center,j)=>Array.from({length:17},(_,i)=>{
  const t=Math.PI+(j+i/16)*Math.PI/2;
  return [center+15*Math.cos(t),87.5+15*Math.sin(t)];
}));
const lodgingShapes=[[bed],[head],[cover]];
export const lodgingStyles=["534-blue","534-green"];
export const lodgingInk=style=>lodgingStyles.includes(style)?marker513A.inks[style.replace("534","513A")]:null;
// 535 restaurant. The utensils are openings in the coloured disc.
const disc=Array.from({length:160},(_,i)=>[92+77*Math.cos(i*Math.PI/80),92+77*Math.sin(i*Math.PI/80)]);
const handleEnd=x=>Array.from({length:17},(_,i)=>[x+4*Math.cos(i*Math.PI/16),159+4*Math.sin(i*Math.PI/16)]);
const knife=[[87,25],...handleEnd(83),[79,91],[78.7,87],[78,84],[76.5,81],[74,78],[73,75],[72.5,72],
  [72.5,32],[73,29.5],[74,28],[76,26.5],[79,25.5],[83,25]];
const fork=[[94,54],[99,25],[100,25],[99.5,56],[102,56],[103.5,25],[104.5,25],
  [105,56],[107,56],[107.5,25],[108.5,25],[110,56],[112.5,56],[112,25],[113,25],
  [118,54],[118,58],[117.5,62],[116,65],[114,68],[110,71],...handleEnd(106),
  [102,71],[98,68],[96,65],[94.5,62],[94,58]];
const restaurantShapes=[[disc,knife,fork]];
export const restaurantStyles=["535-blue","535-green"];
export const restaurantInk=style=>restaurantStyles.includes(style)?marker513A.inks[style.replace("535","513A")]:null;
// 536 cup and saucer traced in the common 184-unit service frame.
const cupSide=Array.from({length:33},(_,i)=>{
  const t=i/32;
  return [129-11*t*t,46+86*t];
});
const cup=[...cupSide,[146,132],[129,145],[54,145],[36.5,132],
  ...cupSide.slice().reverse().map(([x,y])=>[183-x,y])];
export const refreshmentsStyles=["536-blue","536-green"];
export const refreshmentsInk=style=>refreshmentsStyles.includes(style)?marker513A.inks[style.replace("536","513A")]:null;
// 537 H inferred from the grid: 400 by 500 mm, 100 mm strokes.
const hospitalH=[[1,.5],[2,.5],[2,2.5],[4,2.5],[4,.5],[5,.5],
  [5,5.5],[4,5.5],[4,3.5],[2,3.5],[2,5.5],[1,5.5]].map(([u,v])=>[184*u/6,184*v/6]);
export const hospitalStyles=["537-blue","537-green"];
export const hospitalInk=style=>hospitalStyles.includes(style)?marker513A.inks[style.replace("537","513A")]:null;
export const symbolInk=style=>hospitalInk(style)||refreshmentsInk(style)||restaurantInk(style)||lodgingInk(style)||repairInk(style)||fuelInk(style)||crescentInk(style)||mosqueInk(style);
const symbolShapes=e=>hospitalInk(e.routeStyle)?[[hospitalH]]:refreshmentsInk(e.routeStyle)?[[cup]]:restaurantInk(e.routeStyle)?restaurantShapes:lodgingInk(e.routeStyle)?lodgingShapes:repairInk(e.routeStyle)?[[wrench]]:fuelInk(e.routeStyle)?fuelShapes:shapes;
const arcRadius=span=>(span*span+46*46)/(2*span);
const outer=arcRadius(123),inner=arcRadius(95);
const crescentPath=`M154 46 A${outer} ${outer} 0 1 0 154 138 A${inner} ${inner} 0 1 1 154 46Z`;
export function symbolSVG(e,ink){
  const crescent=crescentInk(e.routeStyle);
  const paths=crescent?crescentPath:symbolShapes(e).map(loops=>loops.map(loop=>"M"+loop.map(p=>p.join(",")).join("L")+"Z").join("")).join("");
  return `<g data-route="${e.routeStyle.slice(0,3)}" transform="translate(${e.xX} ${e.yX}) scale(${e.widthX/184})"><rect width="184" height="184" rx="16" fill="${ink}"/><rect x="4" y="4" width="176" height="176" rx="12" fill="white"/><path fill="${ink}" fill-rule="evenodd" d="${paths}"/></g>`;
}
export function symbolCAD(e,layout){
  const x=layout.xHeightMM,left=e.xX*x,top=(layout.heightX-e.yX)*x,k=mosqueMM/184;
  const rect=d=>roundedRectangle(left+d*k,top-mosqueMM+d*k,mosqueMM-2*d*k,mosqueMM-2*d*k,(16-d)*k);
  if(crescentInk(e.routeStyle)){
    const a=Math.tan(Math.atan2(123,46)/2),b=-Math.tan(Math.atan2(95,46)/2);
    const loop=[[154,46,a],[31,92,a],[154,138,b],[59,92,b]].map(([u,v,t])=>[left+u*k,top-v*k,t]);
    return {face:rect(0),details:[[rect(0),rect(4)],[loop]]};
  }
  return {face:rect(0),details:[[rect(0),rect(4)],...symbolShapes(e).map(loops=>loops.map(loop=>loop.map(([u,v])=>[left+u*k,top-v*k,0])))]};
}
