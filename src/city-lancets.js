// A semicircular head over a glazed wall. Distances in the fretwork are in
// metres. Pane distortion, room silhouettes and the neighbouring colonnade
// move at three different rates as the eye passes the opening.
export const lancet=`
uniform vec3 uVerde; // sea-green bottle glass
uniform vec3 uAmber; // lamp behind the cames
uniform vec3 uLead;  // darkened alloy
float traceLine(float dist,float halfWidth,float aa) {
  return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(dist));
}
float fanGrid(float x,float interval) {
  return abs(fract(x/interval+.5)-.5)*interval;
}
vec3 fanWindow(vec3 tint,vec3 N,vec3 eye,vec3 reflection) {
  float radius=.5*vEdge.x;
  float spring=vEdge.y-radius;
  vec2 point=vTile*vEdge-vec2(radius,spring);
  float edge=radius-length(vec2(point.x,max(point.y,0.)));
  if(edge<0.)discard;
  vec2 p=point/radius;
  float aa=clamp(.48*max(fwidth(p.x),fwidth(p.y)),.001,.092);
  float h=vTile.y*vEdge.y;
  float r=length(p);
  float angle=atan(p.x,max(.0,p.y)+.00001);
  float rib=fanGrid(angle,TAU/32.)*r;
  float slit=fanGrid(p.x,.25);
  float feather=abs(p.x);
  float pane=mod(floor(p.x*8.)+floor(h*1.31),3.);
  float grain=texture(uNoise,point*.713).r;
  float cloud=texture(uNoise,point*.014).r;
  float bubble=texture(uNoise,point*1.76).r;
  float roughness=.57*grain+.25*cloud+.18*bubble;
  vec2 along=vec2(dot(vAcross,eye),eye.y);
  float facing=clamp(dot(eye,N),.09,1.);
  vec2 inside=point-along*(1.8/facing);
  vec2 recess=fract(inside*vec2(.291,.22));
  float frame=traceLine(recess.x-.5,.17,.089);
  float drapes=traceLine(recess.y-.7,.32,.031);
  float lamps=exp(-7.65*length((recess-.5)*vec2(1.33,.75)));
  vec3 fire=uAmber*(.31+uNight*1.08)*(.042+drapes*(.127*frame+.66*lamps));
  vec3 glass=tint*(.41+.07*pane+.39*roughness)+fire;
  float amber=0.,lead=0.;
  // An opalescent sun and alternating sea-glass wedges above the sill.
  if(p.y>0.) {
    float cusp=mod(floor(angle*32./TAU),2.);
    float beam=traceLine(rib,.054*(.79-r),aa);
    float orbit=traceLine(r-.824,.017,aa);
    float disc=1.-smoothstep(.221-aa,.221+aa,r);
    glass=mix(glass,uVerde,.07+.57*cusp)*(.89+.34*cloud);
    glass+=uAmber*(disc*.573+.128*beam+.096*orbit)*(.862+uNight);
    amber=max(traceLine(r-.256,.013,aa),max(beam,orbit));
    lead=max(traceLine(rib,.0057,aa)*(1.-disc),traceLine(r-.28,.013,aa));
    lead=max(lead,traceLine(r-.934,.009,aa));
  } else {
    // Chevron fan tails echo the shallow relief in the limestone below.
    float fold=fanGrid(h/radius-.68*fanGrid(p.x,.5),.285);
    float groove=fanGrid(point.y,1.076);
    float comb=traceLine(fold,.006,aa)*smoothstep(.21,.77,feather);
    float inset=traceLine(min(feather,1.-feather)-.099,.027,aa);
    glass=mix(glass,uVerde*.79,.19*step(.646,feather));
    amber=max(.79*comb,max(traceLine(slit-.015,.005,aa),.57*inset));
    lead=max(traceLine(slit,.008,aa),traceLine(groove/radius,.004,aa));
  }
  float border=min(edge,h)/radius;
  amber=max(amber,max(traceLine(border-.055,.012,aa),traceLine(p.y,.022,aa)));
  lead=max(lead,traceLine(border,.027,aa));
  vec3 reflected=normalize(reflection+vec3(roughness-.5,grain-.5,bubble-.5)*.018);
  vec2 projection=point+vec2(dot(vAcross,reflected),reflected.y)*24./facing;
  float street=step(-7.,projection.y);
  float colonnade=traceLine(fanGrid(projection.x,5.445),.75,.32);
  vec3 reflectedSky=mix(uFog,uSky,smoothstep(.11,.81,reflected.y));
  vec3 reflectedGlass=mix(uPaper*.127,reflectedSky,street)*(.73-.47*colonnade)*uFill;
  float sun=max(0.,dot(N,uToward));
  float shine=pow(max(0.,dot(reflected,uToward)),110.);
  float fresnel=.054+.39*pow(1.-facing,3.);
  float lamp=.276+.63*uFill+.29*uNight;
  vec3 rgb=glass*lamp+reflectedGlass*fresnel+uSun*shine*.43;
  vec3 gilding=uGilt*(.35+.36*sun+.27*roughness+.48*uNight);
  rgb=mix(rgb,gilding,amber);
  rgb=mix(rgb,uLead*.71,lead);
  return rgb*(.48+.52*smoothstep(0.,.17,border));
}
`;
