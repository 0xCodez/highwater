// A small local print atlas for the rooms behind Meridian's windows. Glass
// projects each depth layer independently. No photographed room is required.
import {CanvasTexture,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette,mulberry32,TAU} from './field.js';

const TILE=256;
const PAPER=4*TILE;
const BOOKS=['oil','hide','brass','coal','cedar','flag','slate','smoked','tag'];
const FABRIC=['pavement','cork','patina','granite','enamel','soot','seam','iron'];
const ROOM_SEED=33058;

function print(width,height) {
  const surface=document.createElement('canvas');
  surface.width=width;surface.height=height;
  const brush=surface.getContext('2d');
  const texture=new CanvasTexture(surface);
  texture.colorSpace=SRGBColorSpace;
  texture.anisotropy=2;
  return {texture,brush};
}

function painter(brush,gen) {
  const pick=values=>values[Math.floor(gen()*values.length)];
  function rect(ink,x,y,width,height,alpha=1) {
    brush.fillStyle=palette[ink]??ink;brush.globalAlpha=alpha;
    brush.fillRect(x,y,width,height);brush.globalAlpha=1;
  }
  function oval(ink,x,y,a,b,turn=0) {
    brush.fillStyle=palette[ink];brush.beginPath();brush.ellipse(x,y,a,b,turn,0,TAU);brush.fill();
  }
  function light(x,y,reach,strength=1) {
    const glow=brush.createRadialGradient(x,y,0,x,y,reach);
    glow.addColorStop(0,palette.noon);glow.addColorStop(.39,palette.worklight+'8a');glow.addColorStop(1,palette.pollen+'00');
    rect(glow,x-reach,y-reach,2*reach,2*reach,strength);
  }
  function library(x,y,width,rows) {
    const shelf=29;
    rect('shadowRoot',x-4,y-5,width+8,rows*shelf+9);
    rect('pupil',x,y,width,rows*shelf);
    for(let i=0;i<rows;i++) {
      const base=y+(i+1)*shelf;
      for(let side=x+1;side<x+width-7;) {
        const w=2.5+gen()*4.7,h=14+gen()*12;
        rect(pick(BOOKS),side,base-h,w,h);
        rect('tag',side,base-h+3,w,.8,.64);
        rect('coal',side,base-h,.8,h,.68);
        if(gen()>.78)rect('twine',side,base-4,w,1,.78);
        side+=w+.54;
      }
      rect('seam',x-3,base-1,width+6,3);
      rect('inlay',x-3,base-1,width+6,.62);
    }
    rect('cedar',x+width*.5,y-5,3,rows*shelf+8);
  }
  function bough(x,y,size) {
    const h=size*.26;
    rect('seam',x-size*.18,y-h,size*.36,h);
    rect('bronze',x-size*.2,y-h-2,size*.4,4);
    for(let i=0;i<21;i++) {
      const a=(gen()-.5)*2.41;
      const reach=size*(.21+gen()*.52);
      const u=x+Math.sin(a)*reach,v=y-h-Math.cos(a)*reach;
      brush.strokeStyle=palette.shade;brush.lineWidth=size*.019;
      brush.beginPath();brush.moveTo(x,y-h);brush.quadraticCurveTo(x,(v+y-h)*.5,u,v);brush.stroke();
      oval(pick(['moss','pine','leaf','shade','iris']),u,v,size*(.026+gen()*.055),size*.225,a);
    }
  }
  function landscape(x,y,width,height) {
    rect('soot',x+3,y+4,width,height,.43);rect('brass',x,y,width,height);
    rect('chalk',x+2,y+2,width-4,height-4);rect('summer',x+6,y+6,width-12,height-12);
    oval('noon',x+width*.68,y+height*.36,height*.12,height*.12);
    for(let i=0;i<width-12;i++) {
      const rise=height*(.34+.077*Math.sin(i*.068)+.067*Math.sin(i*.18)+.06*gen());
      rect('smoked',x+6+i,y+height-rise-6,1.5,rise);
      rect('pine',x+6+i,y+height*.76+Math.cos(i*.131)*1.7,1.5,height*.15);
    }
  }
  function pendant(x,y) {
    rect('coal',x-1,0,2,y);light(x,y+8,73,.87);
    oval('glint',x,y+4,8,8);
    oval('oil',x,y-1,21,9);
    rect('bronze',x-21,y-2,42,4);rect('noon',x-18,y+2,36,2);
  }
  function sconce(x,y) {
    light(x,y,56,.74);rect('brass',x-2,y-1,4,43);
    rect('tarnish',x-12,y+42,24,3);rect('noon',x-14,y-10,28,20);
    rect('inlay',x-14,y-11,28,2);rect('noon',x-16,y+8,32,3);
  }
  function room(i) {
    const wall=brush.createLinearGradient(0,0,0,TILE);
    wall.addColorStop(0,palette.shadowRoot);wall.addColorStop(.28,palette[FABRIC[i]]);wall.addColorStop(1,palette.hair);
    rect(wall,0,0,TILE,TILE);
    for(let h=4;h<256;h+=31)rect('tag',h,25,1,223,.07);
    for(let j=0;j<2;j++) {
      const v=j===0?15:176;
      rect('shadowRoot',0,v-7,TILE,12);rect('inlay',0,v+2,TILE,2,.8);
    }
    rect('hair',0,247,TILE,9);
    if(i%3===0) {
      library(0,44,62,6);library(199,44,57,6);
      landscape(81,61,99,68);
      rect('flue',69,174,128,75);rect('brass',64,169,136,4);
      bough(85,169,43);sconce(162,125);
    } else if(i%3===1) {
      library(95,54,149,6);bough(54,231,95);pendant(65,76);
    } else {
      landscape(44,54,151,91);rect('hide',18,200,220,37);rect('inlay',18,200,220,2);
      rect('hair',24,235,208,10);sconce(59,155);bough(192,199,68);
    }
    const shadow=brush.createRadialGradient(124,107,13,124,107,191);
    shadow.addColorStop(0,palette.coal+'00');shadow.addColorStop(1,palette.pupil+'b4');
    rect(shadow,0,0,TILE,TILE);
  }
  function furnishing(i) {
    const right=i%2===1;
    if(right){brush.translate(TILE,0);brush.scale(-1,1)}
    if(i<=1) {
      rect('hair',25,195,203,7);rect('brass',26,194,201,2);
      for(const x of [34,216])rect('coal',x,201,5,55);
      rect('hide',128,176,48,65);rect('coal',132,237,40,4);
      for(const x of [130,171])rect('coal',x,242,4,14);
      sconce(69,150);bough(188,194,36);
    } else {
      rect('iron',95,209,139,40);rect('coal',99,243,132,8);
      rect('enamel',107,183,116,30);
      rect('cloud',123,194,23,17,.69);rect('inlay',205,192,22,18);
      bough(52,250,99);
      if(i===2)pendant(146,45);
    }
  }
  return {rect,oval,room,furnishing,light};
}

export function roomAtlas() {
  const {brush,texture}=print(PAPER,PAPER);
  const {room,furnishing,rect}=painter(brush,mulberry32(ROOM_SEED));
  for(let i=0;i<16;i++) {
    brush.save();brush.translate(i%4*TILE,Math.floor(i/4)*TILE);
    brush.beginPath();brush.rect(0,0,TILE,TILE);brush.clip();
    if(i<8)room(i);
    else if(i<12)furnishing(i-8);
    else if(i===12||i===13) {
      rect(i===12?'tag':'patina',0,0,TILE,TILE);
      for(let j=0;j<TILE;j++) {
        const wave=Math.sin(j*.21+Math.cos(j*.17));
        if(wave<0)rect('hair',j,0,1,TILE,.44*-wave);
        else rect('cloud',j,0,1,TILE,.22*wave);
      }
      rect('hide',0,238,TILE,4,.39);
    } else {
      rect(i===14?'flue':'granite',0,0,TILE,TILE);
      for(let j=4;j<TILE;j+=35) {
        rect('hair',j,0,2,TILE,.78);rect('inlay',j+2,0,1,TILE,.32);
        if(i===15){rect('soot',0,j,TILE,2);rect('chalk',0,j+2,TILE,1)}
      }
    }
    brush.restore();
  }
  texture.name='Meridian · room walls, furniture, linen and ceiling';
  return texture;
}


// Lettering lives in its own shallow texture so it remains legible from the
// sidewalk. Each establishment has a bespoke trade, sign and resident colours.
export const shops=[
  ['The Bell House','BOARD & ROOMS','hide'],
  ['Juniper','FLOWERS & SEED','pine'],
  ['North Quay','TRAIL SUPPLIES','smoked'],
  ['The Orchard','FRUIT & PROVISIONS','seam'],
  ['Sundial','WATCHMAKER','soot'],
  ['Tide Books','READING ROOM','lake'],
  ['Ember','COFFEE ROASTERS','flag'],
  ['Crest & Loom','TAILOR','enamel'],
  ['Meridian','GRAND HOTEL','pupil'],
  ['Alder Hall','CONSERVATORY','patina'],
  ['Crown Street','EXCHANGE','smoked'],
  ['Grand Circle','DINING ROOMS','signal'],
  ['Highwater','POST OFFICE','oil'],
  ['Lake & Rail','RESERVATIONS','inlet'],
  ['Dawn Tower','OBSERVATORY','lake'],
  ['The Archive','MAPS & RECORDS','shadowRoot'],
  ['Meridian','LAKE LIMITED   /   02','smoked'],
  ['Lower Works','LAKE LIMITED   /   01','hide'],
  ['Lake Limited','WESTBOUND   /   MILL','pine'],
  ['Lake Limited','EASTBOUND   /   CITY','signal'],
  // Additional street addresses share a trade, but not their street name.
  ['Redpine','COUNTING HOUSE','seam','CivicCrown-3'],
  ['Palm Court','WINTER GARDEN','pine','CivicCrown-5'],
  ['Hill Station','TICKET OFFICE','soot','CivicCrown-6'],
  ['West & Co.','CLOCK REPAIRS','hide','Slender-2'],
  ['The Stacks','PUBLIC LIBRARY','inlet','Slender-3'],
  ['Marigold','CITY FLORIST','seam','Slender-4'],
  ['True North','FIELD OPTICS','enamel','Slender-6'],
  ['The Glasshouse','BOTANICAL HALL','pine','Slender-7'],
  ['The Terrace','TEA & LUNCH','hide','Slender-8'],
  ['Little Acre','PRODUCE HALL','pine','BandTower-0'],
  ['Canal House','TEA ROOM','flag','BandTower-1'],
  ['Mercantile','EXCHANGE HALL','soot','BandTower-2'],
  ['East Folio','MAP LIBRARY','patina','BandTower-3'],
  ['The Heron','GUEST HOUSE','lake','BandTower-4'],
  ['Sparrow','POSTAL SERVICE','flag','BandTower-5'],
  ['Bay Leaf','PLANT NURSERY','enamel','BandTower-6'],
  ['Market Hill','FRESH FRUIT','signal','BandTower-7'],
  ['The Hour','CLOCKMAKER','smoked','BandTower-8'],
  ['Air Mail','PARCEL OFFICE','inlet','BandTower-9'],
  ['Bluebell','GARDEN SHOP','lake','BandTower-10'],
  ['Grove Dining','TEA & PASTRIES','pine','BandTower-11'],
  ['Greengage','FRUIT MARKET','enamel','Townhouse-0'],
  ['The Anchor','BOARD & ROOMS','lake','Townhouse-1'],
  ['Fern House','ORANGERY','pine','Townhouse-2'],
  ['Copper Dial','CLOCKS & REPAIR','oil','Townhouse-5'],
  ['Sweet Pea','FLOWER SHOP','flag','Townhouse-6'],
  ['Good Earth','MARKET HALL','pine','Townhouse-7'],
  ['The Parlour','TEA & CAKES','patina','Townhouse-8'],
  ['Pine Lodge','ROOMS & BREAKFAST','pine','Townhouse-9'],
];
const columns=4,rows=Math.ceil(shops.length/columns);
// Exterior and interior names point to the same card. The padded coordinates
// keep mipmapped lettering clear of the neighbouring sign.
export const signGrid=`
vec2 letterpress(float id,vec2 uv) {
  vec2 count=vec2(${columns}.,${rows}.);
  vec2 tile=vec2(mod(id,count.x),count.y-1.-floor(id/count.x));
  return (tile+mix(vec2(.003,.01),vec2(.997,.99),uv))/count;
}
`;
export function signAtlas() {
  const width=448,height=94;
  const cell=358;
  const {brush,texture}=print(columns*cell,rows*76);
  brush.scale(cell/width,76/height);
  const {rect}=painter(brush,mulberry32(ROOM_SEED));
  shops.forEach(([name,trade,ink],i)=>{
    brush.save();brush.translate(i%columns*width,Math.floor(i/columns)*height);
    rect(ink,0,0,width,height);
    for(let side=0;side<2;side++) {
      brush.save();
      if(side){brush.translate(width,height);brush.rotate(Math.PI)}
      rect('inlay',8,6,width-16,1.5);rect('inlay',9,7,1.5,height-14);
      rect('inlay',14,10,width-28,.75,.74);rect('inlay',14,10,.75,height-20,.74);
      for(let j=0;j<3;j++)rect('inlay',21+j*5,33+4*j,2.2,28-8*j);
      brush.restore();
    }
    brush.textAlign='center';brush.textBaseline='middle';
    brush.font='600 '+(i>=20&&i%3===0?'33px '+TOKENS.font.display:'37px '+TOKENS.font.serif);
    brush.fillStyle=palette.quartz;
    brush.fillText(name.toUpperCase(),width*.5,37,width-86);
    brush.font='600 12px '+TOKENS.font.display;brush.fillStyle=palette.noon;
    brush.fillText(trade.split('').join(' '),width*.5,69,width-96);
    brush.restore();
  });
  texture.name='Meridian · hand-set shop lettering';
  return texture;
}


// Clusters of leaves bend out from the planter rather than shrinking a tree
// (with its trunk and an empty space under the canopy) to window-box scale.
export function bloomAtlas() {
  const {brush,texture}=print(2*TILE,2*TILE);
  const gen=mulberry32(81205);
  const {oval}=painter(brush,gen);
  const petals=['glint','poppy','lilac','pollen'];
  const leaves=['willow','clover','leaf','moss','pine'];
  for(let i=0;i<4;i++) {
    brush.save();brush.translate(i%2*TILE,Math.floor(i/2)*TILE);
    brush.beginPath();brush.rect(2,2,TILE-4,TILE-4);brush.clip();
    for(let j=0;j<64;j++) {
      const direction=(gen()-.5)*1.43;
      const end=29+gen()*192;
      const h=(105+108*gen())*(1.-.45*Math.abs(end-128)/128);
      const stem=136+gen()*38-19;
      brush.strokeStyle=palette.shade;brush.lineWidth=2.4;
      brush.beginPath();brush.moveTo(stem,TILE);brush.quadraticCurveTo(stem,TILE-h*.7,end,TILE-h);brush.stroke();
      for(let k=0;k<6;k++) {
        const t=(k+gen())/6;
        const x=stem+(end-stem)*t*t;
        const y=TILE-h*t*(1.4-.4*t);
        const angle=(k%2?1:-1)*(.75+gen()*.77)+direction;
        const leaf=leaves[Math.floor(gen()*leaves.length)];
        oval(leaf,x+Math.sin(angle)*10,y-Math.cos(angle)*10,6+gen()*7,10+gen()*14,angle);
      }
      if(j<27||gen()>.63)continue;
      const y=TILE-h;
      for(let k=0;k<6;k++) {
        const turn=k*TAU/6;
        oval(petals[i],end+Math.sin(turn)*7,y-Math.cos(turn)*7,5+gen()*1.9,6.5,turn);
      }
      oval(i===3?'oil':'worklight',end,y,5.2,5.2);
    }
    brush.restore();
  }
  texture.name='Meridian · window-box spring flowers';
  return texture;
}
