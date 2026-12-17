import {Color, Euler, Matrix4, Quaternion, Vector3} from 'three';
import {TOKENS} from './runtime/tokens.js';
export {mulberry32} from './runtime/prng.js';

export const palette = TOKENS.highwater;
export const color = key => new Color(palette[key]);
export const DEG = Math.PI/180, TAU = Math.PI*2;
export const clamp = (value,min=0,max=1)=>Math.min(max,Math.max(min,value));
export const mix = (a,b,v)=>a+(b-a)*v;
export function smooth(value,min=0,max=1) {
  const t=clamp((value-min)/(max-min));
  return t*t*(3-2*t);
}
export const ease = (v,target,rate,dt)=>mix(v,target,1-Math.exp(-rate*dt));
export const angleGap = (a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const squared = (x,z)=>x*x+z*z;
export const vec = ([x,z,y=0])=>new Vector3(x,y,z);
export const bearing = (start,goal)=>Math.atan2(goal.z-start.z,goal.x-start.x);
export const range = (pos,x,z)=>Math.hypot(pos.x-x,pos.z-z);
export const formatTime = t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0');
export const two = n=>String(n).padStart(2,'0');
export const frame = ()=>new Promise(resolve=>requestAnimationFrame(resolve));

const orientation=new Euler(0,0,0,'YZX'), rotation=new Quaternion();
const position=new Vector3(), scale=new Vector3();

// The author's metre grid is X east, Y south, Z up. Three uses X east, Y up, Z south.
export function fromField(data,start=0,target=new Matrix4()) {
  position.set(data[start],data[start+2],data[start+1]);
  scale.set(data[start+4],data[start+6],data[start+5]);
  rotation.setFromEuler(orientation.set(DEG*data[start+8],-DEG*data[start+3],DEG*data[start+7]));
  return target.compose(position,rotation,scale);
}

export async function getFile(url,signal) {
  const response=await fetch(url,{signal});
  if (!response.ok) throw new Error(url+' ('+response.status+')');
  return response;
}
export const readData = async url=>(await getFile(url)).json();
export const zone = (x,z)=>x<270 ? 'west' : z>266&&x>415 ? 'south' : 'east';

export function arrival(data,point) {
  const [,x,z,azimuth,elevation]=data.landmarks[point-1];
  const sample=data.points[clamp(Math.round(x)+50,0,data.points.length-1)];
  // Stand clear of the bevel on the foot of Kestrel's boarding ramp.
  const east=point===52?x+.1:x;
  return [east,z,azimuth??(x<242?sample[3]:0),elevation??(x>=259&&x<=465?7.65:x>465?12.62:sample[2])];
}
