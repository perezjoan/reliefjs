import React from "react";

/**
 * The studio's own line icons.
 *
 * Every icon is drawn on a 24 x 24 grid with a 1.6 stroke in the current
 * colour. Add a new one here and use it anywhere with <Icon id="name" />.
 */
export const ICONS = {
  // --- interface ---
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  "chevron-right": <path d="M9 5l7 7-7 7" />,
  "chevron-left": <path d="M15 5l-7 7 7 7" />,
  "chevron-bottom": <path d="M5 9l7 7 7-7" />,
  "dot-horizontal": <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={2.8} />,
  grip: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth={2.4} />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="M15 15l5 5" />
    </>
  ),
  filters: <path d="M4 7h16M7 12h10M10 17h4" />,
  settings: (
    <>
      <path d="M4 7h8M18 7h2M4 17h2M12 17h8" />
      <circle cx="15" cy="7" r="2.6" />
      <circle cx="9" cy="17" r="2.6" />
    </>
  ),
  pencil: <path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19zM14 6.5l3.5 3.5" />,
  trash: <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />,
  duplicate: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
      <path d="M15.5 8.5v-4h-11v11h4" />
    </>
  ),
  replace: <path d="M4 9h13M13.5 5.5L17 9M20 15H7M10.5 18.5L7 15" />,
  undo: <path d="M8.5 5L4 9.5 8.5 14M4 9.5h10a5 5 0 010 10H9" />,
  redo: <path d="M15.5 5L20 9.5 15.5 14M20 9.5H10a5 5 0 000 10h5" />,
  upload: <path d="M12 16V4.5M7.5 9L12 4.5 16.5 9M4.5 15v4.5h15V15" />,
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
      <path d="M8 10.5V8a4 4 0 018 0v2.5M12 14.5v2" />
    </>
  ),
  unlock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
      <path d="M8 10.5V8a4 4 0 017.6-1.8M12 14.5v2" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  "eye-hidden": (
    <path d="M4 4l16 16M9.5 6a9 9 0 012.5-.5c6 0 9.5 6.5 9.5 6.5a17 17 0 01-3.2 3.8M6.3 7.7A16 16 0 002.5 12S6 18.5 12 18.5a9 9 0 003.7-.8M10 10.2a2.8 2.8 0 003.9 3.9" />
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="6" />
      <path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5" />
    </>
  ),
  move: (
    <path d="M12 3v18M3 12h18M9.5 5.5L12 3l2.5 2.5M9.5 18.5L12 21l2.5-2.5M5.5 9.5L3 12l2.5 2.5M18.5 9.5L21 12l-2.5 2.5" />
  ),
  rotate: <path d="M19.5 12a7.5 7.5 0 11-2.4-5.5M19.5 3.5v4.5H15" />,
  axes: <path d="M9 15V4M9 15l-5 5M9 15h11M7 6l2-2 2 2M18 13l2 2-2 2" />,
  layers: <path d="M12 3.5l9 5-9 5-9-5zM3.5 12.8L12 17.5l8.500-4.700M3.500 16.800L12 21.500l8.500-4.700" />,
  "add-group": <path d="M3.500 18.500v-13h6l2 2.500h9v10.500zM12 10.700v5M9.500 13.200h5" />,
  group: <path d="M3.500 18.500v-13h6l2 2.500h9v10.500z" />,
  "attach-tab": (
    <>
      <rect x="3.500" y="5" width="17" height="14" rx="1.500" />
      <path d="M14.500 5v14" />
    </>
  ),
  "detach-tab": <path d="M10 5H4.500v14.500H19V14M14 4.500h5.500V10M19 5l-7.500 7.500" />,
  grid: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="1" />
      <path d="M4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16" />
    </>
  ),
  play: <path d="M7 4.500l12 7.500-12 7.500z" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M12 11v5.500M12 7.700v.1" />
    </>
  ),
  question: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M9.500 9.700a2.500 2.500 0 114 2c-1 .7-1.500 1.200-1.500 2.300M12 16.700v.1" />
    </>
  ),
  warning: <path d="M12 4l9 16H3zM12 10v4.500M12 17v.1" />,
  file: <path d="M6 3.500h8l4.500 4.500v12.500H6zM14 3.500V8h4.500" />,
  relation: (
    <>
      <circle cx="6" cy="12" r="2.500" />
      <circle cx="18" cy="6" r="2.500" />
      <circle cx="18" cy="18" r="2.500" />
      <path d="M8.300 11l7.400-3.800M8.300 13l7.400 3.800" />
    </>
  ),
  emitter: <path d="M4 12h9M10 8l4 4-4 4M17 5v14" />,
  receiver: <path d="M20 12h-9M14 8l-4 4 4 4M7 5v14" />,
  behavior: <path d="M13 3L5 13.500h6L10 21l8.500-11H12z" />,
  wallet: <path d="M4 7.500V18a1.500 1.500 0 001.500 1.500H20v-12H5.500a1.500 1.500 0 010-3H18v3M16 13.500h.1" />,
  chain: (
    <path d="M10 14a4 4 0 006 .3l3-3a4 4 0 00-5.700-5.700L12 7M14 10a4 4 0 00-6-.3l-3 3a4 4 0 005.700 5.700L12 17" />
  ),
  "align-left": <path d="M4 6h16M4 12h10M4 18h13" />,
  "align-center": <path d="M4 6h16M7 12h10M5.500 18h13" />,
  "align-right": <path d="M4 6h16M10 12h10M7 18h13" />,
  "sign-out": <path d="M10 4.500H4.500v15H10M9.500 12H20M16 8l4 4-4 4" />,

  // --- things you can place in a world ---
  world: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17" />
    </>
  ),
  model: <path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" />,
  mesh: <path d="M5 8l7-3.500L19 8v8l-7 3.500L5 16zM5 8l14 8M19 8L5 16M12 4.500v15" />,
  "instanced-mesh": (
    <>
      <rect x="3.500" y="3.500" width="6.500" height="6.500" />
      <rect x="14" y="3.500" width="6.500" height="6.500" />
      <rect x="3.500" y="14" width="6.500" height="6.500" />
      <rect x="14" y="14" width="6.500" height="6.500" />
    </>
  ),
  avatar: (
    <>
      <circle cx="12" cy="7.500" r="3.500" />
      <path d="M5 20c0-4.500 3-7 7-7s7 2.500 7 7" />
    </>
  ),
  animation: (
    <>
      <circle cx="13" cy="4.500" r="1.800" />
      <path d="M12 8.500l-1 5.500 4 2.500v4.500M11 14l-3 6.500M6.500 11.500L12 8.500l3 3 3.500.5" />
    </>
  ),
  image: (
    <>
      <rect x="3.500" y="5" width="17" height="14" rx="1.500" />
      <circle cx="8.500" cy="9.500" r="1.500" />
      <path d="M4 17l5-4.500 3.500 3 3-2.500 5 4.500" />
    </>
  ),
  video: (
    <>
      <rect x="3.500" y="5" width="17" height="14" rx="1.500" />
      <path d="M10 9v6l5-3z" />
    </>
  ),
  audio: <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.500 4.500 0 010 6M18 6.500a8 8 0 010 11" />,
  music: (
    <>
      <circle cx="7" cy="17.500" r="2.500" />
      <circle cx="17" cy="15.500" r="2.500" />
      <path d="M9.500 17.500V6l10-2v11.500" />
    </>
  ),
  text: <path d="M5 7.500V5h14v2.500M12 5v14M9 19h6" />,
  frame: <path d="M3.500 5h17v14h-17zM3.500 9h17M6 7h.1M8.500 7h.1M9 12.500L7 14l2 1.500M15 12.500l2 1.500-2 1.500" />,
  portal: (
    <>
      <ellipse cx="12" cy="12" rx="6" ry="8.500" />
      <ellipse cx="12" cy="12" rx="2.500" ry="4.500" />
    </>
  ),
  spline: (
    <>
      <path d="M5 17.500C6 8 18 16 19 6.500" />
      <circle cx="5" cy="19" r="1.500" />
      <circle cx="19" cy="5" r="1.500" />
    </>
  ),
  seat: <path d="M7 4v9h10v7M7 13v7M7 13h9.500M17 13V9.500" />,
  lift: (
    <>
      <rect x="5" y="3.500" width="14" height="17" rx="1" />
      <path d="M9.500 10L12 7l2.500 3M9.500 14L12 17l2.500-3" />
    </>
  ),
  gravity: <path d="M12 3.500v11M8 10.500l4 4 4-4M4 18.500h16M7 21h10" />,
  chat: <path d="M4 5h16v11H11l-4.500 4v-4H4zM8 9h8M8 12.200h5" />,
  gate: <path d="M4 20V9a8 8 0 0116 0v11M8 20V9.500a4 4 0 018 0V20M2.500 20h19" />,
  screen: (
    <>
      <rect x="3" y="4.500" width="18" height="12" rx="1" />
      <path d="M8 20h8M12 16.500V20" />
    </>
  ),
  dialog: <path d="M4 5h16v11H11l-4.500 4v-4H4zM8.500 10.500h.1M12 10.500h.1M15.500 10.500h.1" />,
  interaction: <path d="M9 11V5a1.500 1.500 0 013 0v5l5.500 1.200a2 2 0 011.500 2L18 20h-8l-4.500-6a1.500 1.500 0 012.300-1.800L9 13.500z" />,
  script: <path d="M8.500 7L3.500 12l5 5M15.500 7l5 5-5 5M13.500 5l-3 14" />,
  sky: (
    <>
      <circle cx="8.500" cy="8.500" r="3" />
      <path d="M8.500 2.500v1M2.500 8.500h1M4.300 4.300l.7.7M12.700 4.300l-.7.700M9 19.500h9a3.500 3.500 0 000-7 5 5 0 00-9.500 1.500A2.800 2.800 0 009 19.500z" />
    </>
  ),
  light: <path d="M9 17.500h6M10 20.500h4M9 17.500c0-2-3-3.500-3-7.500a6 6 0 0112 0c0 4-3 5.500-3 7.500" />,
  terrain: <path d="M2.500 19L9 7l4 7 2.500-4L21.500 19zM7 10.800l2 1.500 2-1.500" />,
  water: (
    <path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0" />
  ),
  effects: <path d="M12 3l1.800 5.700L19.500 10.500l-5.700 1.800L12 18l-1.800-5.700L4.500 10.500l5.700-1.800zM19 16v4M17 18h4" />,
  fog: <path d="M4 7h11M18 7h2M4 11h3M10 11h10M4 15h12M19 15h1M7 19h10" />,
  rays: <path d="M8 3.500h8M9 6.500L4 20.500M15 6.500l5 14M12 6.500v14" />,
  bird: <path d="M2.500 9c4-2 7-1 9.500 3 2.500-4 5.500-5 9.500-3-3 0-6 2.500-9.500 8-3.500-5.500-6.500-8-9.500-8z" />,
  camera: <path d="M3.500 7.500h12v10h-12zM15.500 11l5-3v9l-5-3" />,
  mirror: <path d="M12 3v18M9 6L3.500 18H9zM15 6l5.500 12H15z" />,
  sphere: (
    <>
      <circle cx="12" cy="12" r="8.500" />
      <path d="M3.500 12c4 3.500 13 3.500 17 0M8 6.500c1.500-1.200 3-1.500 4.500-1.200" />
    </>
  ),
  grass: <path d="M3 20h18M7 20c0-5-1-8-3.500-10M8.500 20c0-7 1-11 3.500-15M13.500 20c0-5 1-8 4-11M17 20c0-3 1-5 3.500-6.500" />,
  rain: <path d="M7 13.500a4 4 0 010-8 5.500 5.500 0 0110.500 1.500 3.300 3.300 0 010 6.500zM8 16.500L7 20M12.500 16.500l-1 3.500M17 16.500L16 20" />,
  cloud: <path d="M7 18a4.500 4.500 0 010-9 6 6 0 0111.500 1.700A3.700 3.700 0 0118 18z" />,
  particles: <path d="M12 12h.1M6 7h.1M17 5h.1M19 13h.1M7 17h.1M14 19h.1M10 4h.1M4 12h.1" strokeWidth={2.600} />,
  navmesh: <path d="M3.500 17l5-11 12 3-4 10zM8.500 6l8 13M3.500 17l17-8" />,
  destination: (
    <>
      <path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0113 0c0 5-6.500 11-6.500 11z" />
      <circle cx="12" cy="10" r="2.300" />
    </>
  ),
  batch: <path d="M4 8l5-3 5 3v5.500L9 16.500l-5-3zM14 10.500l6 3.300v3.700L15 20.500l-4-2.500M4 8l5 3 5-3M9 11v5.500" />,
  "3d": <path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9" />,
  // --- map and data ---
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c-5 5-5 12 0 17M12 3.5c5 5 5 12 0 17" />
    </>
  ),
  "data-layer": <path d="M3 17.500l9 3.500 9-3.500M3 17.500l3-1.200M21 17.500l-3-1.200M7 16V10.500h3V17M10 17V5h4v12M14 17V8.500h3V16" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M18.400 5.600l-1.800 1.800M7.400 16.600l-1.800 1.800" />
    </>
  ),
} satisfies Record<string, React.ReactNode>;

export type IconId = keyof typeof ICONS;
