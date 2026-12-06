// TIDEBOUND — the screenshot scenes behind ?shot=climax|systems|results|title. Each one
// sets up a real game state (real flags, real inventory, real dialogue) and returns the screen
// to paint, so the frame is what a real play-through looks like at that moment — the same
// seed always gives the same frame. No screenshot is staged from anything but the game's own
// state and renderer.
import { giveItem, markQuestDone, remember } from './state.js';
import { startDialogue } from './dialogue.js';
import { SCREEN_PLAY, SCREEN_RESULTS, SCREEN_TITLE } from './render.js';

/** Stage `name` on `state` and return the screen to draw. */
export function stageShot(name, state) {
  const f = state.flags;
  if (name === 'climax') {
    // The lantern room, one tide from the end: Maren asks her riddle, the oil is poured, the
    // wick is set, the sea-glass lens is fitted — only the flint is left.
    state.scene = 'lighthouse';
    state.tide = 11;
    f.bellRung = true;
    f.lureReturned = true;
    f.keyGiven = true;
    f.chantKnown = true;
    f.shellsTraded = true;
    f.logbookRead = true;
    f.lensFitted = true;
    f.oilPoured = true;
    f.wickPlaced = true;
    f.doorOpen = true;
    markQuestDone(state, 'bell');
    markQuestDone(state, 'lure');
    markQuestDone(state, 'shells');
    markQuestDone(state, 'lens');
    giveItem(state, 'flint');
    giveItem(state, 'chant');
    giveItem(state, 'key');
    remember(state, 'bram', 'Returned my lucky lure');
    remember(state, 'bram', 'Taught me the Tide Chant');
    remember(state, 'sella', 'Traded three moon-shells for lamp oil');
    remember(state, 'maren', 'Read my logbook before answering');
    remember(state, 'gull', 'Spoke to the gull');
    state.hero.x = 180;
    state.hero.tx = 180;
    state.hero.y = 570;
    state.dialogue = startDialogue(state, 'maren');
    // Maren's riddle node is the climax: the question on screen, the answer in reach.
    if (state.dialogue) state.dialogue.nodeId = 'riddle';
    state.narration = 'The lantern is ready — oil, wick, lens. Only the flint is left. One tide remains.';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'systems') {
    // The market, journal open: quests, rememberers, inventory and Sella's stall all at once.
    state.scene = 'market';
    state.tide = 5.5;
    f.bellRung = true;
    f.lureReturned = true;
    f.keyGiven = true;
    f.chantKnown = true;
    markQuestDone(state, 'bell');
    markQuestDone(state, 'lure');
    giveItem(state, 'rope');
    giveItem(state, 'shell', 2);
    giveItem(state, 'key');
    giveItem(state, 'chant');
    remember(state, 'bram', 'Returned my lucky lure');
    remember(state, 'bram', 'Taught me the Tide Chant');
    state.hero.x = 420;
    state.hero.tx = 420;
    state.hero.y = 560;
    state.journalOpen = true;
    state.narration = 'Sella trades lamp oil for three moon-shells. One more shell, and the lantern can drink.';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'results') {
    // The lit ending, ledger full: every puzzle solved, every rememberer remembering.
    state.scene = 'lighthouse';
    state.tide = 11.5;
    f.bellRung = true;
    f.lureReturned = true;
    f.keyGiven = true;
    f.chantKnown = true;
    f.shellsTraded = true;
    f.logbookRead = true;
    f.riddleAnswered = true;
    f.lensFitted = true;
    f.oilPoured = true;
    f.wickPlaced = true;
    f.lanternLit = true;
    f.gullFed = true;
    for (const q of ['bell', 'lure', 'shells', 'riddle', 'lens', 'light']) markQuestDone(state, q);
    remember(state, 'bram', 'Returned my lucky lure');
    remember(state, 'bram', 'Taught me the Tide Chant');
    remember(state, 'sella', 'Traded three moon-shells for lamp oil');
    remember(state, 'sella', 'Gave me a fresh wick');
    remember(state, 'maren', 'Read my logbook before answering');
    remember(state, 'maren', 'Answered the riddle true');
    remember(state, 'gull', 'Found me a moon-shell');
    state.stats.clicks = 47;
    state.stats.walks = 18;
    state.stats.talks = 9;
    state.ending = 'lit';
    return { screen: SCREEN_RESULTS };
  }
  // title (and anything else): the title screen over the painted quay.
  return { screen: SCREEN_TITLE };
}
