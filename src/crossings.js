import {Box3,DynamicDrawUsage,Frustum,InstancedMesh,Matrix4,Mesh,Vector3} from 'three';
import {cutDisplay} from './event-workshop.js';
import {Works} from './crossings-craft.js';
import {crossingFinish} from './crossings-finish.js';
import {brook,brookDetail} from './crossings-brook.js';
import {timber,ropeBridge,catwalk} from './crossings-wood.js';
import {utility} from './crossings-utility.js';
import {penstock,flightRows} from './crossings-penstock.js';
import {WATER,bridgeBed,suspension,balustrade,fineGrille,lanterns,cableShoes,copies,hangers} from './crossings-lake.js';

// Only trim-only singletons can be omitted here. Scenery still registers the
// original decks, guard rails, piers and mixed rows with the contact solver.
export function crossingsRow(row) {
  if(row.key==='BrookArchstones')return false;
}

const WEST=[-29,27,-89,-5,42.1,-83];
const SHADOW_REACH=29;
const oldRope=new Set(['Metal','Oak','DarkWood','Cloth','Lamp','Brass']);
const VISTA=232;

// A bank may bundle the walkway with a cliff, streambed or garden. Swap
// the display index only. The solver keeps its originally registered arrays.
function segment(world,row,remove) {
  if(remove===true)return active=>{row.disabled=active};
  const prior=row.models.map(({geometry})=>({
    index:geometry.index,groups:geometry.groups.map(group=>({...group}))
  }));
  cutDisplay(world,row.key,remove);
  const next=row.models.map(({geometry})=>({index:geometry.index,groups:geometry.groups}));
  return active=>{
    for(const [i,{geometry}] of row.models.entries()) {
      const record=(active?next:prior)[i];
      geometry.setIndex(record.index);
      geometry.groups=record.groups;
    }
  };
}

export function crossings(world) {
  const {scene,scenery,camera,tuning,lights}=world;
  const jobs=[];
  const frustum=new Frustum(),matrix=new Matrix4();
  let finish;
  function material(){return finish??=crossingFinish(lights)}
  function place(name,box,range,make,options={}) {
    const bounds=new Box3(new Vector3().fromArray(box),new Vector3().fromArray(box,3));
    jobs.push({name,bounds,range,make,options,swaps:[],pending:new Map(Object.entries(options.replace??{}))});
  }
  function build(job) {
    const draft=new Works(scenery.slots);
    job.make(draft);
    const geometry=draft.geometry();
    const paint=job.options.field?lights.opaque:material();
    const stations=job.options.instances?.();
    const mesh=stations?new InstancedMesh(geometry,paint,stations.length):new Mesh(geometry,paint);
    if(stations) {
      job.stations=stations.map(transform=>({transform,extent:geometry.boundingSphere.clone().applyMatrix4(transform)}));
      job.uploaded=[];
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled=false;
    }
    mesh.name='Crossings · '+job.name;
    mesh.receiveShadow=true;
    mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    job.mesh=mesh;
  }
  place('Brook • split stone and vault',WEST,179,brook);
  place('Brook • outlets, iron ties and ferns',WEST,32,brookDetail);
  place('Homecoming • bowed oak',[70.77,30.41,32.97,74.76,36.03,41.31],79,timber,{
    replace:{GullyCrossing:(x,z,y,slot)=>slot!=='DarkWood',FrettedRail:(x,z,y,slot)=>slot!=='Slate'}
  });
  place('Homecoming • fire main',[68.77,33.2,32.65,84.48,42.43,35.5],98,utility,{
    replace:{RailheadTrim:(x,z)=>z<36},field:true
  });
  place('Bellmouth • trail ropes',[527.6,7,411.4,532.4,12.76,420.6],54,ropeBridge,{
    replace:{
      BellmouthCliffWalk:(x,z,y,slot)=>slot==='Oak'||slot==='Cloth',
      BellmouthSeams:(x,z,y,slot)=>oldRope.has(slot)&&x>527.6&&x<532.4&&z>411.4&&z<420.6
    }
  });
  place('Bellmouth • spill walk',[542.6,2.1,432.7,566,8.3,436.6],74,catwalk,{
    replace:{BellmouthCatwalk:true,NorthSills:true}
  });
  place('Penstock • service stair',[677.9,33,503.5,697.2,61.5,508.5],143,penstock,{replace:flightRows});
  place('Reach • cast ribs and bents',WATER,VISTA,bridgeBed,{
    replace:{Foundation:true,Crossing:(x,z,y,slot)=>slot!=='Pavers'}
  });
  place('Reach • cable saddles and ties',WATER,VISTA,suspension);
  place('Reach • parapets',WATER,VISTA,balustrade,{instances:copies,replace:{Balustrade:true}});
  place('Reach • standards',WATER,VISTA,lanterns,{instances:()=>copies(3,1)});
  place('Reach • iron leaves and gutters',WATER,31,fineGrille,{instances:copies,local:26});
  place('Reach • tensioning screws',WATER,28,cableShoes,{instances:hangers,local:22});

  function step() {
    // Lazy cuts happen once. The same meshes and shadow silhouettes are
    // retained on return visits, even when the player arrives by map.
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const job of jobs) {
      const d=job.bounds.distanceToPoint(camera.position);
      const shadow=tuning.shadows&&d<SHADOW_REACH;
      const visible=d<job.range&&(shadow||frustum.intersectsBox(job.bounds));
      if(visible&&!job.mesh)build(job);
      if(!job.mesh)continue;
      // Valley and reservoir fine rows can stream in after a direct warp.
      if(job.pending.size&&job.seen!==scenery.rows.length) {
        job.seen=scenery.rows.length;
        for(const [key,remove] of job.pending) {
          const row=scenery.rows.find(row=>row.key===key);
          if(!row)continue;
          const change=segment(world,row,remove);
          job.pending.delete(key);job.swaps.push(change);change(visible);
        }
      }
      if(job.active!==visible)for(const change of job.swaps)change(visible);
      job.active=visible;
      job.mesh.visible=visible;
      job.mesh.castShadow=shadow;
      if(visible&&job.stations) {
        let count=0,dirty=false;
        const focus=(job.options.local??Infinity)*(tuning.level===0?.76:1);
        for(const {extent,transform} of job.stations) {
          const distance=extent.distanceToPoint(camera.position);
          // Keep the nearby shadows of objects just behind the lens. Far
          // standards also survive a vertical crop for the water reflection.
          if(distance>focus)continue;
          if(!shadow||distance>15) {
            if(job.options.local&&!frustum.intersectsSphere(extent))continue;
            const planes=frustum.planes;
            if(planes[0].distanceToPoint(extent.center)<-extent.radius||
               planes[1].distanceToPoint(extent.center)<-extent.radius)continue;
          }
          if(job.uploaded[count]!==transform) {
            job.mesh.setMatrixAt(count,transform);
            job.uploaded[count]=transform;
            dirty=true;
          }
          count++;
        }
        job.mesh.count=count;
        job.mesh.visible=count>0;
        if(dirty) {
          job.mesh.instanceMatrix.clearUpdateRanges();
          job.mesh.instanceMatrix.addUpdateRange(0,count*16);
          job.mesh.instanceMatrix.needsUpdate=true;
        }
      }
    }
  }
  return {step};
}
