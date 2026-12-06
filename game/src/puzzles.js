// TIDEBOUND — puzzles: what happens when Wren looks, takes, talks or uses. Every puzzle is
// solved from the story, never by combining everything with everything: each hotspot answers
// only the one or two things that make sense for it, and says why the rest do not.
import { endGame, giveItem, hasItem, markQuestDone, remember, spendTide, takeItem } from './state.js';
import { TIDES_TOTAL, VERB_LOOK, VERB_TAKE, VERB_TALK, VERB_USE } from './config.js';
import { startDialogue } from './dialogue.js';

function narrate(state, text) {
  state.narration = text;
  state.narrationUntil = state.time + 6;
}

/** The tide advances after a puzzle step; when it runs out before the lantern burns, the dark ending. */
function afterAction(state) {
  if (state.flags.lanternLit || state.ending) return;
  if (state.tide >= TIDES_TOTAL) {
    endGame(state, 'dark');
    narrate(state, 'The twelfth tide turns. The fleet sails out into the dark — and the lantern never burned.');
  }
}

function lightLantern(state) {
  const f = state.flags;
  if (!f.oilPoured) return 'The lantern is dry. It needs lamp oil first.';
  if (!f.wickPlaced) return 'There is no wick to catch the flame. Sella sells fresh wicks.';
  if (!f.lensFitted) return 'The lens is cracked — the light would scatter uselessly. It needs the sea-glass lens.';
  f.lanternLit = true;
  markQuestDone(state, 'light');
  endGame(state, 'lit');
  return 'The flint strikes — the wick catches — and the lantern BLOOMS. Gold light pours over the harbour, and the festival fleet sounds its horns. The tide itself seems to cheer.';
}

/**
 * Act on a hotspot with a verb (and, for USE, the selected inventory item). Returns nothing;
 * the state carries the narration, the dialogue and any ending.
 */
export function actOnHotspot(state, hotspot, verb, itemId = null) {
  const f = state.flags;
  state.stats.clicks += 1;

  if (verb === VERB_LOOK) {
    narrate(state, hotspot.look);
    return;
  }

  if (verb === VERB_TALK) {
    narrate(state, `${hotspot.label} has nothing to say. It is a thing, not a person — though on Kestrel Rock, the line is thin.`);
    return;
  }

  if (verb === VERB_TAKE) {
    switch (hotspot.id) {
      case 'crates':
        if (hasItem(state, 'rope')) narrate(state, 'The crates hold nothing more but salt and old nets.');
        else { giveItem(state, 'rope'); narrate(state, 'You pull a coil of salt-stiff rope from the crates. It will ring a bell.'); }
        return;
      case 'pools':
        if (!f.lureFound) {
          f.lureFound = true;
          giveItem(state, 'lure');
          narrate(state, 'A glint of brass in the shallow pool — Bram\u2019s lucky lure, lost to the tide this morning!');
        } else if (!f.poolsShellTaken) {
          f.poolsShellTaken = true;
          giveItem(state, 'shell');
          narrate(state, 'A moon-shell, pale as the moon itself, lying in the shallow pool.');
        } else narrate(state, 'Only seawater and small crabs now. The pool has given all it had.');
        return;
      case 'rowboat':
        if (hasItem(state, 'seaglass')) narrate(state, 'The wreck holds nothing but splinters and salt now.');
        else { giveItem(state, 'seaglass'); narrate(state, 'Green sea-glass, polished by years of tide into a perfect lens. The sea is a better glazier than any in town.'); }
        return;
      case 'well':
        if (f.wellShellTaken) narrate(state, 'The bucket sways. Nothing more glints on the ledge.');
        else { f.wellShellTaken = true; giveItem(state, 'shell'); narrate(state, 'A moon-shell on the well\u2019s ledge, left by a tide that once reached this high.'); }
        return;
      case 'steps':
        if (!f.flintFound) { f.flintFound = true; giveItem(state, 'flint'); narrate(state, 'A spark-stone — flint — wedged between the steps. And beside it, a moon-shell.'); giveItem(state, 'shell'); }
        else narrate(state, 'Worn stone, salt and gull feathers. Nothing more.');
        return;
      case 'logbook':
        if (f.logbookRead) narrate(state, 'The last page, in Maren\u2019s hand: \u201CThe tide carries all, and keeps nothing. Sing to it, and it sings back.\u201D');
        else {
          f.logbookRead = true;
          remember(state, 'maren', 'Read my logbook before answering');
          narrate(state, 'You read the logbook. Last page: \u201CThe tide carries all, and keeps nothing. Sing to it, and it sings back.\u201D Maren\u2019s riddle, surely, has the tide for its answer.');
        }
        return;
      default:
        narrate(state, `There is nothing to take from the ${hotspot.label.toLowerCase()}.`);
        return;
    }
  }

  if (verb === VERB_USE) {
    if (!itemId) { narrate(state, 'Use what? Choose something from your keepsakes first — click it in the strip below.'); return; }
    switch (hotspot.id) {
      case 'bell':
        if (itemId === 'rope') {
          if (f.bellRung) narrate(state, 'The bell already rings out over the harbour. The whole quay is awake.');
          else {
            f.bellRung = true;
            markQuestDone(state, 'bell');
            spendTide(state, 0.5);
            narrate(state, 'You thread the rope and pull — DONG! The tide bell rings out over the harbour, and every gull takes flight at once.');
            afterAction(state);
          }
        } else narrate(state, `The ${itemId} will not ring the bell. It needs a rope to pull.`);
        return;
      case 'lantern': {
        if (itemId === 'oil') {
          if (f.oilPoured) narrate(state, 'The lantern\u2019s reservoir is already full of oil.');
          else { f.oilPoured = true; takeItem(state, 'oil'); spendTide(state, 0.5); narrate(state, 'You pour the whale oil into the lantern\u2019s reservoir. It glints, ready.'); afterAction(state); }
        } else if (itemId === 'wick') {
          if (f.wickPlaced) narrate(state, 'The wick is already set, trimmed and waiting.');
          else { f.wickPlaced = true; takeItem(state, 'wick'); spendTide(state, 0.5); narrate(state, 'You set the fresh wick and trim it to the lantern\u2019s measure.'); afterAction(state); }
        } else if (itemId === 'seaglass') {
          if (f.lensFitted) narrate(state, 'The sea-glass lens is already fitted, green and true.');
          else {
            f.lensFitted = true; takeItem(state, 'seaglass'); markQuestDone(state, 'lens'); spendTide(state, 0.5);
            narrate(state, 'The sea-glass slides into the cracked frame and seats with a soft click. The lens is whole again.');
            afterAction(state);
          }
        } else if (itemId === 'flint') {
          spendTide(state, 0.5);
          narrate(state, lightLantern(state));
          afterAction(state);
        } else if (itemId === 'chant') {
          if (f.lanternLit) narrate(state, 'You sing the Tide Chant. The flame burns a little brighter, and somewhere below, the tide answers.');
          else narrate(state, 'You sing the Tide Chant to the cold lantern. Nothing answers — yet. Light it first, and the chant will hold the flame.');
        } else narrate(state, `That does not belong on the lantern.`);
        return;
      }
      default:
        narrate(state, `The ${itemId} does nothing here. Some puzzles want a story, not a combination.`);
        return;
    }
  }
}

/** Talk to an NPC: opens their dialogue (which remembers what you did). */
export function talkTo(state, npc) {
  const dialogue = startDialogue(state, npc.id);
  if (dialogue) state.dialogue = dialogue;
  else narrate(state, `${npc.name} has nothing more to say right now.`);
}

/** Try to walk through an exit; locked exits explain themselves. */
export function tryExit(state, exit) {
  if (exit.locked && exit.locked(state)) {
    narrate(state, exit.lockedMsg);
    return false;
  }
  state.scene = exit.to;
  state.hero.x = exit.to === 'quay' ? 150 : exit.to === 'market' ? 1200 : 640;
  state.hero.tx = state.hero.x;
  state.hero.walking = false;
  state.dialogue = null;
  state.journalOpen = false;
  narrate(state, exit.to === 'lighthouse' ? 'Cold stone, salt air, and the smell of old lamp oil. The lantern waits above.' : exit.to === 'market' ? 'The market hums with festival trade.' : 'Gulls, salt, and the silent bell. The quay waits.');
  return true;
}
