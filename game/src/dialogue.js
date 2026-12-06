// TIDEBOUND — dialogue: what the four rememberers say, and how what they remember changes
// it. Bram, Sella and Maren each keep a memory of what Wren did; the gull keeps one too.
// Every node is { speaker, text, choices[] }; a choice may carry `apply(state)` and a `goto`.
// The count of spoken lines across these trees is the 24 the title counts.
import { giveItem, hasItem, markQuestDone, remember, takeItem } from './state.js';

function end(text) {
  return { text, choices: [{ label: '(Leave)', goto: null }] };
}

// ---------------------------------------------------------------- Bram, the fisherman
function bramNodes(state) {
  const f = state.flags;
  const mem = state.memory.bram;
  if (!f.lureReturned && hasItem(state, 'lure')) {
    return {
      start: {
        speaker: 'Bram',
        text: 'That glint — is that my lure? My lucky brass lure, the one the tide stole off me this morning!',
        choices: [
          {
            label: '\u201CGive him the lure.\u201D',
            goto: 'lureBack',
            apply(s) {
              takeItem(s, 'lure');
              s.flags.lureReturned = true;
              s.flags.keyGiven = true;
              s.flags.chantKnown = true;
              giveItem(s, 'key');
              giveItem(s, 'chant');
              remember(s, 'bram', 'Returned my lucky lure');
              remember(s, 'bram', 'Taught me the Tide Chant');
              markQuestDone(s, 'lure');
              s.narration = 'Bram presses the brass key into your hand — and teaches you the Tide Chant.';
            },
          },
          { label: '\u201CNot yet. Keep it.\u201D', goto: null },
        ],
      },
      lureBack: end('Bram clasps the lure like a lost child. \u201CThe lighthouse door key is yours, girl. And the chant — sing it at the lantern and the tide will listen. Maren taught it to me, long ago.\u201D'),
    };
  }
  if (f.lureReturned) {
    return {
      start: {
        speaker: 'Bram',
        text: mem.includes('Returned my lucky lure')
          ? 'There\u2019s my girl — the one who gave a fisherman his luck back. The lantern still waits, mind. Twelve tides, and the fleet sails.'
          : 'The lantern still waits, girl. Twelve tides, and the fleet sails.',
        choices: [
          { label: '\u201CAsk about the moon-shells.\u201D', goto: 'shells' },
          { label: '\u201CAsk about Maren.\u201D', goto: 'maren' },
          { label: '\u201CLeave him to his mending.\u201D', goto: null },
        ],
      },
      shells: end('Bram squints at the pools. \u201CMoon-shells glint where the tide leaves them — the quay pools, the market well, the lighthouse steps. Sella trades lamp oil for three. She always did.\u201D'),
      maren: end('Bram doffs his cap. \u201CMaren kept that light forty years. Her ghost still minds the lantern room — read her logbook before you answer her riddle, or she\u2019ll know you didn\u2019t.\u201D'),
    };
  }
  return {
    start: {
      speaker: 'Bram',
      text: 'You\u2019re Maren\u2019s girl, aren\u2019t you? The lantern\u2019s dark, the bell\u2019s silent, and the fleet sails at the twelfth tide. A bad morning to be the keeper\u2019s apprentice.',
      choices: [
        { label: '\u201CWhy is the bell silent?\u201D', goto: 'bell' },
        { label: '\u201CWhat did you lose?\u201D', goto: 'lost' },
        { label: '\u201CLeave him to his mending.\u201D', goto: null },
      ],
    },
    bell: end('Bram jerks a thumb at the bell tower. \u201CRope rotted through in the storm. There\u2019s a coil in the crates, if the gulls haven\u2019t nested in it. Ring that bell and the whole quay wakes up.\u201D'),
    lost: end('Bram pats his empty tackle box. \u201CMy lucky brass lure — the tide took it this morning, down by the pools. A fisherman without his lure is just a man getting wet.\u201D'),
  };
}

// ---------------------------------------------------------------- Sella, the chandler
function sellaNodes(state) {
  const f = state.flags;
  const shells = state.inventory.shell ?? 0;
  if (!f.shellsTraded && shells >= 3) {
    return {
      start: {
        speaker: 'Sella',
        text: 'Three moon-shells, shining in your pocket like small moons. Sella\u2019s lamp oil is yours for them — fair trade, festival day.',
        choices: [
          {
            label: '\u201CTrade three shells for lamp oil.\u201D',
            goto: 'traded',
            apply(s) {
              takeItem(s, 'shell', 3);
              giveItem(s, 'oil');
              s.flags.shellsTraded = true;
              remember(s, 'sella', 'Traded three moon-shells for lamp oil');
              markQuestDone(s, 'shells');
              s.narration = 'Sella pours the whale oil into your flask. It smells of the deep sea.';
            },
          },
          { label: '\u201CNot yet. Keep the shells.\u201D', goto: null },
        ],
      },
      traded: end('Sella stoppers your flask with a practiced twist. \u201COil for the lantern, girl — and mind the wick. A dry wick drinks oil and gives back smoke.\u201D'),
    };
  }
  if (f.shellsTraded && !hasItem(state, 'wick')) {
    const bramHelped = state.memory.bram.includes('Returned my lucky lure');
    const shells = state.inventory.shell ?? 0;
    return {
      start: {
        speaker: 'Sella',
        text: bramHelped
          ? 'Bram told me what you did for him. A girl who returns a fisherman\u2019s luck deserves a fresh wick — take it, and light that lantern.'
          : 'A fresh wick? One moon-shell, festival price. Bram\u2019s girl gets the honest rate, no lower.',
        choices: bramHelped || shells >= 1
          ? [
              {
                label: '\u201CTake the wick.\u201D',
                goto: 'wick',
                apply(s) {
                  if (!s.memory.bram.includes('Returned my lucky lure')) takeItem(s, 'shell', 1);
                  giveItem(s, 'wick');
                  remember(s, 'sella', 'Gave me a fresh wick');
                  s.narration = 'A braided cotton wick, cut to the lantern\u2019s measure.';
                },
              },
              { label: '\u201CNot now.\u201D', goto: null },
            ]
          : [
              { label: '\u201CI have no shell to pay with.\u201D', goto: 'cantPay' },
              { label: '\u201CNot now.\u201D', goto: null },
            ],
      },
      wick: end('Sella presses the wick into your palm. \u201CBraided cotton, festival quality. The lantern will burn clean with this one.\u201D'),
      cantPay: end('Sella shakes her head, not unkindly. \u201COne moon-shell, girl. They glint where the tide leaves them — quay pools, market well, lighthouse steps. Or do Bram a kindness, and I\u2019ll do you one.\u201D'),
    };
  }
  return {
    start: {
      speaker: 'Sella',
      text: shells > 0
        ? `Sella counts your shells with one raised eyebrow. \u201C${shells} moon-shell${shells > 1 ? 's' : ''} — I need three for the lamp oil. They glint where the tide leaves them.\u201D`
        : 'Sella polishes a brass lamp. \u201CLamp oil, girl? Three moon-shells, that\u2019s the price — they glint where the tide leaves them. Quay pools, market well, lighthouse steps.',
      choices: [
        { label: '\u201CAsk where the shells hide.\u201D', goto: 'where' },
        { label: '\u201CAsk about the lantern.\u201D', goto: 'lantern' },
        { label: '\u201CLeave the stall.\u201D', goto: null },
      ],
    },
    where: end('Sella ticks them off on her fingers. \u201COne in the quay tide pools, one down the market well — mind the bucket — and one on the lighthouse steps. The sea is tidy about its gifts.\u201D'),
    lantern: end('Sella lowers her voice. \u201CThe lens is cracked, girl. The sea polishes glass better than any glazier — look for green sea-glass where the old rowboat wrecked.\u201D'),
  };
}

// ---------------------------------------------------------------- Maren, the keeper's ghost
function marenNodes(state) {
  const f = state.flags;
  if (f.riddleAnswered) {
    return {
      start: end('Maren\u2019s ghost glows a little warmer. \u201CYou answered true, and you read my logbook first — a keeper reads before she speaks. Light the lantern, girl. I\u2019ll hold the wind for you.\u201D'),
    };
  }
  const readFirst = f.logbookRead;
  return {
    start: {
      speaker: 'Maren',
      text: readFirst
        ? 'The ghost of Keeper Maren studies you. \u201CYou read my logbook. Then you already know what I am about to ask. Answer me this —\u201D'
        : 'The ghost of Keeper Maren drifts before the dark lantern. \u201CNo keeper lights my lantern without answering me. Answer me this —\u201D',
      choices: [{ label: '\u201CHear the riddle.\u201D', goto: 'riddle' }],
    },
    riddle: {
      speaker: 'Maren',
      text: '\u201CI am sung at dawn and drowned at dusk. I carry the fleet, but I hold no hull. I am older than the lighthouse and younger than the morning. What am I?\u201D',
      choices: [
        {
          label: '\u201CThe tide.\u201D',
          goto: 'right',
          apply(s) {
            s.flags.riddleAnswered = true;
            remember(s, 'maren', 'Answered the riddle true');
            markQuestDone(s, 'riddle');
            s.narration = 'Maren smiles, and the lantern room seems a little less cold.';
          },
        },
        { label: '\u201CThe lantern.\u201D', goto: 'wrong' },
        { label: '\u201CThe wind.\u201D', goto: 'wrong' },
        ...(readFirst ? [] : [{ label: '\u201CI need to read your logbook first.\u201D', goto: null }]),
      ],
    },
    right: end('Maren\u2019s ghost bows, and the cold lifts from the room. \u201CThe tide, yes. Forty years I kept this light, and the tide kept me. Light it, girl — and sing the chant if the flame falters.\u201D'),
    wrong: end('The ghost shakes her head, and the lantern room grows colder. \u201CNo. Read my logbook, girl — the answer is written in my own hand, on the last page.\u201D'),
  };
}

// ---------------------------------------------------------------- The one-eyed gull
function gullNodes(state) {
  const talks = state.memory.gull.filter((m) => m === 'Spoke to the gull').length;
  if (talks >= 2 && !state.flags.gullFed) {
    return {
      start: {
        speaker: 'Gull',
        text: 'The one-eyed gull cocks its head. You have spoken to it twice now, and gulls remember kindness. It hops to a crack in the quay and pecks — a moon-shell!',
        choices: [
          {
            label: '\u201CTake the shell the gull found.\u201D',
            goto: 'gift',
            apply(s) {
              giveItem(s, 'shell');
              s.flags.gullFed = true;
              remember(s, 'gull', 'Found me a moon-shell');
              s.narration = 'The gull drops a moon-shell at your feet and steals a crumb of your lunch in trade.';
            },
          },
          { label: '\u201CLeave it.\u201D', goto: null },
        ],
      },
      gift: end('The gull screeches with triumph and wheels away over the harbour, one eye winking at the sun.'),
    };
  }
  return {
    start: {
      speaker: 'Gull',
      text: talks === 0
        ? 'The one-eyed gull eyes you, then the sea, then you again. It says nothing, because it is a gull — but it is listening.'
        : 'The gull ruffles its feathers. It remembers you spoke before. Gulls remember everything, especially kindness.',
      choices: [
        {
          label: '\u201CSpeak to the gull again.\u201D',
          goto: 'again',
          apply(s) {
            remember(s, 'gull', 'Spoke to the gull');
            s.narration = 'You tell the gull about the dark lantern. It listens with one bright eye.';
          },
        },
        { label: '\u201CLeave the gull be.\u201D', goto: null },
      ],
    },
    again: end('The gull caws once, low and thoughtful, and settles back on its post. It will remember this.'),
  };
}

/** Open a conversation with an NPC: returns the dialogue state, or null if they have nothing. */
export function startDialogue(state, npc) {
  const builders = { bram: bramNodes, sella: sellaNodes, maren: marenNodes, gull: gullNodes };
  const nodes = builders[npc](state);
  if (!nodes.start) return null;
  state.stats.talks += 1;
  return { npc, nodes, nodeId: 'start' };
}

export function currentNode(dialogue) {
  return dialogue.nodes[dialogue.nodeId];
}

/** Pick a choice index in the current node; returns false when the dialogue ends. */
export function chooseDialogue(state, dialogue, index) {
  const node = currentNode(dialogue);
  const choice = node.choices[index];
  if (!choice) return false;
  if (choice.apply) choice.apply(state);
  if (choice.goto === null) {
    state.dialogue = null;
    return false;
  }
  dialogue.nodeId = choice.goto;
  return true;
}
