import {CircleGeometry,Matrix4,Mesh,ShaderMaterial} from 'three';
import {BOTH,path} from './event-workshop.js';
import {TAU,color} from './field.js';
import {FOOT_CONTACT,bezier,curve,pose,radial,turnings} from './machinehall-fit.js';
import {impeller} from './machinehall-racks.js';
import {desks} from './machinehall-desk.js';

// A suspended annunciator leaves the centre and every spoke of the floor
// open. Six signals per desk, laid out in the same order as the meadow discs.
const BORE_COUNT=48;
const PITCH=TAU/BORE_COUNT;
const FACE=6.822,DISPLAY=5.627;
const clockwise=i=>-TAU/4+(i+.5)*PITCH;
const direction=(a,r=0,height=0)=>pose(...radial(a,r,height),a+TAU/4);
const origin=[0,0,0];
const bands=(parts,profile)=>profile.forEach(([style,r,z,h,d])=>{
  turnings(parts,style,origin,[[r-d,z],[r,z],[r,z+h],[r-d,z+h]],96);
});
function crown(parts) {
  // Machined cross section of the gallery, from the fan intake to the roof.
  turnings(parts,'jade',origin,[[3.618,4.913],[3.675,4.626],[4.039,4.49],[5.968,4.503],
    [6.498,4.669],[6.826,4.998],[6.826,6.202],[6.977,6.321],[6.977,6.619],
    [6.608,6.913],[5.803,7.097],[4.348,7.86],[3.618,9.859],[3.171,10.246]],96);
  turnings(parts,'ink',origin,[[6.423,4.712],[6.719,4.845],[6.89,5.012],[6.89,6.247]],96);
  turnings(parts,'steel',origin,[[3.012,5.079],[3.459,4.59],[3.527,4.43],[3.887,4.43],[4.067,4.553]],96);
  bands(parts,[
    ['aged',6.913,5.006,.096,.219],['brass',6.998,5.097,.072,.189],
    ['gold',7.036,6.182,.086,.284],['ink',7.103,6.296,.158,.313],
    ['lamp',7.086,6.451,.091,.136],['brass',7.128,6.536,.072,.211],
    ['steel',6.712,6.754,.153,.288],['aged',4.379,7.832,.24,.262],
    ['brass',4.141,8.456,.121,.345],['steel',3.97,9.338,.255,.455],
    ['ink',5.632,4.427,.135,.509],['ice',5.486,4.401,.046,.238],
    ['aged',4.151,4.434,.146,.318],['gold',3.666,4.352,.108,.184]
  ]);
  for(const [z,r] of [[4.013,.602],[4.164,.879],[4.459,1.311],[5.41,1.477]]){
    parts.cap('steel',[0,0,z],2,r,.21,40);
    parts.hoop('brass',[0,0,z-.12],2,r,.049,48,6);
  }
  parts.pipe('jade',[0,0,4.052],[0,0,5.317],.619,36,1.423);
  parts.cap('lamp',[0,0,3.921],2,.411,.126,36);
  parts.cap('ink',[0,0,5.314],2,3.761,.132,64);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    parts.pipe('steel',radial(a,.926,4.062),radial(a,3.651,4.329),.036,6);
    parts.pipe('brass',radial(a,3.778,9.761),radial(a,6.395,6.852),.105,8);
    parts.pipe('dark',radial(a,6.314,6.948),radial(a,8.59,11.671),.079,8);
    parts.pipe('cool',radial(a,6.406,6.974),radial(a,8.679,11.671),.029,7);
  }
  for(const r of [1.678,2.115,2.734,3.187])
    parts.hoop('steel',[0,0,3.974+r*.1],2,r,.022,64,5);
}
function indicator({panel,box,pipe,cap}) {
  box('dark',[0,-.062,0],[.871,.184,1.039]);
  panel('steel',[0,-.155,0],[.841,.156,.939],1,.081,.017,2);
  box('ink',[0,-.234,0],[.767,.052,.851]);
  for(const side of BOTH) {
    cap('brass',[side*.388,-.248,.368],1,.019,.028,6);
    cap('brass',[side*.388,-.248,-.368],1,.019,.028,6);
    box('aged',[side*.389,-.243,.013],[.042,.031,.247]);
  }
  box('live',[0,-.187,-.591],[.352,.163,.036]);
  pipe('dark',[0,.932,-1.117],[0,2.69,-1.117],.077,7,.058);
  box('steel',[0,1.045,-1.136],[.278,.657,.127]);
}
function digits({print}) {
  for(let i=0;i<BORE_COUNT;i++){
    const angle=clockwise(i);
    print('n'+i,radial(angle,FACE+.277,DISPLAY),radial(angle-TAU/4,.723),.792,i+200);
  }
}
function fins({pipe,box,cord}) {
  // Duct bundles arch to the bearing drum, with a restraint sleeve at each end.
  for(let i=0;i<5;i++){
    const y=.22*i-.436;
    const start=[5.998,y,6.821],end=[3.669,y,9.671];
    cord(i===2?'aged':'cool',bezier(start,[5.699,y,8.748],[3.688,y,7.926],end,9),.092,7);
  }
  for(const [r,z] of [[5.961,7.053],[3.706,9.343]])box('steel',[r,0,z],[.357,1.287,.211]);
  for(const side of BOTH)pipe('aged',[6.652,side*.788,6.889],[8.203,side*1.028,11.737],.044,7);
}
function outerWall({box,pipe,cord}) {
  // All of this assembly sits behind the bores, above the booth roofs.
  box('jade',[38.983,0,8.431],[.227,4.849,8.631]);
  box('ink',[38.812,0,8.663],[.191,3.747,6.819]);
  for(let i=0;i<16;i++)box('steel',[38.669,0,5.578+i*.389],[.187,3.407,.168]);
  for(const z of [4.817,12.147]){
    box('aged',[38.581,0,z],[.475,4.722,.304]);
    box('lamp',[38.321,0,z-.097],[.074,2.397,.071]);
  }
  for(const side of BOTH){
    const y=side*2.098;
    box('jade',[38.609,y,3.861],[1.178,.643,.372]);
    box('steel',[38.518,y,13.773],[1.069,.663,.224]);
    pipe('steel',[38.343,y,3.764],[38.343,y,13.689],.242,9);
    pipe('brass',[38.092,y,4.048],[38.092,y,12.897],.069,7);
    for(const z of [4.788,8.856,12.027])box('aged',[38.216,y,z],[.728,.649,.189]);
    cord('cool',curve([38.162,y,10.539],[38.079,y,13.741],[35.724,y,13.217],6),.166,7);
  }
}
function ceilingTruss({pipe,cord,box}) {
  // Tapered, open-web radial truss. Ends before the annulus of swept lifts.
  const profile=x=>9.03+.108*x;
  const ends=[7.119,11.687,16.265,20.626,25.232,29.826];
  for(const side of BOTH){
    const y=side*.557;
    pipe('steel',[ends[0],y,profile(ends[0])],[ends[5],y,profile(ends[5])],.09,8);
    for(let i=0;i<ends.length-1;i++){
      const near=ends[i],far=ends[i+1],mid=(near+far)/2;
      const low=[mid,y,profile(mid)+.03];
      const rise=x=>[x,y,Math.min(13.079,profile(x)+1.268)];
      pipe('cool',rise(near),low,.063,6);
      pipe('cool',low,rise(far),.063,6);
      pipe('aged',rise(near),rise(far),.085,7);
    }
  }
  for(const x of ends){
    box('steel',[x,0,profile(x)],[.33,1.461,.246]);
    pipe('steel',[x,0,profile(x)],[x,0,13.829],.121,8);
    box('brass',[x,0,profile(x)-.156],[.47,.456,.117]);
  }
  for(let j=0;j<3;j++) {
    const y=(j-1)*.217;
    cord(j===1?'brass':'dark',path(22,t=>{
      const x=7.139+22.604*t;
      return [x,y,profile(x)+.246-.423*Math.abs(Math.sin(5*Math.PI*t))];
    }),.071,7);
  }
  for(const x of [12.876,22.931]){
    box('dark',[x,0,profile(x)-.163],[2.517,.637,.286]);
    box('lamp',[x,0,profile(x)-.316],[2.19,.343,.059]);
  }
}
function expansionJoint(parts) {
  // Straight aperture panels meet a 144-sided inner roof. The outer edge
  // remains 916 mm from a bore centre, outside even the 907 mm shaft sleeve.
  turnings(parts,'steel',origin,[[31.271,14.121],[31.484,14.121]],192);
}
function undergroundSign({box,print}) {
  for(const side of BOTH) {
    box('dark',[20.773,side*1.093,.002],[17.907,.173,.012]);
    box('live',[20.773,side*1.093,.012],[17.871,.048,.014]);
    box('aged',[36.268,side*1.093,.004],[4.074,.082,.014]);
  }
  for(const r of [13.927,26.291]){
    box('ink',[r,0,.006],[.568,1.898,.015]);
    print('grove',[r,0,.02],[0,1.811,0],[.392,0,0]);
  }
}
// Indirect pools of light, contact rings and etched graduations in the steel
// floor. No projection on the character or the rotating disc envelopes.
const VERTEX=/*glsl*/`
varying vec2 floorPoint;
varying vec3 point;
void main(){
  floorPoint=position.xy;
  point=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const FRAGMENT=/*glsl*/`
${FOOT_CONTACT}
uniform sampler2D uNoise; // shared abrasions
uniform vec3 steel;      // ambient colour of cast iron
uniform vec3 gold;       // compass brass
uniform vec3 glass;      // cold skylight
varying vec2 floorPoint;
varying vec3 point;
float line(float x,float d,float aa){return 1.-smoothstep(d-aa,d+aa,abs(x));}
void main(){
  vec2 p=floorPoint;
  float r=length(p);
  float a=atan(p.y,p.x);
  float aa=min(.08,.53*fwidth(r));
  float pitch=6.2831853/48.;
  float seam=(fract(a/pitch+.5)-.5)*r*pitch;
  float radius=(r-11.43);
  float sector=(fract(a/(pitch*6.))-.5)*r*pitch*6.;
  float age=.53*texture(uNoise,p*.068).r+.47*texture(uNoise,p*.273).r;
  float damp=1.-smoothstep(.1,1.93,length(vec2(radius,max(0.,abs(sector)-1.818))));
  float rim=(1.-smoothstep(.16,.67,abs(radius)))*smoothstep(.079,.15,abs(sin(a*4.)));
  float angle=cos(a*8.);
  float dial=line(r-3.844,.019,aa)+line(r-3.521,.026,aa)+line(r-5.266,.048,aa);
  dial+=line(seam,.018,aa)*line(r-4.38,.407+.243*smoothstep(.79,.811,angle),aa);
  float bounce=line(r-5.795,1.371,1.324)*(.22+.29*angle);
  vec3 base=mix(steel,glass,clamp((bounce+age*.093)*.36,0.,1.));
  // Reflect the two circular fixtures across the brushed deck.
  // A broad roughness lobe breaks into shorter glints along the milling grain.
  vec2 reflected=(point.xz-cameraPosition.xz)*vec2(1.,-1.)/max(.47,cameraPosition.y-point.y);
  vec2 polish=normalize(reflected+vec2(.0001));
  float rough=texture(uNoise,vec2(dot(p,polish),dot(p,vec2(-polish.y,polish.x)))*vec2(.18,.056)).r;
  vec2 ringProjection=p+reflected*(4.45+(age-.5)*.296);
  float band=line(length(ringProjection)-5.325,.28,1.039);
  float brass=line(length(p+reflected*6.47)-7.12,.35,1.46);
  float rake=pow(max(.0,1.-abs(normalize(point-cameraPosition).y)),1.45);
  float spec=rake*(.55+.81*rough)*(.27+.91*age);
  base+=spec*(glass*band*.646+gold*brass*.483)*(1.-damp);
  float occlusion=(.36+.31*(1.-smoothstep(1.7,5.54,r))+.543*damp+.318*rim)*(.933+.14*age);
  float edge=1.-smoothstep(27.,30.721,r);
  float contact=footContact(point);
  vec3 plate=mix(base,gold,clamp(dial,0.,1.))*(1.-contact*.67);
  gl_FragColor=vec4(plate,clamp((occlusion+dial+.224*contact)*edge,0.,.949));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
function shadow(factory,world) {
  const material=new ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,depthWrite:false,
    transparent:true,uniforms:{steel:{value:color('pupil')},gold:{value:color('inlay')},glass:{value:color('summer')},
      uTraveller:world.lights.state.uTraveller,uStep:world.lights.state.uStep,uNoise:world.lights.state.uNoise}});
  const wash=new Mesh(new CircleGeometry(30.78,112),material);
  wash.name='Machine hall · floor wash';
  wash.rotation.x=-TAU/4;wash.position.y=.004;factory.root.add(wash);
}

export function chamber(factory,world,axis) {
  const radialFrames=[],wall=[],braces=[],ducts=[];
  for(let i=0;i<BORE_COUNT;i++){
    const angle=i*PITCH;
    radialFrames.push(direction(clockwise(i),FACE,DISPLAY));
    if(i!==30)wall.push(pose(0,0,0,angle));
    if(i%3===0)braces.push(pose(0,0,0,angle));
    if(i%4===0)ducts.push(pose(0,0,0,angle+PITCH*1.5));
  }
  const rotor=pose(0,0,4.819).multiply(new Matrix4().makeRotationX(-TAU/4));
  const rotation=new Matrix4();
  factory.batch('annunciator',[pose()],crown);
  factory.batch('fan wheel',[rotor],parts=>impeller(parts,3.547,'cool',15),
    {move:(matrix,t)=>matrix.multiply(rotation.makeRotationZ(t*.29))});
  factory.batch('contacts',radialFrames,indicator);
  factory.batch('signal numbers',[pose()],digits,{printOnly:true});
  factory.batch('power rails',ducts,fins);
  factory.batch('ventilation gallery',wall,outerWall);
  factory.batch('roof gantry',braces,ceilingTruss);
  factory.batch('ceiling seam',[pose()],expansionJoint);
  factory.batch('hatch lines',[axis],undergroundSign);
  factory.extra(art=>shadow(art,world));
  desks(factory);
}
