// One local variant of Highwater's field material. Keep the same directional
// shadow, lamp, water clipping, distance fog and exposure as the surroundings.
import {ShaderMaterial,UniformsLib,UniformsUtils} from 'three';
import {color} from './field.js';

const weather=/* glsl */`
// vTile is measured along/across the cut timber or around/along a laying rope.
// uNoise, uAlbedo and uToward come from the same atlas as the public road.
uniform vec3 uLoam;      // wet silt under the high-water line
uniform vec3 uLichen;    // living edge on damp stone
uniform vec3 uOxide;     // iron exposed by a chipped tread
uniform vec3 uSap;       // wood polished by hand and foot
float stipple(vec2 p) {
  return texture(uNoise,p*(1./256.)).r;
}

void bridgeFinish(int id,vec3 dye,float metres,inout vec3 paint,inout vec3 n,
                  inout float rough,inout float metal,inout float occlusion,inout vec3 emit) {
  vec2 p=vTile;
  vec2 footprint=fwidth(p);
  float range=1.-smoothstep(16.,46.,metres);
  if(id==MAT_Granite||id==MAT_Weathered||id==MAT_Slate) {
    // Salt from the pool dries on the edge of a wet seam. The tapered
    // buttresses at Westbank weep at the joints below the coping course.
    vec2 loc=vPoint.xy;
    // Project the soffit along the cylinder axis, avoiding a singular
    // projection at the west spring. The angle is constant per ashlar.
    if(abs(n.z)<=.64)loc=vec2(vPoint.z,abs(n.y)>.72?vPoint.x:vPoint.y);
    float grain=stipple(36.*loc);
    float bed=stipple(loc*vec2(1.43,2.36))+.24*grain;
    float leach=stipple(loc*vec2(8.1,1.86));
    float west=1.-step(0.,vPoint.x);
    float drip=bed+.35*leach+.097*stipple(loc*vec2(20.1,.92));
    float slope=abs(n.y);
    float waterline=aboveShore(vPoint)+.261*(bed-.65);
    float wet=1.-smoothstep(.02,.62,waterline);
    float tide=1.-smoothstep(.04,.114,abs(waterline-.41));
    float moss=smoothstep(1.024,1.224,drip+.179*slope);
    moss*=max(west,.48*wet);
    float shadow=west*(1.-smoothstep(1.8,3.16,abs(vPoint.z+86.)));
    paint=mix(paint,uLoam*(.52+grain),wet*.57);
    paint=mix(paint,uLichen*(.38+.89*grain),.83*moss);
    paint*=1.+.21*tide+.13*(leach-.49);
    occlusion*=1.-shadow*.255;
    rough=mix(rough,.353,wet);
  } else if(id==MAT_Oak||id==MAT_DarkWood) {
    // Cut long continuous fibres, not another stack of board joints. UVs turn
    // with every member. Knots deflect the grain and wear on top edges.
    float phase=dot(dye,vec3(19.7,35.1,14.2));
    p+=vec2(phase,phase*.37);
    vec2 knot=fract(p*vec2(.83,2.1))-.5;
    float eye=exp(-dot(knot,knot)*84.);
    float y=p.y+.018*sin(p.x*2.7)+.004*sin(p.x*8.1)+.042*eye;
    float ring=stipple(vec2(p.x*1.54,y*98.));
    float fibre=stipple(vec2(p.x*6.4,y*582.));
    float wear=stipple(vec2(p.x*2.8,y*7.56));
    float g=1.+.46*(ring-.5)+.63*(fibre-.5)+.24*(wear-.5)-.46*eye;
    float upFacing=smoothstep(.39,.91,n.y);
    // Weather at the exposed ends, polish along the walked centreline.
    float crosswise=vPoint.x<100.?abs(vPoint.x-72.8)/1.75:
      vPoint.x<540.?abs(vPoint.x-530.)/2.01:abs(vPoint.z-435.12)/1.15;
    float pores=stipple(vec2(p.x*64.,y*119.));
    float foot=upFacing*(1.-smoothstep(.13,.69,crosswise+.22*(wear-.49)));
    float exposed=upFacing*smoothstep(.67,.926,crosswise+.149*(pores-.38));
    float damp=stipple(vPoint.xz*vec2(2.57,3.27))+.33*pores;
    float wet=smoothstep(.67,1.11,damp)*(.44+.39*exposed)*upFacing;
    float ash=clamp(.15+.12*wear+.13*exposed+.13*foot,0.,.55);
    vec3 silvered=mix(dye,vec3(mineral(dye)),ash);
    paint=mix(paint,mix(silvered,uSap,.09*foot)*g,.706);
    paint*=(1.+.276*(pores-.58)+.137*foot-.166*exposed-.314*wet);
    rough=clamp(.812-.195*foot+.153*(ring-.5)-.469*wet,.31,.92);
    n=angled(n,vec2(.05*(wear-pores),.23*(ring-fibre))*range);
    occlusion=mix(occlusion,1.,.38);
  } else if(id==MAT_Cloth||id==MAT_Pennant) {
    // Three lays with a finer counter twist. Fade each pitch at the pixel
    // footprint, preserving the overall thickness of the rope in long shots.
    float angle=6.2831853*(p.x-p.y);
    float width=footprint.x+footprint.y;
    float coarse=1.-smoothstep(.044,.16,width);
    float twist=cos(3.*angle)*coarse;
    float lint=(1.-smoothstep(.01,.032,width))*sin(58.*p.x+132.*p.y);
    float fray=stipple(vec2(32.*p.x,47.*p.y));
    paint=mix(paint,dye,.58)*(.864+.197*twist+.069*lint);
    paint*=.841+.281*fray;
    n=angled(n,vec2(.373,-.18)*sin(3.*angle)*coarse);
    rough=.85;
  } else if(id==MAT_Tin&&n.y>.56) {
    // Alternating raised lozenges pressed into the tread, continuous in
    // metres. Use filtered slopes for the steel highlights and rubber scuff.
    vec2 yard=vPoint.xz-vec2(678.6,506.);
    vec2 lattice=mat2(.7071,.7071,-.7071,.7071)*yard/.086;
    float pixel=max(fwidth(lattice.x),fwidth(lattice.y));
    float filterWeight=1.-smoothstep(.32,1.,pixel);
    vec2 cell=fract(lattice)-.5;
    bool swapAxis=mod(dot(floor(lattice),vec2(1.)),2.)>.5;
    vec2 t=swapAxis?cell.yx:cell;
    vec2 ridge=vec2(max(abs(t.x)-.238,0.)*sign(t.x),t.y);
    float dist=length(ridge);
    float relief=(1.-smoothstep(.019,.112,dist))*filterWeight;
    vec2 slope=ridge*relief*6.93;
    if(swapAxis)slope=slope.yx;
    slope=mat2(.7071,-.7071,.7071,.7071)*slope;
    float patina=stipple(yard*20.)+.328*stipple(yard*vec2(4.,11.));
    float oxide=smoothstep(.934,1.13,patina)*smoothstep(.71,1.83,abs(yard.y));
    float boot=1.-smoothstep(.29,1.32,abs(yard.y));
    paint=mix(dye*(.81+.44*patina+.28*relief),uOxide,oxide*.72);
    rough=.57-.13*relief-.092*boot+.22*oxide;
    metal=.65-.33*oxide;
    n=normalize(n+vec3(slope.x,0.,slope.y));
  } else if(id==MAT_Brass||id==MAT_BlueIron) {
    float grain=stipple(p*89.);
    float spot=stipple(p*8.37)+.419*grain;
    float tarnish=smoothstep(.936,1.318,spot);
    paint=mix(paint,uLoam,tarnish*.57)*(.889+.182*grain);
    rough=clamp(rough+.22*tarnish,.19,.922);
    metal*=1.-.23*tarnish;
  } else if(id==MAT_Lamp) {
    vec3 eye=normalize(cameraPosition-vPoint);
    float frost=stipple(p*176.);
    float edge=pow(max(dot(n,eye),0.),.431);
    emit*=(.249+.608*edge+.103*frost)*(1.-.26*uNight);
    paint*=.64+.264*edge;
  }
  // Local, unshadowed spill from the small hooded lamps. The sun and active
  // gallery lights still use the game's dynamic shadow map and lamp list.
  if(vPoint.x>677.&&vPoint.x<697.&&vPoint.z>503.) {
    float dx=vPoint.x-678.6;
    float gap=4.51636;
    float x=clamp(floor(dx/gap+.5),0.,3.)*gap;
    vec3 delta=vec3(dx-x,vPoint.y-(54.846+x/3.),abs(vPoint.z-506.)-1.81);
    float mask=max(0.,1.-length(delta)/1.83);
    emit+=paint*uSap*mask*mask*(.243+2.29*uNight);
  }
}
`;

export function crossingFinish(lights) {
  const {opaque,state}=lights;
  const uniforms={...UniformsUtils.clone(UniformsLib.lights),...state,
    uLoam:{value:color('weave')},uLichen:{value:color('clover')},
    uOxide:{value:color('mill')},uSap:{value:color('cord')}};
  const fragmentShader=opaque.fragmentShader
    .replace('void main() {',weather+'\nvoid main() {')
    .replace('float shadow=getShadowMask();',
      'bridgeFinish(id,vPigment.rgb,distanceToEye,colour,N,shine,metal,ao,emit);\n  $&');
  return new ShaderMaterial({name:'Crossings · rubbed wood and exposed metal',
    vertexShader:opaque.vertexShader,fragmentShader,uniforms,lights:true,side:opaque.side,
    defines:opaque.defines,forceSinglePass:true});
}
