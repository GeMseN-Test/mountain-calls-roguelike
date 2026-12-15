// regions.js — one job: build the nine connected regions of the pass.
// Each region has a geometric identity you can recognise on the way back:
// pines, switchbacks, ravine, ice teeth, cracked gallery, sunken stair,
// long bridge, bear hollow, summit cairn. Seeded, always connected.

import { makeRng } from './rng.js';
import { makeEnemy } from './enemies.js';

export const W = 30;
export const H = 15;
export const GATE_Y = 7;

export const REGION_NAMES = [
  'Trailhead Pines', 'The Switchbacks', 'Rope Ravine', 'Frozen Teeth',
  'Cracked Gallery', 'Sunken Stair', 'The Long Bridge', 'Bear Hollow',
  'Summit Cairn',
];

const WALLS = new Set(['#', '^', 'T', '%']);
export const isWall = (ch) => WALLS.has(ch);
export const isGap = (ch) => ch === ':';

function blank(rng) {
  const grid = [];
  for (let y = 0; y < H; y++) {
    const row = [];
    for (let x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) row.push('#');
      else row.push(rng.chance(0.22) ? ',' : '.');
    }
    grid.push(row);
  }
  return grid;
}

function scatter(grid, rng, ch, count, area) {
  let placed = 0, guard = 0;
  while (placed < count && guard++ < 400) {
    const x = rng.int(area.x0, area.x1), y = rng.int(area.y0, area.y1);
    if (grid[y][x] === '.' || grid[y][x] === ',') { grid[y][x] = ch; placed++; }
  }
}

function hWall(grid, y, x0, x1, ch = '#') {
  for (let x = x0; x <= x1; x++) grid[y][x] = ch;
}
function vWall(grid, x, y0, y1, ch = '#') {
  for (let y = y0; y <= y1; y++) grid[y][x] = ch;
}
function patch(grid, x0, y0, x1, y1, ch) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[y][x] = ch;
}

const BUILDERS = [
  // 1 Trailhead Pines — learn to move, one wolf, trees to break lines.
  (g, rng) => {
    scatter(g, rng, 'T', 26, { x0: 3, y0: 2, x1: 26, y1: 12 });
    scatter(g, rng, '#', 6, { x0: 5, y0: 2, x1: 25, y1: 12 });
  },
  // 2 The Switchbacks — two rock shelves, gaps at opposite ends. Crampons here.
  (g, rng) => {
    hWall(g, 4, 2, 23); hWall(g, 10, 6, 27);
    g[4][24] = '.'; g[10][5] = '.';
    scatter(g, rng, '~', 10, { x0: 8, y0: 5, x1: 22, y1: 9 });
    scatter(g, rng, 'T', 8, { x0: 3, y0: 1, x1: 26, y1: 13 });
  },
  // 3 Rope Ravine — a drop down the middle, two bridges. Rope here.
  (g, rng) => {
    patch(g, 14, 1, 15, 13, ':');
    g[GATE_Y][14] = '='; g[GATE_Y][15] = '=';
    g[11][14] = '='; g[11][15] = '=';
    scatter(g, rng, '#', 10, { x0: 3, y0: 2, x1: 26, y1: 12 });
    scatter(g, rng, 'T', 8, { x0: 3, y0: 2, x1: 12, y1: 12 });
  },
  // 4 Frozen Teeth — ice field, rock teeth, a bridge over a drop at the east.
  // The avalanche takes that bridge; the south ice ledge is the way home.
  (g, rng) => {
    patch(g, 7, 3, 18, 11, '~');
    for (const [x, y] of [[10, 5], [13, 8], [16, 4], [11, 10], [17, 9]]) g[y][x] = '#';
    patch(g, 21, 1, 21, 13, ':');
    g[GATE_Y][21] = '=';
    patch(g, 19, 12, 23, 13, '~');
    g[12][21] = '~'; g[13][21] = '~';
    scatter(g, rng, 'T', 6, { x0: 2, y0: 2, x1: 6, y1: 12 });
    scatter(g, rng, '#', 5, { x0: 23, y0: 2, x1: 27, y1: 12 });
    void rng;
  },
  // 5 Cracked Gallery — a cracked wall; the pick is before it, a cache behind.
  (g, rng) => {
    vWall(g, 17, 1, 13, '%');
    g[12][17] = '.'; // the long way round, south
    scatter(g, rng, '#', 12, { x0: 3, y0: 2, x1: 26, y1: 12 });
    scatter(g, rng, '~', 8, { x0: 19, y0: 3, x1: 26, y1: 10 });
  },
  // 6 Sunken Stair — diagonal shelves, wraiths, a spring that cleanses curse.
  (g, rng) => {
    for (let i = 0; i < 5; i++) { hWall(g, 3 + i * 2, 4 + i * 4, 9 + i * 4); }
    scatter(g, rng, '^', 8, { x0: 3, y0: 2, x1: 26, y1: 12 });
    scatter(g, rng, '~', 6, { x0: 5, y0: 8, x1: 24, y1: 12 });
  },
  // 7 The Long Bridge — one bridge over a wide drop, ice ledge far south.
  // The avalanche breaks the bridge middle; rope or the ledge gets you home.
  (g, rng) => {
    patch(g, 10, 1, 19, 12, ':');
    for (let x = 10; x <= 19; x++) g[GATE_Y][x] = '=';
    patch(g, 10, 13, 19, 13, '~');
    g[12][10] = '~'; g[12][19] = '~';
    scatter(g, rng, '#', 6, { x0: 2, y0: 2, x1: 8, y1: 12 });
    scatter(g, rng, '#', 6, { x0: 21, y0: 2, x1: 27, y1: 12 });
  },
  // 8 Bear Hollow — open arena, ring of pines, spring and bell refill.
  (g, rng) => {
    scatter(g, rng, 'T', 18, { x0: 4, y0: 2, x1: 25, y1: 12 });
    patch(g, 12, 5, 17, 9, ',');
    scatter(g, rng, '#', 6, { x0: 5, y0: 2, x1: 24, y1: 12 });
  },
  // 9 Summit Cairn — the objective east, cracked rock and cliff around it.
  (g, rng) => {
    scatter(g, rng, '^', 16, { x0: 4, y0: 2, x1: 24, y1: 12 });
    vWall(g, 22, 2, 12, '%');
    g[GATE_Y][22] = '%';
    g[3][22] = '.'; g[11][22] = '.';
    patch(g, 24, 5, 27, 9, ',');
    scatter(g, rng, '~', 10, { x0: 6, y0: 4, x1: 18, y1: 10 });
    for (const [x, y] of [[24, 5], [27, 5], [24, 9], [27, 9], [26, 4], [26, 10]]) g[y][x] = '^';
  },
];

const SPAWNS = [
  ['wolf'], ['wolf', 'ram'], ['wolf', 'wolf'], ['wolf', 'wolf'],
  ['ram', 'wraith'], ['wraith', 'wraith'], ['wolf', 'ram'],
  ['bear', 'wolf'], [],
];

const CACHES = [
  null,
  { x: 3, y: 12, kind: 'gear', tool: 'crampons' },
  { x: 4, y: 3, kind: 'gear', tool: 'rope' },
  null,
  { x: 4, y: 12, kind: 'gear', tool: 'pick' },
  { x: 3, y: 3, kind: 'spring' },
  null,
  { x: 3, y: 12, kind: 'spring' },
  null,
];

export function tileAt(region, x, y) {
  if (x < 0 || y < 0 || x >= W || y >= H) return '#';
  return region.tiles[y][x];
}

export function setTile(region, x, y, ch) {
  const row = region.tiles[y].split('');
  row[x] = ch;
  region.tiles[y] = row.join('');
}

// Walkable for path checks. Rope crosses gaps; nothing crosses walls.
export function passable(ch, withRope = false) {
  if (isWall(ch)) return false;
  if (isGap(ch)) return withRope;
  return true;
}

export function reachable(region, from, to, withRope = false) {
  const seen = new Set([`${from.x},${from.y}`]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy, key = `${nx},${ny}`;
      if (seen.has(key)) continue;
      if (!passable(tileAt(region, nx, ny), withRope)) continue;
      seen.add(key); queue.push({ x: nx, y: ny });
    }
  }
  return false;
}

function carveCorridor(grid) {
  for (let x = 1; x < W - 1; x++) {
    if (isWall(grid[GATE_Y][x]) || isGap(grid[GATE_Y][x])) grid[GATE_Y][x] = '.';
  }
}

export function buildRegion(seed, index, quest) {
  const rng = makeRng(seed * 31 + index * 1013 + 7);
  const grid = blank(rng);
  BUILDERS[index](grid, rng);
  // Gates: west always, east except the summit.
  grid[GATE_Y][0] = '<';
  grid[GATE_Y][1] = '.';
  if (index < 8) { grid[GATE_Y][W - 1] = '>'; grid[GATE_Y][W - 2] = '.'; }
  else { grid[GATE_Y][W - 1] = '#'; grid[GATE_Y][W - 2] = ','; }
  const region = {
    index, name: REGION_NAMES[index],
    tiles: grid.map((row) => row.join('')),
    enemies: [], caches: [], visited: false, avalanche: false,
  };
  // Guarantee the crossing: if seeded scatter sealed it, carve the gate row.
  const east = index < 8 ? { x: W - 2, y: GATE_Y } : { x: 26, y: GATE_Y };
  if (!reachable(region, { x: 1, y: GATE_Y }, east)) {
    carveCorridor(grid);
    region.tiles = grid.map((row) => row.join(''));
  }
  const cache = CACHES[index];
  if (cache) {
    region.caches.push({ ...cache, used: false });
    if (isWall(tileAt(region, cache.x, cache.y)) || isGap(tileAt(region, cache.x, cache.y))) {
      setTile(region, cache.x, cache.y, '.');
    }
    const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [cache.x + dx, cache.y + dy]);
    if (!neighbours.some(([x, y]) => passable(tileAt(region, x, y)))) {
      setTile(region, cache.x + 1, cache.y, '.');
    }
  }
  // Enemies spawn in the east half, on open ground, away from the gate row entry.
  let id = index * 10;
  const types = [...SPAWNS[index]];
  if (index === 8) {
    if (quest === 'beast') types.push('bear');
    else types.push('wraith', 'wolf');
  }
  for (const type of types) {
    if (index === 0 && type === 'wolf') {
      setTile(region, 5, GATE_Y, '.');
      setTile(region, 4, GATE_Y - 2, '#');
      region.enemies.push(makeEnemy(type, 5, GATE_Y, id++));
      continue;
    }
    let spot = null, guard = 0;
    while (!spot && guard++ < 300) {
      const x = rng.int(15, 26), y = rng.int(2, 12);
      const ch = tileAt(region, x, y);
      if (!passable(ch) || ch === '~') continue;
      if (region.enemies.some((e) => e.x === x && e.y === y)) continue;
      if (index === 8 && quest === 'beast' && x < 23) continue;
      spot = { x, y };
    }
    if (spot) region.enemies.push(makeEnemy(type, spot.x, spot.y, id++, index === 8 && quest === 'beast' && type === 'bear'));
  }
  return region;
}

export function objectiveTile(quest) {
  // Summit, east of the cracked wall: relic, shrine or the beast's den.
  return { x: 26, y: GATE_Y, kind: quest };
}
