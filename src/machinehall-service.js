import {Mesh,PlaneGeometry,ShaderMaterial} from 'three';
import {BOTH} from './event-workshop.js';
import {color,mix,TAU} from './field.js';
import {BAY,FIRST,FOOT_CONTACT,HATCH,PASSAGE,center,curve,offset,turn} from './machinehall-fit.js';

const START=38.83,STOP=HATCH+2.8,WIDTH=3.535;
const ENTRY=38.64,OPENING=2.204;
const archPoints=(x,y,top,bend)=>{
  const left=[x,-y,top-bend],right=[x,y,top-bend];
  return [[x,-y,.126],...curve(left,[x,-y,top],[x,-y+bend,top],6),
    ...curve([x,y-bend,top],[x,y,top],right,6),[x,y,.126]];
};
function door({cord,box,panel,cap,print,pipe}) {
  for(const dx of [-.196,.23]){
    cord('jade',archPoints(dx,OPENING+.135,4.037,.97),.213,10);
    cord('brass',archPoints(dx-.04,OPENING-.046,3.84,.832),.044,6);
  }
  for(const side of BOTH){
    const y=side*(OPENING+.547);
    box('jade',[.378,y,2.247],[1.553,.846,4.463]);
    panel('steel',[-.387,y,1.894],[.144,.644,3.692],0,.16,.028);
    panel('ink',[-.447,y,1.914],[.085,.347,3.381],0,.149,.018);
    pipe('ice',[-.493,y,.52],[-.493,y,3.35],.044,9);
    for(let i=0;i<6;i++)cap('gold',[-.474,y+side*.214,.452+i*.609],0,.043,.076,6);
    for(const z of [.349,3.435])panel('aged',[-.036,y,z],[.917,.724,.151],2,.059,.024);
    // Two return-air boxes tie the wide steel arch into the radial booth walls.
    // The tunnel-side cheeks extend to the first cabinets with no narrow notch.
    box('jade',[.973,side*2.821,2.137],[.647,1.401,4.274]);
    box('jade',[.429,side*4.112,2.17],[1.643,2.079,4.34]);
    box('steel',[-.884,side*4.961,2.206],[1.762,.21,4.412]);
    const grille=side*4.011;
    panel('steel',[-.388,grille,2.166],[.116,1.566,3.943],0,.146,.024,2);
    panel('ink',[-.43,grille,2.192],[.068,1.298,3.243],0,.114,.013,2);
    print('perforated',[-.47,grille,2.18],[0,1.216,0],3.069);
    for(let i=0;i<17;i++)box('cool',[-.476,grille,.789+i*.173],[.041,1.233,.084]);
    for(const z of [.586,3.747])box('brass',[-.457,grille,z],[.059,1.28,.056]);
    box('lamp',[-.466,grille,3.958],[.037,.881,.045]);
    pipe('steel',[-.474,side*3.152,.016],[-.474,side*3.152,4.397],.055,9);
    box('steel',[.052,side*(OPENING-.007),.273],[1.03,.253,.539]);
  }
  box('jade',[.075,0,4.164],[.865,4.844,.63]);
  panel('brass',[-.411,0,4.185],[.169,3.987,.725],0,.123,.03);
  panel('ink',[-.486,0,4.185],[.158,3.891,.627],0,.08,.027);
  print('service',[-.57,0,4.185],[0,3.781,0],.54);
  print('launch',[.512,0,4.136],[0,-3.473,0],.49);
  // Fanlight and steel spandrel fill the blind panel up to the drum soffit.
  panel('jade',[.416,0,8.822],[.492,4.705,8.771],0,.443,.047,4);
  // The old solid header ends at 14.094 m. Fold the top return over its
  // exposed edge and into the underside of the 14.159 m outer ceiling.
  box('steel',[.626,0,13.679],[.868,5.365,1.067]);
  box('aged',[.138,0,13.191],[.201,4.649,.183]);
  for(const sign of BOTH)for(let i=0;i<3;i++){
    const y=sign*(1.909-.271*i);
    pipe(i===0?'aged':'steel',[.095,y,4.454],[.095,y,13.22],.117,9);
    if(i===1)pipe('live',[-.009,y,5.289],[-.009,y,11.86],.052,7);
  }
  for(let i=0;i<24;i++)box('cool',[.027,0,5.133+i*.315],[.166,2.422,.112]);
  for(const level of [5.938,11.468]){
    panel('jade',[-.175,0,level],[.499,3.261,.286],2,.101,.04);
    box('lamp',[-.429,0,level],[.027,2.956,.085]);
  }
}

function lintel({panel,box,pipe,cap,cord}) {
  // Two rolled fluorescent tubes under a suspended return-air cassette.
  panel('jade',[0,0,4.257],[2.247,1.68,.279],2,.181,.04,3);
  panel('ink',[0,0,4.107],[2.12,1.466,.095],2,.125,.022,2);
  for(const side of BOTH){
    const y=side*.493;
    pipe('ice',[-.892,y,4.053],[.892,y,4.053],.073,10);
    for(const x of [-.927,.927]){
      cap('cool',[x,y,4.055],0,.092,.133,8);
      box('steel',[x,y,4.13],[.152,.19,.122]);
    }
    for(const dz of [.134,-.15]){
      const v=y+dz;
      pipe('steel',[-.942,v,4.02],[.942,v,4.02],.016,6);
    }
    for(const dy of [1.119,1.881]){
      const anchor=side*dy;
      pipe('steel',[0,anchor,4.476],[0,anchor,3.848],.024,6);
      cap('brass',[0,anchor,3.894],2,.046,.064,8);
    }
    box('cool',[0,side*1.494,3.867],[.096,.941,.044]);
    cord('steel',curve([0,side*2.106,4.046],[0,side*2.976,4.103],[0,side*3.409,3.25],7),.109,8);
  }
  for(let i=0;i<14;i++)box('steel',[-.777+i*.119,0,4.048],[.031,.481,.037]);
}

function plenum({pipe,box,panel,cord}){
  for(const side of BOTH){
    const y=side*2.317;
    const half=BAY/2;
    pipe('cool',[-half,y,4.152],[half,y,4.152],.247,16,.247,false);
    for(const dy of [1.092,1.916])box('jade',[0,side*dy,3.982],[BAY,.082,.193]);
    for(let i=0;i<6;i++){
      const v=side*(1.211+i*.113);
      pipe(['steel','ocean','dark','signal','aged','steel'][i],[-half,v,4.024],[half,v,4.024],.052,8,.052,false);
    }
    for(const x of [-1.842,0,1.842]){
      pipe('jade',[x-.063,y,4.152],[x+.063,y,4.152],.273,14,.273,false);
      box('steel',[x,side*1.53,3.923],[.059,.873,.046]);
    }
    const spine=side*3.45;
    for(const dx of [-1.218,1.123]){
      box('jade',[dx,spine,2.04],[2.281,.175,4.078]);
      box('steel',[dx,side*3.352,.177],[2.28,.092,.228]);
    }
    box('steel',[0,spine,2.186],[.077,.208,4.382]);
    // A swept shoulder leaves headroom above the inspection space.
    for(const x of [-.19,.19])cord('jade',curve([x,side*3.371,3.052],[x,side*3.34,4.352],
      [x,side*2.575,4.377],7),.07,7);
    panel('ink',[0,side*3.344,1.69],[1.763,.136,2.342],1,.144,.031,3);
  }
}

function decking({box,cap}){
  // Tops stay within 8 mm of the authored deck and never cross a lift lip.
  const segment=BAY/4;
  for(let i=0;i<4;i++){
    const x=-BAY*.5+(i+.5)*segment;
    box(i%2?'steel':'jade',[x,0,-.011],[segment-.023,1.964,.029]);
    for(const sign of BOTH){
      box('dark',[x,sign*1.192,-.011],[segment-.014,.293,.028]);
      for(let k=0;k<11;k++)box('steel',[x-.504+k*.101,sign*1.192,.001],[.04,.258,.01]);
      for(const dx of [-.475,.475])cap('aged',[x+dx,sign*.898,.004],2,.025,.008,6);
    }
  }
  for(const side of BOTH){
    box('brass',[0,side*1.009,-.008],[BAY,.048,.034]);
    box('cool',[0,side*1.369,-.009],[BAY,.052,.031]);
    for(const x of [-1.78,1.78]){
      box('ink',[x,side*1.011,.009],[.412,.114,.007]);
      box('lamp',[x,side*1.011,.014],[.317,.047,.006]);
    }
  }
}
function partition({panel,box,pipe,print,cord,cap}) {
  panel('jade',[0,0,1.758],[1.633,.258,2.763],1,.09,.028,2);
  box('ink',[.101,-.154,1.728],[1.128,.098,1.552]);
  print('slats',[.101,-.206,1.727],1.022,1.459);
  for(const sign of BOTH){
    const x=.101+sign*.545;
    pipe('cool',[x,-.199,.867],[x,-.199,2.61],.02,6);
    for(const z of [.868,2.612])cap('brass',[x,-.201,z],1,.028,.019,6);
  }
  const line=-.664;
  pipe('aged',[line,-.185,.003],[line,-.185,3.265],.068,10);
  cord('aged',curve([line,-.185,3.265],[line,-.185,4.229],[line,-.71,4.19],8),.068,8);
  for(const z of [.282,.837,2.188,2.895])cap('steel',[line,-.185,z],2,.103,.087,8);
  box('dark',[.128,-.153,2.833],[.572,.074,.116]);
  box('live',[.128,-.202,2.828],[.496,.035,.057]);
}
function endWall({box,panel,print,pipe,cap,surface}) {
  // The boom exits through the round sleeve. A square-to-round soffit closes
  // the four unused corners in the original 2 m ceiling cut. The innermost
  // edge meets the outside of SilkShaft, above the operating doorway.
  surface('steel',64,1,(u,v)=>{
    const a=TAU*u,cos=Math.cos(a),sin=Math.sin(a);
    const r=mix(.907*Math.cos(TAU/52)-.001,1.016/Math.max(Math.abs(cos),Math.abs(sin)),v);
    return [[r*cos,r*sin,4.455],[0,0,-1],cos*r,sin*r];
  });
  for(const side of BOTH){
    const y=side*2.286;
    // Return boxes take all six conductors and the air duct above the sign.
    panel('steel',[-2.035,side*1.906,4.129],[.386,1.953,.668],0,.087,.019,3);
    cap('aged',[-1.811,side*2.317,4.14],0,.251,.139,16);
    print('slats',[-1.834,side*1.476,4.143],[0,-.696,0],.341);
    panel('jade',[2.69,y,2.21],[.171,2.337,4.257],0,.271,.038);
    panel('steel',[2.571,y,2.312],[.125,1.672,3.269],0,.162,.024);
    print('perforated',[2.497,y,2.266],[0,1.438,0],2.771);
    for(const dy of [-.751,.751]){
      pipe('aged',[2.416,y+dy,.139],[2.416,y+dy,4.458],.099,10);
      for(const h of [.29,1.136,3.319,4.195])cap('steel',[2.416,y+dy,h],2,.136,.122,8);
    }
    panel('jade',[-.27,side*3.465,2.214],[5.773,.192,4.392],1,.243,.029);
    for(const x of [-2.273,.06,1.998]){
      panel('jade',[x,side*3.322,2.29],[1.543,.17,3.544],1,.134,.044);
      print('slats',[x,side*3.225,2.545],[-side*1.263,0,0],1.693);
      box('lamp',[x,side*3.233,.773],[.844,.054,.094]);
    }
  }
  box('ink',[2.649,0,2.186],[.24,2.424,4.344]);
  for(const x of [-2.457,-2.246]){
    box('jade',[x,0,4.19],[.234,6.988,.521]);
    box('live',[x,0,3.911],[.082,6.326,.049]);
  }
  panel('steel',[-2.611,0,3.49],[.184,3.417,.692],0,.091,.031);
  print('grove',[-2.708,0,3.481],[0,3.228,0],.475);
  print('launch',[-2.513,0,3.481],[0,-3.228,0],.475);
  for(const side of BOTH)pipe('aged',[-2.614,side*1.353,3.697],[-2.614,side*1.353,4.47],.041,8);
}
function direction({box,panel,print,pipe}) {
  panel('steel',[0,0,3.489],[.181,2.477,.463],0,.053,.024,3);
  print('grove',[-.096,0,3.489],[0,2.323,0],.344);
  print('launch',[.096,0,3.489],[0,-2.323,0],.344);
  for(const side of BOTH)pipe('aged',[0,side*.974,3.677],[0,side*.974,4.431],.024,6);
}

// Soft occlusion under the raised equipment, with a broken reflection along
// the central deck. The exact footprint is clipped short of both thresholds.
const VERTEX=/*glsl*/`
varying vec3 point;
varying vec2 deck;
void main(){
  point=(modelMatrix*vec4(position,1.)).xyz;
  deck=position.xy;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
}`;
const FRAGMENT=/*glsl*/`
${FOOT_CONTACT}
uniform vec3 shade; // blue-black rubber
uniform vec3 tube;  // fluorescent bounce
uniform sampler2D uNoise; // shared grain
uniform vec3 spacing; // first centre, repeat, overall midpoint in survey metres
varying vec3 point;
varying vec2 deck;
void main(){
  float y=abs(deck.y);
  float slot=(deck.x+spacing.z-spacing.x)/spacing.y;
  float bay=floor(slot+.5);
  float dx=abs(slot-bay)*spacing.y;
  float side=smoothstep(1.03,1.65,y);
  float frame=1.-smoothstep(.98,1.572,dx);
  if(bay==2.||bay==6.)frame=smoothstep(1.5,2.74,y);
  float dirt=texture(uNoise,point.xz*vec2(.11,.257)).r;
  float edge=clamp(frame*side+.39*smoothstep(2.11,3.01,y),0.,1.);
  float fall=(1.-smoothstep(1.2,1.912,dx))*smoothstep(.69,1.689,y);
  float shadow=.23+.525*edge+.105*fall;
  vec3 reflected=normalize(cameraPosition-point);
  // Project the real rows of overhead tubes on the waxed centre panels.
  vec2 reflectedTile=(point.xz-cameraPosition.xz)/max(.451,cameraPosition.y-point.y);
  vec2 direction=vec2(dot(reflectedTile,vec2(-.7071)),dot(reflectedTile,vec2(.7071,-.7071)));
  vec2 landing=vec2(deck.x+spacing.z-spacing.x,-deck.y)+direction*(4.053+.128*(dirt-.5));
  float strike=abs(fract(landing.x/spacing.y+.5)-.5)*spacing.y;
  float stripe=exp(-3.48*abs(abs(landing.y)-.514+(dirt-.5)*.193))*(1.-smoothstep(.5,1.76,strike));
  float angle=.31+.69*max(0.,.95-abs(reflected.y));
  float contact=footContact(point);
  float gleam=(.32+.73*dirt)*angle*stripe*(1.-edge)*(1.-contact);
  float endFade=1.-smoothstep(21.38,23.16,abs(deck.x));
  gl_FragColor=vec4(mix(shade,tube,gleam),clamp(shadow+gleam*.315+.35*contact,0.,.89)*endFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function footprint(factory,world){
  const middle=(START+HATCH-1.7)/2;
  const material=new ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,
    uniforms:{shade:{value:color('pupil').multiplyScalar(.32)},tube:{value:color('summer')},
      uTraveller:world.lights.state.uTraveller,uStep:world.lights.state.uStep,
      uNoise:world.lights.state.uNoise,spacing:{value:[FIRST,BAY,middle]}},depthWrite:false,transparent:true});
  const contact=new Mesh(new PlaneGeometry((middle-START)*2,WIDTH*2),material);
  contact.name='Machine hall · contact shade';
  contact.rotation.order='YXZ';
  contact.rotation.set(-TAU/4,-PASSAGE,0);
  contact.position.set(middle*Math.cos(PASSAGE),.02,middle*Math.sin(PASSAGE));
  factory.root.add(contact);
}

export function service(factory,world,axis) {
  const pitches=Array.from({length:10},(_,i)=>offset(axis,center(i)));
  const jambs=[];
  for(const i of [0,3,4,7,8])for(const side of BOTH){
    const panel=offset(axis,center(i)+BAY/2,side*3.297,0,turn(side));
    jambs.push(panel);
    factory.block('ServiceTunnel · grille',panel,[0,-.13,1.675],[1.643,.287,3.349]);
  }
  factory.batch('airway',pitches,plenum);
  factory.batch('cassette lamps',pitches,lintel);
  factory.batch('raised floor',pitches,decking);
  factory.batch('air returns',jambs,partition);
  const gate=offset(axis,ENTRY);
  factory.batch('tunnel gate',[gate],door);
  factory.batch('grove wall',[offset(axis,HATCH)],endWall);
  factory.batch('suspended directions',[2,6].map(i=>offset(axis,center(i)+BAY*.5)),direction);
  for(const side of BOTH){
    // Splay the front 4.5 degrees. A sprint across the jamb can slide in
    // either direction, including a return from beside the changing booths.
    const jamb='ServiceTunnel · jamb';
    factory.block(jamb,gate,[.503,side*3.613,2.153],[1.595,3.054,4.306]);
    factory.block(jamb,gate,[-.884,side*4.961,2.206],[1.762,.21,4.412]);
    factory.block(jamb,gate,[-.177,side*4.112,2.153],[.595,2.076,4.306]);
    factory.block(jamb,gate,[-.298,side*2.669,2.206],[.344,1.143,4.412],side*.078);
    factory.block('ServiceTunnel · lining',axis,[(START+STOP)/2,side*3.478,2.207],[STOP-START,.273,4.414]);
    factory.block('ServiceTunnel · terminal',axis,[HATCH-.26,side*3.337,2.216],[5.7,.253,4.432]);
    factory.block('ServiceTunnel · terminal',axis,[HATCH+2.637,side*2.213,2.207],[.51,2.473,4.414]);
  }
  factory.block('ServiceTunnel · head',axis,[ENTRY,0,4.096],[1,4.62,.491]);
  factory.block('ServiceTunnel · plenum',axis,[center(4)+BAY/2,0,4.246],[BAY*10,4.688,.58]);
  factory.block('ServiceTunnel · terminal',axis,[HATCH+2.648,0,2.206],[.253,2.49,4.412]);
  for(const [x,w] of [[center(2)+BAY/2,2.48],[center(6)+BAY/2,2.48],[HATCH-2.61,3.431]])
    factory.block('ServiceTunnel · direction',axis,[x,0,3.493],[.19,w,.501]);
  factory.extra(art=>footprint(art,world));
}
