import {Box3,DynamicDrawUsage,Frustum,Group,InstancedMesh,Matrix4,Vector3} from 'three';
import {Ironwork,collision} from './railworks-iron.js';
import {AXIS,DECK,SPAN,SPANS,permanentWay,trackContacts,gantryContacts} from './railworks-track.js';
import {viaduct,pierContacts} from './railworks-viaduct.js';
import {canopies,canopyContacts} from './railworks-roofs.js';
import {platforms as waitingAreas} from './railworks-platform.js';
import {gates} from './railworks-gate.js';
import {parcels} from './railworks-luggage.js';
import {printer} from './railworks-print.js';

// Work only on the decoded copy. Retain the original arch, deck, piers and
// parapets, including their authored body and camera collision triangles.
function trim(parts,replace) {
  const {indices,position,solid}=parts;
  const kept=new indices.constructor(indices.length);
  let used=0,opaque=0;
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const low=Math.min(position[a+1],position[b+1],position[c+1]);
    const north=Math.min(position[a+2],position[b+2],position[c+2]);
    const south=Math.max(position[a+2],position[b+2],position[c+2]);
    const high=Math.max(position[a+1],position[b+1],position[c+1]);
    const west=Math.min(position[a],position[b],position[c]);
    const east=Math.max(position[a],position[b],position[c]);
    if(replace(low,high,north,south,west,east))continue;
    kept[used++]=indices[i];kept[used++]=indices[i+1];kept[used++]=indices[i+2];
    if(i<solid)opaque=used;
  }
  parts.indices=kept.subarray(0,used);
  parts.solid=opaque;
}

// Keep the column end faces, hoist lintels and original ramp. The four roof
// skins occupy distinct elevations in the hand-authored station shells.
const replacements={
  ViaductArch:(low,high,north,south)=>low>-.241&&north> -4.25&&south<4.25,
  MillStop:(low,high,north)=>north> -71&&low>54.006&&(high>54.19||high<54.021),
  MillFittings:(low,high,north)=>north> -71&&low>54.19,
  MillAnnex:(low,high)=>low>53.68&&(high>53.96||high<53.703),
  // The trolley wheels, stanchions and timber bed remain in the original
  // mesh. The six old packages occupy only the volume above that bed.
  MillCanopy:(low,high,north,south,west,east)=>low>49.03&&high<49.772&&
    west> -5.55&&east< -3.396&&north> -69.81&&south< -68.48,
  TrainHall:(low,high)=>low>54&&(high<54.51||high>57.5)
};
export function railworksRow(row) {
  const filter=Object.hasOwn(replacements,row.key)&&replacements[row.key];
  if(filter)for(const parts of row.levels)trim(parts,filter);
}

// One indexed object per repeated assembly. Scan just the spans intersecting
// the camera range and upload changes only when the visible subset changes.
function railwayBatches(world,root,frustum) {
  const {slots}=world.scenery;
  const start=world.app.data.express.start;
  const bridgeRange=world.scenery.rows.find(row=>row.key==='ViaductArch').maxRange;
  const batches=[];
  const matrix=new Matrix4();
  const corridor=new Box3(new Vector3(start-2,DECK-23,AXIS-6),
    new Vector3(start+SPANS*SPAN+2,DECK+9,AXIS+6));
  const bounds=new Box3(),local=new Vector3(),offset=new Vector3();
  const oneSpan=new Ironwork(slots);
  trackContacts(oneSpan);
  const placements=[];
  for(let i=0;i<SPANS;i++)placements.push(start+i*SPAN,AXIS,DECK,0,1,1,1,0,0);
  collision(world.scenery,'PermanentWay',oneSpan,placements);
  const saddle=new Ironwork(slots);
  pierContacts(saddle);
  placements.push(start+SPANS*SPAN,AXIS,DECK,0,1,1,1,0,0);
  collision(world.scenery,'Impost',saddle,placements);
  const mast=new Ironwork(slots);
  gantryContacts(mast);
  collision(world.scenery,'Portal',mast,placements);

  function repeat(name,build,{pitch=SPAN,width=pitch,near=0,reach,offset=0,
    poles=false,shadow=false,rows=[0],under=false,above=false}={}) {
    const count=Math.round(SPANS*SPAN/pitch)+(poles?1:0);
    batches.push({name,build,pitch,width,near,reach,start:start+offset,count,rows,shadow,under,above});
  }
  permanentWay(repeat);
  viaduct((name,build,options)=>repeat(name,build,{...options,under:true}));
  function create(batch) {
    const g=new Ironwork(slots);
    batch.build(g);
    const geometry=g.geometry();
    // The camera can see only a small sliding window of close fixings.
    const window=Math.ceil((2*batch.reach+batch.width)/batch.pitch)+3;
    const size=Math.min(window,batch.count)*batch.rows.length;
    const mesh=batch.mesh=new InstancedMesh(geometry,world.lights.opaque,size);
    mesh.name='Railworks · '+batch.name;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;
    mesh.matrixAutoUpdate=false;
    batch.visible=new Int32Array(size).fill(-1);
    root.add(mesh);
    return mesh;
  }

  return function display(camera,detail,shadows) {
    const eye=camera.position;
    // Respect the long-distance budget of the masonry underneath. In
    // particular never leave a row of suspended portals on performance tier.
    const horizon=bridgeRange*Math.max(.54,Math.min(1,detail*1.34));
    if(corridor.distanceToPoint(eye)>horizon||!frustum.intersectsBox(corridor)){
      root.visible=false;return;
    }
    root.visible=true;
    const scale=Math.max(.72,Math.min(1,detail*1.32));
    for(const batch of batches) {
      const {reach,near,start,pitch,width,count,rows}=batch;
      const radius=Math.min(horizon,reach*scale);
      if(batch.mesh)batch.mesh.visible=false;
      if(batch.above&&eye.y<DECK-.23)continue;
      if(batch.under&&eye.y>DECK&&Math.abs(eye.z-AXIS)<4.32)continue;
      if(Math.abs(eye.z-AXIS)>radius+6||eye.y>DECK+radius+9||eye.y<DECK-radius-25)continue;
      const first=Math.max(0,Math.floor((eye.x-start-radius-width)/pitch));
      const end=Math.min(count,Math.ceil((eye.x-start+radius)/pitch)+1);
      if(first>=end)continue;
      const mesh=batch.mesh??create(batch);
      const box=mesh.geometry.boundingBox;
      let used=0,dirty=false,shadow=false;
      for(let i=first;i<end;i++)for(let j=0;j<rows.length;j++){
        const x=start+i*pitch,z=AXIS+rows[j];
        local.set(eye.x-x,eye.y-DECK,eye.z-z);
        const distance=box.distanceToPoint(local);
        if(distance>radius||distance<near*scale)continue;
        offset.set(x,DECK,z);
        if(!frustum.intersectsBox(bounds.copy(box).translate(offset)))continue;
        const id=i*rows.length+j;
        if(batch.visible[used]!==id){
          batch.visible[used]=id;
          mesh.setMatrixAt(used,matrix.makeTranslation(x,DECK,z));
          dirty=true;
        }
        if(distance<16)shadow=true;
        used++;
      }
      mesh.visible=used>0;
      mesh.count=used;
      mesh.castShadow=shadow&&shadows&&batch.shadow;
      if(dirty){
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0,used*16);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
  };
}

// Contacts are registered before the first warp. Detail geometry, glazing
// and sign atlases are built only on approaching the corresponding district.
function stationBatches(world,frustum) {
  const {scene,scenery,lights}=world;
  const layers=[],print=printer();
  const platforms=world.app.data.localLine.stations.map((x,index)=>({
    x,index,city:index===1,name:index?'Meridian':'Mill',width:index?31.84:15.33
  }));
  // The lower shells belong to the streamed train bank. Their native
  // 129 m cutoff scales with the selected detail tier. Match that boundary
  // on the replacement roofs too, so they never hover over a culled deck.
  const shells={};
  for(const [name,key] of [['Mill','MillStop'],['Mail','MillAnnex'],['Meridian','TrainHall']]) {
    const row=scenery.rows.find(row=>row.key===key);
    const sphere=row.sphere;
    shells[name]={center:new Vector3().fromArray(sphere),radius:sphere[3],
      reach:row.dress?Math.min(129,row.maxRange):row.maxRange};
  }
  const districts=Object.values(shells);
  function layer(stop,part,extent,reach,make) {
    const area=new Box3(new Vector3().fromArray(extent),new Vector3().fromArray(extent,3));
    layers.push({name:stop+' · '+part,shell:shells[stop],area,reach,make,select:[]});
  }
  function create(batch) {
    const root=batch.root=new Group();
    root.name='Railworks · '+batch.name;
    const model=(draft,suffix='',material=lights.opaque,casts=false,positions)=>{
      const geometry=draft.geometry();
      if(!geometry)return;
      const mesh=new InstancedMesh(geometry,material,positions?.length??1);
      if(positions) {
        const locations=positions.map(([x,y,z,yaw])=>{
          const at=new Matrix4().makeRotationY(yaw).setPosition(x,y,z);
          return {at,area:geometry.boundingBox.clone().applyMatrix4(at)};
        });
        const previous=new Int16Array(locations.length).fill(-1);
        mesh.frustumCulled=false;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        batch.select.push((eye,cast)=>{
          let count=0,dirty=false;
          for(let i=0;i<locations.length;i++){
            const {at,area}=locations[i],distance=area.distanceToPoint(eye);
            if(distance>46||!(cast&&casts&&distance<12)&&!frustum.intersectsBox(area))continue;
            if(previous[count]!==i) {
              previous[count]=i;
              mesh.setMatrixAt(count,at);dirty=true;
            }
            count++;
          }
          mesh.count=count;mesh.visible=count>0;
          if(dirty)mesh.instanceMatrix.needsUpdate=true;
        });
      }
      mesh.name=root.name+suffix;
      mesh.receiveShadow=true;
      mesh.matrixAutoUpdate=false;
      mesh.userData.solid=casts;
      root.add(mesh);
      return mesh;
    };
    const g=new Ironwork(scenery.slots),glass=new Ironwork(scenery.slots);
    const {stamp,mount}=print.plate(root);
    batch.tick=batch.make({world,root,model,g,glass,stamp});
    mount();
    model(g,'',lights.opaque,true);
    model(glass,' · glass',lights.lucent);
    scene.add(root);
  }
  canopyContacts(scenery);
  canopies(layer);
  gates(layer,scenery,platforms);
  parcels(layer,scenery);
  waitingAreas(layer,scenery,platforms);
  return function display(camera,detail,shadows,t) {
    const scale=Math.max(.78,Math.min(1,detail*1.38));
    const eye=camera.position;
    for(const shell of districts){
      const range=shell.reach*(shell.reach<400?detail:Math.min(1,detail*1.34));
      shell.visible=shell.center.distanceToSquared(eye)<=(range+shell.radius)**2;
    }
    for(const batch of layers){
      const distance=batch.area.distanceToPoint(eye);
      const active=batch.shell.visible&&distance<batch.reach*scale&&
        (distance<21||frustum.intersectsBox(batch.area));
      if(!batch.root&&active)create(batch);
      if(!batch.root)continue;
      batch.root.visible=active;
      if(!active)continue;
      const cast=shadows&&distance<21;
      if(cast!==batch.casting) {
        for(const part of batch.root.children)if(part.userData.solid)part.castShadow=cast;
        batch.casting=cast;
      }
      for(const select of batch.select)select(eye,cast);
      batch.tick?.(t,distance);
    }
    print.tint(lights.state.uNight.value);
  };
}

export function railworks(world) {
  const route=new Group();
  route.name='Railworks · twin road';
  world.scene.add(route);
  const frustum=new Frustum(),projection=new Matrix4();
  const line=railwayBatches(world,route,frustum);
  const stations=stationBatches(world,frustum);
  return {
    step(dt,t){
      const {camera,tuning}=world;
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      line(camera,tuning.detail,tuning.shadows);
      stations(camera,tuning.detail,tuning.shadows,t);
    }
  };
}
