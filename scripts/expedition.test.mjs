import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {friends,friendship} from '../src/town-story.js';
import {trials} from '../src/combat-profile.js';
import {ARMS} from '../src/arms.js';
import {routes} from '../src/stories.js';
import {arrival,angleGap,mulberry32,TAU} from '../src/field.js';
import {inflate,unpackBank} from '../src/bank-format.js';
const atlas=JSON.parse(readFileSync(new URL('../public/world/atlas.json',import.meta.url)));

test('travel and stories have finite poses and unambiguous addresses',()=>{
  const paths=new Set();
  for(const [index] of atlas.landmarks.entries())assert.ok(arrival(atlas,index+1).every(Number.isFinite));
  for(const route of routes()) {
    assert.ok(atlas.landmarks[route.id-1]);
    assert.ok(route.at.every(Number.isFinite));
    assert.ok(!paths.has(route.link));
    paths.add(route.link);
  }
});
test('a reunion needs all three people and all four different seals',()=>{
  const save={metFriends:friends.map(item=>item.name)};
  const wins=trials.map(entry=>entry.id);
  assert.equal(friendship(save,[...wins.slice(1),wins[1]]).ready,false);
  assert.equal(friendship({},wins).ready,false);
  assert.equal(friendship(save,wins).ready,true);
  assert.equal(friendship(save,wins).complete,false);
  assert.equal(friendship({...save,reunion:true},wins).complete,true);
});
test('one sector per slot with an impact inside its animation',()=>{
  assert.deepEqual(ARMS.map(arm=>arm.slot),[1,2,3,4,5,6]);
  for(const arm of ARMS)assert.ok(arm.hit>0&&arm.hit<1&&arm.cycle>0);
});
test('wrapping the camera takes the short turn and simulation seeds are stable',()=>{
  assert.ok(Math.abs(angleGap(TAU-.19,.17)-.36)<1e-6);
  const left=mulberry32(870),right=mulberry32(870);
  for(let i=0;i<256;i++)assert.equal(left(),right());
});
test('decode a real terrain bank with the shipping browser reader',async()=>{
  const raw=readFileSync(new URL('../public/world/skyline.bank',import.meta.url));
  const {mesh}=unpackBank(await inflate(new Uint8Array(raw)));
  for(const row of mesh) {
    assert.equal(row.placements.length,row.n*9);
    for(const level of row.levels) {
      assert.equal(level.indices.length%3,0);
      assert.ok(level.indices.every(index=>index<level.position.length/3));
    }
  }
});
