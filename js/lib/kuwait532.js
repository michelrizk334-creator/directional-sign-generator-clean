// Trace of 532 relative to the shared 184-unit service sign frame.
// Each cubic ends at its last coordinate pair. Use identical paths in CAD and SVG.
function loop(commands){
  const points=[];
  for(const cmd of commands){
    if(cmd.length===2){points.push(cmd);continue;}
    const [x,y]=points.at(-1),[a,b,c,d,u,v]=cmd;
    for(let i=1;i<=12;i++){
      const t=i/12,s=1-t;
      points.push([s**3*x+3*s*s*t*a+3*s*t*t*c+t**3*u,s**3*y+3*s*s*t*b+3*s*t*t*d+t**3*v]);
    }
  }
  return points;
}
const pump=loop([[39,159],[39,150],[67,150],[67,32],[67,28,69,26,73,26],
  [111,26],[115,26,117,28,117,32],[117,39],[130,49],[132,51,133,53,133,56],
  [133,99],[133,113,141,126,141,137],[141,151,120,152,120,137],
  [120,85],[117,85],[117,150],[145,150],[145,159]]);
const display=loop([[78,33],[106,33],[109,33,110,34,110,37],[110,60],
  [110,63,109,64,106,64],[78,64],[75,64,74,63,74,60],[74,37],[74,34,75,33,78,33]]).slice(0,-1);
const hoseOpening=loop([[117,46],[120,48],[120,61],[127,61],[127,100],
  [127,114,136,129,136,137],[136,144,125,145,125,137],
  [125,83],[125,79,123,78,120,78],[117,78]]);
export const fuelShapes=[[pump,display,hoseOpening]];
