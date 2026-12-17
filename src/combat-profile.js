// Arena points use the same [east, south, heading, floor] coordinates as the
// atlas. Play spaces are intentionally clear of the chime pads and bell cable.
export const trials = [
  {
    id:16, name:'First flight', at:[580.68,62.45,90,12.792], key:'use',
    detail:'Learn to sidestep a diving Kestrel in the practice hall.',
    seal:'Feather', radius:5, depth:2.56, tempo:.78,
    rounds:[['kestrel'],['kestrel','kestrel']]
  },
  {
    id:27, name:'Brass tide', at:[-56,39.2,90,26.346], key:'use',
    detail:'Break a Warden’s guard with the axe. Dodge when it flashes.',
    seal:'Crown', radius:8, depth:4.75, tempo:.89,
    rounds:[['warden'],['kestrel','warden']]
  },
  {
    id:10, name:'Wild bloom', at:[602.12,299.26,90,5.928], key:'use',
    detail:'Weave between the launch discs. Stall distant wings with a dart.',
    seal:'Iris', radius:15, depth:6.08, tempo:1,
    rounds:[['kestrel','kestrel'],['needle','kestrel'],['needle','warden']]
  },
  {
    id:50, name:'The last relay', at:[600,-137,-90,12.651], key:'extra',
    detail:'Survive three formations and bring down the gold Crownwing.',
    seal:'Sun', radius:14, depth:6.58, tempo:1.045,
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
  crown:{name:'Crownwing', life:247, guard:71, size:1.57, height:1.64, speed:3.35, range:3.36, reach:1.79,
    charge:.97, recovery:1.32, force:25, colour:'lilac', stripe:'pollen', armour:true, boss:true}
};

