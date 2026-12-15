// render.js — one job: draw the ASCII pass and the decision panel.
// The map reads at a glance: @ is you, red tiles are promised damage,
// the right panel names the seed, region, quest, clue, gear and forecasts.

import { here } from './sim.js';
import { forecastPanel, intentLines } from './forecast.js';
import { GEAR, gearName } from './gear.js';
import { ENEMIES } from './enemies.js';
import { objectiveTile, W, H } from './regions.js';
import { questLabel } from './rng.js';

const TILE_CLASS = {
  '#': 'rock', '^': 'cliff', 'T': 'pine', '~': 'ice', '=': 'bridge',
  ':': 'gap', '%': 'cracked', '.': 'snow', ',': 'snow2', '<': 'gate', '>': 'gate',
};

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function mapHtml(state) {
  const region = here(state);
  const intentTiles = new Set(
    region.enemies.filter((e) => e.intent).map((e) => `${e.intent.x},${e.intent.y}`),
  );
  const obj = state.region === 8 && !state.questDone ? objectiveTile(state.quest) : null;
  let html = '';
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let ch = region.tiles[y][x];
      let cls = TILE_CLASS[ch] || 'snow';
      const cache = region.caches.find((c) => !c.used && c.x === x && c.y === y);
      if (cache) { ch = cache.kind === 'spring' ? '+' : '*'; cls = cache.kind === 'spring' ? 'spring' : 'cache'; }
      if (obj && obj.x === x && obj.y === y) {
        ch = state.quest === 'relic' ? '&' : state.quest === 'curse' ? '†' : 'Ω';
        cls = 'objective';
      }
      const enemy = region.enemies.find((e) => e.x === x && e.y === y);
      if (enemy) {
        ch = ENEMIES[enemy.type].glyph;
        cls = enemy.boss ? 'boss' : 'enemy';
        if (enemy.stun > 0) cls += ' stunned';
      }
      if (state.player.x === x && state.player.y === y) { ch = '@'; cls = 'player'; }
      if (intentTiles.has(`${x},${y}`)) cls += ' intent';
      html += `<span class="t ${cls}">${esc(ch)}</span>`;
    }
    html += '\n';
  }
  return html;
}

function objectiveLine(state) {
  if (state.phase === 'won') return 'OUTCOME: THE MOUNTAIN LET YOU GO';
  if (state.phase === 'dead') return 'OUTCOME: DEATH ENDED THE RUN';
  if (state.phase === 'return') return 'OBJECTIVE: CROSS THE CHANGED PASS HOME → REGION 1 WEST GATE';
  return `QUEST: ${questLabel(state.quest)} AT THE SUMMIT (REGION 9/9)`;
}

export function render(state, root) {
  const region = here(state);
  const hpBar = '█'.repeat(Math.min(state.player.maxHp, Math.max(0, state.player.hp))) + '░'.repeat(Math.max(0, state.player.maxHp - Math.max(0, state.player.hp)));
  const forecasts = forecastPanel(state)
    .map((row) => `<div class="fc ${row.ok ? '' : 'fc-off'}"><b>[${esc(row.key)}]</b> ${esc(row.label)}<span>${esc(row.summary)}</span></div>`)
    .join('');
  const intents = intentLines(state).map((line) => `<div class="intent-line">${esc(line)}</div>`).join('');
  const log = state.log.slice(-3).map((line) => `<div>${esc(line)}</div>`).join('');
  const pack = state.pack.map((id) => id ? `${GEAR[id].glyph} ${GEAR[id].name}` : '· empty slot').join('  +  ');
  let overlay = '';
  if (state.phase === 'won' || state.phase === 'dead') {
    const won = state.phase === 'won';
    overlay = `<div class="overlay"><h2>${won ? 'THE MOUNTAIN LET YOU GO' : 'THE MOUNTAIN KEPT YOU'}</h2>
      <p>Seed ${state.seed} · ${questLabel(state.quest)} ${state.questDone ? 'done' : 'unfinished'} · ${state.turn} turns ·
      HP ${Math.max(0, state.player.hp)}/${state.player.maxHp} · beasts down ${state.stats.kills} ·
      mountain crashes ${state.stats.crashes} · bell rung ${state.stats.bellRings}x</p>
      ${won ? '' : `<p>Cause: ${esc(state.deathCause || 'the pass')}, region ${state.region + 1}/9.</p>`}
      ${state.lastDeath ? `<p>Last death: seed ${state.lastDeath.seed}, ${esc(state.lastDeath.cause)}, region ${state.lastDeath.region}/9.</p>` : ''}
      <p class="keys">[Enter] same seed again &nbsp; [N] new seed</p></div>`;
  }
  root.innerHTML = `
    <header>
      <h1>TURNSTONE <span>Weaponize Enemy Intent</span></h1>
      <div class="head-meta">SEED ${state.seed} · REGION ${state.region + 1}/9 ${esc(region.name).toUpperCase()}${region.avalanche ? ' · AVALANCHE-CHANGED' : ''} · TURN ${state.turn}</div>
      <div class="quest-line">${objectiveLine(state)}</div>
      <div class="clue">${esc(state.clue)}</div>
    </header>
    <main>
      <section class="map-wrap"><pre class="map">${mapHtml(state)}</pre>
        <div class="legend">@ you · red tile = promised damage · w wolf R ram g wraith B bear · ~ ice = bridge : drop % cracked * cache + spring &gt; east &lt; west</div>
      </section>
      <aside>
        <div class="hp">HP ${Math.max(0, state.player.hp)}/${state.player.maxHp} <span>${hpBar}</span>${state.player.curse ? ` · curse x${state.player.curse}` : ''}</div>
        <div class="pack">PACK (2): ${esc(pack)} · bell ${state.bellCharges}/2</div>
        <div class="pack-note">${esc(state.pack[1] ? GEAR[state.pack[1]].verb : 'Find a cache: crampons (region 2), rope (3), pick (5). Swap with E.')}</div>
        ${intents}
        <h3>EXACT FORECAST — same simulator, no guesses</h3>
        ${forecasts}
        <h3>LOG</h3>
        <div class="log">${log}</div>
      </aside>
    </main>
    <footer>Arrows/WASD move or strike · B bell bends intent · ${state.pack[1] ? `${GEAR[state.pack[1]].key} ${gearName(state.pack[1])}` : 'tool key'} · E cache/spring · . wait · Enter restart · N new seed
    <span>Original ASCII art and code; no external assets. A seeded pass of nine regions: gear decides, the mountain attacks for you.</span></footer>
    ${overlay}`;
}
