// Physical swatches use linear albedo plus AO in alpha. The companion relief
// layer carries tangent XY, roughness and the measured metal mask. Weathering
// follows the part's own UVs so that it travels with the train and aircraft.
export const finish=/* glsl */`
float grainWeight(vec4 span) {
  vec2 footprint=max(abs(span.xy),abs(span.zw));
  return 1.-smoothstep(.0038,.017,max(footprint.x,footprint.y));
}
vec2 woodUV(int id,vec2 uv,vec3 dye) {
  // Boards in the oak and painted swatches run in perpendicular directions.
  // Vary where each board starts without turning the courses into waves.
  float offset=dot(dye,vec3(3.19,2.738,1.817));
  if(id==MAT_Oak||id==MAT_DarkWood)uv.y=uv.y*.659+offset+.043*sin(uv.x*2.27);
  if(id==MAT_Flaking)uv.x=uv.x*.728+offset;
  if(id==MAT_Bark) {
    uv.y*=.693;
    uv.x+=.018*sin(uv.y*5.1)+.05*sin(uv.y*1.82);
  }
  return uv;
}

vec3 timber(int id,vec3 dye,vec3 tint,vec2 uv,vec4 sampleD,float coverage,
            inout vec2 bump,inout float rough,inout float ao,float detail,vec4 span) {
  bool paint=id==MAT_Flaking;
  bool bark=id==MAT_Bark;
  vec2 grain=paint?uv.yx:uv;
  vec2 period=vec2(1.746,.811);
  vec2 fibreUV=grain*period+vec2(.271,.37);
  vec4 fibre=texture(uAlbedo,vec3(fibreUV,float(TEX_Bark)));
  float furrow=clamp((fibre.a-.606)*1.72+(fibre.g-.105)*1.713,-.78,.826);
  float wear=clamp(.511+furrow*.724+(sampleD.a-.85)*.36,0.,1.);
  float brightness=mineral(dye);
  float wet=wetStone(aboveShore(vPoint),furrow*.51+sampleD.a-.819);
  // Compress the brightest plank stains, not the little splits in the grain.
  vec3 stain=mix(tint,2.*tint/(1.+tint),bark?.354:.684);
  vec3 faded=mix(dye,brightness*vec3(1.12,1.,.858),.196+.21*wear);
  if(bark) {
    float lichen=smoothstep(.129,.198,fibre.g)*smoothstep(.021,.067,brightness);
    faded=mix(faded,vec3(.169,.182,.107),lichen*.449);
    ao=mix(ao,1.,.247);
    bump*=1.21;
    rough=.864;
  } else if(paint) {
    // Flakes reveal the warm timber below. Keep the panel gaps unpainted.
    float chip=smoothstep(.407,.978,wear)*smoothstep(1.094,2.19,tint.g);
    faded=mix(dye,vec3(.189,.134,.081),chip*.509);
    rough+=.103*chip;
  } else {
    faded*=clamp(1.186-1.46*brightness,.655,1.112);
    faded=mix(faded,vec3(.173,.13,.095),wear*.157);
    rough+=.066*(.46-wear);
  }
  if(detail>.001) {
    vec2 pores=grainNormal(TEX_Bark,fibreUV,(paint?span.yxwz:span)*period.xyxy);
    bump+=(paint?pores.yx:pores)*detail*(bark?.286:.192);
  }
  vec3 pigment=faded*mix(vec3(1.),stain,coverage)*(.968+.212*furrow);
  rough=mix(rough,.207,wet);
  return pigment*mix(vec3(1.),vec3(.399,.527,.542),wet);
}

vec3 masonry(int id,vec3 dye,vec3 tint,vec4 sampleD,float coverage,
             inout vec2 bump,inout float rough,float detail,vec4 span) {
  bool fired=id==MAT_Fired;
  bool marble=id==MAT_Marble;
  bool paver=id==MAT_Pavers||id==MAT_Pale;
  bool castStone=id==MAT_FineStone||id==MAT_Concrete||id==MAT_Cured;
  // Non-integral, angled repeats interrupt the pattern of identical tiles.
  vec2 weatherUV=mat2(.281,.109,-.067,.379)*vTile;
  vec4 crust=texture(uAlbedo,vec3(weatherUV,float(TEX_Slate)));
  float marks=seamLevel(crust.rga);
  float scale=marble?.152:paver?.229:.306;
  vec3 coat=dye*mix(vec3(1.),tint,coverage);
  if(fired) {
    // The original dark firebrick has almost white joints. Bring their value
    // closer to the clay, retaining a cooler lime colour and recessed edges.
    vec3 brick=dye*mix(vec3(1.),tint,.622);
    float joint=smoothstep(1.1,2.38,tint.g);
    vec3 grout=mix(dye,vec3(mineral(dye)),.632)*(1.516+.24*marks);
    coat=mix(brick,grout,joint);
    bump*=1.19;
    rough=mix(.797,.913,joint);
  }
  if(marble) {
    float mineralLine=(1.-smoothstep(.746,.873,crust.a))*smoothstep(.72,.97,sampleD.a);
    coat*=1.-.169*mineralLine;
    rough+=.161*mineralLine+.094*marks;
    bump*=2.1;
  } else if(paver) {
    float worn=smoothstep(.67,.96,sampleD.a)*smoothstep(-.26,.38,marks);
    rough+=.128-.219*worn;
    bump*=1.18;
  } else if(castStone) {
    bump*=1.79;
    rough+=.08*marks;
  }
  if(detail>.001) {
    vec2 pore=grainNormal(TEX_Earth,vTile*2.638,span*2.638);
    bump+=pore*(marble?.116:.389)*detail;
    coat*=1.-smoothstep(.192,.423,length(pore))*detail*(marble?.061:.208);
  }
  return coat*(1.+marks*scale);
}

vec3 metalFinish(int id,vec3 colour,vec3 tint,vec4 sampleD,
                 inout vec2 bump,inout float rough,inout float metal,float detail,vec4 span) {
  bool bright=id==MAT_Polish||id==MAT_Brass;
  bool blue=id==MAT_BlueIron;
  float fade=clamp(.24*(1.-mineral(tint))+.86*max(0.,.908-sampleD.a),0.,.476);
  // The centre of a polished face and a dull patch should not reflect the
  // same sky. Filtered rolling marks stay in the moving object's UV frame.
  vec2 roller=mat2(.744,.148,-.166,1.176)*vTile;
  vec4 mill=texture(uRelief,vec3(roller,float(TEX_Slate)));
  float patina=clamp(2.27*(mill.z-.819)+fade+.391*(mill.x-.5),-.35,.64);
  float oxide=smoothstep(.079,.482,patina);
  if(blue) {
    oxide*=.756;
    bump*=.821;
  }
  rough+=patina*(bright?.47:.63);
  colour*=1.-oxide*vec3(.278,.202,.148);
  metal*=1.-.267*oxide;
  bump+=(mill.xy*2.-1.)*(bright?.106:.194);
  if(detail>.001) {
    // Vary length, direction and abrasion across locally brushed streaks.
    // Above the sampling limit roll the lines into the roughness lobe.
    mat2 direction=mat2(.936,-.352,.352,.936);
    vec2 axis=direction*vTile,dx=direction*span.xy,dy=direction*span.zw;
    float hairs=1.-smoothstep(.0013,.0048,abs(dx.y)+abs(dy.y));
    vec2 scale=vec2(.099,1.29);
    float stroke=0.;
    if(detail*hairs>.001)stroke=textureGrad(uNoise,axis*scale,dx*scale,dy*scale).r-.5;
    float scratch=smoothstep(.199,.414,stroke)*hairs;
    float polish=stroke*hairs;
    rough+=detail*(.216*scratch+.146*polish);
    bump.y+=detail*(.112*polish+.055*scratch);
    colour*=1.+detail*(.279*scratch+.11*polish);
  }
  return colour;
}

vec3 coatedSurface(int id,vec3 dye,inout vec3 N,inout float rough,inout float metal,inout float ao,float distanceToEye) {
  vec4 finish=uCoat[id], pigment=uSwatch[id];
  vec2 uv=woodUV(id,vTile,dye);
  vec4 sampleD=texture(uAlbedo,vec3(uv,pigment.w));
  vec4 sampleN=texture(uRelief,vec3(uv,pigment.w));
  vec3 tint=clamp(sampleD.rgb/pigment.rgb,vec3(.047),vec3(2.75));
  vec2 bump=(sampleN.xy*2.-1.)*finish.z*.78;
  ao=mix(.29,1.,min(1.,sampleD.a+.07));
  metal=finish.y*mix(.88,1.,sampleN.w);
  rough=finish.x+.331*(sampleN.z-.66)+.092*(1.-sampleD.a);
  vec3 colour=dye*mix(vec3(1.),tint,finish.w);
  vec4 span=vec4(dFdx(uv),dFdy(uv));
  float detail=finePass()?grainWeight(span)*(1.-smoothstep(6.,18.,distanceToEye)):0.;
  if(id==MAT_Oak||id==MAT_DarkWood||id==MAT_Flaking||id==MAT_Bark) {
    colour=timber(id,dye,tint,uv,sampleD,finish.w,bump,rough,ao,detail,span);
  } else if(id==MAT_Slate||id==MAT_Grit||id==MAT_Granite||id==MAT_Weathered) {
    colour=rockSurface(colour,sampleD,bump,rough,N.y,detail,span);
  } else if(id==MAT_Fired||id==MAT_Pavers||id==MAT_Pale||id==MAT_FineStone||
            id==MAT_Cured||id==MAT_Concrete||id==MAT_Marble) {
    colour=masonry(id,dye,tint,sampleD,finish.w,bump,rough,detail,span);
  } else if(finish.y>.249) {
    colour=metalFinish(id,colour,tint,sampleD,bump,rough,metal,detail,span);
  }
  N=angled(N,bump);
  rough=clamp(rough,.119,.977);
  return colour;
}

// Broad, roughness-dependent reflections. Retain the scene's own sun and
// hemisphere colours in all lighting modes, including the indoor blend.
vec3 alloySky(vec3 sky,vec3 ray,float rough) {
  float spread=.031+.288*rough;
  float elevation=ray.y+.081*ray.z-.026*ray.x;
  float band=smoothstep(-.063-spread,-.063+spread,elevation);
  float sill=1.-smoothstep(.028,.076+spread,abs(elevation+.153));
  float light=smoothstep(.077,.836,dot(ray.xz,uToward.xz));
  vec3 floorLight=mix(uFog,uSun*.34,.21)*uFill*(.052+.341*sill);
  vec3 ceiling=sky*(.779+.431*light)+uCloud*(.187+.119*light)*uFill;
  return mix(floorLight,ceiling,band)*mix(1.,.631,uShelter);
}
`;
