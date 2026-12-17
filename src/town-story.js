// Travel cards stay small. No renderer or outfit code is needed on the main menu.
// "at" is the traveller's arrival [east, south, heading in degrees, elevation].
// "home" marks the person just inside greeting range [east, south, elevation].
export const friends = [
  {name:'Mira', place:1, role:'Partner', perk:'Heals you once per wave at low health',
    at:[0,0,0,26.50], home:[1.59,-1.28,26.49]},
  {name:'Ren', place:12, role:'Armourer', perk:'Increases damage by 30%',
    at:[-56.5,-18.18,180,27.895], home:[-57.97,-16.9,28.02]},
  {name:'Kaya', place:7, role:'Scout', perk:'Extends your dodge and shortens its cooldown',
    at:[592,0,0,12.62], home:[593.45,1.32,12.62]}
];

export const reunion = {name:'A table for four', place:4, at:[163.55,56.31,-90,20.46]};
export const trials = [16,27,10,50];

// The same summary drives the map, the reunion and conversations. Never grant
// credit for repeated visits or let an older save skip the introductions.
export function friendship(memory,victories=[]) {
  const met=friends.filter(friend=>memory.metFriends?.includes?.(friend.name));
  const cleared=trials.filter(place=>victories.includes(place));
  const ready=met.length===friends.length&&cleared.length===trials.length;
  return {
    met:met.length,cleared:cleared.length,ready,complete:ready&&memory.reunion===true,
    companion:met.find(friend=>friend.name===memory.companion)?.name??null
  };
}
