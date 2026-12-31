import { roundedRectangle } from "./cadGeometry.js";
import { marker513A } from "./kuwait513A.js";

export const airport={side:2.5,radius:.2,styles:["519-blue","519-green"]};
export const airportInk=key=>airport.styles.includes(key)?marker513A.inks[key.replace("519","513A")]:null;

// Trace the right half of the reference on its 308-unit square, then mirror it.
// One shared contour keeps the SVG and CAD silhouettes aligned.
function airplane(){
  const half=[[0,11]];
  function curve(cx,cy,dx,dy,x,y){
    const [a,b]=half.at(-1);
    for(let i=1;i<=16;i++){
      const t=i/16,s=1-t;
      half.push([s**3*a+3*s*s*t*cx+3*s*t*t*dx+t**3*x,s**3*b+3*s*s*t*cy+3*s*t*t*dy+t**3*y]);
    }
  }
  curve(4,11,6,14,8,19);
  curve(21,47,20.5,65,20.5,89);
  half.push([135,155],[135,176],[20.5,146],[20.5,178]);
  curve(20,208,15,236,7.5,264);
  half.push([36,287],[36,298],[0,288]);
  return half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
    .map(([x,y])=>[(154+x)*airport.side/308,y*airport.side/308]);
}
export const aircraft=airplane();
export function airportCAD(e,layout){
  const x=layout.xHeightMM,top=layout.heightX-e.yX;
  return [roundedRectangle(e.xX*x,(top-airport.side)*x,airport.side*x,airport.side*x,airport.radius*x),
    aircraft.map(([u,v])=>[(e.xX+u)*x,(top-v)*x,0])];
}
