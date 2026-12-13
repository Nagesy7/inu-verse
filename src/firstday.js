// One skippable path for a brand-new pup: the existing tour, then the login streak, then today's quests.
// Rewards stay where they already are: quests pay Bones, the streak pays cosmetic pins. This file grants nothing.
// An existing save, a finished tour, or a skipped path is never pushed through it again.

export function veteran(s, ls) {
  if (!s) return true;
  if (s.firstDay?.skipped || s.firstDay?.done) return true;
  if (s.firstDay?.v === 1) return false;
  if ((s.stats?.bonesEarned || 0) > 0 || (s.stats?.shifts || 0) > 0 || (s.stats?.served || 0) > 0) return true;
  if ((s.clockSec || 0) > 45) return true;
  if (s.onboardComplete) return true;
  if (s.onboard?.done && Object.keys(s.onboard.done).length) return true;
  if (s.tourDone) return true;
  try { if (ls?.getItem('inuverse.tour.v1')) return true; } catch { /* private mode */ }
  return false;
}

export function beginFirstDay(s, ls) {
  if (!s) return null;
  if (s.firstDay?.v === 1) return s.firstDay;
  if (veteran(s, ls)) return null;
  s.firstDay = { v: 1, streak: false, quests: false };
  return s.firstDay;
}

export function currentStep(s) {
  const f = s?.firstDay;
  if (!f || f.v !== 1 || f.skipped || f.done) return null;
  if (!s.tourDone) return 'tour';
  if (!f.streak) return 'streak';
  if (!f.quests) return 'quests';
  return null;
}

export const STEP_COPY = Object.freeze({
  tour: {
    title: 'First day · 1 of 3',
    next: 'Next: walk the town with Biscuit.',
    go: 'Start tour',
  },
  streak: {
    title: 'First day · 2 of 3',
    next: 'Next: today\'s login counted. Pins are cosmetic.',
    go: 'Got it',
  },
  quests: {
    title: 'First day · 3 of 3',
    next: 'Next: today\'s quests. Finishing one pays Bones.',
    go: 'Open quests',
  },
});

export function markFirstDay(s, id) {
  if (!s?.firstDay) return null;
  if (id === 'skip') s.firstDay.skipped = true;
  else if (id === 'streak') s.firstDay.streak = true;
  else if (id === 'quests') s.firstDay.quests = true;
  if (s.tourDone && s.firstDay.streak && s.firstDay.quests) s.firstDay.done = true;
  if (!currentStep(s) && !s.firstDay.skipped) s.firstDay.done = true;
  return currentStep(s);
}
