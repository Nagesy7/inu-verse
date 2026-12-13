import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PHRASES, phraseOk, wheelSlots, MIN_TARGET } from '../src/quickchat.js';
import { findSlot, overlaps } from '../src/walletfit.js';

test('quick chat is a fixed set of friendly lines and has no free-text field', () => {
  assert.equal(PHRASES.length, 6);
  for (const p of PHRASES) assert.equal(phraseOk(p), true, p);
  const src = fs.readFileSync('src/quickchat.js', 'utf8');
  assert.doesNotMatch(src, /<input|<textarea/);
  assert.equal(MIN_TARGET, 44);
  const slots = wheelSlots(PHRASES.length, 260);
  assert.equal(slots.length, PHRASES.length);
  for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) {
    const d = Math.hypot(slots[i].x - slots[j].x, slots[i].y - slots[j].y);
    assert.ok(d >= MIN_TARGET, 'phrase buttons stay apart');
  }
});

test('wallet pill picks a slot that misses the joystick and the buttons', () => {
  const view = { w: 667, h: 375, safeL: 8, safeT: 8, safeR: 8, safeB: 8, hudBottom: 52 };
  const blocks = [
    { l: 12, t: 250, r: 108, b: 346 },
    { l: 560, t: 250, r: 640, b: 340 },
    { l: 8, t: 8, r: 280, b: 52 },
    { l: 300, t: 320, r: 348, b: 364 },
    { l: 360, t: 320, r: 408, b: 364 },
  ];
  const slot = findSlot(view, { w: 140, h: 44 }, blocks);
  assert.ok(slot, 'a clear slot exists');
  for (const b of blocks) assert.equal(overlaps(slot, b), false);
  assert.ok(slot.l >= 8 && slot.t >= 8 && slot.r <= 659 && slot.b <= 367);
});

test('phone landscape creator is two panes and hub panels are bottom sheets', () => {
  const css = fs.readFileSync('style.css', 'utf8');
  assert.match(css, /#title #creator\{grid-column:2;grid-row:1/);
  assert.match(css, /#title \.title-left\{grid-column:1/);
  assert.match(css, /max-height:60dvh/);
  assert.match(css, /#qchat:not\(\[hidden\]\)/);
});
