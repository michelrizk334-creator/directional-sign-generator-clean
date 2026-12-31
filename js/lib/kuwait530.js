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
// 530 finial: open crescent, narrow support, separate plinth and dome foot.
// Keep the stacked pieces distinct, including in the extruded profiles.
function moonArc(cx,cy,r,start,end){
  return Array.from({length:49},(_,i)=>{
    const t=(start+(end-start)*i/48)*Math.PI/180;
    return [cx+r*Math.cos(t),cy+r*Math.sin(t)];
  });
}
const moon=[
  ...moonArc(92,19,5.25,-93,-321),
  ...moonArc(94.1,17.93,4.802,69.4,236.6)
];
const shapes=[
  [box(31,98,122,71),box(44,117,17.5,16),box(122.5,117,17.5,16),arch(13,126,153)],
  [arch(46.5,85.5,94)],
  [box(90.55,35.6,2.9,3.3)],
  [box(87.5,30.4,9,4.3)],
  [box(89.6,25.2,4.8,4.2)],
  [moon]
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
// 538 picnic table, ground line and palm form one continuous silhouette.
// Coordinates follow the reference grid in the shared 184-unit frame.
const picnicOutline=[
  [30,169.5],[30,168],[40,168],[47,157],[30,157],[30,150.5],[39,150.5],[39,154.5],
  [48.5,154.5],[55,143],[39.5,143],[39.5,138],[83,138],[83,143],[69,143],
  [76,154.5],[84,154.5],[84,150.5],[92.5,150.5],[92.5,157],[77,157],[84,168],
  ...Array.from({length:33},(_,i)=>{const t=i/32;return [130-16*t+8*t*t,168-119*t];}),
  [116,56],[111,63],[108,71],[106,79],[103,80.5],[101,79],[101,72],[103,64],
  [107,57],[112,51],[119,46],[117,45],[108,49],[100,55],[95,61],[92,67],
  [88.5,61],[93,54],[99,49],[107,45],[116,41],[114,39],[106,40],[98,42],
  [91,47],[85,53],[84,44],[91,39],[99,36],[108,34],[119,35],[114,30],[108,27],
  [99,26],[97,22],[108,20.5],[119,26],[124,35],[126,35],[128,26],[133,19],
  [139,19.5],[140,22],[134,27],[130,35],[139,33],[153,33],[154,46],[150,46],
  [148,39],[139,38],[135,40],[145,45],[151,54],[153,66],[150,67],[147,57],
  [142,50],[134,47],[138,54],[143,62],[145.5,71],[145,79],[143,81],[140,80],
  [139.5,71],[137,62],[132,54],
  ...Array.from({length:33},(_,i)=>{const t=i/32;return [127+10*t*t,48+117*t];}),
  [139,168],[148,168],[148,169.5]
];
const picnicShapes=[[picnicOutline,[[59.5,143],[64.5,143],[71.5,154.5],[53,154.5]],
  [[51.5,157],[73,157],[79,168],[45,168]]]];
export const picnicStyles=["538-blue","538-green"];
export const picnicInk=style=>picnicStyles.includes(style)?marker513A.inks[style.replace("538","513A")]:null;
// 539 tent and triangular opening traced in the shared 184-unit frame.
const campingShapes=[[
  [[18.5,139],[18.5,129.5],[34,129.5],[92,37],[150,129.5],[165.5,129.5],[165.5,139]],
  [[68,129.5],[92,91.5],[116,129.5]]
]];
const campingInk=style=>style==="539-blue"||style==="539-green"?marker513A.inks[style.replace("539","513A")]:null;
// 540 handset traced in the 184-unit frame. The two end caps are separate.
const upperGrip=Array.from({length:33},(_,i)=>{
  const t=i/32;
  return [67.5+12.5*t*t,94.5-69*t];
});
upperGrip.push([83,22.5],[87,19.5],[92,17],[97,16],[103,15.5],[95.5,58.5],
  [92.5,59],[90,60.5],[88,63],[87,66],[86.5,69]);
const receiver=[[107,16.5],[114,18],[116,19],[117,21],[109.5,57],[108.5,59],[106,59.5],[100,58.5]];
const reflectHandset=points=>points.slice().reverse().map(([x,y])=>[x,189-y]);
const phoneShapes=[[[...upperGrip,...reflectHandset(upperGrip).slice(0,-1)]],[receiver],[reflectHandset(receiver)]];
const phoneInk=style=>style==="540-blue"||style==="540-green"?marker513A.inks[style.replace("540","513A")]:null;
// 541: leave white shoulder and lap belt channels through the silhouette.
// The projecting ends are separate profiles, avoiding overlapping CAD solids.
const beltHead=Array.from({length:49},(_,i)=>{
  const a=(126+288*i/48)*Math.PI/180;
  return [92+14.6*Math.cos(a),33.5+14.6*Math.sin(a)];
});
const seatbeltShapes=[
  [[...beltHead,[97.5,49],[97.5,58.5],[106,63],[60.5,116.5],[58,108],
    [64.5,78],[66,73],[69,69],[73,66],[87,58.5],[87,49]]],
  [[[110,66],[115,69],[118,73],[120,78],[127,108],[123.5,120],
    [113,117.5],[102,116],[91,115],[80,115],[70,116],[66,117]]],
  [[[62,121.5],[72,119],[82,118],[92,118],[102,119],[113,120.5],[122.5,123],
    [108,173],[95.5,173],[104,135],[80,135],[88.5,173],[76,173]]],
  [[[108,62.5],[124,44],[126,45.5],[110,64]]],
  [[[46,136],[59,120.5],[60,123],[47.5,138]]],
  [[[125,120.5],[139.5,126.5],[139,129],[124.5,123]]]
];
const seatbeltInk=style=>style==="541-blue"||style==="541-green"?marker513A.inks[style.replace("541","513A")]:null;
export const symbolInk=style=>seatbeltInk(style)||phoneInk(style)||campingInk(style)||picnicInk(style)||hospitalInk(style)||refreshmentsInk(style)||restaurantInk(style)||lodgingInk(style)||repairInk(style)||fuelInk(style)||crescentInk(style)||mosqueInk(style);
const symbolShapes=e=>seatbeltInk(e.routeStyle)?seatbeltShapes:phoneInk(e.routeStyle)?phoneShapes:campingInk(e.routeStyle)?campingShapes:picnicInk(e.routeStyle)?picnicShapes:hospitalInk(e.routeStyle)?[[hospitalH]]:refreshmentsInk(e.routeStyle)?[[cup]]:restaurantInk(e.routeStyle)?restaurantShapes:lodgingInk(e.routeStyle)?lodgingShapes:repairInk(e.routeStyle)?[[wrench]]:fuelInk(e.routeStyle)?fuelShapes:shapes;
const arcRadius=span=>(span*span+46*46)/(2*span);
const outer=arcRadius(123),inner=arcRadius(95);
const crescentPath=`M154 46 A${outer} ${outer} 0 1 0 154 138 A${inner} ${inner} 0 1 1 154 46Z`;
export function symbolSVG(e,ink){
  const inset=e.symbolBorderMM?e.symbolBorderMM*184/mosqueMM:4;
  const crescent=crescentInk(e.routeStyle);
  const paths=crescent?crescentPath:symbolShapes(e).map(loops=>loops.map(loop=>"M"+loop.map(p=>p.join(",")).join("L")+"Z").join("")).join("");
  return `<g data-route="${e.routeStyle.slice(0,3)}" transform="translate(${e.xX} ${e.yX}) scale(${e.widthX/184})"><rect width="184" height="184" rx="16" fill="${ink}"/><rect x="${inset}" y="${inset}" width="${184-2*inset}" height="${184-2*inset}" rx="${16-inset}" fill="white"/><path fill="${ink}" fill-rule="evenodd" d="${paths}"/></g>`;
}
export function symbolCAD(e,layout){
  const x=layout.xHeightMM,left=e.xX*x,top=(layout.heightX-e.yX)*x,k=mosqueMM/184;
  const inset=e.symbolBorderMM?e.symbolBorderMM/k:4;
  const rect=d=>roundedRectangle(left+d*k,top-mosqueMM+d*k,mosqueMM-2*d*k,mosqueMM-2*d*k,(16-d)*k);
  if(crescentInk(e.routeStyle)){
    const a=Math.tan(Math.atan2(123,46)/2),b=-Math.tan(Math.atan2(95,46)/2);
    const loop=[[154,46,a],[31,92,a],[154,138,b],[59,92,b]].map(([u,v,t])=>[left+u*k,top-v*k,t]);
    return {face:rect(0),details:[[rect(0),rect(inset)],[loop]]};
  }
  return {face:rect(0),details:[[rect(0),rect(inset)],...symbolShapes(e).map(loops=>loops.map(loop=>loop.map(([u,v])=>[left+u*k,top-v*k,0])))]};
}
