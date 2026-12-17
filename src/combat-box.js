import {Vector3,Quaternion} from 'three';
import {clamp,smooth,TAU} from './field.js';
import {handRig} from './combat-grip.js';
import {posing,swing} from './pose.js';

const xAxis=new Vector3(1,0,0),yAxis=new Vector3(0,1,0),zAxis=new Vector3(0,0,1);
const pin=new Vector3(),axis=new Vector3(),reach=new Vector3();
const bias=new Vector3(),base=new Vector3(),shield=new Vector3();
const ankle=new Vector3(),toe=new Vector3();
const slope=new Vector3(),surface=new Vector3();
const feet=[0,1].map(()=>({position:new Vector3(),rotation:new Quaternion()}));
const twist=new Quaternion(),parent=new Quaternion();
const wind=(phase,start,crest,hold,end)=>smooth(phase,start,crest)-smooth(phase,hold,end);
const FISTS={extension:.798,jab:.847,hook:.651,peak:.37,recover:.939,contact:.038};
const SHOES={heel:.093,toe:.042,length:.138,sole:.214,maxLift:.114};
const KNEEL={roll:1.086,slide:.242,lead:.119,bend:.388};
const SIDES=[-1,1];

// Both the protagonist and residents use the same metre skeleton. Rotate
// each link about an axis of its actor (rather than a mirrored bone axis)
// so the pelvis, trunk and shoulders contribute to the same planted blow.
function pivot(model,bone,direction,amount) {
  if(!bone||Math.abs(amount)<.0001)return;
  bone.parent.getWorldQuaternion(parent).invert();
  axis.copy(direction).applyQuaternion(model.quaternion).applyQuaternion(parent);
  bone.quaternion.premultiply(twist.setFromAxisAngle(axis,amount));
  bone.updateWorldMatrix(false,false);
}

export function boxing(rig) {
  const {model}=rig;
  const frame=posing(rig);
  const bone=name=>model.getObjectByName(name);
  const pelvis=bone('pelvis'),ribs=bone('spine_02'),chest=bone('spine_03'),head=bone('head');
  const fingers=[handRig(model,-1,frame.right),handRig(model,1,frame.left)];
  const knuckles=[bone('middle_01_r'),bone('middle_01_l')];
  const boots=[bone('foot_r'),bone('foot_l')],toes=[bone('ball_r'),bone('ball_l')];
  let lead=1;
  function fist(position) {return knuckles[lead].getWorldPosition(position)}
  function pose({phase=0,chain=1,guard=0,hit=0,side=1,duck=0,fall=0,weight=1,target=null,slip=null,ground=null}) {
    frame.prepare();
    // Capture the walk before lowering the hips. During a shuffle the
    // feet follow that walk instead of sinking by the amount of the crouch.
    for(let i=0;i<2;i++) {
      const bind=feet[i];
      model.worldToLocal(boots[i].getWorldPosition(bind.position));
      boots[i].getWorldQuaternion(bind.rotation);
    }
    if(target)model.worldToLocal(shield.copy(target));
    // Reuse the shadow receiver's support plane. On a slope the forward
    // heel and rear toe should land at different heights on that surface.
    if(ground) {
      model.worldToLocal(surface.copy(ground.point));
      slope.copy(ground.normal).applyQuaternion(parent.copy(model.quaternion).invert());
    }
    const elevation=(x,z)=>ground?clamp(surface.y-((x-surface.x)*slope.x+(z-surface.z)*slope.z)/slope.y,
      -SHOES.maxLift,SHOES.maxLift):0;
    const t=rig.actions.Rest?.time??0;
    const motion=clamp(Math.max(rig.walk,rig.air));
    const calm=(1-motion)*Math.sin(t*TAU*.63);
    const hook=chain===3;
    lead=chain===2?0:1;
    const sign=SIDES[lead];
    const preparing=wind(phase,0,.122,.142,.313);
    const extend=wind(phase,.112,FISTS.peak,.419,hook?.921:.826);
    const contact=target&&shield.z>.12&&shield.z<1.133&&Math.abs(shield.x)<.597;
    const drive=contact?clamp((shield.z-.244)/.517,.428,1):1;
    const transfer=wind(phase,.062,.362,.481,FISTS.recover)*drive;
    const cross=smooth(phase,.167,.488);
    const recoil=hit*(1-guard*.673);
    const floor=smooth(fall,.04,.95);

    // Raise the rear heel on the cross and move weight toward the lead
    // leg. Ground constraints fade out as locomotion takes over.
    const drop=.059+.007*calm+.041*preparing+.043*transfer+.054*guard+
      .092*hit+.231*duck+KNEEL.bend*floor;
    const forward=.073*transfer-.054*preparing-.134*recoil+.029*guard+.056*duck;
    const across=sign*(.056*preparing-.047*transfer)+side*(.088*recoil+.167*duck)-.052*floor;
    base.set(0,0,0).applyMatrix4(model.matrixWorld);
    bias.set(across,-drop,forward).multiplyScalar(weight).applyMatrix4(model.matrixWorld);
    pelvis.parent.worldToLocal(base);pelvis.parent.worldToLocal(bias);
    pelvis.position.add(bias.sub(base));
    const rotation=-.087+sign*(.291*preparing-(hook?.891:.61)*transfer)+recoil*side*.325;
    const tilt=.108+.172*transfer+.159*guard+.438*duck+.556*floor-.373*recoil;
    pivot(model,pelvis,yAxis,rotation*.325*weight);
    pivot(model,ribs,yAxis,rotation*.437*weight);
    pivot(model,chest,yAxis,rotation*.238*weight);
    pivot(model,ribs,xAxis,tilt*weight);
    pivot(model,ribs,zAxis,-side*(.173*recoil+.153*duck)*weight);
    pivot(model,head,yAxis,(-rotation*.777+side*.215*recoil)*weight);
    pivot(model,head,xAxis,(-tilt*.531+.135*guard+.084*floor-.157*recoil)*weight);

    for(let i=0;i<2;i++) {
      const lateral=SIDES[i];
      const forwardFoot=i===1;
      const heel=!forwardFoot&&chain===2?.045*extend:0;
      const stride=(forwardFoot?.208:-.171)+lateral*(forwardFoot?.109:.036)*transfer;
      const plant=Math.max(1-smooth(motion,.14,.9),floor*.92);
      const bind=feet[i];
      // Let the back boot rock onto its toe as the knee takes the weight.
      const roll=forwardFoot?0:KNEEL.roll*floor;
      const sine=Math.sin(roll),cosine=Math.cos(roll);
      ankle.set(lateral*(.157+.056*duck),SHOES.heel*cosine+SHOES.sole*sine+heel,
        stride+(forwardFoot?KNEEL.lead:-KNEEL.slide)*floor);
      const heightAtBoot=elevation(ankle.x,ankle.z);
      ankle.y+=heightAtBoot;
      ankle.lerp(bind.position,1-plant);
      if(slip!==null) {
        const across=Math.sin(slip),along=Math.cos(slip);
        const leading=across*lateral<0;
        const step=(leading?.271:-.168)*duck;
        ankle.x-=across*step;
        ankle.z+=along*step;
        ankle.y+=(leading?.232:.108)*duck;
      }
      const kneeGuide=.514-(forwardFoot?.268:.457)*floor;
      frame.legs[i](ankle.x,ankle.y,ankle.z,weight,lateral*kneeGuide,.16,1);
      // Preserve ankle orientation after the knee solve, then plant the
      // ball of each foot. Only the heel rises when driving the cross.
      const boot=boots[i];
      boot.parent.getWorldQuaternion(parent).invert();
      boot.quaternion.copy(parent).multiply(bind.rotation);
      if(plant>0&&slip===null) {
        const bias=SHOES.toe-SHOES.heel;
        toe.set(ankle.x+lateral*(forwardFoot?.024:.057-.046*floor),
          ankle.y+bias*cosine-SHOES.length*sine-heel-heightAtBoot,
          ankle.z+SHOES.length*cosine+bias*sine);
        toe.y+=elevation(toe.x,toe.z);
        swing(boot,toes[i],toe.applyMatrix4(model.matrixWorld),plant*weight);
      }
      const active=i===lead;
      const punch=active?extend:0;
      const windup=active?preparing:0;
      const offset=lateral*(.174-.073*guard+.057*recoil+.045*floor);
      const height=1.422+(forwardFoot?.058:0)+.107*guard+.009*calm-.083*hit-.425*floor;
      const front=(forwardFoot?.361:.309)+.057*guard;
      const straight=chain===1?FISTS.jab:FISTS.extension;
      const turnIn=hook?smooth(cross,.016,.963):cross;
      const x=hook?sign*(.481-.674*turnIn):sign*(.159-.154*cross);
      const y=hook?1.352:1.433;
      const z=hook?FISTS.hook:straight;
      pin.set(offset+(x-offset)*punch+lateral*(.052*windup+.095*floor)+across*.69,
        height+(y-height)*punch-.089*windup-drop,
        front+(z-front)*punch-.091*windup+forward*.63+.041*duck);
      if(punch>0&&contact) {
        // Cap the knuckles at the moving pad. A counter at clinch range
        // bends the elbow and stops at the plate instead of overshooting.
        const progress=smooth(punch,.29,.971);
        const arc=hook?sign*.231*(1-smooth(phase,.28,.419)):0;
        pin.x+=progress*(shield.x+arc-pin.x);
        pin.y+=progress*(clamp(shield.y+.058,1.117,1.529)-pin.y);
        pin.z+=progress*(clamp(shield.z-FISTS.contact,.315,.896)-pin.z);
      }
      // Pronate on extension. The non-striking hand stays in front of the jaw.
      axis.set(-lateral*(.908+.064*punch),.188+.076*punch,-.371+.437*punch).normalize();
      reach.set(-lateral*(.167+(hook?.984:.162)*punch),.951-.986*punch,.267+.733*punch);
      fingers[i](pin,axis,reach,1.197,lateral*(.435+(hook?.937:.297)*punch),
        -1+.637*punch,.174-.621*punch,false,true);
    }
  }
  return {pose,restore:frame.release,fist};
}
