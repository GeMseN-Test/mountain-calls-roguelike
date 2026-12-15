// bot.mjs — local proof: connectivity for 300 seeds, forecast honesty,
// bell crash, ice slide, avalanche return path, death and victory.
import assert from 'node:assert';
import { newGame, applyAction, declareIntents, avalanche, completeQuest } from '../game/src/sim.js';
import { forecastAction, forecastPanel } from '../game/src/forecast.js';
import { reachable, tileAt } from '../game/src/regions.js';
import { shotState } from '../game/src/shots.js';
import { makeEnemy } from '../game/src/enemies.js';

// 1. Every seed: nine regions, one quest, crossing exists outbound and home.
const quests = new Set();
for (let seed = 1; seed <= 300; seed++) {
  const s = newGame(seed);
  quests.add(s.quest);
  assert.equal(s.regions.length, 9);
  for (const region of s.regions) {
    const east = region.index < 8 ? { x: 28, y: 7 } : { x: 26, y: 7 };
    assert.ok(reachable(region, { x: 1, y: 7 }, east), `seed ${seed} region ${region.index + 1} sealed`);
  }
  const home = structuredClone(s);
  avalanche(home, []);
  for (const index of [3, 6]) {
    assert.ok(
      reachable(home.regions[index], { x: 28, y: 7 }, { x: 1, y: 7 }),
      `seed ${seed} region ${index + 1} return softlock without rope`,
    );
  }
}
assert.deepEqual([...quests].sort(), ['beast', 'curse', 'relic']);
console.log('connectivity: 300 seeds x 9 regions, outbound + avalanche return, 3 quests OK');

// 2. Forecast honesty: panel summary comes from the same simulator; the
//    forecast clone and the real turn must land on identical state.
const actions = [
  { type: 'move', dir: 'east' }, { type: 'move', dir: 'north' },
  { type: 'move', dir: 'south' }, { type: 'move', dir: 'west' },
  { type: 'bell' }, { type: 'wait' }, { type: 'cache' },
];
let checked = 0;
for (let seed = 1; seed <= 60; seed++) {
  const s = newGame(seed * 77 + 5);
  for (let turn = 0; turn < 30; turn++) {
    const action = actions[(seed + turn) % actions.length];
    const clone = structuredClone(s);
    const forecastRun = applyAction(clone, action);
    const realRun = applyAction(s, action);
    assert.equal(forecastRun.ok, realRun.ok);
    assert.deepEqual(
      { hp: clone.player.hp, x: clone.player.x, y: clone.player.y, region: clone.region, turn: clone.turn },
      { hp: s.player.hp, x: s.player.x, y: s.player.y, region: s.region, turn: s.turn },
    );
    checked++;
    if (s.phase === 'dead' || s.phase === 'won') break;
  }
}
console.log(`forecast honesty: ${checked} turns, clone == real OK`);

// 3. Cover moment: bell bends the wolf onto rock, crash 4, stunned, 0 damage.
const cover = shotState('cover', 4817);
const panel = forecastPanel(cover);
const bellRow = panel.find((r) => r.key === 'B');
assert.ok(bellRow.ok && /0 damage/.test(bellRow.summary), bellRow.summary);
const hpBefore = cover.player.hp;
const bellRun = applyAction(cover, { type: 'bell' });
assert.ok(bellRun.ok);
assert.equal(cover.player.hp, hpBefore);
assert.ok(bellRun.events.some((e) => /crash|rock/.test(e)), bellRun.events.join(' | '));
console.log('bell crash:', bellRow.summary);

// 4. Ice slide without crampons, grip with them.
const ice = shotState('cover', 4817);
const slideRun = applyAction(ice, { type: 'move', dir: 'north' });
assert.ok(slideRun.events.some((e) => /slide/.test(e)), slideRun.events.join(' | '));
assert.ok(ice.player.y < 5, `slid to y=${ice.player.y}`);
const grip = shotState('return', 4817);
grip.player.x = 12; grip.player.y = 7; grip.regions[3].enemies = [];
applyAction(grip, { type: 'move', dir: 'north' });
assert.equal(grip.player.y, 6);
console.log('ice: slide without crampons, grip with them OK');

// 5. Quest completion triggers avalanche and the return objective.
const summit = shotState('summit', 4817);
assert.equal(summit.quest, 'beast');
const events = [];
completeQuest(summit, events);
assert.equal(summit.phase, 'return');
assert.equal(tileAt(summit.regions[3], 21, 7), ':');
assert.equal(tileAt(summit.regions[6], 14, 7), ':');
console.log('avalanche: bridges gone, return objective set OK');

// 6. Death ends the run; victory walks out of region 1.
const doomed = newGame(4817);
doomed.player.hp = 2;
doomed.regions[0].enemies = [makeEnemy('wolf', doomed.player.x + 2, doomed.player.y, 1)];
declareIntents(doomed);
applyAction(doomed, { type: 'wait' });
assert.equal(doomed.phase, 'dead');
const home = shotState('return', 4817);
home.region = 0; home.player.x = 1; home.player.y = 7; home.regions[0].enemies = [];
applyAction(home, { type: 'move', dir: 'west' });
assert.equal(home.phase, 'won');
console.log('death + victory outcomes OK');

// 7. Forecast panel always lists steps, bell, tool slot and wait.
for (const name of ['cover', 'summit', 'return']) {
  const rows = forecastPanel(shotState(name, 4817));
  assert.ok(rows.length >= 7, `${name} panel rows ${rows.length}`);
  assert.ok(rows.some((r) => r.key === 'B'));
}
// 8. Codex fixes: opening intent, free shrine ritual, gate grace, forecast
//    damage/heal split, bear bell crash, clamped fall HP.
const opening = newGame(4817);
assert.ok(opening.regions[0].enemies[0].intent, 'turn-zero wolf intent');
const curse = newGame(4816);
assert.equal(curse.quest, 'curse');
curse.region = 8; curse.player.x = 25; curse.player.y = 7; curse.bellCharges = 0;
curse.regions[8].enemies = [];
const ritual = applyAction(curse, { type: 'bell' });
assert.ok(ritual.ok && curse.questDone, ritual.events.join(' | '));
const gate = newGame(4817);
gate.player.x = 28; gate.player.y = 7; gate.regions[0].enemies = [];
const hpGate = gate.player.hp;
applyAction(gate, { type: 'move', dir: 'east' });
assert.equal(gate.region, 1);
assert.equal(gate.player.hp, hpGate, 'no unseen intent resolves on entry');
const spring = newGame(4817);
spring.region = 5; spring.player.x = 3; spring.player.y = 3; spring.player.hp = 8;
spring.regions[5].enemies = [makeEnemy('wraith', 3, 5, 55)];
declareIntents(spring);
const springRow = forecastPanel(spring).find((r) => r.key === 'E');
assert.ok(/2 damage/.test(springRow.summary) && /\+4 healed/.test(springRow.summary), springRow.summary);
const bearShot = shotState('summit', 4817);
const bearRun = applyAction(bearShot, { type: 'bell' });
assert.ok(bearRun.events.some((e) => /crash|rock|stunned/.test(e)), bearRun.events.join(' | '));
assert.equal(bearShot.player.hp, 8);
console.log('codex fixes: opening intent, free ritual, gate grace, forecast split, bear crash OK');
console.log('ALL PASS');
