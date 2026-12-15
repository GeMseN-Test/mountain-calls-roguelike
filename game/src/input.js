// input.js — one job: keyboard turns. One key, one turn, one promise kept.

export function actionForKey(event, state) {
  const key = event.key;
  const lower = key.toLowerCase();
  if (key === 'ArrowUp' || lower === 'w') return { type: 'move', dir: 'north' };
  if (key === 'ArrowDown' || lower === 's') return { type: 'move', dir: 'south' };
  if (key === 'ArrowLeft' || lower === 'a') return { type: 'move', dir: 'west' };
  if (key === 'ArrowRight' || lower === 'd') return { type: 'move', dir: 'east' };
  if (lower === 'b') return { type: 'bell' };
  if (lower === 'e') return { type: 'cache' };
  if (key === '.' || key === ' ') return { type: 'wait' };
  const tool = state.pack[1];
  if (tool === 'crampons' && lower === 'k') return { type: 'tool', tool };
  if (tool === 'rope' && lower === 'r') return { type: 'tool', tool };
  if (tool === 'pick' && lower === 'p') return { type: 'tool', tool };
  return null;
}

export function isRestartKey(event) {
  return event.key === 'Enter';
}
export function isNewSeedKey(event) {
  return event.key.toLowerCase() === 'n';
}
