// rng.js — one job: deterministic seeded randomness for the whole pass.
// Every seed builds the same mountain, the same quest and the same clue.

export function hashSeed(seed) {
  let h = (seed >>> 0) || 1;
  h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
  return h >>> 0;
}

export function makeRng(seed) {
  let state = hashSeed(seed);
  const next = () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    shuffle: (list) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

export const QUESTS = ['relic', 'curse', 'beast'];

export function questForSeed(seed) {
  return QUESTS[Math.abs(seed) % QUESTS.length];
}

export function clueForQuest(quest) {
  if (quest === 'relic') return 'True clue: bell-metal glints under the summit cairn, east side. Take it and come back.';
  if (quest === 'curse') return 'True clue: the summit shrine weeps black ice. Ring your bell beside it to break the curse.';
  return 'True clue: the old beast dens at the summit cairn. Drive it out — wound it, or lure it onto the rocks.';
}

export function questLabel(quest) {
  if (quest === 'relic') return 'RECOVER THE RELIC';
  if (quest === 'curse') return 'BREAK THE CURSE';
  return 'DRIVE OUT THE BEAST';
}
