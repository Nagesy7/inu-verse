import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as N from '../src/neighbour.js';

test('boards keep a diner best and an Academy streak with no prizes and no Bones', () => {
  const s = { bones: 40, player: { name: 'Pip' }, academy: { streak: { count: 6 } } };
  N.noteDiner(s, { stars: 2, served: 8 });
  N.noteDiner(s, { stars: 1, served: 20 });
  assert.equal(s.bones, 40);
  assert.deepEqual(s.hood.diner, { stars: 2, served: 8 });
  const diner = N.dinerBoard(s);
  assert.equal(diner.local, true);
  assert.match(diner.label, /No prizes/);
  assert.equal(diner.rows.find((r) => r.me).stars, 2);
  const academy = N.academyBoard(s);
  assert.equal(academy.rows.find((r) => r.me).streak, 6);
  assert.match(academy.label, /not a live board/);
  assert.equal(diner.rows.every((r) => r.prize == null), true);
});

test('photo wall and practice guestbook use preset lines, and hide or report stays on this device', () => {
  const s = { bones: 3, player: { name: 'Pip' } };
  assert.equal(N.pickPhoto(s, 'nope').ok, false);
  assert.equal(N.pickPhoto(s, 'porch').ok, true);
  assert.equal(N.photoWall(s).wall.some((p) => p.me && p.text === 'Home porch'), true);
  N.reportItem(s, 'mine');
  assert.equal(N.photoWall(s).wall.some((p) => p.id === 'mine'), false);
  assert.equal(s.hood.reported.includes('mine'), true);
  assert.equal(s.bones, 3);
  assert.equal(N.signDemo(s, 'free text please').ok, false);
  assert.equal(N.signDemo(s, 'Lovely home!').ok, true);
  const id = N.demoBook(s)[0].i;
  N.hideItem(s, id);
  assert.equal(N.demoBook(s).some((e) => e.i === id), false);
  const html = N.panelHtml(s);
  assert.match(html, /Photo of the Week/);
  assert.doesNotMatch(html, /<input|textarea|earnings/i);
});

test('an old save with no hood field still loads', () => {
  const old = JSON.parse('{"v":2,"bones":12,"player":{"name":"Old"}}');
  const board = N.dinerBoard(old);
  assert.equal(board.rows.find((r) => r.me).served, 0);
  assert.equal(old.bones, 12);
});

test('a friend visit offers preset lines and a hide control, not a free-text box', () => {
  const m = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const r4 = m.slice(m.indexOf('function sharedBuildBar'), m.indexOf('function roomCell'));
  assert.match(r4, /data-gbpreset/);
  assert.match(r4, /data-gbhide/);
  assert.match(r4, /HOME\.sign\(/);
  assert.doesNotMatch(r4, /<input|textarea|#gbtext/);
  assert.doesNotMatch(r4, /\bbones\b|\bprice\b|\bkibble\b/i);
});
