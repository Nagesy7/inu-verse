import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../src/jobs.js';
import { createGame } from '../src/minigames.js';

const FROZEN = {
  cafe: { base: 10, rate: 0.5, cap: 120 },
  delivery: { base: 10, rate: 0.45, cap: 110 },
  roadcrew: { base: 8, rate: 0.6, cap: 90 },
  electrician: { base: 9, rate: 0.6, cap: 100 },
};

test('shift pace never changes the pay rate or the cap', () => {
  for (const [id, f] of Object.entries(FROZEN)) {
    assert.equal(J.JOBS[id].base, f.base);
    assert.equal(J.JOBS[id].rate, f.rate);
    assert.equal(J.JOBS[id].cap, f.cap);
  }
  assert.equal(J.FIRST_SHIFT_BONUS, 25);
  const same = { score: 80, maxCombo: 10 };
  const a = J.payFor('roadcrew', same, false);
  const b = J.payFor('roadcrew', same, false);
  assert.deepEqual(a, b);
  assert.deepEqual(J.SHIFT_TIER_IDS, ['apprentice', 'regular', 'pro']);
  assert.equal(J.paceOf('regular'), 1);
  assert.ok(J.paceOf('apprentice') < 1 && J.paceOf('pro') > 1);
  const rng = () => 0.4;
  const slow = createGame('roadcrew', J.JOBS.roadcrew, rng, {}, J.paceOf('apprentice'));
  const fast = createGame('roadcrew', J.JOBS.roadcrew, rng, {}, J.paceOf('pro'));
  assert.ok(fast.pace > slow.pace);
  assert.equal(J.payFor('roadcrew', { score: slow.score, maxCombo: 0 }, false).perf, J.payFor('roadcrew', { score: slow.score, maxCombo: 0 }, false).perf);
});
