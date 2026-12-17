import {BackSide,CylinderGeometry,Mesh,ShaderMaterial} from 'three';
import {color} from './field.js';

const SHAFT={wall:.879,bottom:2.976,lip:.133,segments:96};
const VERTEX=`
varying vec2 vPanel;
void main() {
  vec4 world=modelMatrix*vec4(position,1.);
  vPanel=vec2(uv.x*12.,world.y);
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const FRAGMENT=`
uniform vec3 uSteel; // blue iron under ambient light
uniform vec3 uBrass; // corner strips and screw heads
uniform vec3 uCool;  // lamp colour
uniform float uDeck; // height of the moving rim in world metres
varying vec2 vPanel;
float line(float distance,float width,float blur) {
  return 1.-smoothstep(width-blur,width+blur,abs(distance));
}
void main() {
  // Dimensions in metres on the developed surface of the drum.
  vec2 span=vec2(.464,1.933);
  vec2 uv=vec2(vPanel.x,(vPanel.y+17.76-4.029)/span.y);
  vec2 pos=(fract(uv+.5)-.5)*span;
  vec2 edge=.5*span-abs(pos);
  vec2 aa=max(fwidth(uv)*span,vec2(.001));
  float band=.5+.5*cos(pos.x*13.54);
  float stripe=.5+.5*sin(pos.x*31.13-.4);
  float engraving=line(edge.x-.047,.003,aa.x);
  float rib=line(edge.x,.021,aa.x);
  float rim=line(edge.y,.033,aa.y);
  float join=max(line(edge.y,.006,aa.y),line(edge.x,.005,aa.x));
  float glint=line(edge.x-.023,.002,aa.x)+line(edge.y-.036,.003,aa.y);
  float height=vPanel.y-uDeck;
  float glow=exp(-abs(height-.12)*1.28);
  float focus=1.-smoothstep(1.4,6.27,abs(height-1.55));
  float metal=.17+.26*band+.112*stripe+.075*pow(stripe,12.);
  vec3 surface=uSteel*(metal+.25*rib+.19*rim-.125*engraving);
  surface=mix(surface,uBrass*(.49+.25*stripe),.64*line(edge.x-.033,.004,aa.x));
  surface+=uCool*glint*.14;
  surface*=1.-.81*join;
  // Inset plate and a pair of countersunk rivets per corner.
  vec2 rivet=vec2(edge.x-.071,edge.y-.075);
  float radius=length(rivet);
  float aaR=max(aa.x,aa.y);
  surface*=1.-.68*line(radius,.016,aaR);
  surface+=uBrass*line(radius,.010,aaR)*(.45+clamp(rivet.y*46.,-.34,.35));
  float aperture=line(pos.y,.657,aa.y+.013);
  float lamp=line(pos.x,.014,aa.x)*aperture;
  surface*=1.-.75*line(pos.x,.033,aa.x)*line(pos.y,.716,aa.y);
  float falloff=exp(-abs(pos.x)*19.)*line(pos.y,.677,aa.y+.167);
  surface+=uCool*(.79*lamp+.128*falloff+.42*glow);
  surface*=.24+.76*focus;
  gl_FragColor=vec4(surface,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// All shafts share a single inner skin, just inside the existing sleeve.
// The mesh is visible only between boarding and stepping off the lift.
export function drum(world) {
  const uniforms={
    uSteel:{value:color('smoked').lerp(color('ocean'),.17)},
    uBrass:{value:color('brass')},
    uCool:{value:color('summer').lerp(color('glint'),.55)},
    uDeck:{value:0}
  };
  const mesh=new Mesh(new CylinderGeometry(SHAFT.wall,SHAFT.wall,1,SHAFT.segments,1,true),
    new ShaderMaterial({vertexShader:VERTEX,fragmentShader:FRAGMENT,uniforms,side:BackSide}));
  mesh.name='Launch shaft lining';
  mesh.visible=false;
  world.scene.add(mesh);
  // Several radial ceiling ribs cross the moving sleeve at roof height.
  // The lift walls fully occlude the ceiling whenever the deck is this high.
  const roof=world.scenery.rows.find(row=>row.key==='VentilationRing');
  let wasHidden=false;
  function open(pad,height) {
    const floor=world.app.data.underground.floor+SHAFT.bottom;
    const top=pad.y+SHAFT.lip;
    mesh.position.set(pad.x,(floor+top)*.5,pad.z);
    mesh.scale.y=top-floor;
    wasHidden=roof?.disabled;
    mesh.visible=true;
    move(height);
  }
  function move(height) {
    uniforms.uDeck.value=height;
    if(roof)roof.disabled=wasHidden||height>world.app.data.underground.floor+6;
  }
  function close() {
    if(mesh.visible&&roof)roof.disabled=wasHidden;
    mesh.visible=false;
  }
  return {open,move,close};
}
