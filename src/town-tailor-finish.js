// All deformation happens before skinning. The eyelids, glasses, hair and
// earrings therefore stay aligned when the wearer turns or tilts their head.
const shared=`
uniform vec4 hwCharacter; // Cut, fullness of lips, cheekbones and brow height.
uniform vec4 hwFeatures;  // Half eye separation, beard, maturity, asymmetry.
uniform vec4 hwLife;      // Blink, glance in metres, smile and speech.
uniform vec4 hwThread;    // Pattern, contrast and two dye offsets.
varying vec4 vGarment;    // Bind-space point plus detail fade with distance.
`;
const tailorVertex=`
uniform vec4 hwBuild;     // Chest, waist, hip and hem corrections in the bind frame.
uniform vec4 hwFace;      // Jaw and temple spread, nose projection and lip span.
uniform vec4 hwHat;       // Crown lean, height, shaping and forehead variation.
`;
const reshape=`
  // Positive values weight the face and thread grain. Negative values
  // fade the larger pattern separately, keeping a check at street scale.
  float range = -modelViewMatrix[3].z;
  vGarment = vec4(position, 1.0-smoothstep(3.5,7.6,range)-smoothstep(7.6,16.5,range));
  float panel = fabric.y;
  float px = abs(position.x), py = position.y, pz = position.z;
  if(py>.588 && py<1.525 && px<.347) {
    // Ease to zero at the cuff and neck so the hand and head bind points
    // remain aligned with props carried in a crowd or an interaction.
    float torso=1.0-smoothstep(.188,.347,px);
    float chest=smoothstep(1.105,1.365,py)*(1.0-smoothstep(1.424,1.525,py));
    float waist=smoothstep(.843,1.038,py)*(1.0-smoothstep(1.124,1.356,py));
    float hip=smoothstep(.593,.805,py)*(1.0-smoothstep(.862,1.016,py));
    float fit=dot(vec3(chest,waist,hip),hwBuild.xyz)*torso;
    transformed.xz *= vec2(1.+fit,1.+fit*.734);
    transformed.y += torso*hip*hwBuild.w;
  }
  if(py>1.493 && px<0.179) {
    float neck = smoothstep(1.493,1.573,py);
    float jaw = neck*(1.0-smoothstep(1.599,1.672,py));
    float forehead = smoothstep(1.636,1.718,py);
    float front = smoothstep(.071,.135,pz);
    float skull = smoothstep(1.558,1.637,py);
    transformed.x *= 1.0+hwFace.x*jaw+hwFace.y*skull;
    transformed.x += hwFeatures.w*.0026*front*jaw;
    transformed.y += hwFace.x*.054*jaw;
    transformed.z += hwFace.x*.028*jaw*front;
    // Scale the actual hat, including the brim and woven band, but leave
    // its root on the same forehead in every pose.
    float crown = smoothstep(1.697,1.799,py);
    transformed.x += hwHat.x*crown;
    transformed.y += (py-1.707)*(hwHat.y-1.0)*forehead;
    transformed.y += hwHat.z*position.x*forehead;
    transformed.z += hwHat.w*.008*crown;
    if(abs(panel-2.0)<.25 && hwCharacter.x<.5) {
      float under = smoothstep(1.661,1.716,py);
      transformed.x *= 1.0-.078*under;
      transformed.z -= .015*under*front;
    }
    if(panel<.25 || abs(panel-14.0)<.25) {
      vec2 localEye = vec2(px-hwFeatures.x, py-1.67954);
      float lid = (1.0-smoothstep(.0112,.021,abs(localEye.x)))*
        (1.0-smoothstep(.0068,.0145,abs(localEye.y)))*smoothstep(.125,.142,pz);
      float raised = smoothstep(.003,.0135,localEye.y);
      float arch = (1.0-smoothstep(.018,.036,abs(localEye.x)))*
        (1.0-smoothstep(.004,.015,abs(localEye.y-.014)))*raised*front;
      float crease = -.0017+localEye.x*.021;
      transformed.y += (1.0-hwLife.x)*lid*localEye.y*(.174+.057*hwCharacter.w);
      transformed.y += hwLife.x*lid*(crease-localEye.y)*1.17;
      transformed.z += hwLife.x*lid*.00485;
      transformed.y += arch*(hwCharacter.w*.0027+hwLife.w*.0017+hwLife.z*.0014);
      float cheekbone=(1.0-smoothstep(.008,.032,abs(localEye.x-.015)))*
        (1.0-smoothstep(.003,.033,abs(py-1.644)))*front;
      transformed.z += cheekbone*hwCharacter.z*.0063;
      transformed.x += cheekbone*position.x*hwCharacter.z*.067;
      float bridge = (1.0-smoothstep(.007,.021,px))*(1.0-smoothstep(.006,.037,abs(py-1.639)))*front;
      transformed.z += hwFace.z*bridge;
      float mouth = (1.0-smoothstep(.005,.022,abs(py-1.607)))*(1.0-smoothstep(.024,.043,px))*front;
      float cheek = smoothstep(.002,.023,px);
      transformed.x += mouth*(hwFace.w+hwLife.z*.111)*position.x;
      transformed.y += mouth*(py-1.607)*hwCharacter.y*.196;
      transformed.y += mouth*cheek*(hwLife.z*.00554+hwFeatures.w*position.x*.065);
      float lowerJaw = (1.0-smoothstep(1.6,1.609,py))*front*neck;
      transformed.y -= lowerJaw*hwLife.w*.0048;
      transformed.z -= lowerJaw*hwLife.w*.0013;
    }
    if(panel>10.5 && panel<13.5) {
      transformed.y += (1.6779-py)*hwLife.x*.931;
      transformed.z -= hwLife.x*.0046;
    }
  }
`;
const tailorFragment=`
uniform vec3 dyes[16];        // Same linear pigments used by the workwear vertex shader.
uniform sampler2D hwPortrait; // Existing full-resolution skin tile, shared with the three friends.
uniform vec3 hwEyes;         // Iris tint in linear colour.
uniform vec3 hwRoots;        // Hair at the root, shared with short facial growth.
uniform vec3 hwTrim;         // Embroidery thread, chosen from the same dye batch.
float hwBand(float value, float period, float halfWidth) {
  float area = max(fwidth(value),.00012);
  float gap = abs(fract(value/period+.5)-.5)*period;
  float stamp = 1.0-smoothstep(halfWidth-.45*area,halfWidth+.45*area,gap);
  return mix(stamp,2.0*halfWidth/period,smoothstep(.31,1.12,area/period));
}
float hwOval(vec2 delta) {return 1.0-smoothstep(.01,1.0,dot(delta,delta));}
`;

// A material slot groups whole triangles. Every fragment takes at most one
// garment branch, sharing a filtered detail tile on the atlas's last layer.
const finish=`
  float fabricID=vPanel.w;
  float hwClose=max(0.,vGarment.w);
  float hwMiddle=min(1.,1.+vGarment.w);
  float hwGloss=0.0;
  vec3 cut=vGarment.xyz;
  float radiusX=abs(cut.x);
  if(fabricID<.25 && cut.y>1.489) {
    float facial=smoothstep(.044,.107,cut.z)*smoothstep(1.525,1.578,cut.y);
    float hollow=hwOval(vec2((radiusX-hwFeatures.x)/.039,(cut.y-1.686)/.024));
    float cheek=hwOval(vec2((radiusX-.04)/.034,(cut.y-1.638)/.027));
    float mouth=hwOval(vec2(cut.x/.028,(cut.y-1.608)/.01));
    vec3 skin=diffuseColor.rgb;
    if(hwClose>.01) {
      vec4 tooth=texture(weaves,vec3(vec2(cut.x+.37*cut.z,cut.y)*4.71,7.0));
      float pores=tooth.g-.5;
      skin*=1.0+hwClose*(pores*.162+(tooth.b-.5)*.244);
      // A scattering of warmer freckles over the bridge and cheeks.
      float dots=smoothstep(.67,.78,tooth.b)*smoothstep(.36,.81,tooth.g);
      skin*=1.0-.397*dots*cheek*hwClose;
      float age=smoothstep(.14,.944,hwFeatures.z);
      float fold=abs(cut.y-1.664-.0051*cos((radiusX-.031)*106.));
      float lowerLid=hwOval(vec2((radiusX-hwFeatures.x)/.027,fold/.0021));
      float hollowCheek=hwOval(vec2((radiusX-.046)/.032,(cut.y-1.612)/.023));
      skin*=1.-age*hwClose*(.112*lowerLid+.087*hollowCheek);
    }
    skin*=mix(vec3(1.0),vec3(1.016,.989,.99),mouth);
    skin*=mix(vec3(1.0),vec3(1.114,.976,.978),cheek*.88);
    skin*=1.0-.071*hollow-.247*smoothstep(1.69,1.734,cut.y);
    skin*=mix(.774,1.114,smoothstep(1.51,1.584,cut.y));
    if(hwFeatures.y>.081 && cut.y<1.684 && cut.z>.017) {
      float fullness=hwFeatures.y;
      float jawLine=1.5815+radiusX*(.512+fullness*.282);
      float moustache=1.6223-.007*pow(radiusX/.027,1.88);
      float border=1.0-smoothstep(jawLine-.005,jawLine+.006,cut.y);
      float brush=(1.0-smoothstep(.021,.034,radiusX))*
        (1.0-smoothstep(.0017,.0083,abs(cut.y-moustache)));
      float beard=max(border,brush)*smoothstep(.004,.008,abs(cut.y-1.607)+max(0.0,radiusX-.018));
      float temples=smoothstep(.059,.075,radiusX)*(1.0-smoothstep(1.651,1.683,cut.y));
      beard=max(beard,temples)*smoothstep(1.522,1.566,cut.y)*smoothstep(.017,.095,cut.z);
      vec2 growth=vec2(cut.x+cut.x*(cut.y-1.6)*2.56,cut.y);
      vec4 beardMap=vec4(.5);
      if(hwClose>.01)beardMap=mix(beardMap,texture(weaves,vec3(growth*3.46,7.0)),hwClose);
      float speck=beardMap.a-.5;
      vec3 bristles=hwRoots*(.719+.661*beardMap.g+speck*.652);
      float stroke=beard*(.234+.811*fullness)+speck*.516*beard;
      skin=mix(skin,bristles,clamp(stroke*fullness,0.,.974));
    }
    diffuseColor.rgb=mix(diffuseColor.rgb,skin,facial);
    hwGloss=.21*facial;
  } else if(fabricID>10.5 && fabricID<13.5) {
    // A single corneal surface joins the original sclera, iris and pupil.
    // The iris travels under the lid without leaving a card over the eye.
    float shift=hwLife.y;
    vec2 eye=vec2(cut.x-sign(cut.x)*hwFeatures.x-shift,cut.y-1.67852);
    float width=max(fwidth(eye.x),.00024);
    float radius=length(eye);
    float pupil=1.0-smoothstep(.00245-width,.00308+width,radius);
    float rim=1.0-smoothstep(.00546-width,.00628+width,radius);
    float gleam=(1.0-smoothstep(.00051,.00123+width,length(eye-vec2(-.00181,.00191))));
    float spokes=cos(39.0*atan(eye.y,eye.x+.000001));
    vec3 ring=hwEyes*(.536+.244*spokes*hwClose+.728*hwOval(eye/.00572));
    ring*=1.0-.553*smoothstep(.00433,.00554,radius);
    vec3 sclera=dyes[11]*.726*(1.0-.31*smoothstep(.006,.013,radius));
    vec3 iris=mix(ring,dyes[13]*.79,pupil);
    diffuseColor.rgb=mix(sclera,iris,rim)*(1.0-.55*smoothstep(.0014,.0053,eye.y));
    diffuseColor.rgb+=gleam*dyes[11]*1.56*hwClose*(1.0-hwLife.x);
    hwGloss=.469;
  } else if(abs(vPanel.z+2.0)<.25) {
    // A polished bridge and rims share the brass buttons' metallic finish.
    hwGloss=.171;
  } else if(abs(fabricID-14.0)<.25 || abs(fabricID-2.0)<.25) {
    if(hwClose>.02) {
      vec2 wave=vec2(cut.x+.71*cut.z+.015*sin(cut.y*89.),cut.y+.274*cut.x);
      vec4 locks=texture(weaves,vec3(wave*3.17,7.0));
      diffuseColor.rgb*=1.0+hwClose*(.623*(locks.a-.5)+.413*(locks.g-.5));
      hwGloss=.122;
    }
  }
`;

const portraitSample=`
  if(vPanel.w<.25 && vGarment.y>1.521 && vGarment.w>.01) {
    vec2 tile=(vPanel.xy-vec2(.625,.125))/vec2(.375,.75);
    float margin=min(min(tile.x,tile.y),min(1.0-tile.x,1.0-tile.y));
    if(margin>0.0)cloth.rgb=mix(cloth.rgb,texture2D(hwPortrait,tile).rgb,
      smoothstep(.0,.018,margin)*vGarment.w);
  }
`;

const textile=`
  bool twill=abs(fabricID-3.0)<.25;
  bool knit=abs(fabricID-4.0)<.25;
  bool apron=abs(fabricID-15.0)<.25;
  bool boot=abs(fabricID-8.0)<.25 || abs(fabricID-9.0)<.25;
  if(twill || knit || apron || boot || abs(fabricID-1.0)<.25) {
    float coat=twill?1.0:0.0;
    float crown=smoothstep(1.618,1.73,cut.y);
    vec2 panelUV=vec2(cut.x+cut.z*.167,cut.y+.083*cut.z);
    vec3 base=diffuseColor.rgb;
    float pattern=hwThread.x;
    if(twill && pattern>.5 && pattern<1.5 && hwMiddle>.01) {
      // The broad plaid remains visible after the individual fibres retire.
      float repeat=.067+hwThread.z*.037;
      vec2 offset=panelUV+vec2(hwThread.z,-hwThread.w)*.056;
      float warp=hwBand(offset.x,repeat,.011);
      float weft=hwBand(offset.y,repeat,.012);
      float contrast=hwThread.y*(.697*hwMiddle+.303*hwClose);
      base*=1.0-(warp+weft)*contrast*(1.-.77*crown)*.266;
    }
    if(hwClose>.018) {
      float count=knit?9.31:boot?4.02:8.69;
      vec2 threadUV=vec2(cut.x+.47*cut.z,cut.y-.23*cut.z);
      vec4 stitch=texture(weaves,vec3(threadUV*count,7.0));
      float rough=stitch.r-.506;
      float grain=stitch.g-.5;
      float contrast=hwClose*hwThread.y;
      float lift=1.0;
      if(boot) {
        lift=.948+grain*.422+stitch.b*.117;
        hwGloss=.203+grain*.146;
      } else if(knit) {
        float rib=hwBand(threadUV.x,.007,.00134);
        lift=1.078+rough*.716+grain*.178-.181*rib;
        hwGloss=.032+rough*.196;
      } else {
        lift=.99+rough*.55+grain*.159;
        hwGloss=.056+rough*.163;
      }
      base*=mix(1.0,lift,hwClose);
      if(twill && pattern>.5) {
        float repeat=.067+hwThread.z*.037;
        vec2 repeatUV=panelUV+vec2(hwThread.z,-hwThread.w)*.056;
        float warp=hwBand(repeatUV.x,repeat,.011);
        float weft=hwBand(repeatUV.y,repeat,.012);
        float thin=hwBand(repeatUV.x+.021,repeat,.00141);
        float crossline=hwBand(repeatUV.y-.024,repeat,.0013);
        float amount=contrast*(1.0-.77*crown);
        if(pattern<1.5) {
          base=mix(base,hwTrim,(thin+crossline)*amount*.063);
        } else if(pattern<2.5) {
          float wale=abs(fract((repeatUV.x+.07)*31.7)-.5)*.03155;
          base*=1.0+amount*(.174*hwBand(wale+repeatUV.y,.0072,.0022)-.054);
        } else if(pattern<3.5) {
          base=mix(base,hwTrim,thin*amount*.159);
          base*=1.0-amount*.148*hwBand(repeatUV.x+.023,repeat,.0042);
        } else {
          base=mix(base,hwTrim,max(thin,crossline)*amount*.147);
          base*=1.0-.156*amount*max(warp,weft);
        }
      }
      if(vPanel.z < -2.5) {
        // A dyed selvedge and two rows of repeating knit on the wool wrap.
        float seam=abs(vPanel.y-.823);
        float edge=1.0-smoothstep(.01,.031,seam);
        float thread=1.0-smoothstep(.006,.017,abs(seam-.051));
        float loop=hwBand(vPanel.x+.007*sin(43.*vPanel.y),.0135,.0028);
        base*=1.0+hwClose*(.108*loop-.087);
        base=mix(base,hwTrim,(edge*.536+thread*.193)*hwClose);
      }
      if(apron) {
        // Double-turned apron edge and alternating stitched holes.
        float bib=smoothstep(.132,.171,cut.z)*(1.0-smoothstep(1.362,1.383,cut.y));
        float edge=radiusX+.068*(cut.y-.86);
        float hem=1.0-smoothstep(.0009,.0026,abs(cut.y-1.351));
        float line=1.0-smoothstep(.00039,.00121,abs(cut.y-1.346));
        float selvedge=1.0-smoothstep(.00085,.0024,abs(edge-.158));
        float bartack=max(line*hwBand(cut.x,.0056,.0019),selvedge*hwBand(cut.y,.0051,.0018));
        base*=1.0-.183*hem*bib;
        base=mix(base,hwTrim,.561*bartack*bib*hwClose);
      }
      if(crown>.01 && (twill || knit)) {
        // Hat ribbon woven around the same crown on every viewing angle.
        float band=1.0-smoothstep(.0101,.0141,abs(cut.y-1.746));
        float piping=1.0-smoothstep(.00053,.00184,abs(cut.y-1.76));
        base*=1.0-.361*band*hwClose;
        base=mix(base,hwTrim,(piping*.278+band*.056)*hwClose);
      }
    }
    // Contact shade under the standing collar, inside the armhole, and
    // along the seam under each repositioned shoulder.
    vec2 neck=vec2(radiusX-.08,cut.y-1.478);
    float tuck=hwOval(neck/vec2(.122,.124))*smoothstep(.032,.115,cut.z);
    float fold=hwOval(vec2((radiusX-.191)/.078,(cut.y-1.337)/.186));
    diffuseColor.rgb=base*(1.0-coat*(.196*tuck+.147*fold));
  }
`;
export function finishCloth(shader,profile,atlas) {
  shader.uniforms.hwFace={value:profile.face};
  shader.uniforms.hwBuild={value:profile.build};
  shader.uniforms.hwCharacter={value:profile.character};
  shader.uniforms.hwFeatures={value:profile.features};
  shader.uniforms.hwHat={value:profile.cap};
  shader.uniforms.hwLife={value:profile.life};
  shader.uniforms.hwThread={value:profile.thread};
  shader.uniforms.hwEyes={value:profile.eye};
  shader.uniforms.hwRoots={value:profile.hair};
  shader.uniforms.hwTrim={value:profile.yarn};
  shader.uniforms.hwPortrait={value:atlas};
  shader.vertexShader=shared+tailorVertex+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\n'+reshape);
  shader.fragmentShader=shared+tailorFragment+shader.fragmentShader
    .replace('diffuseColor.rgb *= cloth.rgb;',portraitSample+'\n diffuseColor.rgb *= cloth.rgb;')
    .replace('#include <color_fragment>','#include <color_fragment>\n'+finish+textile)
    .replace('roughness - fittings * 0.43','roughness - fittings * 0.43 - hwGloss');
}
