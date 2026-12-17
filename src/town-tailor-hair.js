import {clamp,mix,mulberry32,smooth,TAU} from './field.js';

// All cuts use the head bind frame of the town skeleton. Each shape supplies
// just its triangle ranges, with progressively fewer rings and fine strands
// as a person moves away. No separate hair draw or transparent cards.
const DETAIL=[1,2,4];
function rings(columns,rows,sample) {
  const first=sample(0,0);
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++) {
    if(i||j)sample(i/columns,j/rows);
  }
  return DETAIL.map(step=>{
    const indices=[];
    for(let j=0;j<rows;j+=step)for(let i=0;i<columns;i+=step) {
      const a=first+j*(columns+1)+i,b=a+step,c=a+step*(columns+1);
      indices.push(a,c,b,b,c,c+step);
    }
    return indices;
  });
}

export function hairstyles(vertex,rng,outfit) {
  const spread=outfit==='Porter'?1.041:outfit==='Operator'?.985:1;
  const axisY=1.679,axisZ=.054,rx=.0853*spread,ry=.122,rz=.117;
  // Part the top hair off-centre and sweep the fringe to one side. The
  // temples recede above each ear, leaving the original ear rims exposed.
  function sample(theta,v,over=0,hue=1,slope=0) {
    const front=Math.cos(theta);
    const crown=smooth(front,.086,.965);
    const line=1.683+.042*crown-.079*smooth(-front,.05,.83)
      +.0044*Math.sin(theta*5+.336)*crown+.00185*Math.sin(theta*13+.51);
    const polar=v*Math.acos(clamp((line-axisY)/ry,-1,1));
    const belt=Math.sin(polar),height=Math.cos(polar);
    const arc=theta+.31*(1-v)*crown+.081*Math.sin(v*5.7+theta*2.1)*belt;
    const sx=Math.sin(arc),cz=Math.cos(arc);
    const ridge=16*theta+.37*Math.sin(v*6.24+theta*3);
    const grain=Math.sin(ridge)*belt;
    const crest=belt*smooth(cz,-.19,.88);
    const bulk=.0017*grain+.0048*crest*height+.0017*crest+over;
    const flare=Math.pow(Math.max(0,belt),.85);
    // Return the tips to the ear, instead of fanning out past its edge.
    const taper=smooth(v,.865,1.043)*(1-smooth(Math.abs(cz),.024,.79));
    const x=(rx+bulk-.0094*taper)*sx*flare+.0039*height*height*(1-v);
    const nape=smooth(v,.884,1)*smooth(-cz,.384,.93);
    const z=axisZ+(rz+bulk)*cz*flare+.021*nape;
    const y=axisY+(ry+bulk)*height;
    const tint=clamp((.703+.175*grain+.12*height+.065*Math.cos(theta*8)*belt)*hue,.164,1);
    const curl=arc-.156*Math.cos(ridge)*belt;
    const bend=polar+.038*grain+slope;
    return vertex(x,y,z,tint,Math.sin(curl)*Math.sin(bend),Math.cos(bend),Math.cos(curl)*Math.sin(bend));
  }
  const swept=rings(56,12,(u,v)=>sample((u-.5)*TAU,v));
  // Short curved wisps break the smooth silhouette just below the main
  // hairline, tapering towards the part at the temples.
  const tips=36,tipNoise=mulberry32(36591+outfit.charCodeAt(0));
  for(let i=0;i<tips;i++) {
    const theta=(i+.82*tipNoise())/tips*2.41-1.205;
    const side=theta<-.17?-1:1;
    const width=.004+.013*tipNoise();
    const tip=1.006+.044*tipNoise();
    const hue=.776+.163*tipNoise();
    const first=sample(theta-width,.972,.00085,hue);
    const last=sample(theta+width,.976,.0014,hue);
    const end=sample(theta+side*(.023+.051*tipNoise()),tip,-.0021,hue);
    swept[0].push(first,end,last);
  }
  // Parted locks run sideways across the front of the scalp. A raised
  // central ridge and two sloping faces catch a travelling highlight. At
  // a distance the same shell keeps the silhouette without the fine tips.
  const short=swept.map(indices=>indices.slice());
  function drape(target,part,stop,from,to,lift,width,curve,tint) {
    let last;
    for(let i=0;i<=8;i++) {
      const t=i/8,arc=Math.sin(t*Math.PI);
      const theta=mix(part,stop,t)+.049*Math.sin(t*TAU);
      const v=mix(from,to,t)+curve*arc;
      const r=width*(.789+.351*arc-.752*t*t);
      const height=lift*(.027+.898*arc)-.0047*(1-arc);
      const a=sample(theta,v-r,height-.0019,tint*.769,-.419);
      const b=sample(theta,v,height+.0017,tint+.117,.041);
      const c=sample(theta,v+r,height-.0024,tint*.591,.419);
      if(last) {
        const [u,m,n]=last;
        if(part<stop)target[0].push(u,m,a,m,b,a,m,n,b,n,c,b);
        else target[0].push(u,a,m,m,a,b,m,b,n,n,b,c);
      }
      last=[a,b,c];
    }
  }
  for(let i=0;i<18;i++) {
    const f=(i+rng())/18;
    const part=.49+rng()*.121;
    const sweep=i<13?1:-1;
    const end=sweep>0?-.407-.836*f:1.183+.363*rng();
    const start=.161+.682*f;
    const rise=.004+.0094*rng();
    drape(short,part,end,start,.832+.171*f+.034*rng(),rise,
      .041+.073*rng(),.185-.011*i,.874+.183*rng());
  }
  const tied=swept;
  for(const side of [-1,1])for(let i=0;i<8;i++) {
    const part=-.167+rng()*.049;
    const root=.234+.1046*i;
    drape(tied,part,side*(1.81+rng()*.461),root,.852+.086*rng(),
      .004+.005*rng(),.057+.011*rng(),-.096,.753+.276*rng());
  }
  // A tied knot is large enough to read from behind at walking distance.
  const knot=rings(28,12,(u,v)=>{
    const angle=TAU*u,twist=angle+v*1.49;
    const ring=Math.sin(v*Math.PI),lift=Math.cos(v*Math.PI);
    const radius=.053+.004*Math.cos(angle*8)+.0011*Math.sin(v*19);
    const nx=ring*Math.sin(twist),nz=ring*Math.cos(twist);
    return vertex(nx*radius,1.717+lift*.06,-.072+nz*radius,
      .639+.192*ring*Math.cos(angle*8)+.083*lift,nx,lift,nz);
  });
  return [short,tied.map((indices,i)=>indices.concat(knot[i]))];
}
