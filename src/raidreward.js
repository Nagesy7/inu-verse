// One cosmetic for clearing the hourly boss. Skill only: the sim must say cleared.
// No Bones, no random pick, no paid entry.
import { OUTFITS, ensureWardrobe } from './outfits.js';

export const CLEAR_LOOK = 'raid_night_band';

export function grantRaidClear(s, cleared) {
  if (!cleared || !OUTFITS[CLEAR_LOOK]) return null;
  const w = ensureWardrobe(s);
  if (w.owned.includes(CLEAR_LOOK)) return null;
  w.owned.push(CLEAR_LOOK);
  return CLEAR_LOOK;
}
