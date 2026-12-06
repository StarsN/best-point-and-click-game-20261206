// TIDEBOUND — constants: canvas, tide clock, verbs, palette and the numbers the title counts.
// One job: every tunable number in one place so puzzles, scenes and the renderer agree.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The play field: the painted scene lives between the top HUD bar and the inventory strip.
export const HUD_H = 64;
export const INV_H = 96;
export const SCENE_TOP = HUD_H;
export const SCENE_BOTTOM = VIEW_H - INV_H;
export const GROUND_Y = 596;

// The tide festival begins at the twelfth tide. Every walk costs a little tide, every puzzle
// solved costs a little more; the lantern must be lit before the clock runs out.
export const TIDES_TOTAL = 12;
export const TIDE_COST_WALK = 0.25;
export const TIDE_COST_PUZZLE = 0.5;

// Click verbs: the cursor always says what the click will answer with.
export const VERB_LOOK = 'look';
export const VERB_TALK = 'talk';
export const VERB_TAKE = 'take';
export const VERB_USE = 'use';
export const VERB_WALK = 'walk';

// Walk speed in pixels per second, and how close is close enough to act.
export const WALK_SPEED = 260;
export const ARRIVE_DIST = 26;

// The numbers the entry title counts — kept here so the title, the journal and the results
// screen can never disagree with the game.
export const COUNTS = {
  scenes: 3,
  puzzles: 6,
  rememberers: 4,
  keepsakes: 9,
  tides: 12,
  endings: 2,
  spokenLines: 24,
};

// Painted dusk palette: one voice across all three scenes — deep teal sea, amber lantern light,
// salt-white gulls, rust-red roofs.
export const PALETTE = {
  skyTop: '#1d2b4d',
  skyMid: '#3a4a6e',
  skyLow: '#c97e4e',
  seaDeep: '#12303e',
  seaLight: '#2e6b7a',
  sand: '#c9a86a',
  stone: '#6b6a72',
  wood: '#7a5230',
  woodDark: '#4c3018',
  lantern: '#ffb347',
  lanternHot: '#ffe9a8',
  ink: '#101623',
  parchment: '#f2e3c2',
  parchmentDark: '#d9c49a',
  teal: '#2e6b7a',
  rust: '#b5502e',
  moss: '#5d7a4a',
  ghost: '#bfe3e0',
  hero: '#e86a4a',
  heroDark: '#8c2f1d',
};

// Inventory item definitions, in strip order. `knowledge` items are things Wren knows, not holds.
export const ITEMS = {
  rope: { id: 'rope', name: 'Coiled Rope', blurb: 'Salt-stiff hemp, strong enough to ring a bell.', icon: 'rope' },
  lure: { id: 'lure', name: 'Brass Lure', blurb: 'Bram\u2019s lucky lure, lost to the tide pools.', icon: 'lure' },
  key: { id: 'key', name: 'Brass Key', blurb: 'Opens the lighthouse door. Bram pressed it into your hand.', icon: 'key' },
  shell: { id: 'shell', name: 'Moon-Shell', blurb: 'A shell that holds the moon. Sella will trade for three.', icon: 'shell', stack: true },
  oil: { id: 'oil', name: 'Lamp Oil', blurb: 'Whale oil, clear as gin. The lantern drinks it.', icon: 'oil' },
  flint: { id: 'flint', name: 'Flint & Steel', blurb: 'Sparks on the first strike, if your hands are dry.', icon: 'flint' },
  seaglass: { id: 'seaglass', name: 'Sea-Glass Lens', blurb: 'A green shard the sea polished into a lens.', icon: 'lens' },
  wick: { id: 'wick', name: 'Fresh Wick', blurb: 'Braided cotton, cut to the lantern\u2019s measure.', icon: 'wick' },
  chant: { id: 'chant', name: 'Tide Chant', blurb: 'Bram\u2019s chant. Sung, the tide listens.', knowledge: true, icon: 'chant' },
};

// Quest journal entries, in story order. Each tracks one puzzle's state.
export const QUESTS = [
  { id: 'bell', title: 'Wake the Tide Bell', hint: 'The bell hangs silent on the quay. Something must pull its rope.' },
  { id: 'lure', title: 'Bram\u2019s Lost Lure', hint: 'Bram lost his lucky lure to the tide pools. Find it, and he will owe you.' },
  { id: 'shells', title: 'Three Moon-Shells', hint: 'Sella trades lamp oil for three moon-shells. They glint where the tide leaves them.' },
  { id: 'riddle', title: 'The Keeper\u2019s Riddle', hint: 'Maren\u2019s ghost guards the lantern room. Her logbook holds the answer she wants.' },
  { id: 'lens', title: 'A Lens for the Light', hint: 'The lantern lens is cracked. The sea polishes glass better than any glazier.' },
  { id: 'light', title: 'Light the Lantern', hint: 'Oil, wick, flint and lens — before the twelfth tide, or the festival sails without light.' },
];
