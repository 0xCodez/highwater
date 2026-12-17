// One line weight for overlays, touch targets and the in-world navigation dial.
const paths={
  direction:'<circle cx="12" cy="12" r="10"/><path d="M12 4.9 17.6 17.6 12 14.6 6.4 17.6Z" fill="currentColor" stroke="none"/>',
  more:'<g fill="currentColor" stroke="none"><circle cx="4.6" cy="12" r="1.85"/><circle cx="12" cy="12" r="1.85"/><circle cx="19.4" cy="12" r="1.85"/></g>',
  guard:'<path d="M4 5 12 2l8 3v6c0 4-3 8-8 11-5-3-8-7-8-11Z"/><path d="m8 11 3 3 5-5"/>',
  heart:'<path d="M12 21 3 11C-2 3 9 0 12 7c3-7 14-4 9 4Z"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="m12 6 4 6-4 6-4-6Z"/>',
  shop:'<path d="M3 10V8l2-5h14l2 5v2q-3 4-6 0-3 4-6 0-3 4-6 0ZM5 13v8h14v-8M9 21v-6h6v6"/>',
  aim:'<circle cx="12" cy="12" r="7.5"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  horse:'<path d="M4 21h16c-2-2.5-1.2-5.6-1.5-9-.5-5.5-3.3-7.5-7.4-8.2L8.4 2l-.2 3L3 11l1.4 3.1 4.9-2.2 2.7-2c.7 4.2-5.3 4.8-6.5 8H18M8.3 8h.25M5.1 9l2.6 3.4M14.5 5c3.4.6 5.8 3.1 6.7 6.7"/>',
  blade:'<path d="M7 14 17 3l4-1-.8 4.3L10 17m-5-5 7 7m-3.5-3.5L3 21m-.9-2.3 3 3M9 15l9-9"/>',
  dodge:'<path d="m4 11 7-7m-7 7 7 7m-7-7h10q6 0 6 8"/>',
  friends:'<circle cx="9" cy="8" r="3.2"/><path d="M2 20v-1c0-6 14-6 14 0v1M16 5a3.25 3.25 0 1 1 0 6m1 3q5 .5 5 6"/>',
  walk:'<circle cx="14" cy="4" r="1.82"/><path d="m7 13 1.7-4 4-1.5 2 4 3.8 1.4M13 8l-2.1 7 4.1 2v5m-4-7L9 20l-4.4 1"/>',
  play:'<path d="m7 4.5 12 7.5-12 7.5z" fill="currentColor" stroke-width="1.35"/>',
  pause:'<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  book:'<path d="M6 3h13v18H6a2.5 2.5 0 1 1 0-5h13M3.5 18.5v-13A2.5 2.5 0 0 1 6 3Zm4.6 0v13m4-9h4m-4 3h2.8"/>',
  map:'<path d="m2.5 5 6.4-2.4 6.2 2.4 6.4-2.4V19l-6.4 2.4L8.9 19l-6.4 2.4ZM8.9 2.6V19m6.2-14v16.4"/>',
  sound:'<path d="M3 9h4l5-4.5v15L7 15H3Zm12.6-.8q3.45 3.8 0 7.6m3.1-11q6.15 7.2 0 14.4"/>',
  mute:'<path d="M3 9h4l5-4.5v15L7 15H3Zm13.4.2 5.4 5.6m0-5.6-5.4 5.6"/>',
  mutedMusic:'<path d="m5 5 14 14M9 17a3.3 2.35 0 1 1-6.6 0 3.3 2.35 0 1 1 6.6 0Zm0 0v-7m2-4 9-3v10"/>',
  music:'<path d="M9 17a3.3 2.35 0 1 1-6.6 0 3.3 2.35 0 1 1 6.6 0Zm0 0V6l11-3v11a3.3 2.35 0 1 1-6.6 0 3.3 2.35 0 1 1 6.6 0Z"/>',
  screen:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5"/>',
  shrink:'<path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5"/>',
  keyboard:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5.6 9h.2m3 0H9m3 0h.2m3 0h.2m3 0h.2m-13 3h.2m3 0H9m3 0h.2m3 0h.2m3 0h.2M8 15.6h8"/>',
  pin:'<path d="M19.3 9.7c0 5-7.3 11.3-7.3 11.3S4.7 14.7 4.7 9.7a7.3 7.3 0 1 1 14.6 0Z"/><circle cx="12" cy="9.6" r="2.4"/>',
  dial:'<circle cx="12" cy="12" r="9"/><path d="m8.1 15.9 1.94-5.86 5.86-1.94-1.94 5.86Z"/>',
  time:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2m-7-17 1.5 1.5m11 11L19 19M2 12h2m16 0h2M5 19l1.5-1.5m11-11L19 5"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  close:'<path d="m5 5 14 14m0-14L5 19"/>',
  eye:'<path d="M1.6 12Q12-3 22.4 12 12 27 1.6 12Z"/><circle cx="12" cy="12" r="3.35"/>',
  save:'<path d="M5 3h14v18l-7-4.5L5 21z"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.1"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',
  film:'<rect x="2.5" y="4" width="19" height="16" rx="1.4"/><path d="M6.5 4v16m11-16v16M3 9h3.5M3 15h3.5m11-6H21m-3.5 6H21"/>',
  run:'<circle cx="16.4" cy="4" r="1.75"/><path d="m5 9 3-2 5 1.3-4.4 6 6.3.7v5.5m-3-10.5 3 2 5.6-3M8.8 14.3l-3 4L2 18"/>',
  jump:'<circle cx="11.7" cy="4.2" r="1.9"/><path d="m6 5.5 1.5 4 4.6-1L17 7l3-4m-8 6-1.7 5.2-5.2 3.4-3.3-1M10.3 14l4.7.8 4.6 5.1"/>',
  share:'<path d="M10 13.8 14 10m-1.7-3.8 1.1-1.1a4.1 4.1 0 0 1 5.8 5.8l-3.1 3.2a4 4 0 0 1-4.4.9m-.1 2.7-1.1 1.2a4.1 4.1 0 0 1-5.8-5.8L8 9.8a4 4 0 0 1 4.1-.8"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 16v-5m0-3v-.2"/>'
};
export function icon(name,px=22) {
  return '<svg width="'+px+'" height="'+px+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
export const emblem=`<svg viewBox="0 0 58 56" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
  <path d="M3 37h52M8 42h42M17 47h24M9 30a20 20 0 0 1 40 0M3 30a26 26 0 0 1 52 0"/>
  <path d="m9 37 11-15 4.2 5.3L32 15l16.8 22M18.2 37 26 25m1.6 12L32 15l6 22"/>
</svg>`;
