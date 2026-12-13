import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dismissNudge, shouldNudge } from '../src/accountnudge.js';

test('the account prompt waits until First Day is finished, and never blocks a dismiss', () => {
  assert.equal(shouldNudge({}, false), false);
  assert.equal(shouldNudge({ firstDay: { v: 1, done: true, skipped: true } }, false), false);
  assert.equal(shouldNudge({ firstDay: { v: 1, streak: true, quests: true } }, false), false);
  const s = { firstDay: { v: 1, done: true }, bones: 40, home: 'cottage' };
  assert.equal(shouldNudge(s, false), true);
  assert.equal(shouldNudge(s, true), false);
  dismissNudge(s);
  assert.equal(s.accountNudge.dismissed, true);
  assert.equal(shouldNudge(s, false), false);
  assert.equal(s.bones, 40);
  const ui = fs.readFileSync('src/accountnudgeui.js', 'utf8');
  assert.match(ui, /btn-phantom|signIn/);
  assert.doesNotMatch(ui, /seed phrase is [^n]|private key|mnemonic/i);
  assert.match(ui, /seed phrase is never asked for/);
});
