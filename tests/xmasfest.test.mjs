import test from 'node:test';
import assert from 'node:assert/strict';
import * as X from '../src/xmasfest.js';
import { OUTFITS } from '../src/outfits.js';
import { HAT_KINDS } from '../src/seasonhats.js';

const DEC13 = Date.parse('2026-12-13T02:00:00Z');
const DEC27 = Date.parse('2026-12-27T02:00:00Z');

test('Christmas tasks and the free set are on before the 26th and off after', () => {
  assert.equal(X.active(DEC13), true);
  assert.equal(X.active(DEC27), false);
  const s = { bones: 12, wardrobe: { owned: [], equipped: {} } };
  assert.equal(X.note(s, 'board', DEC27), null);
  assert.ok(X.note(s, 'board', DEC13));
  assert.ok(X.note(s, 'hello', DEC13));
  const last = X.note(s, 'fire', DEC13);
  assert.equal(last.finished, true);
  assert.deepEqual(last.granted.sort(), ['ss_santa', 'xmas_holly'].sort());
  assert.equal(s.bones, 12);
  assert.equal(X.claim(s, DEC13).length, 0);
  assert.equal(OUTFITS.xmas_holly.price, 0);
  assert.equal(OUTFITS.xmas_holly.season, 'xmas');
  assert.equal(OUTFITS.ss_santa.price, 0);
  assert.ok(HAT_KINDS.includes('holly'));
  assert.equal(X.note(s, 'board', DEC13), null);
  const later = { xmas: s.xmas, wardrobe: s.wardrobe };
  assert.deepEqual(X.claim(later, DEC27), []);
});
