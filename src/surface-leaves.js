// The colour pass and the shadow caster use the same movement. Root weights
// are zero, including the vertices where an individual blade meets the ground.
export const wind=/* glsl */`
vec3 branchMotion(vec3 point,float weight,bool tall,float seconds,vec3 soles) {
  float front=dot(point.xz,vec2(.469,.794))-seconds*1.57;
  float local=dot(point.xz,vec2(-1.08,.627))+point.y*.493-seconds*2.71;
  float gust=.79*sin(front)+.38*sin(local);
  float response=weight*(tall?.084:.036);
  vec3 motion=vec3(gust,-.151*abs(gust),.326*gust+.294*sin(front+.74*local))*response;
  if(!tall) {
    vec2 away=point.xz-soles.xz;
    float tread=(1.-smoothstep(.065,.63,length(away)))*(1.-smoothstep(1.,1.79,abs(soles.y-point.y)));
    motion.xz+=normalize(away+vec2(.0001))*weight*tread*.179;
    motion.y-=weight*tread*.149;
  }
  return motion;
}
`;

// Alpha is area coverage. RGB is already weighted by it before generating
// mipmaps, so the edge of a leaf never averages in transparent black.
export const leafMask=/* glsl */`
float leafCoverage(vec2 uv,int layer,float alpha) {
  return layer>1?alpha*(1.-smoothstep(.29,.487,abs(uv.x-.5))):alpha;
}
float leafCut(int layer,float distanceToEye) {
  float close=layer==3?.204:layer==2?.281:layer==0?.371:.433;
  float farCut=layer==3?.136:layer==2?.198:layer==0?.235:.286;
  return mix(close,farCut,smoothstep(5.,82.,distanceToEye));
}
`;

export const leafColour=leafMask+/* glsl */`
// Resolve the silhouette on the existing MSAA samples. The reflection target
// has one sample, so it keeps the same binary cut as the shadow caster.
float leafEdge(float mask,float cut) {
  #ifdef ALPHA_TO_COVERAGE
    if(uPlane.z<.5) {
      float width=min(.984*cut,.054+.72*fwidth(mask));
      float edge=smoothstep(cut-width,cut+width,mask);
      if(edge<.01)discard;
      return edge;
    }
  #endif
  if(mask<cut)discard;
  return 1.;
}
vec3 canopy(vec4 branch,inout vec3 N,out float alpha) {
  alpha=leafEdge(branch.a,.263);
  // The orthographic bake already contains the species' measured pigment
  // and varies through the height of a crown. Don't gamma-decode it twice.
  vec3 leaf=branch.rgb/branch.a;
  float tip=1.-vTile.y;
  vec3 crown=leaf*(.338+.193*tip);
  N=normalize(vec3(vNormalW.x,.792+.497*tip,vNormalW.z));
  return crown*mix(vec3(.84,.941,1.042),vec3(1.055,1.,.971),tip);
}
vec3 sprig(int layer,vec3 dye,float distanceToEye,inout vec3 N,out float through,out float alpha) {
  vec4 texel=texture(uSprigs,vec3(vTile,float(layer)),-.159);
  alpha=leafEdge(leafCoverage(vTile,layer,texel.a),leafCut(layer,distanceToEye));
  vec3 ink=texel.rgb/texel.a;
  bool low=layer>=2;
  float tip=clamp(vPigment.a,0.,1.);
  float slope=clamp((ink.g-.344)*1.564,-.46,.715);
  float branch=clamp((ink.r-ink.b)*3.32,.0,1.);
  float freckles=dot(vPoint.xz,vec2(.379,1.162));
  float cluster=.775+.116*sin(freckles+.63*vPoint.y)+.087*cos(vPoint.x*2.124-vPoint.z*.776);
  vec3 tint=mix(vec3(.791,.906,.917),vec3(1.062,1.01,.792),tip);
  vec3 body=dye*tint;
  if(layer==3)body=mix(vec3(.081,.149,.043),dye,smoothstep(.318,.697,ink.g));
  float value=clamp(.148+1.46*ink.g,.206,low?1.146:1.293);
  body*=mix(vec3(.87,1.,1.094),vec3(1.127,.957,.83),branch);
  vec3 axis=normalize(mix(vNormalW,vec3(0.,1.,0.),low?.678:.446));
  // A different tilt on the two halves of the leaf breaks up the specular
  // plane of an entire spray. Inputs are all filtered by the same mip chain.
  vec2 tilts=vec2(slope,.323*branch-.527*slope);
  N=normalize(axis+vec3(tilts.x,0.,tilts.y)*(low?.216:.432));
  through=(low?.218:.287)*(.31+.69*tip)*(.669+.31*slope);
  return body*value*cluster*(low?.696+.489*tip:.867+.327*tip);
}
`;
