// forecast.js — one job: show every action's exact outcome before you commit.
// It clones the state and runs the real simulator, so the panel can never
// promise what the turn will not do. Honest forecasts are the game's spine.

import { applyAction, here, hasTool } from './sim.js';
import { GEAR } from './gear.js';
import { tileAt } from './regions.js';

const MOVES = [
  { key: '↑', label: 'Step north', action: { type: 'move', dir: 'north' } },
  { key: '↓', label: 'Step south', action: { type: 'move', dir: 'south' } },
  { key: '←', label: 'Step west', action: { type: 'move', dir: 'west' } },
  { key: '→', label: 'Step east', action: { type: 'move', dir: 'east' } },
];

function summarise(before, after, result) {
  if (!result.ok) return result.events[0] || 'Not possible.';
  const parts = [];
  const hpDelta = after.player.hp - before.player.hp;
  const damage = after.stats.damageTaken - before.stats.damageTaken;
  const healed = hpDelta + damage;
  parts.push(damage > 0 ? `${damage} damage` : '0 damage');
  if (healed > 0) parts.push(`+${healed} healed`);
  if (damage > 0 || healed > 0) parts.push(`HP ${after.player.hp}/${after.player.maxHp}`);
  if (after.region !== before.region) parts.push(`region ${after.region + 1}/9`);
  if (after.questDone && !before.questDone) parts.push('QUEST DONE, avalanche');
  if (after.phase === 'won') parts.push('YOU WALK OUT ALIVE');
  if (after.phase === 'dead') parts.push('YOU DIE');
  const kills = after.stats.kills - before.stats.kills;
  if (kills > 0) parts.push(`${kills} beast${kills > 1 ? 's' : ''} down`);
  const crashes = after.stats.crashes - before.stats.crashes;
  if (crashes > 0) parts.push('mountain crash');
  if (after.bellCharges !== before.bellCharges) parts.push(`bell ${after.bellCharges}/2`);
  if (after.pack[1] !== before.pack[1]) parts.push(`pack: ${after.pack[1] ? GEAR[after.pack[1]].name : 'empty'}`);
  // The simulator's own words carry the detail; keep the sharpest line.
  const sharp = [/YOU DIE|Death ends/, /crash|drop|stunned/, /QUEST|avalanche|relic|curse breaks|flees/, /slide|brace|refill|take the|split|drag|kick|winded/]
    .map((re) => result.events.find((e) => re.test(e))).find(Boolean);
  if (sharp) parts.push(sharp);
  return parts.join(' · ');
}

export function forecastAction(state, action) {
  const clone = structuredClone(state);
  const result = applyAction(clone, action);
  return { ok: result.ok, summary: summarise(state, clone, result), events: result.events };
}

// The panel: four steps, the bell, your second tool, cache, wait.
export function forecastPanel(state) {
  const region0 = here(state);
  const rows = MOVES.map((m) => {
    const [dx, dy] = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[m.action.dir];
    const foe = region0.enemies.find((e) => e.x === state.player.x + dx && e.y === state.player.y + dy);
    return { ...m, label: foe ? `Strike ${foe.boss ? 'old beast' : foe.type}` : m.label, ...forecastAction(state, m.action) };
  });
  rows.push({
    key: 'B', label: `Ring bell (${state.bellCharges}/2)`,
    action: { type: 'bell' }, ...forecastAction(state, { type: 'bell' }),
  });
  const tool = state.pack[1];
  if (tool) {
    rows.push({
      key: GEAR[tool].key, label: { crampons: 'Kick adjacent enemy (Crampons)', rope: 'Pull enemy toward you (Rope)', pick: 'Break rock / brace (Ice Pick)' }[tool],
      action: { type: 'tool', tool }, ...forecastAction(state, { type: 'tool', tool }),
    });
  } else {
    rows.push({ key: '—', label: 'Second pack slot empty: find a cache (*)', ok: false, summary: 'Gear gates the danger ahead.' });
  }
  const region = here(state);
  const cache = region.caches.find((c) => !c.used && c.x === state.player.x && c.y === state.player.y);
  if (cache) {
    rows.push({
      key: 'E',
      label: cache.kind === 'spring' ? 'Drink from spring' : `Take ${GEAR[cache.tool].name}`,
      action: { type: 'cache' }, ...forecastAction(state, { type: 'cache' }),
    });
  }
  rows.push({ key: '.', label: 'Wait', action: { type: 'wait' }, ...forecastAction(state, { type: 'wait' }) });
  return rows;
}

export function intentLines(state) {
  const region = here(state);
  const lines = [];
  for (const enemy of region.enemies) {
    if (enemy.stun > 0) lines.push(`${enemy.type} stunned ${enemy.stun}`);
    else if (enemy.intent) {
      const onYou = enemy.intent.x === state.player.x && enemy.intent.y === state.player.y;
      lines.push(`INTENT: ${enemy.boss ? 'old beast' : enemy.type} ${enemy.intent.kind}s ${onYou ? 'on @' : 'onto marked tile'} for ${enemy.intent.dmg}`);
    }
  }
  if (!lines.length) lines.push('No intent declared. Move and they will promise.');
  return lines;
}

export function tileName(ch) {
  return { '#': 'rock', '^': 'cliff', 'T': 'pine', '~': 'ice', '=': 'bridge', ':': 'drop', '%': 'cracked rock', '<': 'west gate', '>': 'east gate' }[ch] || 'snow';
}

export { tileAt, hasTool };
