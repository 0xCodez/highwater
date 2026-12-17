import {mix,TAU} from './field.js';
import {SIDES,UP,add,path} from './crossings-craft.js';

const RACK={start:69.33,end:83.91,base:40.782,z:34.04,side:1.072,pitch:.4653,pipe:.315,elbow:.596,panels:12};

// The old truss carried two pipes through the solid underside of a single
// box. Pipe seats now land on the crossheads between the two lattice webs.
export function utility(skin) {
  const {start,end,base,z,side,pitch,pipe,elbow,panels}=RACK;
  const point=(u,h=0,m=0)=>[mix(start,end,u),base+h,z+m];
  for(const dir of SIDES) {
    const edge=(u,h)=>point(u,h,side*dir);
    const main=(u,h)=>point(u,h,pitch*dir);
    const oxide=dir===1?'mill':'flue';
    const invert=.423;
    for(const h of [0,1.319]) {
      skin.member('BlueIron','smoked',edge(0,h),edge(1,h),.129,.18,.015);
      for(const sign of SIDES)skin.beam('Metal','iron',edge(0,h+sign*.084),edge(1,h+sign*.084),.058,.201);
    }
    for(let i=0;i<=panels;i++){
      const t=i/panels;
      skin.pipe('BlueIron','iron',edge(t,0),edge(t,1.319),.053,.05,7);
      if(i)skin.pipe('BlueIron','conduit',edge((i-1)/panels,i%2===0?1.319:0),edge(t,i%2===0?0:1.319),.065,.065,7);
      for(const level of [0,1.319]){
        const [x,y]=edge(t,level),face=z+dir*(side+.056);
        const h=level===0?1:-1;
        const plate=[[x-.144,y-.079*h],[x+.144,y-.079*h],[x+.103,y+.124*h],[x,y+.208*h],[x-.103,y+.124*h]];
        skin.facing('Metal','iron',h>0?plate:plate.reverse(),face,face+dir*.031,.009);
        for(const dx of [-.088,.088])skin.stud([x+dx,y,face+dir*.031],.031,2,dir,'tarnish');
      }
      if(dir===1) {
        skin.beam('BlueIron','iron',point(t,0,-1.117),point(t,0,1.117),.153,.147);
        if(i)skin.pipe('Metal','iron',point((i-1)/panels,0,i%2?-1:1),point(t,0,i%2?1:-1),.054,.054,7);
      }
      const tint=i%4===0?'tarnish':'iron';
      if(i%2===1){
        skin.turn('Metal',tint,main(t,invert),[[-.103,pipe],[-.081,.365],[.081,.365],[.103,pipe]],14,0);
        skin.turn('Brass','tarnish',main(t,invert),[[-.026,.366],[.026,.366]],14,0);
        for(let n=0;n<8;n++){
          const theta=TAU*n/8;
          skin.stud(add(main(t,invert),[.078,.339*Math.cos(theta),.339*Math.sin(theta)]),.032,0,1,'iron');
        }
      }
    }
    for(const index of [0,1]) {
      const [x,,s]=main(index,0),inside=index===0?1:-1;
      const bend=path(11,t=>{
        const theta=t*Math.PI/2;
        return [x+inside*elbow*(1-Math.cos(theta)),base+invert+elbow*(Math.sin(theta)-1),s];
      });
      skin.cable('Pipe',oxide,bend,pipe,14);
      const floor=index===0?33.43:35.71;
      skin.pipe('Pipe',oxide,[x,floor,s],bend[0],pipe,pipe,14);
      for(const h of [floor+.484,base-1.127,base-.474]) {
        skin.turn('Metal','iron',[x,h,s],[[-.098,pipe],[-.067,.377],[.067,.377],[.098,pipe]],12);
        skin.turn('Metal','tarnish',[x,h,s],[[-.012,.383],[.012,.383]],12);
      }
      skin.drum('Weathered','slate',x,floor+.189,s,.412,.49,.402,10);
    }
    skin.pipe('Pipe',oxide,[start+elbow,base+invert,z+pitch*dir],[end-elbow,base+invert,z+pitch*dir],pipe,pipe,14);
    skin.pipe('Metal','iron',point(0,-.13,.844*dir),point(1,-.13,.844*dir),.061,.061,8);
    for(let i=0;i<4;i++){
      const t=(i*3+1.5)/panels;
      const lamp=point(t,-.123,dir*.831);
      skin.turn('BlueIron','iron',lamp,[[-.109,.187],[-.096,.193],[-.013,.097],[.01,.071]],12);
      skin.turn('Lamp','worklight',lamp,[[-.141,0],[-.14,.084],[-.092,.121]],10);
    }
  }
}
