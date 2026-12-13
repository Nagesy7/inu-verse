import test from 'node:test';
import assert from 'node:assert/strict';
import { SETS, everyDistrictHasASet, TOWN_AREAS } from '../src/soundsets.js';
import { DISTRICTS } from '../src/districts.js';
import * as S from '../src/soundscape.js';
import { earnBones } from '../src/outfits.js';

test('every town area and arcade district has its own quiet generated sound set', () => {
  assert.equal(everyDistrictHasASet(), true);
  const doors = new Set();
  for (const id of [...TOWN_AREAS, ...DISTRICTS.map((d) => d.id)]) {
    const s = SETS[id];
    assert.ok(s.stepVol <= 0.02 && s.stepVol > 0, id);
    doors.add(s.door.join(','));
  }
  assert.equal(doors.size, TOWN_AREAS.length + DISTRICTS.length, 'door chimes differ');
  assert.ok(S.DEFAULTS.music <= 0.25 && S.DEFAULTS.amb <= 0.2 && S.DEFAULTS.sfx <= 0.3);
  assert.equal(S.DEFAULTS.muted, false);
});

test('a Bones earn still pays the same total and can announce it', () => {
  const s = { bones: 10, wardrobe: { owned: [], equipped: {} }, stats: { bonesEarned: 0 } };
  const r = earnBones(s, 25);
  assert.equal(r.total, 25);
  assert.equal(s.bones, 35);
});
