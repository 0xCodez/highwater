// Units are metres, time in simulation seconds. The six loops stay fixed,
// creases run from the support down the warp, and the loose hem trails them.
export const silkVertex=`
attribute float fitting;
uniform float uClock;
uniform float uMotion;
varying vec3 wPoint,face;
varying vec2 textile;
varying float clasp,fold;
float drop(float u){return .7881+.20117*(1.-abs(2.*u-1.));}
vec3 drape(vec2 coordinates,float time,float phase,float wind) {
  float u=coordinates.x;
  float v=coordinates.y;
  float y=v*drop(u);
  float freeEnd=smoothstep(-.08,.94,y);
  float gust=wind*(.73+.27*sin(time*1.96+phase-y*3.15));
  float wave=3.23*time-6.31*y+phase+1.56*u;
  float bow=gust*(.217+.107*sin(wave))+.073*sin(wave-.83*u);
  float pleat=13.8*u+.65*sin(4.87*y+phase*.3)+.65*sin(wave);
  float crease=.051*sin(pleat)+.018*sin(pleat*1.91+phase);
  crease+=.016*sin(u*34.02-y*2.63+wave*.31)*(1.-.7*freeEnd);
  float push=freeEnd*bow+crease*smoothstep(0.,.13,y);
  float gather=pow(sin(17.28*(u-.038)),2.);
  float sag=(1.-freeEnd)*.023*gather;
  float lift=freeEnd*(.024+.102*bow*bow+.018*sin(wave+u*4.));
  return vec3(push,4.81-y*2.52+lift-sag,.105+1.21*u+freeEnd*(.028*sin(wave*.76)+.037*(.5-u)));
}
void main() {
  mat4 frame=modelMatrix*instanceMatrix;
  float phase=dot(frame[3].xz,vec2(.146,.235));
  float wind=dot(frame[0].xz,normalize(vec2(.86,.41)));
  float t=uClock*uMotion;
  vec3 shape=position;
  vec3 n;
  clasp=fitting;
  textile=uv;
  fold=1.;
  if(fitting<.5) {
    shape=drape(uv,t,phase,wind);
    vec3 width=drape(uv+vec2(.002,0.),t,phase,wind)-shape;
    vec3 down=drape(uv+vec2(0.,.002),t,phase,wind)-shape;
    n=normalize(cross(width,down));
    fold=.91+.09*cos(n.z*4.)-.12*(1.-smoothstep(0.,.076,uv.y));
    textile=vec2(uv.x,uv.y*drop(uv.x));
  } else n=normalize(vec3(cos(uv.y*6.283185),.44*sin(uv.y*6.283185),0.));
  face=normalize(mat3(frame)*n);
  wPoint=(frame*vec4(shape,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wPoint,1.);
}
`;
export const silkFragment=`
uniform vec3 uSilk,uBraid,uTrim;  // linear dye, embroidery thread, brass rings
uniform vec3 uToward,uSun,uFog,uCloud;
uniform float uFill,uNight;
uniform sampler2D pattern;       // R channel, woven mask, top left origin
uniform vec4 uPlane;             // water reflection plane and clip switch
varying vec3 wPoint,face;
varying vec2 textile;
varying float clasp,fold;
void main(){
  if(uPlane.z>.5 && wPoint.y<uPlane.x+.012)discard;
  vec3 eye=normalize(cameraPosition-wPoint);
  vec3 normal=normalize(face);
  if(dot(normal,eye)<0.)normal=-normal;
  float crest=texture2D(pattern,textile).r;
  float brocade=smoothstep(.17,.87,crest);
  float detail=1.-smoothstep(.4,1.1,fwidth(textile.y)*288.);
  float strand=sin(textile.y*1809.56+sin(textile.x*481.));
  float weft=cos(textile.x*1005.+textile.y*267.);
  float tooth=detail*(strand*.052+weft*.046);
  vec3 dye=uSilk*(.85+.98*min(.19,crest)+tooth);
  vec3 gilded=uBraid*(.89+tooth*1.4+.064*sin(87.2*textile.y+9.*textile.x));
  vec3 pigment=mix(dye,gilded,brocade);
  if(clasp>.5){brocade=step(1.5,clasp);pigment=mix(uSilk*.69,uTrim,brocade);}
  float ndl=dot(normal,uToward),rim=pow(1.-max(0.,dot(normal,eye)),3.);
  vec3 hemi=mix(vec3(.34,.31,.27),uCloud,.38+.28*normal.y)*(.79*uFill);
  vec3 light=hemi+uSun*(max(ndl,0.)*.73+max(-ndl,0.)*.32);
  // Thread glints and an off-axis satin lobe. Backlit silk transmits dye.
  float glint=pow(max(0.,dot(normal,normalize(eye+uToward))),24.);
  float sheen=pow(max(0.,dot(reflect(-eye,normal),uToward)),3.6);
  vec3 colour=fold*pigment*(light+vec3(.076+.048*uNight));
  colour+=uSun*(.033*sheen+.019*glint+.082*brocade*glint);
  colour+=uCloud*rim*(.043+.072*brocade);
  colour+=pigment*(.062+.16*brocade)*uNight;
  colour=mix(colour,uFog,smoothstep(42.,192.,distance(wPoint,cameraPosition))*.38);
  gl_FragColor=vec4(colour,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
