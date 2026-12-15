// gear.js — one job: the four tools, and what each one lets you decide.
// You carry two: the bell always, plus one tool you swap at caches.
// Gear is the decision: the tool in your pack changes which fights are safe.

export const GEAR = {
  bell: {
    id: 'bell', key: 'B', glyph: 'b', name: 'Pilgrim Bell',
    verb: 'Ring: bend the nearest declared intent onto rock, ice or the drop.',
    detail: '2 charges. Springs refill it. Beside the summit shrine it breaks a curse.',
  },
  crampons: {
    id: 'crampons', key: 'K', glyph: 'k', name: 'Crampons',
    verb: 'Grip: never slide on ice. K kicks an adjacent enemy one tile.',
    detail: 'Kick a beast toward rock, ice or the drop and the mountain finishes it.',
  },
  rope: {
    id: 'rope', key: 'R', glyph: 'r', name: 'Climbing Rope',
    verb: 'Pull: drag an enemy within 5 tiles two tiles toward you.',
    detail: 'Anchored, you also cross open gaps the avalanche left behind.',
  },
  pick: {
    id: 'pick', key: 'P', glyph: 'p', name: 'Ice Pick',
    verb: 'Break cracked rock beside you, or brace: no intent damage this turn.',
    detail: 'Bump attacks hit for 3 instead of 2 while the pick is in your pack.',
  },
};

export const SWAPPABLE = ['crampons', 'rope', 'pick'];

export function gearName(id) {
  return id ? GEAR[id].name : 'empty slot';
}
