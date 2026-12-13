import test from 'node:test';
import assert from 'node:assert/strict';
import * as Q from '../src/quests.js';
import { boardNotes } from '../src/questsui.js';
import { grantStreakLooks, LOOKS } from '../src/streaklooks.js';
import * as LS from '../src/loginstreak.js';

test('the plaza town board names the three daily quests', () => {
  const day = Q.today(Date.parse('2026-12-13T02:00:00Z'), 'market');
  const s = {};
  const notes = boardNotes(day.list, Q.ensure(s, day.day));
  assert.equal(notes.length, 3);
  assert.equal(day.list.length, 3);
  for (let i = 0; i < 3; i++) assert.ok(notes[i].label.length > 0, notes[i].label);
});

test('7 and 30 day looks are free cosmetics and a gap does not remove them', () => {
  const s = {};
  const t = Date.parse('2026-12-01T02:00:00Z');
  for (let d = 0; d < 7; d++) LS.deviceCheckIn(s, t + d * 864e5);
  assert.equal(s.loginStreak.count, 7);
  assert.deepEqual(grantStreakLooks(s), ['streak_week_scarf']);
  assert.equal(s.bones || 0, 0);
  LS.deviceCheckIn(s, t + 9 * 864e5);
  assert.equal(s.loginStreak.count, 7, 'missed day keeps the count');
  assert.deepEqual(grantStreakLooks(s), []);
  s.loginStreak.count = 30; s.loginStreak.best = 30;
  assert.deepEqual(grantStreakLooks(s), ['streak_month_cap']);
  assert.deepEqual(LOOKS.map((l) => l.day), [7, 30]);
  const old = { loginStreak: { v: 1, count: 30, best: 30, last: '2026-12-01', source: 'device', wallet: null, unlocked: [], devicePins: [], pinRule: 'wallet', pin: null } };
  grantStreakLooks(old);
  assert.ok(old.wardrobe.owned.includes('streak_week_scarf'));
  assert.ok(old.wardrobe.owned.includes('streak_month_cap'));
  assert.equal(old.bones, undefined);
});
