import {clamp,mix,smooth} from './field.js';

// Rest-space relief. The skull, jaw, chest and hindquarters share the
// watertight envelope used by the original locomotion skeleton.
const bell=x=>Math.exp(-x*x);
const boss=(x,y,cx,cy,dx,dy,grade=0)=>bell((x-cx)/dx)*bell((y-cy-(x-cx)*grade)/dy);
function crease(x,y,ax,ay,bx,by,width,bend=0) {
  const dx=bx-ax,dy=by-ay,d=Math.hypot(dx,dy);
  const u=((x-ax)*dx+(y-ay)*dy)/(d*d);
  if(u<=0||u>=1)return 0;
  const arc=4*u*(1-u);
  const v=((y-ay)*dx-(x-ax)*dy)/d-arc*bend;
  return arc*arc*bell(v/(width*(.41+.59*arc)));
}

// Alar cartilage curves back over the recessed nasal passage. This local
// coordinate system is shared with the moving soft lip, pores and whiskers.
export const NOSE={x:1.512,y:1.596,width:.033,height:.043};
export function nostril(u,v) {
  return [NOSE.x+NOSE.width*u*(1-.12*v)+.014*v+.012*(1-v*v),
    NOSE.y+NOSE.height*v-.008*u];
}
export function recess(x,y) {
  const dx=x-NOSE.x,dy=y-NOSE.y;
  let u=0,v;
  for(let i=0;i<5;i++) {
    v=clamp((dy+.008*u)/NOSE.height,-1.31,1.31);
    u=(dx-.014*v-.012*(1-v*v))/(NOSE.width*(1-.12*v));
  }
  return Math.hypot(u,(dy+.008*u)/NOSE.height);
}

export function lip(x) {
  const t=clamp((x-1.343)/.241);
  return 1.577-.074*Math.sin(1.649*t)-.005*t+.0047*smooth(t,.827,1);
}

function head(x,y,z) {
  // Soft hollow behind the zygomatic arch, rounded chewing muscle and
  // tapering lower jaw, gentle depression ahead of the eye.
  let offset=.009*boss(x,y,1.081,1.861,.086,.078,-.247)
    -.011*crease(x,y,.972,1.986,1.026,1.753,.028,.019)
    -.0094*crease(x,y,1.238,1.975,1.081,1.855,.023,.005)
    +.0082*crease(x,y,1.216,1.967,1.113,1.83,.018,.004)
    -.013*crease(x,y,1.222,1.922,1.364,1.744,.052,.001)
    +.007*crease(x,y,1.086,1.758,1.401,1.581,.029,-.015);
  // Supraorbital hollow and lid bags. Avoid a raised disc around the eye.
  offset+=.006*boss(x,y,1.172,2.002,.071,.019,-.097)
    -.0034*boss(x,y,1.174,1.973,.054,.024,-.07)
    -.006*boss(x,y,1.111,2.038,.038,.029)
    -.0042*crease(x,y,1.121,1.956,1.239,1.948,.009,-.016)
    +.0092*crease(x,y,1.113,1.962,1.256,1.955,.014,-.014);
  // Bony bridge and a fine subcutaneous facial vein.
  offset+=.004*crease(x,y,1.189,1.977,1.486,1.624,.038,.033)
    +.0028*crease(x,y,1.225,1.902,1.396,1.669,.011,-.022)
    +.0023*crease(x,y,1.17,1.825,1.269,1.817,.007,.007);
  if(x>1.291&&y<1.749) {
    const r=recess(x,y);
    offset+=.0067*bell((r-1.008)/.327)-.037*(1-smooth(r,.492,1.046));
    offset-=.005*bell((r-1.353)/.181)*smooth(y,1.561,1.629);
    const line=(y-lip(x))/.009;
    const gate=smooth(x,1.319,1.397);
    offset+=gate*(-.0084*bell(line)+.0061*bell((line+1.759)/1.641)+.0044*bell((line-1.619)/1.561));
    offset-=.004*crease(x,y,1.357,1.577,1.47,1.619,.013,.018);
  }
  return offset*smooth(z,.015,.086);
}

// Longissimus and brachiocephalic muscles taper toward the poll from
// opposite sides of the jugular groove. Avoid symmetrical "sausage" lobes.
function neck(x,y) {
  return .017*crease(x,y,.362,1.476,.972,2.048,.073,.023)
    -.017*crease(x,y,.519,1.36,.964,1.939,.036,-.043)
    +.012*crease(x,y,.548,1.241,.954,1.881,.043,-.066)
    -.009*crease(x,y,.72,1.2,.948,1.783,.019,-.034)
    -.008*crease(x,y,.283,1.529,.841,2.126,.041,.071)
    +.006*crease(x,y,.319,1.521,.791,1.988,.037,.051)
    +.0031*crease(x,y,.496,1.533,.829,1.958,.014,.023)
    -.0056*crease(x,y,.558,1.378,.938,1.753,.031,-.027);
}

function shoulder(x,y) {
  return .011*crease(x,y,.292,1.551,.674,1.112,.078,-.017)
    -.017*crease(x,y,.243,1.437,.618,1.09,.036,-.023)
    -.012*crease(x,y,.389,1.473,.699,1.151,.034,.016)
    +.019*boss(x,y,.371,1.173,.109,.146,-.081)
    -.014*crease(x,y,.534,1.236,.457,.973,.036,.019)
    +.014*crease(x,y,.601,1.284,.607,.957,.053,.023)
    -.019*crease(x,y,.264,1.296,.347,.874,.046,-.024)
    +.009*crease(x,y,.421,1.069,.312,.786,.042,.01)
    +.0031*crease(x,y,.368,1.2,.427,.859,.013,.007);
}

function thigh(x,y) {
  return .018*boss(x,y,-.668,1.332,.164,.108,-.12)
    -.017*crease(x,y,-.784,1.487,-.899,.876,.044,.063)
    +.012*crease(x,y,-.876,1.433,-.672,.809,.048,-.087)
    -.015*crease(x,y,-.597,1.426,-.732,.856,.039,-.038)
    +.014*crease(x,y,-.486,1.336,-.573,.84,.056,-.052)
    -.019*crease(x,y,-.404,1.386,-.425,.913,.054,-.064)
    -.009*crease(x,y,-.647,1.135,-.349,.84,.036,-.046)
    +.0027*crease(x,y,-.727,1.337,-.44,.874,.016,.047);
}

// Two gentle Laplacian passes soften irregular surface-net diagonals.
// The protected lower limb and the sole stay identical to the physics mesh.
function polish(positions,triangles) {
  const work=new Float32Array(positions.length);
  const counts=new Uint8Array(positions.length/3);
  for(const vertex of triangles)counts[vertex]++;
  for(let k=0;k<3;k++) {
    work.fill(0);
    for(let i=0;i<triangles.length;i+=3) {
      const a=3*triangles[i],b=3*triangles[i+1],c=3*triangles[i+2];
      for(let j=0;j<3;j++) {
        work[a+j]+=positions[b+j]+positions[c+j];
        work[b+j]+=positions[a+j]+positions[c+j];
        work[c+j]+=positions[a+j]+positions[b+j];
      }
    }
    for(let i=0;i<positions.length;i+=3) {
      const fade=smooth(positions[i+1],.628,.913);
      if(!fade)continue;
      const factor=fade*[.607,.446,-.197][k];
      const divisor=2*counts[i/3];
      for(let j=i;j<i+3;j++)positions[j]=mix(positions[j],work[j]/divisor,factor);
    }
  }
}
export function shape(positions,triangles) {
  polish(positions,triangles);
  for(let i=0;i<positions.length;i+=3) {
    const x=positions[i],y=positions[i+1],z=Math.abs(positions[i+2]);
    let offset=0;
    if(x>.91&&y>1.408) {
      offset+=head(x,y,z);
      if(x>1.482&&y<1.592) {
        const roll=bell((y-lip(x))/.008);
        positions[i]+=(.004*bell((y-1.527)/.024)-.012*roll)*smooth(x,1.482,1.579);
        positions[i+1]-=.005*bell((y-1.524)/.063)*smooth(x,1.478,1.558)*bell(z/.034);
      }
    }
    if(x>.26&&x<1.013&&y>1.146)offset+=neck(x,y)*smooth(z,.017,.141);
    if(x>.18&&y>.766&&y<1.576)offset+=shoulder(x,y)*smooth(z,.132,.296);
    if(x<-.29&&y>.756)offset+=thigh(x,y)*smooth(z,.138,.289);
    if(x>.693&&x<.837&&y<1.429) {
      const breast=bell((y-1.126)/.217)*smooth(x,.693,.797);
      positions[i]+=breast*(.018*bell((z-.132)/.072)-.022*bell(z/.047));
    }
    if(x<-.94&&y>1.032)positions[i]+=.022*bell(z/.065)*bell((y-1.135)/.158)*smooth(-x,.94,1.012);
    positions[i+2]+=Math.sign(positions[i+2])*offset;
  }
}
