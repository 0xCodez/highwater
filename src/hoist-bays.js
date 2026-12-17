import {BOTH,path} from './event-workshop.js';
import {TAU} from './field.js';
import {polar,turn} from './hoist-shapes.js';

// The 874 mm deck has a clear vertical sweep. Nameplates and socket
// lights face the launch hall and stay outside the cylinder of travel.
const ORIGIN=[0,0,0];
const OPENING=2.267;
const at=(side,h)=>polar(side*OPENING,1.037,h);

export function throat(parts,service) {
  const {cap,panel,pipe}=parts;
  turn(parts,'jade',ORIGIN,2,[[.901,2.914],[.966,2.883],[1.046,2.926],
    [1.081,3.033],[1.081,3.218],[1.025,3.305],[.896,3.333]],40);
  turn(parts,'brass',ORIGIN,2,[[1.039,2.927],[1.067,2.938],[1.073,2.979]],40);
  turn(parts,service?'live':'ice',ORIGIN,2,[[1.083,3.097],[1.083,3.128]],40);
  // The two open apertures astride the service route use only this
  // suspended header and the floor cover. There are no extra walls.
  panel('steel',[-.984,0,2.91],[.177,.879,.591],0,.18,.049,3);
  panel(service?'silver':'brass',[-1.072,0,2.875],[.082,.762,.529],0,.161,.033,4);
  panel(service?'ocean':'ink',[-1.11,0,2.874],[.048,.7,.478],0,.131,.018,4);
  for(const sign of BOTH) {
    cap('silver',[-1.13,sign*.286,2.881],0,.024,.039,6);
    pipe('steel',[-.969,sign*.319,2.806],[-.708,sign*.673,3.165],.039,6);
  }
  if(service) {
    turn(parts,'ocean',ORIGIN,2,[[.918,3.221],[.983,3.269],[.982,3.837],[.934,4.362]],40);
    for(const h of [3.328,3.936,4.318])
      turn(parts,'steel',ORIGIN,2,[[.978,h-.06],[1.045,h-.031],[1.046,h+.033],[.96,h+.073]],36);
    for(let i=0;i<14;i++) {
      const a=i*TAU/14;
      pipe('silver',polar(a,1.007,3.343),polar(a,1.007,3.943),.019,6);
    }
  }
}

export function chamber(parts,service) {
  const {pipe,cap,panel,hoop}=parts;
  const coat=service?'ocean':'jade',trim=service?'silver':'brass';
  // Ribbed inner shell. A narrow shaded contact at each end seats each
  // plate between the original hollow gate and its moving rim.
  for(let i=0;i<9;i++) {
    const a=(i-4.5)*.487;
    turn(parts,i%2===0?coat:'steel',ORIGIN,2,[
      [.931,.116,.54],[.941,.274,1.16],[.939,1.217,1.1],[.939,2.511,1.16],[.923,2.846,.61]
    ],4,a+.013,.461);
    pipe('ink',polar(a,.936,.085),polar(a,.936,2.902),.018,6);
    pipe('cool',polar(a,.919,.271),polar(a,.919,2.729),.009,5);
  }
  for(const [style,h,r] of [['ink',.184,.924],[trim,.242,.916],['steel',.724,.923],
    ['ink',2.43,.925],[trim,2.501,.919],['steel',2.733,.927]]) {
    turn(parts,style,ORIGIN,2,[[.945,h-.034],[r,h-.022],[r,h+.02],[.948,h+.046]],26,-OPENING,2*OPENING);
  }
  for(const side of BOTH) {
    const [x,y]=at(side,0);
    cap('steel',[x,y,1.53],2,.101,2.969,11);
    turn(parts,coat,[x,y,0],2,[[.143,.027],[.143,.191],[.112,.255],[.106,.482],[.129,.545],
      [.131,.612],[.089,.644]],14);
    turn(parts,trim,[x,y,0],2,[[.096,2.381],[.129,2.419],[.131,2.512],[.103,2.558],
      [.108,2.717],[.153,2.808],[.153,2.977]],14);
    for(const z of [.275,.589,2.47,2.783])cap(trim,[x,y,z],2,.144,.038,12);
    // Slender light wells leave the passage in the centre unobstructed.
    panel('ink',[x-.084,y,1.513],[.087,.149,1.771],0,.064,.018,3);
    panel(service?'live':'ice',[x-.128,y,1.513],[.03,.072,1.626],0,.034,.011,3);
    for(const h of [.744,1.165,1.721,2.284])pipe('aged',[x-.144,y-.057,h],[x-.144,y+.057,h],.016,5);
    for(const angle of [.855,1.658]) {
      const a=side*angle;
      pipe('ink',polar(a,.922,.431),polar(a,.922,2.388),.035,8);
      pipe(service?'glint':'live',polar(a,.897,.52),polar(a,.897,2.283),.013,7);
    }
  }
  // Raised enamel on the key stays clear of the passing carriage.
  panel('aged',[.95,0,1.591],[.07,.676,1.617],0,.228,.03,4);
  panel(trim,[.929,0,1.585],[.042,.603,1.552],0,.193,.017,4);
  panel(coat,[.911,0,1.583],[.024,.556,1.499],0,.184,.008,5);
  panel('ink',[.905,0,1.915],[.017,.504,.707],0,.129,.007,4);
  const h=1.344;
  cap('ink',[.899,0,h],0,.195,.017,24);
  hoop('gold',[.891,0,h],0,.175,.013,28,5);
  cap('steel',[.892,0,h],0,.133,.017,24);
  hoop('ice',[.885,0,h],0,.12,.006,24,5);
  for(const side of BOTH)pipe('sun',[.887,.068*side,h-.028],[.887,0,h+.043],.009,7);
}

export function fasteners(parts,service) {
  const {cap,pipe,cord}=parts;
  const trim=service?'silver':'gold';
  for(const sign of BOTH) {
    const [x,y]=at(sign,0);
    for(const h of [.099,.384,2.659,2.876])cap('aged',[x-.116,y,h],0,.037,.065,7);
    for(let j=0;j<3;j++) {
      const at=h=>polar(sign*(1.039+j*.099),.921,h);
      pipe(j===0?trim:'steel',at(.276),at(2.408),.018,7);
      for(const h of [.442,.824,1.391,2.209])cap('aged',at(h),2,.03,.049,8);
    }
    // A curved grip runs back into two mounting sockets. The short old
    // handle remains the upright of this loop.
    const rail=path(17,t=>polar(sign*(1.269+t*.673),.902,.934));
    cord(trim,rail,.021,7);
    for(const point of [rail[0],rail[rail.length-1]])
      pipe('aged',point,[point[0]*1.062,point[1]*1.062,.881],.026,7);
    for(const h of [1.031,1.591,2.272])cap('silver',[.895,sign*.201,h],0,.017,.022,6);
    const a=sign*1.966;
    for(let i=0;i<7;i++) {
      const h=1.125+i*.127;
      pipe('steel',polar(a-.16,.916,h),polar(a+.16,.916,h),.022,6);
    }
  }
  for(let i=0;i<18;i++) {
    const a=i*TAU/18;
    const radius=.152;
    cap('brass',[.886,radius*Math.sin(a),1.344+radius*Math.cos(a)],0,.009,.015,6);
  }
}
