// The two rooms share a sightline through the map passage. A general camera
// frustum would submit every book, ceiling coffer and brass fitting even when
// the only opening in the wall subtends a few degrees at the stair entrance.
import {Box3,Frustum,Matrix4,Vector3} from 'three';

function aperture(axis,at,from,to,lintel) {
  const range=(lo,y,offset)=>axis==='z'?new Vector3(lo,y,at+offset):new Vector3(at+offset,y,lo);
  const box=new Box3(range(from,12.59,-.105),range(to,lintel,.105));
  return {axis,at,from,to,lintel,box};
}
const front=aperture('z',27.72,518.19,523.09,17.29);
const entry=aperture('z',48.05,518.865,522.415,16.417);
const leaves=aperture('z',52.26,519.089,522.191,16.613);
const salon=aperture('x',527.802,58.397,62.986,16.653);

export function seeLibrary({x,y,z}) {
  if(y<11.4||y>20.68)return false;
  const dx=Math.abs(x-520.64);
  if(z<52.04)return z>20&&dx<Math.min(7.8,1.99+.735*(52.7-z))&&leaves;
  if(x>528.08)return x<549&&Math.abs(z-60.95)<2.84+.715*(x-527)&&salon;
  return z<68.3&&dx<8.523;
}
export function seeHall({x,y,z}) {
  if(y<11.4||y>20.78||z<2||z>67.58)return false;
  const dx=Math.abs(x-520.64);
  if(z<27.4)return dx<2.9+.73*(27.6-z)&&front;
  if(z>48.29)return dx<Math.min(7.7,2.1+.738*(z-48.08))&&entry;
  return dx<7.785;
}
export function seePassage({x,y,z}) {
  if(y<11.4||y>20.78||z<20||z>67.58||Math.abs(x-520.64)>7.785)return false;
  if(z>52.58)return leaves;
  if(z<47.78)return entry;
  return true;
}
export function seeTable({x,y,z}) {
  return x>59.3&&x<81&&y>30&&y<34.98&&z>45&&z<69;
}
export function seeLoft({x,y,z}) {
  return x>61&&x<81&&y>34.17&&y<40.72&&z>48&&z<72;
}

// Clip against the four planes through the eye and the jambs. Two extra
// planes bound the floor and the direction of travel through the opening.
function through(cone,eye,door) {
  const {axis,from,to,at,lintel}=door;
  const lateral=axis==='z'?'x':'z';
  const planes=cone.planes,distance=at-eye[axis];
  function plane(i,key,sign,edge) {
    const p=planes[i],n=p.normal.set(0,0,0);
    n[key]=sign;n[axis]=sign*(eye[key]-edge)/distance;
    p.constant=-n.dot(eye);
  }
  plane(0,lateral,1,from);plane(1,lateral,-1,to);
  plane(2,'y',1,12.59);plane(3,'y',-1,lintel);
  const sign=Math.sign(distance);
  planes[4].normal.set(0,0,0)[axis]=sign;planes[4].constant=.63-at*sign;
  planes[5].setComponents(0,1,0,-12.53);
}

// Test cheap room gates before touching the projection or constructing the
// room. All rendering work is skipped in unrelated districts and on replays
// which have never visited these interiors.
export function sight(camera) {
  const frustum=new Frustum(),cone=new Frustum(),projection=new Matrix4();
  let apertureActive=false,ready=false;
  return {
    reset(){ready=false},
    enter(gate) {
      if(!gate)return false;
      if(!ready) {
        projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projection);
        ready=true;
      }
      apertureActive=gate!==true;
      if(apertureActive) {
        if(!frustum.intersectsBox(gate.box))return false;
        through(cone,camera.position,gate);
      }
      return true;
    },
    sees(box) {
      return frustum.intersectsBox(box)&&(!apertureActive||cone.intersectsBox(box));
    }
  };
}

// Immutable world bounds are built once. Updating a view then touches only
// arrays and preallocated matrices. Re-entry restores the original transforms.
function detail(mesh,{near,far},close) {
  mesh.geometry.setDrawRange(close?0:near,close?near:far);
}
export function batches(group) {
  group.updateWorldMatrix(true,true);
  const matrix=new Matrix4(),chunks=[],single=[];
  group.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geometry=mesh.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const box=geometry.boundingBox,ranges=geometry.userData.ranges;
    if(!mesh.isInstancedMesh) {
      // Hinges and suspended lamps get conservative motion bounds.
      const bounds=box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(mesh.userData.sweep??0);
      single.push({mesh,bounds,ranges});
      return;
    }
    const instances=[],original=mesh.instanceMatrix.array.slice();
    for(let i=0;i<mesh.count;i++){
      matrix.fromArray(original,i*16).premultiply(mesh.matrixWorld);
      const bounds=box.clone().applyMatrix4(matrix);
      instances.push(bounds);
    }
    chunks.push({mesh,original,instances,ranges,order:new Int16Array(mesh.count).fill(-1)});
  });
  return (view,eye)=>{
    let seen=false;
    for(const {mesh,bounds,ranges} of single) {
      mesh.visible=view.sees(bounds);
      if(mesh.visible&&ranges)detail(mesh,ranges,bounds.distanceToPoint(eye)<ranges.distance);
      seen||=mesh.visible;
    }
    for(const {mesh,original,instances,ranges,order} of chunks) {
      let count=0,changed=false,near=false;
      for(let i=0;i<instances.length;i++) {
        const bounds=instances[i];
        if(!view.sees(bounds))continue;
        if(ranges&&!near)near=bounds.distanceToPoint(eye)<ranges.distance;
        if(order[count]!==i) {
          order[count]=i;changed=true;
          mesh.instanceMatrix.array.set(original.subarray(i*16,i*16+16),count*16);
        }
        count++;
      }
      mesh.visible=count>0;mesh.count=count;
      if(count&&ranges)detail(mesh,ranges,near);
      seen||=mesh.visible;
      if(changed) {
        mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,16*count);
        mesh.instanceMatrix.needsUpdate=true;
      }
    }
    return seen;
  };
}
