// TIDEBOUND — the three scenes: Quay, Market and Lighthouse. Each scene names its painted
// landmarks, its hotspots (what the cursor can answer), its NPCs and its exits. Drawing lives
// in render.js; puzzle meaning lives in puzzles.js; this file is only the map.
import { SCENE_LIGHTHOUSE, SCENE_MARKET, SCENE_QUAY } from './state.js';

function hotspot(id, x, y, w, h, label, verb, look, walkX, walkY) {
  return { id, x, y, w, h, label, verb, look, walkX: walkX ?? x + w / 2, walkY: walkY ?? y + h };
}

export const SCENES = {
  [SCENE_QUAY]: {
    id: SCENE_QUAY,
    name: 'The Quay',
    subtitle: 'Salt, gulls and the silent bell',
    npcs: [
      { id: 'bram', name: 'Old Bram', title: 'fisherman', x: 880, y: 545 },
      { id: 'gull', name: 'One-Eyed Gull', title: 'harbour gull', x: 150, y: 480 },
    ],
    hotspots: [
      hotspot('bell', 600, 150, 90, 170, 'Tide Bell', 'use', 'The tide bell hangs in its tower, rope rotted through. It has not rung since the storm.', 645, 560),
      hotspot('crates', 300, 470, 120, 110, 'Crates', 'take', 'Salt-caked crates from the morning catch. Something coils inside the top one.', 360, 580),
      hotspot('pools', 1030, 580, 150, 50, 'Tide Pools', 'take', 'The ebb left glassy pools between the rocks. Something glints in the shallow one.', 1100, 600),
      hotspot('rowboat', 150, 560, 170, 60, 'Wrecked Rowboat', 'take', 'An old rowboat, stove in by the storm. Green glass glitters in its ribs.', 235, 600),
      hotspot('sea', 60, 300, 1160, 130, 'The Harbour', 'look', 'Fishing boats bob at anchor, waiting for the festival fleet. The water is the colour of old glass.', 640, 560),
    ],
    exits: [
      { id: 'toMarket', to: SCENE_MARKET, x: 1210, y: 500, w: 70, h: 110, label: 'To the Market', walkX: 1230, walkY: 560 },
      { id: 'toLighthouse', to: SCENE_LIGHTHOUSE, x: 560, y: 90, w: 160, h: 60, label: 'To the Lighthouse', walkX: 640, walkY: 300, locked: (s) => !s.flags.keyGiven, lockedMsg: 'The lighthouse door is locked. Bram holds the brass key — and he has lost something he loves.' },
    ],
  },
  [SCENE_MARKET]: {
    id: SCENE_MARKET,
    name: 'The Market',
    subtitle: 'Oil, spice and festival gossip',
    npcs: [
      { id: 'sella', name: 'Sella', title: 'chandler', x: 640, y: 500 },
    ],
    hotspots: [
      hotspot('well', 180, 430, 90, 150, 'Market Well', 'take', 'The old well, bucket swaying. Something pale glints on the ledge where the tide once reached.', 225, 580),
      hotspot('board', 950, 400, 130, 130, 'Notice Board', 'look', 'FESTIVAL OF TIDES — tonight, twelfth tide. The lantern must burn, or the fleet sails dark. Signed, the Harbourmaster.', 1015, 570),
      hotspot('spices', 1120, 480, 110, 100, 'Spice Cart', 'look', 'Cinnamon, saffron and dried sea-weed, stacked in bright pyramids. The merchant hums a tide shanty.', 1170, 580),
      hotspot('stall', 560, 420, 170, 130, 'Sella\u2019s Stall', 'talk', 'Brass lamps, whale oil and braided wicks, laid out like treasure. Sella watches you with one sharp eye.', 645, 570),
    ],
    exits: [
      { id: 'toQuay', to: SCENE_QUAY, x: 10, y: 500, w: 70, h: 110, label: 'To the Quay', walkX: 40, walkY: 560 },
      { id: 'toLighthouse', to: SCENE_LIGHTHOUSE, x: 560, y: 90, w: 160, h: 60, label: 'To the Lighthouse', walkX: 640, walkY: 300, locked: (s) => !s.flags.keyGiven, lockedMsg: 'The lighthouse door is locked. Bram holds the brass key — and he has lost something he loves.' },
    ],
  },
  [SCENE_LIGHTHOUSE]: {
    id: SCENE_LIGHTHOUSE,
    name: 'The Lighthouse',
    subtitle: 'Cold stone, and a ghost who remembers',
    npcs: [
      { id: 'maren', name: 'Maren', title: 'the keeper\u2019s ghost', x: 640, y: 400 },
    ],
    hotspots: [
      hotspot('lantern', 580, 130, 120, 170, 'The Lantern', 'use', 'The great lantern, dark and cold. Its lens is cracked; its wick is dry; its oil is gone. It waits for a keeper.', 640, 540),
      hotspot('logbook', 380, 500, 110, 80, 'Logbook', 'look', 'Maren\u2019s logbook, open on the last page. Her handwriting, faded but firm.', 435, 580),
      hotspot('gears', 940, 470, 130, 110, 'Gearworks', 'look', 'Brass gears that turn the lens, still and patient. They only move when the light burns.', 1000, 580),
      hotspot('steps', 180, 560, 150, 60, 'Lighthouse Steps', 'take', 'Worn stone steps. A shell and a spark-stone lie where the tide once climbed them.', 255, 600),
      hotspot('window', 1050, 200, 150, 120, 'Sea Window', 'look', 'Through the salt-streaked glass: the whole harbour, the fleet, the festival waiting for its light.', 1120, 560),
    ],
    exits: [
      { id: 'toQuay', to: SCENE_QUAY, x: 10, y: 500, w: 70, h: 110, label: 'Down to the Quay', walkX: 40, walkY: 560 },
    ],
  },
};

export function sceneOf(state) {
  return SCENES[state.scene];
}

/** Find the hotspot (or NPC, or exit) under a point, in click priority order. */
export function pickAt(state, x, y) {
  const scene = sceneOf(state);
  for (const npc of scene.npcs) {
    if (Math.abs(x - npc.x) < 46 && y > npc.y - 110 && y < npc.y + 16) return { kind: 'npc', npc };
  }
  for (const exit of scene.exits) {
    if (x >= exit.x && x <= exit.x + exit.w && y >= exit.y && y <= exit.y + exit.h) return { kind: 'exit', exit };
  }
  for (const hs of scene.hotspots) {
    if (x >= hs.x && x <= hs.x + hs.w && y >= hs.y && y <= hs.y + hs.h) return { kind: 'hotspot', hotspot: hs };
  }
  return null;
}
