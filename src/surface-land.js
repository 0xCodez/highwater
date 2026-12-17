// Material functions shared by the landscape, masonry and the exposed banks.
// Inputs are the existing swatch arrays, vPoint in metres and vTile on the
// surveyed mesh. All layer coordinates stay put when the viewpoint changes.
export const land=/* glsl */`
float mineral(vec3 value) {
  return dot(value,vec3(.224,.671,.105));
}

// Heights of the reach, pools, tailrace and upper impoundment. A mirror may
// be out of view or disabled on a phone, so wet surfaces cannot use its state.
float aboveShore(vec3 p) {
  if(p.x>666. && p.z>409. && p.z<519. && p.y>30.) {
    // The control gallery sits below the upper pool on the *dry* side
    // of the dam. Follow the curved edge of the surveyed reservoir.
    if(p.y>50.) {
      float offset=min(44.,abs(p.z-464.));
      float crest=718.-.0072*offset*offset;
      return max(p.y-58.35,.76*(crest-p.x)-.27);
    }
    if(p.y<42. && p.z>418. && p.z<503.) {
      float bank=666.3+max(0.,max(1.32*(439.-p.z),1.36*(p.z-486.)));
      return max(p.y-34.35,.76*max(bank-p.x,p.x-716.)-.27);
    }
  }
  if(p.x>512. && p.x<721. && p.z>288. && p.z<447. && p.y>1.)return p.y-3.15;
  if(p.x>174. && p.x<539. && abs(p.z)<324. && p.y> -1.)return p.y;
  return 100.;
}

// One low-frequency layer of fractured bedrock. Its darker fissures guide
// mineral deposits, weathering and moisture instead of a uniform tide stripe.
vec3 outcrop(vec3 p) {
  vec2 layer=vec2(.073*p.x-.054*p.z,.023*p.x+.044*p.z-.142*p.y);
  return texture(uAlbedo,vec3(layer,float(TEX_Slate))).rga;
}
float seamLevel(vec3 geode) {
  return clamp((geode.y-.14)*7.3+(geode.z-.91)*1.18,-.65,.71);
}
float wetStone(float height,float variation) {
  return 1.-smoothstep(.026,.363,height+variation*.321);
}
// The small atlas is for mobile. The secondary mirror also has a smaller
// footprint than the main view. Both retain the same base material.
bool finePass() {
  return textureSize(uAlbedo,0).x>=384&&uPlane.z<.5;
}

// Resolve derivatives before the per-pixel detail cut. Neighbouring lanes
// may stop sampling at different distances and grazing angles.
vec2 grainNormal(int layer,vec2 uv,vec4 span) {
  return textureGrad(uRelief,vec3(uv,float(layer)),span.xy,span.zw).xy*2.-1.;
}

// The paired samples share the same derivatives, including inside transitions
// where the neighbouring pixel may already have dropped a layer. Only pay the
// normal lookup for a material that actually covers this point.
vec2 groundSlope(int layer,vec2 uv,vec2 dx,vec2 dy,float weight) {
  if(weight<.004)return vec2(0.);
  return (textureGrad(uRelief,vec3(uv,float(layer)),dx,dy).xy*2.-1.)*weight;
}
vec3 pathSurface(vec4 dye,inout vec3 N,inout float gloss) {
  vec2 p=vTile;
  vec2 drift=.24*sin(mat2(.83,-.32,.41,.62)*p)+.49*sin(mat2(-.17,.32,.184,.093)*p);
  vec2 soil=p+drift;
  vec2 dx=dFdx(soil),dy=dFdy(soil);
  vec2 bedUV=soil*.431,grassUV=soil*.513,laneUV=soil*.456;
  // A projected sediment layer on steep cuts. Use the two side projections
  // only on rock faces. Blending their samples, not the UVs, avoids the
  // collapsed texture when a slope cancels a projected axis.
  vec3 stamp=vPoint*vec3(.152,-.175,.152);
  vec3 markX=dFdx(stamp),markY=dFdy(stamp);
  vec2 cliffUV=stamp.xz+drift*.124;
  vec2 rockDx=dFdx(cliffUV),rockDy=dFdy(cliffUV);
  vec3 hay=texture(uAlbedo,vec3(mat2(.037,.021,-.021,.037)*p,float(TEX_Hay))).rgb;
  vec3 grass=texture(uAlbedo,vec3(grassUV,float(TEX_Meadow))).rgb;
  vec4 lane=texture(uAlbedo,vec3(laneUV,float(TEX_Grit)));
  vec4 bed=texture(uAlbedo,vec3(bedUV,float(TEX_Earth)));
  vec4 stone=texture(uAlbedo,vec3(cliffUV,float(TEX_Slate)));
  float slopeBlend=(1.-smoothstep(.38,.89,abs(N.y)))*smoothstep(.15,.51,dye.g);
  if(slopeBlend>.004) {
    vec4 faceX=textureGrad(uAlbedo,vec3(stamp.zy,float(TEX_Slate)),markX.zy,markY.zy);
    vec4 faceZ=textureGrad(uAlbedo,vec3(stamp.xy,float(TEX_Slate)),markX.xy,markY.xy);
    float bearing=smoothstep(-.447,.447,abs(N.z)-abs(N.x));
    stone=mix(stone,mix(faceX,faceZ,bearing),slopeBlend);
  }
  float damp=clamp((hay.g-.119)*12.9,-.59,.61);
  float seed=clamp((grass.g-.234)*3.35,-.5,.5);
  float gravel=clamp((lane.g-.099)*18.+(lane.a-.948)*2.7,-.69,.59);
  float dust=clamp((bed.g-.265)*5.6+(bed.a-.905)*1.36,-.64,.63);
  float split=seamLevel(stone.rga);
  float rim=aboveShore(vPoint);
  float shore=1.-smoothstep(.082,.794,rim+.41*split+.17*gravel);
  float rain=wetStone(rim,split+.38*dust);
  float road=smoothstep(.13,.81,dye.r+.227*(dust-seed)+.13*gravel+.21*damp);
  float crag=smoothstep(.104,.82,dye.g+.236*split+.39*(1.-N.y));
  float earth=smoothstep(.064,.79,dye.b+.25*gravel-.19*seed+.145*damp);
  earth=max(earth,shore);
  float pasture=clamp((dye.a-.24)*1.52+.055+.41*damp+.29*split,0.,1.);
  vec3 reed=grass*mix(vec3(.23,.47,.3),vec3(.43,.855,.414),pasture);
  reed*=1.+.23*split+.15*damp;
  vec3 exposed=bed.rgb*vec3(.393,.536,.72)*(.992+.29*gravel+.13*split);
  vec3 ground=mix(reed,exposed,earth);
  vec3 scree=stone.rgb*vec3(.674,1.02,1.53)*(.983+.27*damp+.183*dust);

  // Two broken wheel tracks where the gravel crosses the works. In the
  // shallows the smooth face of each puddle interrupts the rough gravel.
  float town=smoothstep(-47.,-26.,p.x)*(1.-smoothstep(36.,73.,p.x));
  float shoulders=abs(p.y-.097*sin(.432*p.x)-.093*sin(.18*p.x));
  float groove=abs(shoulders-1.04-.134*sin(p.x*.198))+.096*dust-.04*gravel;
  float track=town*road*(1.-smoothstep(.063,.523,groove));
  float pool=track*smoothstep(-.017,.372,damp+.478*split-.127*gravel+.077-.716*groove);
  float wet=max(rain,clamp(track*.234+pool*.881,0.,1.));
  vec3 grit=lane.rgb*vec3(.892,1.18,1.58);
  grit*=clamp(1.+.35*dust+.32*split+.21*gravel+.19*damp-.167*track,.53,1.59);
  vec3 path=mix(mix(ground,grit,road),scree,crag);

  float yard=(1.-road)*(1.-crag);
  vec2 slope=groundSlope(TEX_Meadow,grassUV,dx*.513,dy*.513,yard*(1.-earth))
           +groundSlope(TEX_Earth,bedUV,dx*.431,dy*.431,yard*earth+.305*road)
           +groundSlope(TEX_Grit,laneUV,dx*.456,dy*.456,road*(1.-crag))
           +groundSlope(TEX_Slate,cliffUV,rockDx,rockDy,crag);
  // A shallow concavity catches light along the dry wheel-track shoulders.
  float lip=track*(1.-pool)*sign(p.y)*clamp((shoulders-1.04)*4.,-1.,1.);
  slope.y+=lip*.133;
  gloss=mix(.865-.132*road+.113*damp,.135,wet);
  N=angled(N,slope*(.874-.761*wet));
  float falloff=clamp(.669+.43*pasture+.137*damp,.59,1.25);
  return path*falloff*mix(vec3(1.),vec3(.317,.414,.508),wet);
}

vec3 rangeSurface(vec3 tint,inout vec3 N) {
  vec3 layer=outcrop(vPoint*.38);
  vec3 surface=sampleInk(TEX_Slate,3.23);
  float exposure=seamLevel(layer);
  float grit=clamp((surface.g-.146)*6.,-.48,.53);
  float shade=clamp(.949+.52*exposure+.46*grit,.47,1.47);
  if(finePass())N=angled(N,normalTile(TEX_Slate,3.23)*.686);
  return mix(tint,surface*vec3(.79,1.,1.4),.215)*shade;
}

// Broken sediment beds on slate faces, boulders and eroded trail stones.
// Variations follow real elevation through UV seams. On a ledge the same
// swatch gives way to a cooler, mossy cap above a damp foot.
vec3 rockSurface(vec3 base,vec4 diffuse,inout vec2 bump,inout float rough,float up,float detail,vec4 span) {
  vec3 geode=outcrop(vPoint);
  float deposit=seamLevel(geode);
  float height=aboveShore(vPoint);
  float damping=wetStone(height,deposit+.38*(diffuse.a-.91));
  float oxide=clamp(.42+deposit+.21*up,.0,1.);
  float vein=(1.-smoothstep(.73,.946,geode.z))*(.4+.6*detail);
  float line=0.;
  if(finePass()) {
    vec2 ledge=mat2(1.779,.523,-.523,1.779)*vTile;
    // Along the wall follow the sediment. Fade out the fine layer as the
    // normal turns onto the cap so the UV change never cuts a visible seam.
    if(up<.66)ledge=vec2(vTile.x*1.32,-.516*vPoint.y+.039*vPoint.x-.057*vPoint.z);
    vec4 strata=texture(uAlbedo,vec3(ledge,float(TEX_Slate)));
    line=seamLevel(strata.rga)*smoothstep(.0,.094,abs(up-.66));
  }
  float breaks=clamp(.36*deposit+.54*line-.31*vein,-.485,.47);
  float moss=smoothstep(.68,.974,oxide)*smoothstep(.155,.863,up)*(1.-damping);
  vec3 stone=base*(1.+breaks)*mix(vec3(1.),vec3(.754,.943,.689),moss*.537);
  stone*=mix(vec3(1.),vec3(.318,.491,.531),damping);
  rough=mix(.822+.116*deposit,.238,damping);
  bump*=1.22-.36*damping;
  if(detail>.001) {
    vec2 facets=grainNormal(TEX_Slate,vTile*4.27,span*4.27);
    bump+=facets*(.531*detail);
    stone*=1.+detail*(.183*facets.x-.214*smoothstep(.24,.59,length(facets)));
  }
  return stone;
}
`;
