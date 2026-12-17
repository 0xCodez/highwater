import {BoxGeometry,Matrix4,Vector3,BufferAttribute,Group} from 'three';
import {clamp,mulberry32,smooth} from './field.js';
import {addresses} from './city-addresses.js';
import {Craft,SURFACE as M} from './city-craft.js';
import {Hull,roomFrame,ceilingHeight,clearWidth,bayWidth,doorHeight} from './city-structure.js';
import {interiorFinish,sharedCraft,cupVapour} from './city-studio.js';
import {shops} from './city-shops.js';
import {clubStyle} from './city-salons.js';
import {fitOut} from './city-goods.js';

const HANDS=[-1,1];
const DOOR={speed:3.31,approach:2.69,behind:4.1,width:1.85,depth:.18,frame:.075};
const TRADES={
  cafe:{wood:'hide',lining:'cedar',textile:'flag',wall:'cork',brass:'inlay',page:0},
  bookshop:{wood:'seam',lining:'hide',textile:'lake',wall:'patina',brass:'brass',page:1},
  outfitter:{wood:'tarnish',lining:'flue',textile:'lilac',wall:'twine',brass:'inlay',page:2},
  gear:{wood:'mill',lining:'iron',textile:'pine',wall:'slate',brass:'bronze',page:3},
};
const origin=new Matrix4(),shift=new Matrix4();
const doorOrigin=new Vector3();

function lamp(draft,x,h,z,style) {
  const {wood:ink,shade}=style;
  draft.drum('tarnish',x,h-.025,z,.134,.05,M.metal);
  draft.drum('bronze',x,h-.193,z,.013,.345,M.metal);
  if(shade===1){
    draft.drum('brass',x,h-.289,z,.107,.091,M.metal);
    draft.globe('noon',x,h-.459,z,.397,.336,.397,M.lamp);
    draft.drum('bronze',x,h-.492,z,.197,.023,M.metal);
    draft.drum('inlay',x,h-.632,z,.066,.064,M.metal);
    return;
  }
  if(shade===2){
    draft.drum('brass',x,h-.249,z,.211,.056,M.metal);
    draft.drum('quartz',x,h-.412,z,.192,.307,M.lamp);
    draft.drum('brass',x,h-.574,z,.219,.039,M.metal);
    for(let i=0;i<8;i++){
      const angle=i*Math.PI*.25;
      draft.drum(ink,x+.198*Math.sin(angle),h-.412,z+.198*Math.cos(angle),.011,.311,M.metal);
    }
    return;
  }
  if(shade===3) {
    draft.shade(style.textile,x,h-.34,z,.287,.215,M.fabric);
    draft.drum('inlay',x,h-.452,z,.289,.027,M.metal);
    draft.globe('noon',x,h-.449,z,.405,.183,.405,M.lamp);
    return;
  }
  draft.shade(ink,x,h-.38,z,.219,.166,M.metal);
  draft.drum('inlay',x,h-.462,z,.221,.034,M.metal);
  draft.globe('noon',x,h-.481,z,.243,.221,.243,M.lamp);
}

function lineRoom(room) {
  const {a,b,g,hull,style,h,solid}=room;
  const width=a.width,d=a.depth,wall=width*.5;
  const plank=style.page===1||style.page===3;
  const motif=style.type;
  const tile=motif==='stars'||motif==='exchange'||motif==='hotel'||motif==='station';
  const ink=tile?(motif==='stars'?'smoked':'twine'):plank?'cork':'tag';
  solid(ink,0,-.032,-d*.5,width,.064,d,tile?M.marble:plank?M.plank:M.checker,'Oak');
  solid('chalk',0,h+.05,-d*.5,width+.14,.1,d+.19,M.plaster,'Pale');
  solid(style.wall,0,h*.5,-d,width,h,.157,M.wallpaper,'Pale');
  const inside=1.12*a.scale;
  const sill=1.08*(a.vertical??a.scale)-.022;
  for(const hand of HANDS) {
    const x=hand*wall;
    solid(style.wall,x,h*.5,-d*.5,.156,h,d,M.wallpaper,'Pale');
    b.box(style.wood,x-.089*hand,.57,-d*.5,.057,1.14,d,M.oak);
    b.box(style.lining,x-.114*hand,1.11,-d*.5,.073,.095,d,M.oak);
    b.box(style.brass,x-.143*hand,1.148,-d*.5,.043,.032,d,M.metal);
    b.box(style.wood,x-.105*hand,h-.143,-d*.5,.189,.271,d,M.oak);
    b.box(style.brass,x-.211*hand,h-.26,-d*.5,.044,.042,d,M.metal);
    b.box('tarnish',x-.094*hand,.127,-d*.5,.13,.253,d,M.oak);
    for(let i=0;i<8;i++)b.box(style.lining,x-.125*hand,.634,-(i+.5)*d/8,.046,.851,.069,M.oak);
    const bay=bayWidth(a);
    const opening=bay*(1-(a.pier??.44));
    const mid=hand*bay;
    b.box(style.wood,mid,sill*.48,-inside+.031,bay,sill,.176,M.oak);
    b.round(style.lining,mid,sill,-inside-.014,bay+.062,.105,.391,M.oak);
    b.box('inlay',mid,sill,-inside-.214,bay,.024,.04,M.metal);
    for(const edge of HANDS) {
      b.box(style.wood,mid+edge*opening*.5,(h+sill)*.5,-inside,bay*.048,h-sill,.126,M.oak);
      b.box('brass',mid+edge*opening*.25,(h+sill)*.5,-inside,.031,h-sill,.084,M.metal);
    }
    b.box('tarnish',mid,h-.423,-inside,opening,.056,.106,M.metal);
    g.picture('summer',mid,(h+sill)*.5,-inside+.018,opening,h-sill);
  }
  b.box(style.wood,0,.547,-d+.111,width,1.094,.083,M.oak);
  b.box(style.brass,0,1.139,-d+.16,width,.052,.061,M.metal);
  b.box(style.lining,0,h-.148,-d+.147,width,.292,.177,M.oak);
  for(let i=1;i<5;i++) {
    const z=-d*i/5;
    b.box(style.wood,0,h-.049,z,width,.12,.165,M.oak);
    b.box('inlay',0,h-.115,z,width,.026,.041,M.metal);
  }
  for(const hand of HANDS) {
    const x=hand*.271*width;
    b.box(style.lining,x,h-.045,-d*.5,.138,.103,d,M.oak);
    for(const t of [.32,.693])lamp(b,x,h,-d*t,style);
  }
  const aperture=clearWidth(a),trim=DOOR.frame;
  for(const hand of HANDS) {
    const jamb=hand*(aperture*.5+trim*.5);
    b.round(style.wood,jamb,doorHeight*.5,-inside*.5,trim,doorHeight,inside+.127,M.oak);
    b.box(style.brass,jamb,doorHeight*.5,.042,.036,doorHeight,.067,M.metal);
    b.box(style.lining,jamb,doorHeight*.5,-inside,.123,doorHeight,.165,M.oak);
  }
  b.round(style.lining,0,doorHeight+.114,-inside*.5,aperture+.214,.232,inside+.126,M.oak);
  b.box('inlay',0,doorHeight+.011,.056,aperture+.264,.041,.076,M.metal);
  b.box(style.wood,0,h-.103,-inside*.5,aperture+.132,.207,inside+.102,M.oak);
  const skylight=h-doorHeight-.44;
  if(skylight>.05) {
    g.picture('summer',0,doorHeight+.23+skylight*.5,-.056,aperture,skylight);
    for(let i=-2;i<=2;i++)b.box(style.brass,aperture*i/5,doorHeight+.228+skylight*.5,-.049,.034,skylight,.075,M.metal);
  }
  b.round('brass',0,.013,-.057,aperture,.039,.182,M.metal);
  // The 17 cm step from stone quay to shop floor is within walking clearance.
  b.box(style.textile,0,.008,-1.575,aperture+.163,.016,.78,M.fabric);
  for(const end of [-1.24,-1.91])b.box(style.brass,0,.016,end,aperture+.061,.007,.033,M.fabric);
}

function doors(world,room,group) {
  const {a,mat,style,basis}=room;
  const width=clearWidth(a)*.5,mid=doorHeight*.5;
  const frames=[];
  const contact=world.scenery.contact;
  for(const hand of HANDS) {
    const d=new Craft();
    const edge=width*.5-.046;
    for(const side of HANDS)d.box(style.lining,edge*side,mid,0,.093,doorHeight,.106,M.oak);
    d.round(style.wood,0,.369,0,width,.738,.094,M.oak);
    d.round(style.wood,0,doorHeight-.099,0,width,.201,.099,M.oak);
    d.box(style.brass,0,.76,0,width,.054,.121,M.metal);
    for(const face of HANDS) {
      d.box(style.brass,0,.395,face*.052,width-.122,.424,.023,M.metal);
      d.round(style.textile,0,.395,face*.065,width-.167,.381,.025,M.oak);
      const grip=-hand*(edge-.044);
      for(const y of [.932,1.29])d.pipe('brass',[grip,y,.043*face],[grip,y,.131*face],.02);
      d.drum('inlay',grip,1.106,.131*face,.021,.464,M.metal);
    }
    d.box('tarnish',0,1.865,0,width,.04,.071,M.metal);
    d.box('brass',0,2.043,0,.023,.38,.081,M.metal);
    const sliding=d.model(mat,basis,a.name+' · sliding door');
    const window=new Craft();
    window.picture('summer',0,1.485,0,width-.106,1.49);
    const pane=window.model(room.glass,basis,a.name+' · door glass');
    group.add(sliding,pane);
    // Cover the seam between the two panels even after float packing.
    const shape=new BoxGeometry(width+.006,doorHeight,.123);
    const id=world.scenery.slots.indexOf('Oak');
    shape.setAttribute('materialId',new BufferAttribute(new Uint8Array(shape.attributes.position.count).fill(id),1));
    shape.computeBoundingBox();
    const row={key:'ShopDoor',motion:'HWShopDoor',n:1,placements:[0,0,0,0,1,1,1,0,0],floor:true};
    contact.register(row,shape);
    frames.push({sliding,pane,ref:row.contacts[0],hand});
  }
  let amount=-1;
  function move(progress) {
    if(progress===amount)return;
    amount=progress;
    for(const {sliding,pane,ref,hand} of frames) {
      const x=hand*(width*.5+(width+.045)*smooth(progress));
      origin.multiplyMatrices(basis,shift.makeTranslation(x,0,-DOOR.depth));
      sliding.matrix.copy(origin);pane.matrix.copy(origin);
      sliding.matrixWorldNeedsUpdate=pane.matrixWorldNeedsUpdate=true;
      doorOrigin.set(0,mid,0).applyMatrix4(origin);
      contact.update(ref,origin.setPosition(doorOrigin));
    }
  }
  move(0);
  return function update(dt,across,inside,near) {
    const inGate=Math.abs(across)<DOOR.width&&inside>=-DOOR.approach&&inside<DOOR.behind;
    const open=near&&inGate&&!world.ride.active&&!world.events.vehicle;
    if(open&&amount===0&&!world.frozen&&dt>0) {
      world.app.audio?.effect('Mechanism',.129,clamp(-across*.266,-.42,.42),2.113);
    }
    const delta=Math.max(0,dt)*DOOR.speed;
    const clearPath=near&&Math.abs(across)<width+.341&&Math.abs(inside-DOOR.depth)<.587;
    if(clearPath&&!world.ride.active)move(1);
    else move(clamp(amount+(open?delta:-delta)));
  };
}

function createInterior(world,shared,a) {
  const basis=roomFrame(a),h=ceilingHeight(a);
  const b=new Craft(),g=new Craft();
  const style=TRADES[a.kind]??clubStyle(a);
  const {material:mat,mark}=interiorFinish(a,shared,style.pattern??0);
  const hull=new Hull(world.scenery,basis,'ShopInterior');
  function solid(ink,x,y,z,w,height,depth,finish,foot='Oak') {
    b.box(ink,x,y,z,w,height,depth,finish);
    hull.box(x,y,z,w,height,depth,foot);
    if(y>=.09&&y<h*.6)mark(x,z,w,depth);
  }
  const room={a,b,g,h,hull,solid,style,basis,mark,mat,glass:shared.glass,
    sign:a.sign??shops.findIndex(([name])=>name===a.name),
    gen:mulberry32(17051+style.page*127+(a.seed??0)*233)};
  lineRoom(room);
  fitOut(room);
  hull.attach();
  const group=new Group();
  group.name='Walk in · '+a.name;
  const furniture=b.model(mat,basis,a.name+' · interior',true);
  const pane=g.model(shared.glass,basis,a.name+' · shop windows');
  group.add(furniture,pane);
  const vapour=b.cups?cupVapour(world,room):null;
  if(vapour)group.add(vapour);
  const move=doors(world,room,group);
  world.scene.add(group);
  return {group,move,vapour,uniforms:mat.uniforms};
}
export function cityInteriors(world,kit,blocks) {
  const shared=sharedCraft(world,kit);
  const entries=addresses.concat(blocks.map(block=>block.entry).filter(Boolean));
  const rooms=entries.map(a=>({a,reach:(a.kind==='lobby'?29:48)+a.width*.5,occupant:null}));
  // Build the four stocked shops during the initial load, so walking along
  // the canal never forces two dense shop inventories into one live frame.
  for(const room of rooms)if(room.a.kind!=='lobby') {
    room.occupant=createInterior(world,shared,room.a);
    room.occupant.group.visible=false;
  }
  const api={inside:null,shelter:0,entries,rooms,
    step(dt) {
      api.inside=null;api.shelter=0;
      const pos=world.actor.pos,eye=world.camera.position;
      let load=null,nearest=7,arrived=false;
      for(const room of rooms) {
        const {a,reach}=room;
        const [x,z,,y]=a.door;
        const dx=pos.x-x,dz=pos.z-z;
        const distanceSq=(eye.x-x)**2+(eye.z-z)**2+(eye.y-y)**2;
        const visible=distanceSq<reach*reach;
        const active=dx*dx+dz*dz+(pos.y-y)**2<(a.depth+6)**2;
        if(!room.occupant){
          if(!visible&&!active){
            if(distanceSq<(reach+nearest)**2){load=room;nearest=Math.sqrt(distanceSq)-reach}
            continue;
          }
          arrived=true;
        }
        const {group,move,vapour,uniforms}=room.occupant??=createInterior(world,shared,a);
        group.visible=visible||active;
        if(vapour)vapour.visible=active;
        const across=dx*a.nz-dz*a.nx;
        const inside=-dx*a.nx-dz*a.nz;
        const sameLevel=pos.y>y-.81&&pos.y<y+ceilingHeight(a)-.85;
        uniforms.uSteps.value.set(across,-inside,sameLevel?Math.max(0,1-Math.abs(pos.y-y)*1.362):0);
        move(dt,across,inside,sameLevel);
        if(sameLevel&&Math.abs(across)<a.width*.5&&inside>-.069&&inside<a.depth) {
          api.inside=a;
          api.shelter=.46+.49*smooth(inside,.06,2.71);
        }
      }
      // Warm up one upcoming shop at most. A teleport still resolves every
      // nearby fixture and doorway immediately so an empty frame cannot show.
      if(load&&!arrived&&dt>0&&!world.frozen) {
        load.occupant=createInterior(world,shared,load.a);
        load.occupant.group.visible=false;
      }
    }};
  return api;
}
