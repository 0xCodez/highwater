// A single, already animated skin belongs to the lift controller. The
// twelve pressed steel panels share the plate number sheet and the game's
// noise texture. Neither a second sleeve nor a ride clock is required.
import {TAU,color} from './field.js';

const FRAGMENT=/* glsl */`
uniform vec3 uSteel;     // iron sleeve
uniform vec3 uBrass;     // bearing strips
uniform vec3 uCool;      // blue service lamp
uniform vec3 uLamp;      // warm launch lamp
uniform float uDeck;     // actual moving disc in metres
uniform float uFloor;    // zero of the shaft gauge
uniform float uBlue;     // iris service shaft
uniform sampler2D uType; // same numbered cells as the deck badges
uniform sampler2D uNoise;// tileable studio surface grain
varying vec2 vPanel;     // developed sector and world height

float line(float delta,float radius,float aa) {
  return 1.-smoothstep(radius-aa,radius+aa,abs(delta));
}
float rounded(vec2 p,vec2 halfSize,float r,float aa) {
  vec2 d=abs(p)-halfSize+r;
  float edge=length(max(d,vec2(0.)))+min(max(d.x,d.y),0.)-r;
  return 1.-smoothstep(-aa,aa,edge);
}
void main() {
  const float pitch=.46025;
  float distanceUp=vPanel.y-uFloor;
  float mark=floor((distanceUp+1.)*.5)*2.;
  vec2 p=vec2((fract(vPanel.x)-.5)*pitch,distanceUp-mark);
  vec2 edge=vec2(.5*pitch,1.)-abs(p);
  vec2 aa=max(fwidth(vPanel)*vec2(pitch,1.),vec2(.00048));
  float blur=max(aa.x,aa.y);
  float kind=mod(floor(vPanel.x),3.);
  float deck=vPanel.y-uDeck;
  float reflected=exp(-abs(deck-.27)*2.3);
  float reach=.32+.68*(1.-smoothstep(1.96,8.2,abs(deck-1.45)));
  float brush=texture2D(uNoise,vPanel*vec2(.027,1.75)).r-.5;
  float stain=texture2D(uNoise,vPanel*vec2(.321,.055)).r;
  vec3 rim=mix(uBrass,uCool,.68*uBlue);
  vec3 glass=mix(uLamp,uCool,uBlue);
  float grain=.89+.19*stain+.28*brush;
  float stripe=.5+.5*cos(p.x*32.6-.7);
  float roll=.5+.5*cos(p.x*68.+.5);
  // Rolled centre field and a shadow just below the horizontal flange.
  vec3 base=uSteel*(.35+.61*stripe+.16*roll+.16*uBlue);
  base*=.7+.3*smoothstep(.041,.199,edge.y);
  base*=1.-.77*line(edge.x,.046,aa.x);
  base*=1.-.63*line(edge.y,.063,aa.y);
  float shelf=rounded(p,vec2(.151,.892),.071,blur);
  base+=uCool*.062*(shelf-rounded(p,vec2(.148,.889),.069,blur));
  base*=1.-.48*(rounded(p,vec2(.147,.887),.069,blur)-rounded(p,vec2(.141,.881),.065,blur));
  // Two rings with a gasket through the joint and four corner studs.
  base+=uSteel*.819*line(edge.y-.032,.024,aa.y);
  base+=rim*.83*line(edge.y-.046,.006,aa.y);
  base+=uCool*.28*line(edge.y-.057,.002,aa.y);
  base*=1.-.84*line(edge.y,.01,aa.y);
  vec2 stud=edge-vec2(.069,.1);
  float r=length(stud);
  base*=1.-.86*line(r,.018,blur);
  vec2 bolt=abs(stud);
  float hex=max(bolt.x,dot(bolt,vec2(.5,.866)));
  base+=rim*line(hex,.0123,blur)*(.64+clamp(stud.y*43.,-.52,.52));
  base*=1.-.83*line(r,.005,blur);
  // Continuous T guides bridge each expansion joint.
  float guide=line(edge.x,.031,aa.x);
  base=mix(base,uSteel*(.61+stripe),guide);
  base+=uCool*line(edge.x-.029,.0022,aa.x)*.51;
  base+=rim*line(edge.x-.016,.006,aa.x)*(.44+.41*roll);
  base*=1.-.83*line(edge.x,.005,aa.x);
  base+=rim*.49*line(edge.x-.038,.0024,aa.x);

  if(kind<.5) {
    // Frosted lamp behind an oval guard. Dark collars seat the glass.
    base*=1.-.81*rounded(p,vec2(.082,.802),.081,blur);
    float bezel=rounded(p,vec2(.067,.787),.066,blur)-rounded(p,vec2(.052,.761),.051,blur);
    base+=rim*(.37+.48*stripe)*bezel;
    float bulb=rounded(p,vec2(.034,.72),.033,blur);
    float spill=exp(-max(0.,abs(p.x)-.025)*18.)*line(p.y,.727,aa.y+.16);
    float shield=line(abs(p.x)-.028,.003,aa.x);
    float bar=line(fract(p.y*3.+.5)-.5,.029,aa.y*3.)*line(p.x,.069,aa.x);
    base+=glass*(.218*spill+.79*bulb*(1.-5.*abs(p.x)));
    base=mix(base,rim*(.43+.45*roll),max(bulb*shield,bar));
  } else if(kind<1.5) {
    // Paint the true height in metres above the lower landing. The
    // existing number sheet reads from right to left inside the bore.
    vec2 sign=vec2(.122,.118);
    base+=rim*.73*rounded(p,sign,.034,blur);
    base=mix(base,uSteel*.27,rounded(p,sign-.008,.028,blur));
    float index=clamp(mark-1.,0.,47.);
    vec2 cell=vec2(mod(index,8.),floor(index/8.));
    vec2 label=p/vec2(.192,.18);
    vec4 ink=texture2D(uType,vec2(0.,1.)+(cell+.5-label)*vec2(.125,-.125));
    base=mix(base,ink.rgb,ink.a*rounded(p,vec2(.094,.086),.004,blur));
    float scale=line(abs(p.y)-.5,.307,aa.y);
    float tick=line(fract(p.y*10.+.5)-.5,.041,aa.y*10.);
    float halfMetre=line(abs(p.y)-.5,.009,aa.y);
    base+=rim*scale*(.46*line(p.x,.004,aa.x)+.86*tick*line(p.x,.041,aa.x)+
      .63*halfMetre*line(p.x,.084,aa.x));
    base+=uCool*.71*line(p.y,.005,aa.y)*line(abs(p.x)-.148,.021,aa.x);
  } else {
    // Two helical armoured cables and saddles in an inspection channel.
    float x=abs(p.x)-.052;
    base*=1.-.92*line(p.x,.117,aa.x);
    float seat=line(abs(p.y)-.698,.044,aa.y);
    float twist=.5+.5*cos((vPanel.y+x*.64)*284.);
    twist=mix(twist,.5,smoothstep(.005,.042,aa.y));
    float crown=1.-smoothstep(.001,.031,abs(x+.007));
    base+=uCool*(.035+.37*crown)*(.43+.57*twist)*line(x,.03,aa.x);
    base=mix(base,rim*(.34+.46*roll),seat*line(p.x,.128,aa.x));
    base*=1.-.84*line(x,.009,aa.x)*line(abs(p.y)-.698,.008,aa.y);
    base+=rim*.49*line(abs(p.x)-.112,.004,aa.x);
  }
  base*=grain;
  base+=uCool*(.057+.218*guide)*reflected;
  gl_FragColor=vec4(base*reach,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Shape the original 96 meridians into ribs without changing the moving
// mesh transform. Every chord is outside the deck and inside the sleeve.
const FLUTES=[[0,.876],[.056,.876],[.074,.879],[.248,.88],[.5,.88],[.752,.88],[.926,.879],[.944,.876]];
export function lining(world,atlas) {
  const skin=world.scene.getObjectByName('Launch shaft lining');
  const {floor,hatch}=world.app.data.underground;
  const {position,uv}=skin.geometry.attributes;
  const segments=FLUTES.length*12;
  for(let i=0;i<position.count;i++) {
    const sample=i%(segments+1);
    const [s,r]=FLUTES[sample%FLUTES.length];
    const u=(Math.floor(sample/FLUTES.length)+s)/12;
    position.setX(i,r*Math.sin(u*TAU));position.setZ(i,r*Math.cos(u*TAU));
    uv.setX(i,u);
  }
  position.needsUpdate=uv.needsUpdate=true;
  skin.geometry.computeBoundingSphere();
  const {material}=skin;
  Object.assign(material.uniforms,{
    uNoise:world.lights.state.uNoise,uFloor:{value:floor},
    uType:{value:atlas},uLamp:{value:color('noon')},uBlue:{value:0}
  });
  material.fragmentShader=FRAGMENT;
  material.needsUpdate=true;
  return eye=>{
    if(!skin.visible)return false;
    material.uniforms.uBlue.value=+(Math.abs(skin.position.x-hatch[0])<.01);
    return eye.y>floor+4.5&&eye.y<skin.position.y+.5*skin.scale.y;
  };
}
