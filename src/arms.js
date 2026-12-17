// The wheel is clockwise from noon. Distances are world metres. The four
// active beats are anticipation, strike, follow-through and recovery.
export const ARMS=[
  {id:'blade',name:'Shortsword',slot:1,power:34,reach:2.15,cycle:.521,hit:.36,target:2,arc:1.19,kind:'steel',tip:'Cut a wide arc through two targets.'},
  {id:'axe',name:'Split axe',slot:2,power:72,reach:2.01,cycle:1.051,hit:.51,target:2,arc:.94,kind:'steel',tip:'Heavy swings break a Warden’s guard.'},
  {id:'spike',name:'Spear',slot:3,power:45,reach:3.73,cycle:.748,hit:.38,target:3,arc:.465,kind:'steel',tip:'Pierce a line of sentinels.'},
  {id:'empty',name:'Fists',slot:4,power:22,reach:1.222,cycle:.432,hit:.37,target:1,arc:.972,kind:'hands',tip:'Chain a jab, cross and hook. Guard just before a hit to counter.'},
  {id:'pipe',name:'Blowpipe',slot:5,power:23,reach:26,cycle:.592,hit:.29,target:1,arc:.38,kind:'dart',tip:'Aim at the lens to stall a rotor.'},
  {id:'knife',name:'Throwing knife',slot:6,power:29,reach:15,cycle:.433,hit:.41,target:1,arc:.64,kind:'throw',tip:'Quick throws work best on the move.'}
];
export const HOLSTER=3;
export const ranged=arm=>arm.kind==='dart'||arm.kind==='throw';

const paths={
  blade:`<path fill="var(--steel1)" d="M31 20 95 17 116 24 95 31 31 28Z"/><path fill="var(--steel2)" d="M35 24 116 24 95 31 35 28"/><path stroke="var(--paper)" d="M39 21.5 102 21.5M51 26.7 90 28" opacity=".6"/><path fill="var(--brass)" d="M28 12 32 8 36 19V29L32 40 28 36 31 31V17Z"/><path fill="var(--leather)" d="M9 21H33V27H9Z"/><path stroke="var(--brass)" stroke-width="1.4" d="M12 20L15 28M16 20 19 28M20 20 23 28M24 20 27 28"/><path fill="var(--brass)" d="M9 18 13 22V27L9 30 4 26V22Z"/>`,
  axe:`<path fill="var(--leather)" d="M6 17C31 23 61 19 104 19L104 26C66 25 25 33 5 26Z"/><path d="M7 20Q35 24 74 21" stroke="var(--brass)" fill="none"/><path fill="var(--steel1)" d="M82 7 99 8 100 25 Q103 35 113 37 Q99 50 67 41 Q82 34 82 25Z"/><path fill="var(--steel2)" d="M87 12H98L99 25 Q99 34 106 37 Q94 43 76 40L87 24Z"/><path stroke="var(--paper)" stroke-width="2" fill="none" d="M68 41Q96 50 113 37"/><path stroke="var(--brass)" stroke-width="3" d="M9 18 8 26M13 19 12 27M17 19 16 28M21 20 20 28M25 20 24 28M73 18 73 27M78 18 78 27M90 8 90 36"/>`,
  spike:`<path stroke="var(--leather)" stroke-width="4.4" d="M6 24H101"/><path stroke="var(--brass)" stroke-width="1.2" d="M8 23H86"/><path fill="var(--steel1)" d="M80 24 92 17 119 24 92 31Z"/><path fill="var(--steel2)" d="M80 24H119L92 31Z"/><path stroke="var(--brass)" stroke-width="2.75" d="M6 20V28M37 21V27M42 21V27M47 21V27M52 21V27M57 21V27M78 20V28M83 20V28"/><path fill="var(--red)" d="M74 21Q58 3 51 12Q61 11 74 24Q62 15 59 17L76 24Z"/>`,
  empty:`<g stroke="var(--steel1)" fill="none" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M47 37 36 26V12Q39 8 43 11L46 20V7Q49 3 53 6L55 17V5Q59 1 62 5L64 17V7Q68 3 71 7L73 19V13Q78 10 80 15L81 25 73 38 72 43H48Z"/><path d="m43 13 5 11 15-2 2 5-12 6m4-16-2 6m12-6v4m6-2 1 4m-27 14h26"/><path stroke="var(--brass)" d="m52 40h17"/></g>`,
  pipe:`<path fill="var(--steel2)" d="M8 20H110V29H8Z"/><path stroke="var(--steel1)" stroke-width="3" d="M9 22H111"/><path stroke="var(--brass)" stroke-width="2.6" d="M9 19V30M13 19V30M29 19V30M33 19V30M94 19V30M100 19V30M110 18V31"/><path d="M48 14H88L96 12 88 10 48 11Z" fill="var(--steel1)"/><path fill="var(--brass)" d="m45 7 8 4 10 1-11 1-7 3z"/>`,
  knife:`<path fill="var(--steel1)" d="M44 20 74 17 111 20Q98 33 81 33L45 29Z"/><path fill="var(--steel2)" d="M44 25H92L111 20Q98 33 81 33L44 29Z"/><path d="M80 32Q99 32 111 20" stroke="var(--paper)" fill="none"/><path fill="var(--leather)" d="M11 19H45V29H11Z"/><path stroke="var(--brass)" stroke-width="2" fill="none" d="M45 15V33M12 19V29M16 19 20 29M22 19 26 29M28 19 32 29M34 19 38 29"/><circle stroke="var(--steel1)" fill="none" stroke-width="2" cx="9" cy="24" r="5"/>`
};
export const drawing=arm=>'<svg viewBox="0 0 120 48" fill="none" aria-hidden="true">'+paths[arm.id]+'</svg>';
