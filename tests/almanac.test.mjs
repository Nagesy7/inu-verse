import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../src/almanac.js';

const day = '2026-12-13';

test('the town lantern count is shared and a carry does not change Bones', () => {
  assert.equal(A.sharedLanterns(day), A.sharedLanterns(day));
  assert.notEqual(A.sharedLanterns(day), A.sharedLanterns('2026-12-14'));
  const s = { bones: 18, player: { name: 'Pip' } };
  const a = A.lightLantern(s, day);
  const b = A.lightLantern(s, day);
  assert.equal(a.ok, true);
  assert.equal(a.shared, A.sharedLanterns(day));
  assert.equal(b.ok, false);
  assert.equal(s.bones, 18);
  assert.equal(s.almanac.lit, 1);
  assert.equal(a.glow, false);
});

test('four pages grant the ribbon and three carries grant the glow, once', () => {
  const s = { bones: 4 };
  for (const id of ['plaza', 'jobs', 'raid', 'boards']) {
    const r = A.readPage(s, id);
    assert.equal(r.ok, true);
  }
  assert.equal(s.wardrobe.owned.includes(A.RIBBON), true);
  assert.equal(A.readPage(s, 'plaza').ribbon, false);
  A.lightLantern(s, '2026-12-01');
  A.lightLantern(s, '2026-12-02');
  const third = A.lightLantern(s, '2026-12-03');
  assert.equal(third.glow, true);
  assert.equal(s.wardrobe.owned.includes(A.GLOW), true);
  assert.equal(A.lightLantern(s, '2026-12-04').glow, false);
  assert.equal(s.bones, 4);
  assert.equal(A.readPage(s, 'nope').ok, false);
});

test('an old save with no almanac still opens, and the panel has no free-text box', () => {
  const old = JSON.parse('{"v":2,"bones":9,"player":{"name":"Old"}}');
  const v = A.view(old, day);
  assert.equal(v.read, 0);
  assert.equal(old.bones, 9);
  const html = A.panelHtml(old, day);
  assert.match(html, /Town Almanac/);
  assert.match(html, /Lantern Walk/);
  assert.match(html, /same on every device/);
  assert.doesNotMatch(html, /<input|textarea|earnings|Math\.random/);
});
