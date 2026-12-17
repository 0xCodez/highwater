// Rows in the station book use east, south, facing in degrees, elevation.
// The clerk stands on the staff side of the same line as the counter lip.
export const postOffice={
  id:'post',name:'Meridian Post',kind:'post',point:7,clerk:'Flora',
  door:[608.72,4.26,90,12.617],outside:[608.72,2.84,90,12.617],
  counter:[608.72,4.878,90,12.617],keeper:[608.045,6.672,-69,12.617],
  front:5.731,reach:1.77
};
export const canteen={
  id:'galley',name:'Reed Canteen',kind:'cafe',point:44,clerk:'Ivor',
  door:[632.436,60.616,90,12.711],outside:[632.436,60.616,90,12.711],
  counter:[632.436,68.18,99,12.711],keeper:[631.55,70.4,-70,12.711],
  front:69.12,reach:1.85
};
export const publicCounters=[postOffice,canteen];
