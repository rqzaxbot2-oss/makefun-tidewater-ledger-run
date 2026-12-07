// Tidewater Ledger — the numbers, colours and words every other module agrees on.

export const VIEW = { width: 1280, height: 720 };
export const FLOOR_Y = 470;

export const PALETTE = {
  night: '#0a1620',
  wall: '#123040',
  wallDeep: '#0b1d28',
  wallLight: '#1a4052',
  floor: '#16242a',
  floorDeep: '#0a1214',
  brass: '#c9a24a',
  brassDeep: '#8a6a2f',
  brassLight: '#f0d38a',
  lamp: '#ffc867',
  lampHot: '#fff3cf',
  skin: '#e8b891',
  skinShade: '#c08a67',
  ink: '#12222c',
  paper: '#d9cbb0',
  paperShade: '#b8aa8e',
  ui: '#f2ece0',
  uiDim: '#9fb0b1',
  panel: '#07141b',
  teal: '#1f5560',
  tealLight: '#3f8d8b',
  coatDeep: '#123842',
  scarf: '#a8342f',
  scarfDeep: '#75201f',
  hair: '#2a1a17',
  hairLight: '#4d2d25',
  iron: '#3f5661',
  ironDeep: '#1d2f38',
  stone: '#132a35',
};

// The bottom band belongs to the interface: no floor prop may cross y = 596.
export const UI = {
  dialogue: { x: 40, y: 596, w: 880, h: 108 },
  pockets: { x: 940, y: 596, w: 300, h: 108 },
  chip: 56,
  chipGap: 10,
  slots: 4,
};

export const OFFICE = {
  window: { x: 700, y: 40, w: 480, h: 280 },
  desk: { x: 60, y: 372, w: 560, h: 26 },
  lantern: { x: 150, y: 284, w: 76, h: 88 },
  ledger: { x: 320, y: 90, w: 140, h: 100 },
  hatch: { x: 740, y: 496, w: 190, h: 84 },
  miraX: 600,
};

export const CELLAR = {
  stairs: { x: 60, y: 120, w: 200, h: 350 },
  safe: { x: 520, y: 250, w: 200, h: 214 },
  rope: { x: 900, y: 60, w: 120, h: 300 },
  crates: [
    { x: 382, y: 376, s: 92 },
    { x: 470, y: 418, s: 58 },
    { x: 764, y: 396, s: 70 },
  ],
  miraX: 320,
};

// A hotspot's rect is what answers the pointer; its ring is what the player sees.
export const HOTSPOTS = {
  office: [
    { id: 'lantern', rect: { x: 134, y: 266, w: 108, h: 120 }, ring: { x: 124, y: 256, w: 128, h: 140, r: 30 }, phase: 0 },
    { id: 'ledger', rect: { x: 304, y: 76, w: 172, h: 128 }, ring: { x: 296, y: 68, w: 188, h: 144, r: 22 }, phase: 2.1 },
    { id: 'hatch', rect: { x: 724, y: 484, w: 222, h: 106 }, ring: { x: 716, y: 476, w: 238, h: 114, r: 26 }, phase: 4.2 },
  ],
  cellar: [
    { id: 'stairs', rect: { x: 52, y: 112, w: 216, h: 362 }, ring: { x: 44, y: 104, w: 232, h: 378, r: 30 }, phase: 0 },
    { id: 'safe', rect: { x: 506, y: 236, w: 260, h: 250 }, ring: { x: 498, y: 228, w: 276, h: 266, r: 30 }, phase: 2.1 },
    { id: 'rope', rect: { x: 884, y: 56, w: 152, h: 318 }, ring: { x: 876, y: 48, w: 168, h: 334, r: 30 }, phase: 4.2 },
  ],
};

export const ITEMS = {
  matches: { name: 'Matchbox' },
  key: { name: 'Brass key' },
  manifest: { name: 'Manifest' },
  chart: { name: 'Tide chart' },
};

export const START_ITEMS = ['matches', 'key'];

export const LINES = {
  intro: {
    speaker: 'Mira Quill',
    text: 'The Kestrel should have rung the bell an hour ago. Light the lamp and find the ledger — I cannot see the water from here.',
  },
  dark: {
    speaker: 'Mira Quill',
    text: 'It is too dark to read a thing. There are matches in the drawer.',
  },
  matchHint: {
    speaker: 'You',
    text: 'The lantern is cold. The matchbox is in your pocket — take it in hand, then strike one.',
  },
  noMatch: {
    speaker: 'You',
    text: 'The lantern is cold, and there is nothing left in your pockets to strike.',
  },
  lamp: {
    speaker: 'Mira Quill',
    text: 'There. Now the water shows itself.',
  },
  lampNarr: {
    speaker: 'You',
    text: 'The wick catches. The office leans out of the dark, and the window turns from black to blue.',
  },
  lampAlready: {
    speaker: 'You',
    text: 'The lantern is burning steady. The wick will last the night.',
  },
  ledger: {
    speaker: 'You',
    text: "You read the ledger by lamp light: 'Ninth bell — tide 4.2 — Kestrel sighted off the point.'",
  },
  ledgerHint: {
    speaker: 'Mira Quill',
    text: 'The cellar safe takes that tide number. Take the brass key and open the hatch.',
  },
  ledgerAgain: {
    speaker: 'You',
    text: 'The same three facts in the same crabbed hand: ninth bell, tide 4.2, the Kestrel off the point.',
  },
  hatchLocked: {
    speaker: 'You',
    text: 'The hatch is locked. The brass key is in your pocket.',
  },
  hatchBare: {
    speaker: 'You',
    text: 'The hatch is locked, and there is no key in your pockets.',
  },
  keyTurns: {
    speaker: 'You',
    text: 'The key turns. The lid lifts on its hinge, and the cellar breathes cold up at you.',
  },
  cellarIntro: {
    speaker: 'You',
    text: 'Nine steps down. The tide safe squats in the dark, and the bell rope hangs still.',
  },
  cellarHint: {
    speaker: 'Mira Quill',
    text: 'The safe wants the number from the ledger. Mind the third dial — it sticks.',
  },
  safeLocked: {
    speaker: 'You',
    text: 'The dials want a number you have not read. The ledger is upstairs, by the lamp.',
  },
  safeOpen: {
    speaker: 'You',
    text: 'The dials fall into place. Inside: a folded manifest, still dry.',
  },
  chart: {
    speaker: 'You',
    text: 'A tide chart, rolled into the door pocket. You take it; it may read cleaner than the ledger.',
  },
  safeEmpty: {
    speaker: 'You',
    text: 'Nothing else in the safe but cold iron and the smell of oil.',
  },
  ropeStiff: {
    speaker: 'You',
    text: 'The rope is stiff with salt. Nothing answers it yet.',
  },
  ropePull: {
    speaker: 'You',
    text: 'You pull. Above you the bell swings once, twice — and out past the point, a lamp answers.',
  },
  stairs: {
    speaker: 'You',
    text: 'You climb back into the lamplight. The ledger is where you left it.',
  },
  endingTitle: 'THE KESTREL IS IN',
  endingLine: 'Two flashes from the point, then the long low note of the bell. She comes in on the ninth tide.',
  endingFooter: 'Tidewater Ledger — the night shift ends.',
};

// Staged states for the three captures. Each is a real state of the world, never a mock-up.
export const POSES = {
  office: {
    room: 'office',
    lanternLit: true,
    ledgerRead: true,
    hatchOpen: false,
    safeOpen: false,
    inventory: ['matches', 'key'],
    line: 'ledger',
  },
  cellar: {
    room: 'cellar',
    lanternLit: true,
    ledgerRead: true,
    hatchOpen: true,
    safeOpen: true,
    chartTaken: false,
    inventory: ['key', 'manifest'],
    line: 'safeOpen',
  },
  ending: {
    room: 'cellar',
    lanternLit: true,
    ledgerRead: true,
    hatchOpen: true,
    safeOpen: true,
    chartTaken: false,
    rangBell: true,
    ended: true,
    inventory: ['key', 'manifest'],
    line: 'ropePull',
  },
};
