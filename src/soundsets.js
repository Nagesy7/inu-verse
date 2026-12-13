// Original generated footsteps and door chimes. One set per town area and per arcade district.
// Numbers only: audio.js turns them into WebAudio noise and tones. Nothing is sampled from a recording.
import { DISTRICTS } from './districts.js';

export const TOWN_AREAS = ['plaza', 'market', 'arcade', 'park'];
export const SETS = Object.freeze({
  plaza: { stepHp: 900, stepVol: 0.018, door: [523, 659] },
  market: { stepHp: 1600, stepVol: 0.016, door: [698, 880] },
  arcade: { stepHp: 2400, stepVol: 0.014, door: [880, 1174] },
  park: { stepHp: 520, stepVol: 0.018, door: [392, 494] },
  'arcade-row': { stepHp: 2100, stepVol: 0.014, door: [784, 988] },
  arena: { stepHp: 720, stepVol: 0.02, door: [440, 554] },
  'fud-field': { stepHp: 1100, stepVol: 0.016, door: [494, 659] },
  stadium: { stepHp: 1320, stepVol: 0.018, door: [587, 740] },
  parkour: { stepHp: 1860, stepVol: 0.015, door: [659, 831] },
  'race-park': { stepHp: 2050, stepVol: 0.017, door: [740, 932] },
});
export function setFor(id) { return SETS[id] || SETS.plaza; }
export function everyDistrictHasASet() {
  return TOWN_AREAS.every((id) => SETS[id]) && DISTRICTS.every((d) => SETS[d.id] && SETS[d.id].door.length === 2);
}
