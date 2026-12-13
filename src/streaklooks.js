// Free cosmetic milestones for the login streak. 7 days: a scarf. 30 days: a cap.
// They are not pins, not Bones, and not $KIBBLE. A gap keeps the count, and these looks stay once granted.
import { OUTFITS, ensureWardrobe } from './outfits.js';
import { ensureStreak } from './loginstreak.js';

export const LOOKS = Object.freeze([
  { day: 7, id: 'streak_week_scarf' },
  { day: 30, id: 'streak_month_cap' },
]);

/** Grant any looks the current streak has earned. Returns the ids added this call. */
export function grantStreakLooks(s) {
  const L = ensureStreak(s);
  const n = Math.max(0, L.count | 0, L.best | 0);
  const w = ensureWardrobe(s);
  const got = [];
  for (const look of LOOKS) {
    if (n < look.day || !OUTFITS[look.id] || w.owned.includes(look.id)) continue;
    w.owned.push(look.id);
    got.push(look.id);
  }
  return got;
}
