// Seeded Mulberry32, used for geometry and boot-time variation.
export const mulberry32=seed=>{
  let state=seed>>>0;
  return ()=>{
    state=(state+1831565813)>>>0;
    let value=Math.imul(state^state>>>15,1|state);
    value^=value+Math.imul(value^value>>>7,61|value);
    return ((value^value>>>14)>>>0)/4294967296;
  };
};
