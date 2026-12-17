// Curves fitted to the original contact grids. The slight departures at the
// board ends are cut into the timber, never applied to the walking surface.
import {mix,TAU} from './field.js';
import {SIDES,EAST,SOUTH,UP,add,bevel,path,stream,tinted,glaze} from './crossings-craft.js';

const GULLY={x:72.8,in:33.3,out:40.9,rise:.893,upper:34.29162,lower:32.34124,post:1.583};
const CAVERN={x:530,in:412,out:420,sag:.152,upper:10.891,lower:9.039,post:1.859};
const BATH={z:435.12,half:1.1525,turn:545.1525,knee:554.686,end:562.18,foot:565.73};
const home=(t,offset=0,h=0)=>[GULLY.x+offset,mix(GULLY.upper,GULLY.lower,t)+GULLY.rise*Math.sin(Math.PI*t)+h,
  mix(GULLY.in,GULLY.out,t)];
const falls=(t,offset=0,h=0)=>[CAVERN.x+offset,mix(CAVERN.upper,CAVERN.lower,t)-CAVERN.sag*4*t*(1-t)+h,
  mix(CAVERN.in,CAVERN.out,t)];

// A slightly split end and a square iron nail distinguish the hand-cut boards
// from the round, turned piles. Leave a real narrow drainage gap at the grain.
function board(skin,a,b,direction,width,thickness,peg,ink,rng) {
  const centre=a.map((x,i)=>(x+b[i])*.5);
  const slope=b.map((n,i)=>n-a[i]);
  const length=Math.hypot(...slope);
  const across=slope.map(n=>n/length);
  const top=add(centre,UP,.007);
  const middle=add(centre,UP,.006-thickness*.5);
  const end=side=>add(middle,direction,side*(width*.5+rng(-.012,.014)));
  skin.roll('Oak',ink,[end(-1),end(1)],across,bevel(length-.008,thickness,.009));
  for(const side of SIDES) {
    const nail=add(top,direction,side*(peg+rng(-.014,.014)));
    skin.stud(nail,.023,1,1,rng()<.19?'tarnish':'iron');
    if(rng()<.34) {
      const start=add(add(top,direction,side*(width*.5-.026)),across,rng(-.061,.061));
      const tip=add(add(start,direction,-side*rng(.079,.32)),across,rng(-.012,.012));
      skin.face('DarkWood','hair',[start,add(start,across,.007),tip]);
    }
  }
}

function deck(skin,rng,point,count,half,peg,shade,direction=EAST) {
  for(let i=0;i<count;i++) {
    const wash=glaze(shade,i%11===0?'flax':'cord',rng(.04,.351));
    const wood=tinted(glaze(wash,'granite',rng(.069,.324)),rng(.871,1.084));
    board(skin,point(i/count),point((i+1)/count),direction,half*2,.126,peg,wood,rng);
  }
}

function pin(skin,p,normal,radius) {
  skin.turn('Metal','soot',p,[[0,radius*1.51],[radius*.28*normal,radius*1.41],[radius*.28*normal,0]],8,0);
  skin.stud(add(p,EAST,normal*radius*.28),radius,0,normal,'bronze','Brass');
}

function cap(skin,top,major) {
  skin.turn('Metal','smoked',top,[[-.093,.102],[-.024,.103],[-.011,.121],[.012,.118],[.034,.082],[.041,0]],8);
  skin.turn('Brass','tarnish',top,[[-.078,.104],[-.052,.106],[-.05,.099]],8);
  if(major) {
    skin.turn('Brass','bronze',top,[[.029,.054],[.051,.069],[.067,.043],[.087,.038],
      [.111,.068],[.151,.064],[.191,.042],[.217,0]],10);
    skin.turn('Metal','patina',top,[[.124,.071],[.14,.071]],10);
  } else skin.stud(add(top,UP,.04),.036,1,1,'brass','Brass');
}

export function timber(skin) {
  const rng=stream(353053);
  deck(skin,rng,home,32,1.75,1.33,'cedar');
  const panels=8;
  for(let j=0;j<=panels;j++) {
    const t=j/panels;
    skin.member('DarkWood','hide',home(t,-1.861,-.217),home(t,1.861,-.217),.154,.182,.014);
    for(const side of SIDES) {
      const place=(amount,h=0,offset=0)=>home(amount,side*(GULLY.post+offset),h);
      const centre=(h,offset)=>place(t,h,offset);
      const primary=j%4===0;
      const width=primary?.168:.139;
      // Shouldered post tenoned into the crossbeam, iron ferrule below.
      skin.member('DarkWood',primary?'seam':'hide',centre(-.311),centre(1.158),width,width,.018,EAST);
      for(const [h,size] of [[.102,.179],[.262,.064],[.984,.069]]) {
        skin.member('Metal','iron',centre(h-size*.5),centre(h+size*.5),width+.024,width+.024,.019,EAST);
        if(h<.2)for(const dir of SIDES)pin(skin,centre(h,dir*(width*.5+.012)),dir*side,.027);
      }
      cap(skin,centre(1.161),primary);
      if(primary) {
        // Rusticated plinths and a bearing shoe under the two bowed beams.
        const p=centre(-.286);
        skin.turn('Weathered','slate',p,[[-1.462,.31],[-.38,.234],[-.322,.271],[-.276,.272],
          [-.251,.249],[-.19,.257],[-.145,.302],[-.068,.302],[-.039,.269],[-.039,0]],8);
        skin.turn('Metal','soot',p,[[-.049,.21],[.01,.201],[.01,0]],8);
      }
      if(j===panels)continue;
      // Paired bent straps meet at a riveted eye. Their diagonal endpoints
      // still coincide with the original X braces used by the camera.
      for(const dir of SIDES) {
        const a=dir>0?.291:1.035,b=dir>0?1.035:.291;
        const line=path(6,f=>place((j+f)/panels,mix(a,b,f)+dir*.086*Math.sin(TAU*f),dir*.016));
        skin.cable('Metal',dir>0?'smoked':'iron',line,.025,6);
      }
      const join=amount=>place((j+.5)/panels,.662,amount);
      skin.ring('Metal','smoked',...join(0),.102,.021,0,Math.PI/2,14);
      skin.turn('Brass','tarnish',join(0),[[-.031,.068],[.031,.068]],10,0);
      for(const dir of SIDES)pin(skin,join(dir*.024),dir*side,.032);
    }
  }
  for(const side of SIDES) {
    const line=(level,offset=0)=>path(32,t=>home(t,side*(GULLY.post+offset),level));
    const stock=[[-.081,-.046],[.081,-.046],[.088,.018],[.074,.057],[.042,.073],
      [-.042,.073],[-.074,.057],[-.088,.018]];
    skin.roll('Oak',glaze('honey','pavement',.286),line(1.057),EAST,stock);
    skin.roll('DarkWood',glaze('seam','flue',.312),line(.267),EAST,bevel(.122,.112,.012));
    skin.roll('DarkWood','seam',line(-.226),EAST,bevel(.193,.242,.017));
    skin.roll('DarkWood','hide',line(-.214,-.946),EAST,bevel(.159,.184,.018));
    skin.roll('Metal','soot',line(-.299,.096),EAST,bevel(.027,.087,.009));
    for(let j=0;j<=panels;j++)pin(skin,home(j/panels,side*(GULLY.post+.117),-.296),side,.037);
  }
}

function lineLight(skin,point,size) {
  const ring=(material,ink,profile)=>skin.turn(material,ink,point,profile.map(([h,r])=>[h*size,r*size]));
  ring('Metal','smoked',[[0,.091],[.051,.149],[.082,.158],[.097,.128],[.12,.101]]);
  ring('Brass','brass',[[.056,.154],[.072,.16],[.077,.151]]);
  ring('Lamp','noon',[[.11,.091],[.146,.103],[.303,.107],[.341,.094]]);
  ring('Metal','smoked',[[.321,.128],[.347,.158],[.367,.154],[.382,.212],[.408,.184],
    [.467,.087],[.482,.07],[.506,.036],[.512,0]]);
  ring('Brass','tarnish',[[.37,.181],[.382,.216],[.395,.211]]);
  for(let i=0;i<6;i++) {
    const angle=TAU*i/6;
    const root=add(point,[.117*Math.cos(angle),.086,.117*Math.sin(angle)],size);
    skin.pipe('Metal','iron',root,add(root,UP,.25*size),.009*size,.008*size,5);
  }
}

// A continuous wrap, a crossing turn, and the short fall of the tail. Vary
// which post receives a knot rather than adding a knot to every intersection.
function lashing(skin,p,post,ink,tail=false) {
  const r=post+.011;
  const turn=t=>add(p,[r*Math.cos(TAU*3*t),.076*(t-.5),r*Math.sin(TAU*3*t)]);
  skin.cable('Cloth',ink,path(30,turn),.014,5);
  if(!tail)return;
  const diagonal=path(14,t=>add(p,[Math.cos(t*TAU+.64)*(r+.016),.066-.12*t,Math.sin(t*TAU+.64)*(r+.016)]));
  skin.cable('Cloth',ink,diagonal,.015,5);
  // Use the field wind only on the unweighted end of the binding. Both the
  // attachment and the load-bearing rope stay fixed to the post.
  const first=skin.ids.length;
  skin.cable('Pennant',ink,path(7,t=>add(diagonal.at(-1),[.028*Math.sin(t*4),-.183*t,.018*t])),.014,6);
  for(let i=first;i<skin.ids.length;i++)skin.dyes[i*4+3]=Math.round(97*(Math.floor((i-first)/7)/7)**2);
}

export function ropeBridge(skin) {
  const rng=stream(616018);
  deck(skin,rng,falls,34,2.016,1.717,'hide');
  const panels=4;
  for(const side of SIDES) {
    const point=(t,h=0,offset=0)=>falls(t,side*(CAVERN.post+offset),h);
    for(const dx of [0,-1.123]) {
      skin.roll('DarkWood','hide',path(18,t=>point(t,-.257,dx)),EAST,bevel(.189,.284,.023));
      skin.cable('Metal','soot',path(20,t=>point(t,-.401,dx)),.046,7);
    }
    for(let j=0;j<=panels;j++) {
      const t=j/panels,outer=j===0||j===panels;
      const base=point(t);
      skin.turn('DarkWood',glaze('cedar','flue',.36),base,[[-.56,.097],[1.124,.076]],11);
      skin.turn('Metal','smoked',base,[[-.156,.11],[.046,.109],[.059,.095],[.13,.094]],9);
      skin.turn('Brass','tarnish',base,[[1.021,.084],[1.044,.092],[1.087,.092],[1.113,.106],[1.133,.082],[1.136,0]],10);
      if(outer) {
        lineLight(skin,point(t,1.121),.946);
        skin.turn('Granite','iron',base,[[-1.46,.404],[-.551,.352],[-.374,.423],[-.307,.409],[-.275,0]],8);
      }
      for(const height of [.453,.937]) {
        const r=height>.7?.032:.019;
        const thread=height>.7?'twine':'cord';
        lashing(skin,point(t,height),height>.7?.081:.088,'straw',j%2===1&&height>.7);
        if(j===panels)continue;
        const sag=f=>point(t+f/panels,height-.069*4*f*(1-f));
        skin.cable('Cloth',thread,path(15,sag),r,10);
      }
      pin(skin,point(t,.037,-.106),-side,.027);
    }
  }
  for(let i=0;i<=panels*2;i++) {
    const t=i/(panels*2);
    skin.member('DarkWood','flue',falls(t,-2.128,-.459),falls(t,2.128,-.459),.178,.154,.016);
  }
}

export function catwalk(skin) {
  const rng=stream(811017);
  const {turn,knee,end,foot,half,z}=BATH;
  const sections=[
    [[544,5.882,433.06],[544,6.063,z+half],.27,0,EAST],
    [[turn,6.063,z],[knee,3.978,z],.278,5,SOUTH],
    [[knee,3.978,z],[end,3.978,z],.277,4,SOUTH],
    [[end,3.978,z],[foot,3.711,z],.258,0,SOUTH]
  ];
  for(const [a,b,step,panels,axis] of sections) {
    const at=(t,offset=0,h=0)=>add(add(a.map((v,i)=>mix(v,b[i],t)),axis,offset),UP,h);
    const count=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/step);
    deck(skin,rng,at,count,half,.858,'cedar',axis);
    for(const sign of SIDES) {
      const p=(t,h,adjust=0)=>at(t,sign*(half-.188+adjust),h);
      skin.member('DarkWood','flue',p(0,-.228),p(1,-.228),.241,.21,.017,axis);
      for(let i=0;panels&&i<=panels;i++) {
        const t=i/panels;
        const base=p(t,0);
        if(i>0||a[0]===turn) {
          const bottom=Math.min(2.416,base[1]-1.7);
          skin.turn('DarkWood',glaze('hide','flue',.381),base,[[bottom-base[1],.135],[1.112,.099]],12);
          skin.turn('Metal','smoked',base,[[-.219,.137],[.053,.126],[.093,.112]],10);
          skin.turn('Metal','iron',base,[[1.021,.116],[1.073,.118],[1.084,.129],[1.112,.127],[1.128,.078],[1.132,0]]);
          skin.turn('Brass','bronze',base,[[1.067,.118],[1.086,.133],[1.098,.131]],10);
          skin.stud(p(t,1.134),.035,1,1,'tarnish','Brass');
          lashing(skin,p(t,.716),.11,'cord',i===2);
          skin.stud(p(t,.037,-.128),.034,2,-sign,'brass');
          if(sign>0)skin.member('DarkWood','flue',at(t,-1.142,-.393),at(t,1.142,-.393),.16,.16,.015,EAST);
        }
        if(!i)continue;
        const low=(i-1)/panels;
        skin.member('Oak','cedar',p(low,1.039),p(t,1.039),.132,.094,.022,axis);
        skin.cable('Cloth','twine',path(14,f=>p(mix(low,t,f),.711-.141*Math.sin(Math.PI*f))),.03,8);
        skin.beam('DarkWood','hide',p(low,-.36),p(t,-1.297),.14,.134);
      }
    }
  }
  for(const [x,y] of [[549,5.22],[561.9,3.978]]) {
    const base=[x,y,z+.988];
    skin.turn('Oak','cedar',base,[[-.36,.082],[1.995,.074]],11);
    for(const h of [.19,.94,1.843])skin.drum('Brass','tarnish',x,y+h,base[2],.097,.079,.099,10);
    lineLight(skin,add(base,UP,1.946),1.368);
  }
}
