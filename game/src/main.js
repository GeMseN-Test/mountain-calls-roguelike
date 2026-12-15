// main.js — one job: wire seed, state, keyboard and renderer together.

import { newGame, applyAction } from './sim.js';
import { render } from './render.js';
import { actionForKey, isRestartKey, isNewSeedKey } from './input.js';
import { shotState } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Math.abs(Math.floor(Number(params.get('seed')))) || Math.floor(Math.random() * 90000) + 1000;

function storedDeath() {
  try { return JSON.parse(localStorage.getItem('turnstone-last-death') || 'null'); }
  catch { return null; }
}

let state = shot ? shotState(shot, seed) : newGame(seed, storedDeath());
render(state, root);

document.addEventListener('keydown', (event) => {
  if (shot) return;
  if (isRestartKey(event)) {
    state = newGame(seed, storedDeath());
    render(state, root);
    return;
  }
  if (isNewSeedKey(event)) {
    seed = Math.floor(Math.random() * 90000) + 1000;
    state = newGame(seed, storedDeath());
    render(state, root);
    return;
  }
  const action = actionForKey(event, state);
  if (!action) return;
  event.preventDefault();
  const wasAlive = state.phase !== 'dead';
  applyAction(state, action);
  if (wasAlive && state.phase === 'dead') {
    try {
      localStorage.setItem('turnstone-last-death', JSON.stringify({
        seed: state.seed, cause: state.deathCause, region: state.region + 1,
      }));
    } catch { /* private mode: the run still ends honestly */ }
  }
  render(state, root);
});
