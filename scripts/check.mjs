import {readFileSync,statSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {strict as assert} from 'node:assert';
import {fileURLToPath} from 'node:url';
import {decodeModel} from '../src/model-codec.js';

const folder=fileURLToPath(new URL('../public/',import.meta.url));
const read=relative=>readFileSync(folder+relative);
const json=relative=>JSON.parse(read(relative));
const table=JSON.parse(readFileSync(new URL('checksums.json',import.meta.url)));
const localAssets=readdirSync(folder,{recursive:true,withFileTypes:true});
const integrity=new Set(Object.keys(table));
let bytes=0;

for(const file of localAssets) {
  if(file.name==='.DS_Store')continue;
  assert.ok(file.isFile()||file.isDirectory(),'No symlinks in public assets');
  if(file.isDirectory())continue;
  const path=(file.parentPath+'/'+file.name).replaceAll('\\','/').replace(folder.replaceAll('\\','/'),'').replace(/^\//,'');
  assert.ok(integrity.delete(path),'Unlisted file '+path);
  const data=read(path);
  bytes+=data.length;
  assert.equal(createHash('sha256').update(data).digest('hex'),table[path],'Unexpected contents in '+path);
}
assert.equal(integrity.size,0,'Missing assets '+Array.from(integrity).join(', '));
const atlas=json('world/atlas.json'),resources=json('world/manifest.json');
assert.equal(atlas.landmarks.length,69);
assert.equal(new Set(atlas.journal.map(item=>item.id)).size,20);
assert.equal(atlas.landmarks.length,atlas.sights.length);
assert.equal(atlas.pads.length,48);
for(const item of atlas.journal)assert.ok(atlas.landmarks[item.index]);
for(const [key,meta] of Object.entries(resources.banks)) {
  const bank=read('world/'+key+'.bank');
  assert.equal(bank.length,meta.bytes);
  const mesh=gunzipSync(bank);
  assert.equal(mesh.toString('ascii',0,4),'HW02');
  assert.equal(mesh.length,meta.raw);
  assert.equal(JSON.parse(mesh.toString('utf8',8,mesh.readUInt32LE(4)+8)).mesh.length,meta.items);
}
for(const person of ['Traveller',...new Set(atlas.people.map(entry=>entry.wardrobe))]) {
  const gltf=Buffer.from(await decodeModel(read('cast/'+person+'.body')));
  assert.equal(gltf.toString('ascii',0,4),'glTF');
  assert.equal(gltf.readUInt32LE(8),gltf.length);
  const config=JSON.parse(gltf.toString('utf8',20,20+gltf.readUInt32LE(12)));
  assert.ok(config.skins.length&&config.animations.length>=2);
  for(const buffer of [...config.buffers,...config.images])assert.equal(buffer.uri,undefined);
}
for(const [sound,samples] of Object.entries(json('sounds/meter.json'))) {
  assert.ok(samples>0&&statSync(folder+'sounds/'+sound+'.m4a').size>0);
}
const tour=json('cinema/chapters.json'),stream=json('cinema/stream.json');
assert.equal(new Set(tour.chapters.map(v=>v.point)).size,69);
assert.equal(stream.count*stream.segment,tour.duration);
assert.equal(stream.sizes.length,stream.count);
stream.sizes.forEach((size,i)=>assert.equal(read('cinema/roll'+String(i).padStart(3,'0')+'.m4s').length,size));
console.log(Object.keys(table).length+' assets verified · '+(bytes/1048576).toFixed(1)+' MiB · '+atlas.landmarks.length+' places · '+atlas.journal.length+' observations');
