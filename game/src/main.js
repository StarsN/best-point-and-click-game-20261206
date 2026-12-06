// TIDEBOUND — boot and the one loop. Clicking walks Wren to the thing first and uses it on
// arrival (walking and using answer at once); right-click looks; a keepsake selected in the
// strip is used on the next hotspot. The game moves between three screens: title, play and
// results. ?seed=N fixes the gulls and waves. ?shot=climax|systems|results|title (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { GROUND_Y, INV_H, TIDE_COST_WALK, VERB_LOOK, VERB_TAKE, VERB_TALK, VERB_USE, VIEW_H, VIEW_W } from './config.js';
import { createRandom } from './random.js';
import { createState, endGame, hasItem, spendTide } from './state.js';
import { sceneOf, pickAt } from './scenes.js';
import { actOnHotspot, talkTo, tryExit } from './puzzles.js';
import { chooseDialogue, currentNode } from './dialogue.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE, dialogueChoiceRows } from './render.js';
import { stageShot } from './shots.js';
import { sounds, startAmbience, toggleMute } from './audio.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const WALK_SPEED = 260;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(seed);
const random = createRandom(seed);
const renderer = createRenderer(canvas);

// A pending action: what Wren will do when she arrives where she is walking to.
let pending = null;

function narrate(text) {
  state.narration = text;
  state.narrationUntil = state.time + 6;
}

function walkTo(x, y, action) {
  const tx = Math.max(30, Math.min(VIEW_W - 30, x));
  state.hero.tx = tx;
  state.hero.walking = true;
  state.hero.face = tx >= state.hero.x ? 1 : -1;
  pending = action ?? null;
  if (action) state.stats.walks += 1;
}

function arrive() {
  state.hero.walking = false;
  const action = pending;
  pending = null;
  if (!action) return;
  spendTide(state, TIDE_COST_WALK);
  if (state.tide >= TIDES_TOTAL && !state.flags.lanternLit && !state.ending) {
    endGame(state, 'dark');
    return;
  }
  if (state.ending) return;
  if (action.kind === 'hotspot') actOnHotspot(state, action.hotspot, action.verb, action.itemId);
  else if (action.kind === 'npc') talkTo(state, action.npc);
  else if (action.kind === 'exit') tryExit(state, action.exit);
  if (state.ending) return;
  if (state.flags.lanternLit) sounds.lit();
  else if (action.kind === 'hotspot' && action.verb === VERB_TAKE) sounds.pickup();
  else sounds.click();
}

function stepWorld(dt) {
  state.time += dt;
  if (state.hero.walking) {
    const dx = state.hero.tx - state.hero.x;
    const step = WALK_SPEED * dt;
    if (Math.abs(dx) <= step) {
      state.hero.x = state.hero.tx;
      arrive();
    } else {
      state.hero.x += Math.sign(dx) * step;
      if (Math.floor(state.time * 6) !== Math.floor((state.time - dt) * 6)) sounds.step();
    }
  }
  if (state.narrationUntil && state.time > state.narrationUntil) {
    state.narration = '';
    state.narrationUntil = 0;
  }
}

function runShot(name) {
  const staged = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, staged.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    screen = SCREEN_PLAY;
    startAmbience();
    announce('Playing. The lantern is dark; the fleet sails at the twelfth tide.');
  }

  function inventoryHit(x, y) {
    if (y < VIEW_H - INV_H + 14 || y > VIEW_H - 14) return -1;
    const items = Object.keys(state.inventory);
    for (let i = 0; i < items.length; i += 1) {
      const ix = 150 + i * 92;
      if (x >= ix && x <= ix + 82) return i;
    }
    return -1;
  }

  function handleClick(click) {
    const { x, y } = click;
    if (screen === SCREEN_TITLE) {
      sounds.click();
      startGame();
      return;
    }
    if (screen === SCREEN_RESULTS) {
      // A fresh tide: a new game, but the rememberers keep their memories.
      const mem = state.memory;
      const fresh = createState(seed);
      fresh.memory = mem;
      Object.assign(state, fresh);
      state.hero.x = 220;
      state.hero.tx = 220;
      screen = SCREEN_TITLE;
      announce('TIDEBOUND. Press Space or click to start.');
      return;
    }
    // Dialogue open: number keys and clicks on choice rows answer. The rows are the ones the
    // renderer just drew, so a click can never land on the wrong line.
    if (state.dialogue) {
      const rows = dialogueChoiceRows();
      for (const row of rows) {
        if (x >= 284 && x <= 1000 && y >= row.y - 13 && y <= row.y + 13) {
          sounds.click();
          chooseDialogue(state, state.dialogue, row.index);
          return;
        }
      }
      if (y < 400) {
        state.dialogue = null;
      }
      return;
    }
    // Journal open: any click closes it.
    if (state.journalOpen) {
      state.journalOpen = false;
      return;
    }
    // Inventory strip: select or deselect a keepsake.
    const invIndex = inventoryHit(x, y);
    if (invIndex >= 0) {
      const id = Object.keys(state.inventory)[invIndex];
      state.selectedItem = state.selectedItem === id ? null : id;
      sounds.click();
      return;
    }
    // Clicking a panel is not walking: the quest and memory panels are read-only.
    if ((x < 210 && y > 70 && y < 300) || (x > 1070 && y > 70 && y < 300)) return;
    // Hotspots, NPCs and exits: walk there first, then act.
    const picked = pickAt(state, x, y);
    if (picked) {
      if (picked.kind === 'npc') {
        walkTo(picked.npc.x + (picked.npc.x > state.hero.x ? -70 : 70), GROUND_Y - 30, { kind: 'npc', npc: picked.npc });
      } else if (picked.kind === 'exit') {
        walkTo(picked.exit.walkX, picked.exit.walkY, { kind: 'exit', exit: picked.exit });
      } else {
        const hs = picked.hotspot;
        const verb = click.button === 2 ? VERB_LOOK : state.selectedItem ? VERB_USE : hs.verb;
        const itemId = verb === VERB_USE ? state.selectedItem : null;
        if (verb === VERB_TALK) {
          walkTo(hs.walkX, hs.walkY, { kind: 'hotspot', hotspot: hs, verb, itemId });
        } else {
          walkTo(hs.walkX, hs.walkY, { kind: 'hotspot', hotspot: hs, verb, itemId });
        }
        if (verb === VERB_USE) state.selectedItem = null;
      }
      return;
    }
    // Empty ground: just walk.
    if (y > 64 && y < VIEW_H - INV_H) {
      walkTo(x, Math.min(y, GROUND_Y), null);
    }
  }

  function handleKeys() {
    for (const key of input.takeKeys()) {
      if (screen === SCREEN_TITLE && (key === ' ' || key === 'enter')) {
        startGame();
        continue;
      }
      if (screen === SCREEN_PLAY) {
        if (key === 'j') {
          state.journalOpen = !state.journalOpen;
          sounds.click();
        } else if (key === 'm') {
          const muted = toggleMute();
          narrate(muted ? 'Sound off.' : 'Sound on.');
        } else if (key === 'escape') {
          state.dialogue = null;
          state.journalOpen = false;
          state.selectedItem = null;
        } else if (state.dialogue) {
          const n = Number.parseInt(key, 10);
          if (n >= 1 && n <= currentNode(state.dialogue).choices.length) {
            sounds.click();
            chooseDialogue(state, state.dialogue, n - 1);
          }
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    for (const click of input.takeClicks()) handleClick(click);
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        stepWorld(STEP);
        accumulator -= STEP;
        if (state.ending) {
          screen = SCREEN_RESULTS;
          if (state.ending === 'lit') sounds.lit();
          announce(state.ending === 'lit' ? 'The lantern burns. The festival is saved.' : 'The twelfth tide turned. The lantern never burned.');
          break;
        }
      }
    } else {
      accumulator = 0;
      state.time += 1 / 60;
    }
    // Hover: what the cursor is over, for the verb label and the pointer cursor.
    const m = input.mouse();
    state.hover = m.inside && screen === SCREEN_PLAY && !state.dialogue && !state.journalOpen
      ? pickAt(state, m.x, m.y)
      : null;
    input.setCursor(state.hover);
    renderer.draw(state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('TIDEBOUND. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
