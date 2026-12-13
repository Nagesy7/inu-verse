import test from 'node:test';
import assert from 'node:assert/strict';
import { raidNightAt, countdownLabel, sydneyWall } from '../src/raidnight.js';
import { grantRaidClear } from '../src/raidreward.js';

test('Saturday Raid Night is 18:00-21:00 Sydney and the hourly boss stays a town event', () => {
  const satEarly = Date.parse('2026-12-12T06:00:00Z'); // 17:00 Sydney
  const satLive = Date.parse('2026-12-12T08:00:00Z'); // 19:00 Sydney
  const sunday = Date.parse('2026-12-13T02:00:00Z');
  assert.equal(sydneyWall(satEarly).weekday, 'Sat');
  assert.equal(raidNightAt(satEarly).live, false);
  assert.ok(raidNightAt(satEarly).msLeft > 0 && raidNightAt(satEarly).msLeft < 2 * 3600e3);
  assert.equal(raidNightAt(satLive).live, true);
  assert.equal(raidNightAt(sunday).live, false);
  assert.equal(sydneyWall(raidNightAt(sunday).start).weekday, 'Sat');
  assert.equal(sydneyWall(raidNightAt(sunday).start).h, 18);
  assert.match(countdownLabel(sunday), /Raid Night in /);
  const s = { bones: 8, wardrobe: { owned: [], equipped: {} } };
  assert.equal(grantRaidClear(s, false), null);
  assert.equal(grantRaidClear(s, true), 'raid_night_band');
  assert.equal(grantRaidClear(s, true), null);
  assert.equal(s.bones, 8);
});
