// TIDEBOUND — the game state: where Wren is, what she carries, what the four rememberers
// remember, which puzzles are solved, and how much tide is left. One job: the truth of the
// game, with no drawing and no input in it.
import { ITEMS, QUESTS, TIDES_TOTAL } from './config.js';

export const SCENE_QUAY = 'quay';
export const SCENE_MARKET = 'market';
export const SCENE_LIGHTHOUSE = 'lighthouse';

// The four rememberers. Each keeps one line about what Wren did — the dialogue module reads
// these, so an NPC who was helped answers differently from one who was ignored.
export const NPCS = ['bram', 'sella', 'maren', 'gull'];

export function createState(seed) {
  return {
    seed,
    scene: SCENE_QUAY,
    // Wren's position and walk target, in scene pixels.
    hero: { x: 220, y: 560, tx: 220, walking: false, face: 1 },
    // Tide clock: 0 at dawn, TIDES_TOTAL when the festival fleet sails.
    tide: 0,
    // Inventory: item id -> count. The chant is knowledge, kept in the same strip.
    inventory: {},
    selectedItem: null,
    // Puzzle flags, one per quest id plus the small truths puzzles hinge on.
    flags: {
      bellRung: false,
      lureReturned: false,
      shellsTraded: false,
      logbookRead: false,
      riddleAnswered: false,
      lensFitted: false,
      wickPlaced: false,
      oilPoured: false,
      lanternLit: false,
      gullFed: false,
      chantKnown: false,
      keyGiven: false,
      flintFound: false,
      doorOpen: false,
    },
    // NPC memory: each rememberer stores what Wren did for (or to) them.
    memory: {
      bram: [],
      sella: [],
      maren: [],
      gull: [],
    },
    // Quest states: 'open' | 'done'. Solved count is the score's backbone.
    quests: Object.fromEntries(QUESTS.map((q) => [q.id, 'open'])),
    // Dialogue: which NPC (or null) is talking, and which line node is showing.
    dialogue: null,
    // Journal open, and the last hint shown.
    journalOpen: false,
    // Floating narration line shown above the inventory strip.
    narration: 'The tide bell hangs silent. The festival fleet sails at the twelfth tide.',
    narrationUntil: 0,
    // Endings: 'lit' | 'dark' once the game ends, plus the stats the results screen reads.
    ending: null,
    stats: { clicks: 0, walks: 0, talks: 0, puzzlesSolved: 0, tidesUsed: 0 },
    // Ambient animation clock, seconds since the scene opened.
    time: 0,
    // Which hotspot the mouse is over, for the cursor label.
    hover: null,
    // Last used item + hotspot, for the "that doesn't work" line.
    lastMismatch: null,
  };
}

export function hasItem(state, id) {
  return (state.inventory[id] ?? 0) > 0;
}

export function giveItem(state, id, count = 1) {
  state.inventory[id] = (state.inventory[id] ?? 0) + count;
}

export function takeItem(state, id, count = 1) {
  const left = (state.inventory[id] ?? 0) - count;
  if (left <= 0) delete state.inventory[id];
  else state.inventory[id] = left;
}

export function inventoryList(state) {
  return Object.keys(ITEMS)
    .filter((id) => hasItem(state, id))
    .map((id) => ({ ...ITEMS[id], count: state.inventory[id] }));
}

/** Record that a rememberer saw something, and keep their memory short and readable. */
export function remember(state, npc, line) {
  if (!state.memory[npc].includes(line)) state.memory[npc].push(line);
}

export function markQuestDone(state, id) {
  if (state.quests[id] !== 'done') {
    state.quests[id] = 'done';
    state.stats.puzzlesSolved += 1;
  }
}

export function solvedCount(state) {
  return Object.values(state.quests).filter((q) => q === 'done').length;
}

/** Spend tide. Returns true while there is tide left to spend. */
export function spendTide(state, amount) {
  state.tide = Math.min(TIDES_TOTAL, state.tide + amount);
  state.stats.tidesUsed = state.tide;
  return state.tide < TIDES_TOTAL;
}

export function tideLeft(state) {
  return TIDES_TOTAL - state.tide;
}

export function isGameOver(state) {
  return state.ending !== null;
}

/** End the game with an ending id; the results screen reads stats from the state. */
export function endGame(state, ending) {
  state.ending = ending;
  state.dialogue = null;
  state.journalOpen = false;
}
