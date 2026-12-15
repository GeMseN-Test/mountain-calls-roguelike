// sim.js — one job: the turn itself. Player acts, declared intents resolve,
// new intents are declared. No randomness after generation: a forecast made
// by running this same code on a clone is exact, never a guess.

import { buildRegion, tileAt, setTile, passable, isWall, isGap, objectiveTile, W, H, GATE_Y } from './regions.js';
import { questForSeed, clueForQuest } from './rng.js';
import { ENEMIES, enemyLabel } from './enemies.js';
import { GEAR } from './gear.js';

export const DIRS = {
  north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0],
};

export function newGame(seed, lastDeath = null) {
  const quest = questForSeed(seed);
  const state = {
    seed, quest, clue: clueForQuest(quest),
    region: 0, phase: 'out', questDone: false,
    player: { x: 1, y: GATE_Y, hp: 12, maxHp: 12, curse: 0 },
    pack: ['bell', null], bellCharges: 2,
    turn: 0, braced: false,
    regions: Array.from({ length: 9 }, (_, i) => buildRegion(seed, i, quest)),
    log: [`Seed ${seed}. ${clueForQuest(quest)}`],
    stats: { kills: 0, crashes: 0, bellRings: 0, damageTaken: 0 },
    deathCause: null, lastDeath,
  };
  state.regions[0].visited = true;
  declareIntents(state);
  return state;
}

export const here = (state) => state.regions[state.region];
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const hasTool = (state, id) => state.pack.includes(id);

function lineClear(region, a, b) {
  let x = a.x, y = a.y;
  const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  let guard = 0;
  while ((x !== b.x || y !== b.y) && guard++ < 60) {
    if (Math.abs(b.x - x) >= Math.abs(b.y - y) && x !== b.x) x += dx;
    else if (y !== b.y) y += dy;
    else x += dx;
    if (x === b.x && y === b.y) break;
    if (isWall(tileAt(region, x, y))) return false;
  }
  return true;
}

// An intent is declared at the end of a turn and resolves after your next
// action. The tile and damage shown are the tile and damage that happen.
export function declareIntents(state) {
  const region = here(state);
  for (const enemy of region.enemies) {
    enemy.intent = null;
    if (state.phase === 'won' || state.phase === 'dead') continue;
    if (enemy.stun > 0) continue;
    const base = ENEMIES[enemy.type];
    const d = dist(enemy, state.player);
    const range = enemy.boss ? 3 : base.range;
    let declares = false;
    if (enemy.type === 'wolf' || enemy.boss) declares = d <= range && lineClear(region, enemy, state.player);
    else if (enemy.type === 'ram') declares = d <= range && (enemy.x === state.player.x || enemy.y === state.player.y) && lineClear(region, enemy, state.player);
    else if (enemy.type === 'wraith') declares = d <= range && lineClear(region, enemy, state.player);
    else if (enemy.type === 'bear') declares = d <= range;
    if (declares) {
      enemy.intent = {
        x: state.player.x, y: state.player.y, dmg: enemy.dmg,
        kind: enemy.boss ? 'pounce' : base.intentKind,
      };
    }
  }
}

function log(state, events, text) {
  events.push(text);
  state.log.push(text);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

function hurtPlayer(state, events, dmg, cause) {
  if (state.braced) {
    log(state, events, `Braced: the ${cause} breaks on your pick, 0 damage.`);
    return;
  }
  state.player.hp = Math.max(0, state.player.hp - dmg);
  state.stats.damageTaken += dmg;
  log(state, events, `You take ${dmg} damage (${cause}). HP ${Math.max(0, state.player.hp)}/${state.player.maxHp}.`);
  if (state.player.hp <= 0) {
    state.phase = 'dead';
    state.deathCause = cause;
    log(state, events, `Death ends the run: ${cause}, region ${state.region + 1}/9, turn ${state.turn}.`);
  }
}

function killEnemy(state, events, enemy, how) {
  const region = here(state);
  region.enemies = region.enemies.filter((e) => e !== enemy);
  state.stats.kills++;
  log(state, events, `The ${enemyLabel(enemy)} ${how}.`);
  if (enemy.boss && state.quest === 'beast' && !state.questDone) completeQuest(state, events);
}

function damageEnemy(state, events, enemy, dmg, how) {
  enemy.hp -= dmg;
  if (enemy.boss && state.quest === 'beast' && enemy.hp <= 3 && !state.questDone) {
    const region = here(state);
    region.enemies = region.enemies.filter((e) => e !== enemy);
    log(state, events, `Wounded to ${Math.max(0, enemy.hp)} HP, the old beast breaks and flees the summit.`);
    completeQuest(state, events);
    return;
  }
  if (enemy.hp <= 0) killEnemy(state, events, enemy, how);
  else log(state, events, `The ${enemyLabel(enemy)} takes ${dmg} (${how}), ${enemy.hp} HP left.`);
}

// Slide on ice in a direction until ground, wall or drop decides.
function slide(state, events, mover, dx, dy, isPlayer) {
  const region = here(state);
  let guard = 0;
  while (tileAt(region, mover.x, mover.y) === '~' && guard++ < 40) {
    const nx = mover.x + dx, ny = mover.y + dy;
    const ch = tileAt(region, nx, ny);
    if (isWall(ch)) {
      if (isPlayer) log(state, events, 'You slide and stop against the rock.');
      else {
        state.stats.crashes++;
        mover.stun = Math.max(mover.stun, 2);
        damageEnemy(state, events, mover, 3, 'crashes into rock off the ice, stunned 2');
      }
      return;
    }
    if (isGap(ch)) {
      if (isPlayer && hasTool(state, 'rope')) { log(state, events, 'Your rope catches you at the drop.'); return; }
      mover.x = nx; mover.y = ny;
      if (isPlayer) hurtPlayer(state, events, 99, 'the fall');
      else { state.stats.crashes++; killEnemy(state, events, mover, 'slides off the ice into the drop'); }
      return;
    }
    const blocker = region.enemies.find((e) => e !== mover && e.x === nx && e.y === ny);
    if (blocker || (!isPlayer && state.player.x === nx && state.player.y === ny)) return;
    mover.x = nx; mover.y = ny;
  }
  if (isPlayer && guard > 1) log(state, events, 'You slide across the ice.');
}

// Where a bell can bend an intent: drop first, then rock, then ice with a
// wall beyond it, then any tile away from you. Deterministic best score.
function bellTarget(state, enemy) {
  const region = here(state);
  let best = null, bestScore = -1;
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const d = Math.abs(x - enemy.x) + Math.abs(y - enemy.y);
      if (d === 0 || d > 5) continue;
      if (x === state.player.x && y === state.player.y) continue;
      const ch = tileAt(region, x, y);
      let score = -1;
      if (isGap(ch)) score = 100 - d;
      else if (isWall(ch)) score = 80 - d;
      else if (ch === '~') score = 60 - d;
      else score = 10 + Math.min(20, Math.abs(x - state.player.x) + Math.abs(y - state.player.y)) - d;
      if (score > bestScore) { bestScore = score; best = { x, y, ch }; }
    }
  }
  return best;
}

export function completeQuest(state, events) {
  if (state.questDone) return;
  state.questDone = true;
  state.phase = 'return';
  log(state, events, 'Quest complete. Then the mountain answers: an avalanche behind you.');
  avalanche(state, events);
  log(state, events, 'Objective: cross the changed pass home to region 1 and out the west gate.');
}

// The pass you return through is not the pass you crossed.
export function avalanche(state, events) {
  const teeth = state.regions[3];
  if (tileAt(teeth, 21, GATE_Y) === '=') setTile(teeth, 21, GATE_Y, ':');
  teeth.avalanche = true;
  const bridge = state.regions[6];
  for (let x = 12; x <= 17; x++) if (tileAt(bridge, x, GATE_Y) === '=') setTile(bridge, x, GATE_Y, ':');
  bridge.avalanche = true;
  log(state, events, 'Avalanche: the Frozen Teeth bridge and the Long Bridge middle are gone. Ice ledges remain.');
  // Wolves den in the quiet regions on the way home.
  for (const index of [2, 5]) {
    const region = state.regions[index];
    if (!region.enemies.some((e) => e.type === 'wolf')) {
      region.enemies.push({
        id: 900 + index, type: 'wolf', x: 20, y: 4, boss: false,
        hp: 5, maxHp: 5, dmg: 3, stun: 0, intent: null,
      });
      if (!passable(tileAt(region, 20, 4))) {
        outer: for (let y = 2; y < H - 1; y++) for (let x = 6; x < W - 2; x++) {
          if (passable(tileAt(region, x, y)) && tileAt(region, x, y) !== '~') {
            region.enemies.at(-1).x = x; region.enemies.at(-1).y = y; break outer;
          }
        }
      }
    }
  }
}

function resolveIntent(state, events, enemy) {
  const region = here(state);
  const intent = enemy.intent;
  enemy.intent = null;
  if (!intent || state.phase === 'dead' || state.phase === 'won') return;
  const label = enemyLabel(enemy);
  const dx = Math.sign(intent.x - enemy.x), dy = Math.sign(intent.y - enemy.y);
  const hitPlayer = state.player.x === intent.x && state.player.y === intent.y;

  if (intent.kind === 'curse') {
    if (hitPlayer) {
      state.player.curse++;
      log(state, events, `The wraith's curse lands: curse stack ${state.player.curse}.`);
      hurtPlayer(state, events, intent.dmg, 'wraith curse');
    } else log(state, events, 'The curse strikes empty snow where you stood.');
    return;
  }
  if (intent.kind === 'sweep') {
    if (hitPlayer) hurtPlayer(state, events, intent.dmg, `${label} sweep`);
    else if (isGap(tileAt(region, intent.x, intent.y))) {
      enemy.x = intent.x; enemy.y = intent.y; state.stats.crashes++;
      killEnemy(state, events, enemy, 'sweeps into the drop and falls');
    } else if (isWall(tileAt(region, intent.x, intent.y))) {
      state.stats.crashes++; enemy.stun = Math.max(enemy.stun, 2);
      damageEnemy(state, events, enemy, 4, 'sweeps into rock, stunned 2');
    } else log(state, events, `The ${label} sweeps empty air where you stood.`);
    return;
  }
  // Pounce and charge: the beast itself travels to the promised tile.
  const ch = tileAt(region, intent.x, intent.y);
  if (hitPlayer) {
    hurtPlayer(state, events, intent.dmg, `${label} ${intent.kind}`);
    if (state.phase === 'dead') return;
    // Knocked one tile away from the beast, if the ground allows.
    const kx = state.player.x + dx, ky = state.player.y + dy;
    if (passable(tileAt(region, kx, ky), hasTool(state, 'rope')) &&
        !region.enemies.some((e) => e !== enemy && e.x === kx && e.y === ky)) {
      state.player.x = kx; state.player.y = ky;
      if (tileAt(region, kx, ky) === '~' && !hasTool(state, 'crampons')) slide(state, events, state.player, dx, dy, true);
    }
    checkObjective(state, events);
    if (state.player.x === intent.x && state.player.y === intent.y) {
      const bx = intent.x - dx, by = intent.y - dy;
      if (passable(tileAt(region, bx, by)) && !region.enemies.some((e) => e !== enemy && e.x === bx && e.y === by)) {
        enemy.x = bx; enemy.y = by;
      }
      log(state, events, `The ${label} lands beside you, not on you.`);
    } else { enemy.x = intent.x; enemy.y = intent.y; }
    return;
  }
  if (isGap(ch)) {
    enemy.x = intent.x; enemy.y = intent.y;
    state.stats.crashes++;
    killEnemy(state, events, enemy, `${intent.kind}s into the drop and falls`);
    return;
  }
  if (isWall(ch)) {
    state.stats.crashes++;
    enemy.stun = Math.max(enemy.stun, 2);
    damageEnemy(state, events, enemy, 4, `${intent.kind}s into rock, stunned 2`);
    return;
  }
  enemy.x = intent.x; enemy.y = intent.y;
  log(state, events, `The ${label} ${intent.kind}s to where you stood and finds only snow.`);
  if (ch === '~') slide(state, events, enemy, dx, dy, false);
}

function enemyStep(state, enemy) {
  // No declared intent: one honest step toward you along open ground.
  const region = here(state);
  const options = Object.values(DIRS)
    .map(([dx, dy]) => ({ x: enemy.x + dx, y: enemy.y + dy }))
    .filter((p) => passable(tileAt(region, p.x, p.y)) && tileAt(region, p.x, p.y) !== '~')
    .filter((p) => !(p.x === state.player.x && p.y === state.player.y))
    .filter((p) => !region.enemies.some((e) => e !== enemy && e.x === p.x && e.y === p.y))
    .sort((a, b) => dist(a, state.player) - dist(b, state.player));
  if (options.length && dist(options[0], state.player) < dist(enemy, state.player)) {
    enemy.x = options[0].x; enemy.y = options[0].y;
  }
}

function enemyPhase(state, events) {
  const region = here(state);
  for (const enemy of [...region.enemies]) {
    if (state.phase === 'dead' || state.phase === 'won') break;
    if (!region.enemies.includes(enemy)) continue;
    if (enemy.stun > 0) {
      enemy.stun--;
      enemy.intent = null;
      log(state, events, `The ${enemyLabel(enemy)} is stunned (${enemy.stun} left).`);
      continue;
    }
    if (enemy.intent) resolveIntent(state, events, enemy);
    else enemyStep(state, enemy);
  }
}

function checkObjective(state, events) {
  if (state.region !== 8 || state.questDone) return;
  const obj = objectiveTile(state.quest);
  if (state.quest === 'relic' && state.player.x === obj.x && state.player.y === obj.y) {
    log(state, events, 'You lift the bell-metal relic from under the cairn. It is warm.');
    completeQuest(state, events);
  }
}

function movePlayer(state, events, dir) {
  const region = here(state);
  const [dx, dy] = DIRS[dir];
  const nx = state.player.x + dx, ny = state.player.y + dy;
  const ch = tileAt(region, nx, ny);
  const target = region.enemies.find((e) => e.x === nx && e.y === ny);
  if (target) {
    const dmg = hasTool(state, 'pick') ? 3 : 2;
    log(state, events, `You strike the ${enemyLabel(target)} for ${dmg}.`);
    damageEnemy(state, events, target, dmg, 'falls to your strike');
    return true;
  }
  if (ch === '<' && state.region === 0) {
    if (state.phase === 'return') {
      state.phase = 'won';
      log(state, events, `You walk out of the pass alive. Quest done in ${state.turn} turns, HP ${state.player.hp}/${state.player.maxHp}.`);
      return true;
    }
    log(state, events, 'The pass calls east. Your quest is still up there.');
    return false;
  }
  if (ch === '<' || ch === '>') {
    state.region += ch === '>' ? 1 : -1;
    state.player.x = ch === '>' ? 1 : W - 2;
    state.player.y = GATE_Y;
    here(state).visited = true;
    state.enteredRegion = true;
    log(state, events, `Region ${state.region + 1}/9: ${here(state).name}. You take it in; intents declare before anything strikes.`);
    return true;
  }
  if (isWall(ch)) { log(state, events, ch === '%' ? 'Cracked rock. A pick would open this.' : 'Rock. No way through.'); return false; }
  if (isGap(ch) && !hasTool(state, 'rope')) { log(state, events, 'Open drop. A rope would anchor a crossing; otherwise find the ledge.'); return false; }
  state.player.x = nx; state.player.y = ny;
  if (isGap(ch)) log(state, events, 'Anchored on your rope, you cross the drop.');
  if (ch === '~' && !hasTool(state, 'crampons')) slide(state, events, state.player, dx, dy, true);
  else if (ch === '~') log(state, events, 'Crampons bite: no slide.');
  checkObjective(state, events);
  return true;
}

function ringBell(state, events) {
  const region = here(state);
  // Beside the summit shrine, the bell is the quest, not a weapon.
  if (state.region === 8 && state.quest === 'curse' && !state.questDone) {
    const obj = objectiveTile(state.quest);
    if (dist(state.player, obj) <= 1) {
      state.stats.bellRings++; // the shrine ritual is free: a spent bell can never lock the quest
      log(state, events, 'You ring the bell beside the weeping shrine. The black ice cracks and the curse breaks.');
      completeQuest(state, events);
      return true;
    }
  }
  const declared = region.enemies.filter((e) => e.intent);
  if (!declared.length) { log(state, events, 'No declared intent to bend. The bell stays quiet.'); return false; }
  if (state.bellCharges <= 0) { log(state, events, 'The bell is silent: no charges. A spring refills it.'); return false; }
  const enemy = declared.sort((a, b) => dist(a, state.player) - dist(b, state.player))[0];
  state.bellCharges--; state.stats.bellRings++;
  if (enemy.intent.kind === 'curse') {
    enemy.intent = null;
    enemy.stun = Math.max(enemy.stun, 1);
    log(state, events, 'The bell tolls: the wraith recoils, its curse unmade, stunned 1.');
    return true;
  }
  const target = bellTarget(state, enemy);
  const terrain = isGap(target.ch) ? 'the drop' : isWall(target.ch) ? 'rock' : target.ch === '~' ? 'ice' : 'empty snow';
  log(state, events, `Bell: the ${enemyLabel(enemy)} now ${enemy.intent.kind}s onto ${terrain} instead of you.`);
  enemy.intent = { ...enemy.intent, x: target.x, y: target.y };
  return true;
}

function useTool(state, events, tool) {
  const region = here(state);
  if (!hasTool(state, tool)) { log(state, events, `You do not carry the ${GEAR[tool].name}.`); return false; }
  if (tool === 'crampons') {
    const target = region.enemies.find((e) => dist(e, state.player) === 1);
    if (!target) { log(state, events, 'No enemy beside you to kick.'); return false; }
    const dx = Math.sign(target.x - state.player.x), dy = Math.sign(target.y - state.player.y);
    const nx = target.x + dx, ny = target.y + dy;
    const ch = tileAt(region, nx, ny);
    log(state, events, `You kick the ${enemyLabel(target)} ${dx > 0 ? 'east' : dx < 0 ? 'west' : dy > 0 ? 'south' : 'north'}.`);
    if (isWall(ch)) { state.stats.crashes++; target.stun = Math.max(target.stun, 2); damageEnemy(state, events, target, 3, 'is kicked into rock, stunned 2'); }
    else if (isGap(ch)) { target.x = nx; target.y = ny; state.stats.crashes++; killEnemy(state, events, target, 'is kicked into the drop'); }
    else {
      target.x = nx; target.y = ny;
      target.stun = Math.max(target.stun, 1);
      log(state, events, `The ${enemyLabel(target)} is winded, stunned 1.`);
      if (ch === '~') slide(state, events, target, dx, dy, false);
    }
    return true;
  }
  if (tool === 'rope') {
    const candidates = region.enemies
      .filter((e) => dist(e, state.player) <= 5 && dist(e, state.player) > 1 && lineClear(region, e, state.player))
      .sort((a, b) => dist(a, state.player) - dist(b, state.player));
    if (!candidates.length) { log(state, events, 'No enemy within rope reach (5 tiles, clear line).'); return false; }
    const target = candidates[0];
    log(state, events, `Rope: you drag the ${enemyLabel(target)} up to two tiles toward you.`);
    for (let step = 0; step < 2; step++) {
      const dx = Math.sign(state.player.x - target.x), dy = Math.sign(state.player.y - target.y);
      const useX = Math.abs(state.player.x - target.x) >= Math.abs(state.player.y - target.y);
      const nx = target.x + (useX ? dx : 0), ny = target.y + (useX ? 0 : dy);
      const ch = tileAt(region, nx, ny);
      if (isWall(ch)) { state.stats.crashes++; target.stun = Math.max(target.stun, 2); damageEnemy(state, events, target, 3, 'is dragged into rock, stunned 2'); break; }
      if (isGap(ch)) { target.x = nx; target.y = ny; state.stats.crashes++; killEnemy(state, events, target, 'is dragged into the drop'); break; }
      if (nx === state.player.x && ny === state.player.y) break;
      target.x = nx; target.y = ny;
      if (ch === '~') { slide(state, events, target, useX ? dx : 0, useX ? 0 : dy, false); break; }
    }
    if (region.enemies.includes(target)) target.intent = null;
    return true;
  }
  if (tool === 'pick') {
    for (const [dx, dy] of Object.values(DIRS)) {
      const x = state.player.x + dx, y = state.player.y + dy;
      if (tileAt(region, x, y) === '%') {
        setTile(region, x, y, '.');
        log(state, events, 'Your pick splits the cracked rock. A way opens.');
        return true;
      }
    }
    state.braced = true;
    log(state, events, 'You brace behind your pick: intent damage this turn is 0.');
    return true;
  }
  return false;
}

function useCache(state, events) {
  const region = here(state);
  const cache = region.caches.find((c) => !c.used && c.x === state.player.x && c.y === state.player.y);
  if (!cache) { log(state, events, 'Nothing here to take. Stand on a cache (*) or spring (+).'); return false; }
  if (cache.kind === 'spring') {
    cache.used = true;
    const healed = Math.min(4, state.player.maxHp - state.player.hp);
    state.player.hp += healed;
    state.player.curse = 0;
    state.bellCharges = 2;
    log(state, events, `Spring: +${healed} HP, curse washed away, bell refilled to 2.`);
    return true;
  }
  const dropped = state.pack[1];
  state.pack[1] = cache.tool;
  log(state, events, `You take the ${GEAR[cache.tool].name}${dropped ? ` and leave the ${GEAR[dropped].name} here` : ''}. Pack: bell + ${GEAR[cache.tool].name}.`);
  if (dropped) cache.tool = dropped; else cache.used = true;
  return true;
}

// One full turn. Returns { ok, events }: ok=false means the action was
// refused and no turn passed, so a forecast of it changes nothing.
export function applyAction(state, action) {
  const events = [];
  if (state.phase === 'won' || state.phase === 'dead') return { ok: false, events };
  state.turn++;
  state.braced = false;
  state.enteredRegion = false;
  let ok = true;
  if (action.type === 'move') ok = movePlayer(state, events, action.dir);
  else if (action.type === 'bell') ok = ringBell(state, events);
  else if (action.type === 'tool') ok = useTool(state, events, action.tool);
  else if (action.type === 'cache') ok = useCache(state, events);
  else if (action.type === 'wait') log(state, events, 'You wait and watch the intents.');
  else ok = false;
  if (!ok) { state.turn--; return { ok: false, events }; }
  if (state.phase !== 'won' && state.phase !== 'dead' && !state.enteredRegion) enemyPhase(state, events);
  state.braced = false;
  declareIntents(state);
  return { ok: true, events };
}
