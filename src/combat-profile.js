// Arena points use the same [east, south, heading, floor] coordinates as the
// atlas. Play spaces are intentionally clear of the chime pads and bell cable.
export const trials = [
  {
    id:16, name:'First flight', at:[580.68,62.45,90,12.792], key:'use',
    detail:'Learn to sidestep a diving Kestrel in the practice hall.',
    reward:20,seal:'Feather', radius:5, depth:2.56, tempo:.78,
    rounds:[['kestrel'],['kestrel','kestrel']]
  },
  {
    id:27, name:'Brass tide', at:[-56,39.2,90,26.346], key:'use',
    detail:'Break a Warden’s guard with the axe. Dodge when it flashes.',
    reward:28,seal:'Crown', radius:8, depth:4.75, tempo:.89,
    rounds:[['warden'],['kestrel','kestrel'],['kestrel','warden']]
  },
  {
    id:10, name:'Wild bloom', at:[602.12,299.26,90,5.928], key:'use',
    detail:'Weave between the launch discs. Stall distant wings with a dart.',
    reward:36,seal:'Iris', radius:15, depth:6.08, tempo:1,
    rounds:[['kestrel','kestrel'],['needle','kestrel'],['needle','warden','kestrel']]
  },
  {
    id:50, name:'The last relay', at:[600,-137,-90,12.651], key:'extra',
    detail:'Survive three formations and jump the Crownwing’s ground pulse.',
    reward:45,seal:'Sun', radius:14, depth:6.58, tempo:1.045,
    rounds:[['needle','needle'],['kestrel','warden','kestrel'],['crown']]
  }
];

// Velocity in metres per second and charge windows in seconds. Heavy armour
// protects the core until broken or until the automaton has finished a lunge.
export const species = {
  kestrel:{name:'Kestrel', life:61, guard:0, size:1, height:1.24, speed:3.25, range:2.45, reach:1.02,
    charge:.85, recovery:1.41, force:14, colour:'ocean', stripe:'silver'},
  needle:{name:'Needle', life:66, guard:0, size:.87, height:1.56, speed:2.95, range:6.9, reach:.76,
    charge:1.09, recovery:1.44, force:16, colour:'flag', stripe:'inlay', shoots:true},
  warden:{name:'Warden', life:111, guard:43, size:1.27, height:1.38, speed:2.46, range:2.87, reach:1.46,
    charge:1.21, recovery:1.71, force:23, colour:'patina', stripe:'inlay', armour:true},
  crown:{name:'Crownwing', life:283, guard:71, size:1.57, height:1.64, speed:3.35, range:3.36, reach:1.79,
    charge:.97, recovery:1.32, force:25, colour:'lilac', stripe:'pollen', armour:true, boss:true}
};


// Road challenges trigger only for an unoccupied traveller crossing the
// outer ring on foot. The two gym cards are opt-in and leave E to the flyers.
// Stances use metres forward and right of each authored arrival heading.
export const bouts=[
  {id:16,name:'Glove work',at:[580.68,62.45,90,12.792],key:'extra',human:true,
    detail:'Box with Brix in the movement hall. Dodge his jab to land a counter.',
    reward:15,radius:5.32,stance:[2.57,1.76],tempo:.838,rounds:[['brix']]},
  {id:3,name:'Summit pass',at:[88,12.763,.54,36.135],key:'use',human:true,road:true,
    detail:'Meet Tala on the ridge road. Sidestep her sword, then close the gap.',
    reward:18,radius:10,stance:[3.71,1.32],tempo:.921,rounds:[['tala']]},
  {id:9,name:'The lookout',at:[600,189,90,32.517],key:'use',human:true,road:true,
    detail:'Slip past Cas’s flying darts and challenge Orin at the rail.',
    reward:21,radius:9.1,stance:[3.73,-1.362],tempo:.982,rounds:[['cas'],['orin']]},
  {id:39,name:'Ash runners',at:[626,285,12,7.045],key:'use',human:true,road:true,
    detail:'Watch both flanks. Dax closes with an axe while Cas covers the trail.',
    reward:25,radius:12,stance:[4.18,1.47],tempo:1,rounds:[['dax','cas']]},
  {id:10,name:'Summer final',at:[602.12,299.26,90,5.8],key:'extra',human:true,
    detail:'Three rounds in the flower arena. Break the captain’s guard and win the purse.',
    reward:30,radius:14,stance:[2.61,-3.27],tempo:1.022,
    rounds:[['tala'],['orin','cas'],['sable']]}
];

// Each opponent owns a pressure distance, a readable wind-up and a recovery
// window. Weapons use the same geometry, grip and key poses as the player.
export const challengers={
  brix:{name:'Brix',rig:'Porter',look:4,weapon:'empty',trim:'flag',size:1.014,
    life:112,guard:0,speed:2.84,range:1.69,reach:.756,charge:.82,recovery:1.016,force:9},
  tala:{name:'Tala',rig:'Steward',look:11,weapon:'blade',trim:'ocean',size:.968,
    life:114,guard:0,speed:3.41,range:2.47,reach:1.096,charge:.751,recovery:1.28,force:13},
  cas:{name:'Cas',rig:'Operator',look:13,weapon:'pipe',trim:'patina',size:.996,shoots:true,
    life:87,guard:0,speed:2.91,range:8.43,reach:.824,charge:1.035,recovery:1.66,force:12},
  orin:{name:'Orin',rig:'Operator',look:5,weapon:'spike',trim:'pollen',size:1.025,
    life:129,guard:16,speed:3.093,range:3.113,reach:1.028,charge:.878,recovery:1.326,force:16},
  dax:{name:'Dax',rig:'Porter',look:9,weapon:'axe',trim:'wax',size:1.062,armour:true,
    life:142,guard:38,speed:2.607,range:2.627,reach:1.214,charge:1.119,recovery:1.645,force:21},
  sable:{name:'Sable',rig:'Steward',look:15,weapon:'blade',trim:'lilac',size:1.006,armour:true,boss:true,
    life:204,guard:48,speed:3.552,range:2.758,reach:1.191,charge:.713,recovery:1.206,force:19}
};
