// enemies.js — one job: the four beasts and the intent each one declares.
// An intent is a promise: the exact tile, the exact damage, next turn.
// Your whole game is deciding where that promise lands.

export const ENEMIES = {
  wolf: {
    id: 'wolf', glyph: 'w', name: 'wolf', hp: 5, dmg: 3, range: 4,
    intentKind: 'pounce', intentVerb: 'pounces on',
    note: 'Pounces to your tile from up to 4 away. It cannot stop on ice.',
  },
  ram: {
    id: 'ram', glyph: 'R', name: 'ram', hp: 7, dmg: 4, range: 5,
    intentKind: 'charge', intentVerb: 'charges',
    note: 'Charges your tile along a clear row or column. Rock stops it hard.',
  },
  wraith: {
    id: 'wraith', glyph: 'g', name: 'wraith', hp: 4, dmg: 2, range: 5,
    intentKind: 'curse', intentVerb: 'curses',
    note: 'Curses your tile from up to 5 away: 2 damage and a curse stack.',
  },
  bear: {
    id: 'bear', glyph: 'B', name: 'bear', hp: 10, dmg: 4, range: 2,
    intentKind: 'sweep', intentVerb: 'sweeps',
    note: 'Sweeps your tile from beside you. The summit beast is older and worse.',
  },
};

export function makeEnemy(type, x, y, id, boss = false) {
  const base = ENEMIES[type];
  return {
    id, type, x, y, boss,
    hp: boss ? 12 : base.hp,
    maxHp: boss ? 12 : base.hp,
    dmg: boss ? 5 : base.dmg,
    stun: 0,
    intent: null,
  };
}

export function enemyLabel(enemy) {
  return enemy.boss ? 'old beast' : ENEMIES[enemy.type].name;
}
