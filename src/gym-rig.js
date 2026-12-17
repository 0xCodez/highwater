// Suspended apparatus. The knuckles come from the posed traveller skeleton
// in both camera modes. No input listeners, action overrides or extra targets.
import {CylinderGeometry,BufferAttribute,Vector3,Matrix4} from 'three';
import {HOLSTER} from './arms.js';
import {BODY} from './hull.js';
import {clamp,TAU} from './field.js';
import {M,SIDES,HALL,HALF,DRIVE,BAGS,RIG} from './gym-kit.js';

const TIMING={heavy:{omega:2.48,drag:.884,rest:.205,max:.189,energy:.574},
  speed:{omega:10.26,drag:2.449,rest:.149,max:.122,energy:1.523}};
const CONTACT={palm:.102,reach:.479,minSpeed:.87,rebound:.218};
const CONTACT_SIDES=10;

function straps({frame:b,detail}){
  for(const side of SIDES) {
    const centre=side*RIG.anchor,z=RIG.z;
    b.box('smoked',centre,HALL.pin+.108,z,2.022,.176,.214,M.metal);
    for(const edge of SIDES) {
      const x=centre+edge*.909;
      b.link('iron',[x,HALL.pin+.111,z],[x,6.128,z],.044);
      b.link('brass',[x,HALL.pin+.06,z],[x,HALL.pin+.234,z],.061);
    }
    b.moving(DRIVE.rings,()=>{
      for(const edge of SIDES) {
        const x=centre+edge*RIG.spacing,y=RIG.height;
        const anchor=HALL.pin;
        b.box('hide',x,(anchor+y+.166)*.5,z,.067,anchor-y-.166,.024,M.cloth);
        b.box('cord',x,(anchor+y+.156)*.5,z-.016,.039,anchor-y-.156,.009,M.rope);
        b.box('seam',x,y+.556,z+.024,.064,.686,.021,M.leather);
        for(const h of [anchor-.07,y+.876]){
          b.box('bronze',x,h,z,.108,.097,.088,M.metal);
          b.box('smoked',x,h,z-.046,.081,.043,.015,M.grip);
        }
        b.link('brass',[x,y+.184,z],[x,y+.263,z],.048);
        const path=Array.from({length:33},(_,j)=>{
          const a=TAU*j/32,dx=.189*Math.cos(a);
          return [x+dx,y+.193*Math.sin(a),z+dx*side*.22];
        });
        b.curve('cord',path,.028,M.oak,8);
        b.curve('twine',path.slice(20,29),.031,M.cloth,8);
      }
    });
    detail.box('inlay',centre,HALL.pin+.149,z-.113,1.992,.023,.035,M.metal);
  }
}
function chain(b,x,z,from,to){
  const count=Math.max(3,Math.round((to-from)/.07));
  const step=(to-from)/count;
  for(let i=0;i<count;i++){
    const angle=i%2?HALF+.19:.19;
    const loop=Array.from({length:9},(_,j)=>{
      const t=j*TAU/8,span=.028*Math.cos(t);
      return [x+span*Math.cos(angle),from+(i+.5+.661*Math.sin(t))*step,z+span*Math.sin(angle)];
    });
    b.curve(i%3?'silver':'bronze',loop,.0089,M.metal,4);
  }
}

function heavy({frame:b,detail,print},spec,index){
  const {x,z,top,head,base,r,ink}=spec;
  const h=head-base;
  const profile=[[0,0],[r*.693,.008],[r*.906,.027],[r*.99,.061],[r,.103],[r*.987,h*.322],
    [r*1.012,h*.596],[r,h-.121],[r*.982,h-.068],[r*.873,h-.028],[r*.62,h-.011],[0,h]];
  print.shade(x,z,.613,.584,.688);
  b.link('smoked',[x,top,z],[x,3.426,z],.067);
  b.link('bronze',[x,3.358,z],[x,3.414,z],.158);
  b.moving(DRIVE.bag+index,()=>{
    b.profile(ink,x,base,z,profile,M.leather,26);
    const sleeve=(y,span,ink,kind=M.leather)=>b.link(ink,[x,y,z],[x,y+span,z],r+.006,kind,26,true);
    sleeve(base+.06,.117,'hair');
    sleeve(base+.21,.039,'tag',M.cloth);
    sleeve(head-.2,.131,'hair');
    sleeve(head-.268,.034,'twine',M.cloth);
    // A label pressed into the hide follows the cylinder, facing the oval.
    b.skin('tag',M.label,10,3,(u,v)=>{
      const a=(u-.5)*1.254;
      return [x-(r+.009)*Math.cos(a),head-.645+.238*v,z+(r+.009)*Math.sin(a)];
    });
    for(let j=0;j<4;j++){
      const a=(j+.5)*HALF,dx=Math.cos(a),dz=Math.sin(a);
      const px=x+dx*r,pz=z+dz*r;
      b.box('seam',px,head-.139,pz,.068,.357,.031,M.leather,HALF-a);
      b.link('bronze',[px,head-.155,pz],[px+dx*.029,head-.155,pz+dz*.029],.021);
      b.link('iron',[px,head+.021,pz],[x+.01*dx,head+.634,z+.01*dz],.012,M.metal,6);
      b.link('inlay',[px,head+.007,pz],[px,head+.063,pz],.042,M.metal,7);
    }
    b.link('bronze',[x,head+.583,z],[x,head+.703,z],.046);
    chain(b,x,z,head+.701,top);
  });
  detail.moving(DRIVE.bag+index,()=>{
    for(const edge of SIDES) {
      const angle=edge*.895,dx=-(r+.002)*Math.cos(angle),dz=(r+.002)*Math.sin(angle);
      detail.link('hide',[x+dx,base+.19,z+dz],[x+dx,head-.191,z+dz],.008,M.leather,5,true);
    }
  });
}
function speedPad({frame:b,detail,print},spec,index){
  const {x,z,top,base}=spec;
  b.drum('cedar',x,top+.094,z,.438,.094,M.oak);
  b.drum('brass',x,top+.051,z,.445,.027,M.metal);
  b.drum('smoked',x,top+.025,z,.089,.065,M.metal);
  for(const side of SIDES){
    const pz=z+.211*side;
    b.beam('iron',[x-.169,top+.156,pz],[9.262,top+.156,pz],.052,.065);
    b.beam('bronze',[x-.132,top+.194,pz],[9.259,top+.624,pz],.038,.042);
    b.box('smoked',9.138,top+.339,pz,.117,.746,.112,M.metal);
  }
  print.shade(x,z,.401,.319,.29);
  b.moving(DRIVE.bag+index,()=>{
    b.link('bronze',[x,top-.183,z],[x,top,z],.021);
    b.profile('poppy',x,base,z,[[0,0],[.068,.012],[.114,.052],[.141,.12],
      [.138,.194],[.117,.262],[.079,.344],[.042,.422],[.031,.492],[0,.531]],M.leather,20);
    b.link('hide',[x,base+.422,z],[x,base+.518,z],.049);
    b.link('tag',[x,base+.163,z],[x,base+.206,z],.141,M.cloth,20,true);
  });
  detail.moving(DRIVE.bag+index,()=>{
    for(const hand of SIDES){
      const offsets=[[0,0],[.087,.029],[.13,.079],[.142,.131],[.139,.202],[.108,.288],[.04,.437]];
      detail.curve('hide',offsets.map(([r,y])=>[x-r*.682,base+y,z+hand*r*.739]),.004,M.leather,5);
    }
  });
}
export function apparatus(room){
  straps(room);
  BAGS.forEach((spec,i)=>(spec.speed?speedPad:heavy)(room,spec,i));
}

// Register a conservative stationary broad phase around the full travel.
// The actual 10-sided bag changes in place. It stays below the contact
// grid threshold, so other districts never have to scan a dynamic body.
function proxy(scenery,spec,span){
  const {x,z,r,head,base}=spec;
  const section=new CylinderGeometry(spec.speed?r*.377:r*.96,r*.96,head-base,CONTACT_SIDES);
  section.translate(x,(head+base)*.5,z);
  const point=section.attributes.position;
  const initial=point.array.slice(),v=new Vector3();
  const material=scenery.slots.indexOf('Cloth');
  section.setAttribute('materialId',new BufferAttribute(new Uint8Array(point.count).fill(material),1));
  section.computeBoundingBox();
  section.boundingBox.expandByScalar(span+BODY.skin);
  scenery.contact.register({key:'SuspendedBag',floor:true,n:1,motion:'',
    placements:[HALL.x,HALL.z,HALL.y,0,1,1,1,0,0]},section);
  return matrix=>{
    for(let i=0;i<point.count;i++){
      v.fromArray(initial,3*i).applyMatrix4(matrix);
      point.setXYZ(i,v.x,v.y,v.z);
    }
  };
}

function pendulum(world,spec,index){
  const {x,z,top,head,base,r,speed}=spec;
  const response=speed?TIMING.speed:TIMING.heavy;
  const rotation=new Matrix4(),inverse=new Matrix4().makeTranslation(-x,-top,-z);
  const matrix=new Matrix4();
  const length=top-(head+base)*.5;
  const extent=response.max*(top-base)/length;
  const update=proxy(world.scenery,spec,extent);
  const centre=new Vector3(x,(head+base)*.5,z);
  let dx=0,dz=0,vx=0,vz=0,last=-Infinity,active=false;
  function reset(){
    if(active){
      matrix.identity();update(matrix);centre.set(x,(head+base)*.5,z);
      vx=vz=dx=dz=0;active=false;
    }
    last=-Infinity;
  }
  function strike(t,hand,actorX,actorZ,heading){
    if(t-last<response.rest)return;
    const {previous,current}=hand;
    const sx=current.x-previous.x,sz=current.z-previous.z;
    const qx=centre.x-previous.x,qz=centre.z-previous.z;
    const u=clamp((qx*sx+qz*sz)/Math.max(.0001,sx*sx+sz*sz));
    const y=previous.y+(current.y-previous.y)*u;
    const reach=CONTACT.palm+r;
    if(y<base-.042||y>head+.034||(qx-u*sx)**2+(qz-u*sz)**2>reach*reach)return;
    const nx=Math.cos(heading),nz=Math.sin(heading);
    if((centre.x-actorX)*nx+(centre.z-actorZ)*nz<.232)return;
    const power=response.energy*clamp(hand.speed*.243,.69,1.251);
    vx+=nx*power;vz+=nz*power;active=true;last=t;
    world.app.audio?.effect('Wood2',speed?.158:.348,clamp((index-1)*.177,-.3,.3),speed?1.49:.814);
  }
  function pose(){
    rotation.makeRotationX(-dz/length);
    matrix.makeRotationZ(dx/length).multiply(rotation).setPosition(x,top,z).multiply(inverse);
    centre.set(x,top-length,z).applyMatrix4(matrix);
    update(matrix);
  }
  function move(dt,px,pz) {
    if(!active||dt<=0)return;
    // Exact underdamped response in metres at the centre of mass. Swing and
    // angular speed survive successive punches and variable frame duration.
    const {omega,drag,max}=response;
    const scale=Math.exp(-drag*dt),a=scale*Math.cos(omega*dt),b=scale*Math.sin(omega*dt)/omega;
    const spring=(omega*omega+drag*drag)*b;
    const prevX=dx,prevZ=dz;
    const tx=(a+drag*b)*dx+b*vx,tz=(a+drag*b)*dz+b*vz;
    vx=(a-drag*b)*vx-spring*dx;vz=(a-drag*b)*vz-spring*dz;
    dx=tx;dz=tz;
    const travel=Math.hypot(dx,dz);
    if(travel>max){dx*=max/travel;dz*=max/travel;vx*=.44;vz*=.44}
    pose();
    // A leaning bag can graze a shoulder while its centre of mass is
    // clear. Reuse the exact contact slab and last non-penetrating pose.
    // Only a returning pad within arm's reach incurs this extra local test.
    const ax=x-px,az=z-pz,reach=BODY.radius+r+extent;
    if(ax*ax+az*az<reach*reach){
      const hit=world.scenery.contact.overlap(world.actor.pos);
      if(hit?.name==='SuspendedBag'){
        const inward=Math.max(0,vx*hit.nx+vz*hit.nz)*(1+CONTACT.rebound);
        vx-=inward*hit.nx;vz-=inward*hit.nz;
        dx=prevX;dz=prevZ;pose();
        return;
      }
    }
    if(dx*dx+dz*dz+vx*vx+vz*vz<.00000074)reset();
  }
  return {matrix,strike,move,reset};
}

export function suspension(world){
  const bags=BAGS.map((spec,i)=>pendulum(world,spec,i));
  const pose=bags.map(bag=>bag.matrix);
  let fists,near=false;
  function reset(){near=false;for(const bag of bags)bag.reset()}
  function step(dt,t,x,z){
    const actor=world.actor;
    const canHit=dt>0&&!world.frozen&&!world.ride.active&&!world.events.vehicle&&!world.events.locked&&
      !world.combat.active&&!world.watch?.active&&world.wheel.equipped===HOLSTER&&!world.wheel.active&&
      actor.grounded&&Math.abs(actor.pos.y-HALL.y)<.291&&x>6.52&&x<9.52&&Math.abs(z)<4.5;
    if(canHit){
      fists??=['l','r'].map(side=>({joint:world.cast.lead.model.getObjectByName('middle_01_'+side),
        previous:new Vector3(),current:new Vector3(),speed:0}));
      const heading=actor.heading,nx=Math.cos(heading),nz=Math.sin(heading);
      for(const fist of fists){
        const {joint,current,previous}=fist;
        previous.copy(current);
        joint.getWorldPosition(current);
        current.x-=HALL.x;current.y-=HALL.y;current.z-=HALL.z;
        if(!near||current.y<1.016||current.y>1.661)continue;
        fist.speed=((current.x-previous.x)*nx+(current.z-previous.z)*nz)/dt-actor.pace;
        const extension=(current.x-x)*nx+(current.z-z)*nz;
        if(fist.speed<CONTACT.minSpeed||extension<CONTACT.reach)continue;
        for(const bag of bags)bag.strike(t,fist,x,z,heading);
      }
    }
    near=canHit;
    for(const bag of bags)bag.move(dt,x,z);
  }
  return {step,reset,pose};
}
