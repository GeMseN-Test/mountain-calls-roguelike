// shots.js — one job: staged moments for screenshots, built with the real
// simulator and renderer. Staged moments from one seed: cover, summit, changed pass
// home, outcome. Nothing here draws anything the game itself cannot do.

import { newGame, declareIntents, avalanche } from './sim.js';
import { makeEnemy } from './enemies.js';

function place(state, region, x, y, pack, hp, turn) {
  state.region = region;
  state.player.x = x; state.player.y = y; state.player.hp = hp;
  state.pack = pack; state.turn = turn;
  state.regions[region].visited = true;
  return state;
}

export function shotState(name, seed = 4817) {
  const state = newGame(seed);
  if (name === 'cover') {
    // Frozen Teeth: the wolf has promised your tile. Step and slide, or
    // ring the bell and let it pounce onto rock instead.
    place(state, 3, 12, 7, ['bell', 'rope'], 9, 41);
    state.regions[3].enemies = [makeEnemy('wolf', 9, 7, 301), makeEnemy('wolf', 17, 5, 302)];
    state.log = [
      'Region 4/9: Frozen Teeth. Ice everywhere, rock teeth in it.',
      'The wolf declares: pounce on @ for 3. The red tile is the promise.',
      'Your bell can move that promise onto rock.',
    ];
  } else if (name === 'summit') {
    // The clue was true: the old beast dens at the cairn, and it has
    // promised your tile for 5. Wound it, brace, or bend it onto stone.
    place(state, 8, 24, 7, ['bell', 'pick'], 8, 96);
    state.regions[8].enemies = [makeEnemy('bear', 25, 6, 801, true)];
    state.log = [
      'Region 9/9: Summit Cairn. The clue was true: the beast dens here.',
      'The old beast declares: pounce on @ for 5.',
      'Drive it out: wound it to 3 HP, or make the mountain hit it.',
    ];
  } else if (name === 'return') {
    // Same Frozen Teeth, after the avalanche: bridge gone, ice ledge south,
    // a wolf still promising your tile. Crampons or the long way home.
    place(state, 3, 19, 7, ['bell', 'crampons'], 7, 138);
    state.questDone = true;
    state.phase = 'return';
    avalanche(state, []);
    state.regions[3].enemies = [makeEnemy('wolf', 16, 7, 303)];
    state.log = [
      'Avalanche: the Frozen Teeth bridge is gone. The pass changed behind you.',
      'South ice ledge remains. Crampons grip; bare boots slide.',
      'Objective: region 1 west gate, through the changed pass.',
    ];
  } else if (name === 'outcome') {
    place(state, 0, 2, 7, ['bell', 'rope'], 5, 171);
    state.questDone = true;
    state.phase = 'won';
    state.stats = { kills: 6, crashes: 5, bellRings: 4, damageTaken: 11 };
    state.lastDeath = { seed: 9021, cause: 'wolf pounce', region: 4 };
    state.log = ['You walk out of the pass alive. The bell is quiet now.'];
    return state;
  }
  declareIntents(state);
  return state;
}
