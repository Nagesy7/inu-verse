// Slim Christmas festival. On only while the Sydney Christmas window is the theme (1-26 Dec).
// Three free tasks, then a free cosmetic set. No pass, nothing to buy, no Bones, no random loot.
import { currentSeason } from './seasons.js';
import { OUTFITS, ensureWardrobe } from './outfits.js';

export const TASKS = Object.freeze([
  { id: 'board', text: 'Read the Town Board in the plaza' },
  { id: 'hello', text: 'Say hello to one townsfolk' },
  { id: 'fire', text: 'Stand by the plaza fire pit' },
]);
export const SET = Object.freeze(['ss_santa', 'xmas_holly']);

export function active(ms = Date.now()) {
  return currentSeason(ms).holiday === 'xmas';
}

export function ensure(s) {
  if (!s.xmas || s.xmas.v !== 1) s.xmas = { v: 1, done: [], claimed: false };
  if (!Array.isArray(s.xmas.done)) s.xmas.done = [];
  return s.xmas;
}

export function note(s, id, ms = Date.now()) {
  if (!active(ms) || !TASKS.some((t) => t.id === id)) return null;
  const X = ensure(s);
  if (X.done.includes(id)) return null;
  X.done.push(id);
  const finished = TASKS.every((t) => X.done.includes(t.id));
  const granted = finished ? claim(s, ms) : [];
  return { id, finished, granted };
}

export function claim(s, ms = Date.now()) {
  if (!active(ms)) return [];
  const X = ensure(s);
  if (!TASKS.every((t) => X.done.includes(t.id)) || X.claimed) return [];
  const w = ensureWardrobe(s);
  const got = [];
  for (const id of SET) {
    if (!OUTFITS[id] || w.owned.includes(id)) continue;
    w.owned.push(id);
    got.push(id);
  }
  X.claimed = true;
  return got;
}

export function view(s, ms = Date.now()) {
  const on = active(ms);
  const X = s?.xmas?.v === 1 ? s.xmas : { done: [], claimed: false };
  return { on, tasks: TASKS.map((t) => ({ ...t, done: X.done?.includes(t.id) })), claimed: !!X.claimed };
}
