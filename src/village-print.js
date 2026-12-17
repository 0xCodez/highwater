// One locally typeset enamel sheet. Shop signs, house numbers, product labels
// and framed engravings are drawn from paths in code, never fetched pictures.
import {CanvasTexture,DoubleSide,MeshBasicMaterial,SRGBColorSpace} from 'three';
import {TOKENS} from './runtime/tokens.js';
import {palette,TAU,mulberry32} from './field.js';

const CELL=320, HEIGHT=128, COLS=5;
const SIGN=['smoked','pine','signal','lake','hide','oil','enamel'];
const LETTER=['tag','inlay','quartz'];
const PUBLIC={
  Lamp:['Lamplighter','LANTERNS   •   OILS'],Trade:['Westbank','APOTHECARY   &   STORES'],
  Clock:['Shiftbell','MUSIC   •   ASSEMBLIES'],Still:['Copper Still','JUNIPER   &   PINE'],
  Ridge:['Red Ridge','THE  BINDERY'],Summer:['Summer House','LAKE   •   SURVEY']
};
const TRADE={
  bread:'DAILY  BREAD',books:'BOOKS  &  PAPER',clock:'CLOCKS  •  REPAIRS',loom:'WOOL  &  LINEN',
  paint:'PIGMENTS  •  INKS',flowers:'CUT  FLOWERS',boots:'LEATHER  •  BOOTS',pots:'EARTHENWARE',bottles:'BOTTLED  HERE'
};
function lettering(brush,main,detail,index) {
  const ink=palette[SIGN[index%SIGN.length]],gilt=palette[LETTER[(index+2)%3]];
  brush.fillStyle=ink;brush.fillRect(0,0,CELL,HEIGHT);
  brush.strokeStyle=palette.inlay;brush.lineWidth=3;brush.strokeRect(7,7,CELL-14,HEIGHT-14);
  brush.lineWidth=1;brush.strokeRect(12,12,CELL-24,HEIGHT-24);
  brush.textAlign='center';brush.textBaseline='middle';brush.fillStyle=gilt;
  const size=main.length>10?34:main.length>3?42:78;
  brush.font='bold '+size+'px '+TOKENS.font.serif;
  brush.fillText(main,CELL*.5,detail?54:68,CELL-51);
  if(detail) {
    brush.fillStyle=palette.flax;brush.font='bold 14px '+TOKENS.font.display;
    brush.fillText(detail,CELL*.5,91,CELL-91);
    for(const x of [26,294]) {
      brush.beginPath();brush.moveTo(x,86);brush.lineTo(x+6,91);brush.lineTo(x,96);brush.lineTo(x-6,91);brush.fill();
    }
  }
  for(const x of [17,CELL-17])for(const y of [17,HEIGHT-17]) {
    brush.fillStyle=palette.brass;brush.beginPath();brush.arc(x,y,2.73,0,TAU);brush.fill();
  }
}
function engraving(brush,index) {
  const rng=mulberry32(4709+index*93);
  const evening=index%2;
  const grad=brush.createLinearGradient(0,0,0,HEIGHT);
  grad.addColorStop(0,evening?palette.lilac:palette.summer);
  grad.addColorStop(.52,evening?palette.flax:palette.cloud);
  grad.addColorStop(1,palette.conduit);
  brush.fillStyle=grad;brush.fillRect(0,0,CELL,HEIGHT);
  brush.fillStyle=palette.noon;brush.beginPath();brush.arc(52+index*38,39,16,0,TAU);brush.fill();
  for(let j=0;j<3;j++) {
    brush.fillStyle=[palette.slate,palette.enamel,palette.larch][j];
    brush.beginPath();brush.moveTo(0,HEIGHT);
    for(let i=0;i<=32;i++){
      const y=47+j*17+16*Math.sin(i*.184+j*3+index)+rng()*11;
      brush.lineTo(i*10,y);
    }
    brush.lineTo(CELL,HEIGHT);brush.fill();
  }
  brush.fillStyle=palette.smoked;
  brush.fillRect(0,79,CELL,6);
  for(let i=0;i<=8;i++)brush.fillRect(i*40+9,82,6,37);
  brush.strokeStyle=palette.smoked;brush.lineWidth=4;
  for(let i=0;i<=8;i++){
    brush.beginPath();brush.arc(i*40-8,103,18,Math.PI,TAU);brush.stroke();
  }
  brush.fillStyle=palette.iron;brush.fillRect(80+index*11,73,62,6);
  brush.fillRect(81+index*11,69,7,6);
  brush.fillStyle=palette.facade;
  for(let i=0;i<16;i++) {
    brush.beginPath();brush.ellipse(85+index*11+i*4,68-i*1.15,6+rng()*3,3+rng()*3,0,0,TAU);brush.fill();
  }
  brush.fillStyle=palette.lake;brush.fillRect(0,110,CELL,18);
  brush.fillStyle=palette.distant;
  for(let i=0;i<43;i++)brush.fillRect(rng()*CELL,111+rng()*17,6+rng()*24,1);
  brush.strokeStyle=palette.tag;brush.lineWidth=9;brush.strokeRect(0,0,CELL,HEIGHT);
}
export function printShop(sites) {
  const rows=Math.ceil((sites.length+5)/COLS);
  const cells=new Map();
  let texture=null,material=null;
  const canvas=typeof document!=='undefined'?document.createElement('canvas'):null;
  if(canvas) {
    canvas.width=CELL*COLS;canvas.height=HEIGHT*rows;
    const ctx=canvas.getContext('2d');
    for(let index=0;index<sites.length+5;index++) {
      ctx.save();ctx.translate(index%COLS*CELL,Math.floor(index/COLS)*HEIGHT);
      if(index>=sites.length)engraving(ctx,index-sites.length);
      else {
        const site=sites[index];
        const detail=site.trade?TRADE[site.trade]:site.kind==='mill'?'LOWER   WORKS   /   0'+(site.style+1):
          site.kind==='hall'?'WORKERS   COUNCIL':site.kind==='hoist'?'PIT   03':'';
        const main=site.kind==='house'&&!site.trade?site.name.split(' ')[0]:site.name;
        lettering(ctx,...(PUBLIC[site.id]??[main,detail]),index);
      }
      ctx.restore();
    }
    texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
    texture.name='Village · enamel and engravings';texture.anisotropy=4;
    material=new MeshBasicMaterial({map:texture,side:DoubleSide,toneMapped:false});
    material.name='Village · lettering';
  }
  sites.forEach((site,index)=>cells.set(site.id,index));
  function stamp(draft,site,x,y,z,width,height,yaw=Math.PI,art=-1) {
    const id=art<0?cells.get(site.id):sites.length+art%5;
    const first=draft.uv.length;
    draft.panel('Oak','tag',x,y,z,width,height,yaw);
    for(let i=first;i<draft.uv.length;i+=2) {
      draft.uv[i]=(id%COLS+.009+draft.uv[i]*.982)/COLS;
      draft.uv[i+1]=1-(Math.floor(id/COLS)+.017+(1-draft.uv[i+1])*.966)/rows;
    }
  }
  return {texture,material,stamp};
}
