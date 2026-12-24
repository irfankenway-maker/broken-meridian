// Small line drawings for buttons and powers. All on a 24 by 24 grid.
const P = {
  dash: '<path d="M3 7l5 5-5 5M9 7l5 5-5 5"/><path d="M18 3v4M18 10v4M18 17v4" stroke-dasharray="none"/>',
  field: '<path d="M3 18a9 9 0 0 1 18 0"/><path d="M1.5 18h21M12 18v-5M12 9V7M6.5 12.5l1.2 1M17.5 12.5l-1.2 1"/>',
  rewind: '<path d="M4.6 9A8.4 8.4 0 1 1 4 14.5"/><path d="M4 4.2V9.4h5.2M12 8v4.6l-3 1.8"/>',
  ult: '<circle cx="12" cy="12" r="9"/><path d="M9.6 8.4v7.2M14.4 8.4v7.2M12 1.2v2M12 20.8v2M1.2 12h2M20.8 12h2"/>',
  jump: '<path d="M12 19V6M6.5 11L12 5.4 17.5 11M6 21.5h12"/>', crouch: '<path d="M12 4v12M6.5 11l5.500 5.600L17.500 11M6 20.500h12"/>', reload: '<path d="M19.500 9.500A8 8 0 1 0 20 13.500"/><path d="M20 4.500v5.200h-5.200"/>',
  swap: '<path d="M4 8.500h14M14 4.500l4 4-4 4M20 15.500H6M10 11.500l-4 4 4 4"/>', aim: '<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>',
  fire: '<path d="M9 21V9.500C9 6 12 3 12 3s3 3 3 6.500V21zM9 17h6"/>', pause: '<path d="M8.500 5.500v13M15.500 5.500v13"/>', gear: '<path d="M7 3h10l-.6 3.200L13 12l3.400 5.800L17 21H7l.6-3.200L11 12 7.600 6.200z"/>',
  wrench: '<path d="M14.600 6.800a4.200 4.200 0 0 1 5.400-4l-2.800 2.800 1.300 1.900 2.200.400 2.300-2.800a4.200 4.200 0 0 1-5.600 5.100L8 19.600a2.200 2.200 0 1 1-3.200-3.100l9.600-9.400"/>',
  helm: '<path d="M5 13a7 7.500 0 0 1 14 0v4l-3 3h-2.500L12 17l-1.500 3H8l-3-3z"/><path d="M7.500 12.500h9l-1 2.500h-7z"/>', arms: '<path d="M8 3h8l1 8-1.500 3v5l-2 2h-3l-2-2v-5L7 11z"/><path d="M7.500 9h9M8.500 14h7"/>',
  chest: '<path d="M8 3L4 6l1 6 1 1v8h12v-8l1-1 1-6-4-3-4 3z"/><path d="M12 6v15M8 12h2.500M13.500 12H16"/>', legs: '<path d="M8 3h8l1 6-1 12h-3l-1-9-1 9H8L7 9z"/><path d="M8 13.500h2.500M13.500 13.500H16"/>',
  glass: '<path d="M12 2.500l5 7-5 12-5-12z"/><path d="M7 9.500h10M12 2.500v19"/>', back: '<path d="M15 5l-7 7 7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', up: '<path d="M12 5l6 9H6z" fill="currentColor"/>', down: '<path d="M12 19l6-9H6z" fill="currentColor"/>', same: '<path d="M6 12h12"/>',
  gun: '<path d="M2.500 9h15l4 1.500V13h-8l-1.500 2.500h-3L7.500 20H4l1.500-7h-3z"/><path d="M10 9V6.500h4V9"/>',
  heavy: '<path d="M14.500 3.500c3-1 5.500-1 6 0 .500.500.500 3-1 6L12 17l-5-5z"/><path d="M8.500 10.500L4 11l-1 3 4 .200M13.500 15.500L13 20l-3 1-.200-4M6 18l-2.500 2.500"/><circle cx="16.500" cy="7.500" r="1.200"/>', goal: '<circle cx="12" cy="12" r="8.500"/><path d="M8 12.200l2.800 2.800L16.500 9"/>',
  tether: '<path d="M12 2v5M12 17v5M8.500 7h7l1.500 5-1.500 5h-7L7 12z"/>', heart: '<path d="M12 20.500L3.500 11V6.500L7 4l5 3.500L17 4l3.500 2.500V11z"/>', ember: '<path d="M12 2.500c1 4 5.500 6 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-3.500 2-5.500 1.500 1 2 2 2 3.500C12.500 9.500 12.500 6 12 2.500z"/>', deep: '<path d="M4 5l8 5 8-5M4 11l8 5 8-5M4 17l8 5 8-5"/>',
  star: '<path d="M12 3l2.200 6.800L21 12l-6.800 2.200L12 21l-2.200-6.800L3 12l6.800-2.200z"/>', chestbox: '<path d="M3.500 10h17v9h-17zM5 10l1.500-5h11L19 10M12 10v3.500"/>', rift: '<path d="M12 2l3 6-1.500 3 2 5-3.500 6-3-6 1.500-4-2-4z"/><path d="M4 8l-2.500 4L4 16M20 8l2.500 4L20 16"/>', beacon: '<path d="M9.500 21l1-10h3l1 10zM7 21h10M8 7.500a4 4 0 0 1 8 0"/><path d="M4 9a8.500 8.500 0 0 1 16 0"/>', talk: '<path d="M4 5h16v11h-8l-4.500 4v-4H4z"/><path d="M8 9.500h8M8 12.500h5"/>', map: '<path d="M12 2.500c4 0 6.500 2.800 6.500 6.500 0 4.500-6.500 12.500-6.500 12.500S5.500 13.500 5.500 9C5.500 5.300 8 2.500 12 2.500z"/><circle cx="12" cy="9" r="2.300"/>', skull: '<path d="M12 3l6 6-2 6-4 6-4-6-2-6z"/><circle cx="12" cy="10.500" r="1.800"/>',
};
P.h = P.heavy;
export const icon = (k, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">${P[k] ?? ''}</svg>`;
