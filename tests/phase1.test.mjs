import test from 'node:test';
import assert from 'node:assert/strict';
import { mixesPreviewAndLive, previewHost, titleCaption } from '../src/buildkind.js';
import { STEP_COPY, beginFirstDay, currentStep, markFirstDay, veteran } from '../src/firstday.js';
import { phoneLandscape } from '../src/joystick.js';

const mem = (v) => ({ getItem: () => v });

test('title wording is preview or live, never both', () => {
  assert.equal(previewHost('localhost'), true);
  assert.equal(previewHost('inu-verse-git-cursor-phase1-preview-eb75-prosper33.vercel.app'), true);
  assert.equal(previewHost('inu-verse-tawny.vercel.app'), false);
  assert.equal(previewHost('inu-verse-r95lu3s8x-prosper33.vercel.app'), false);
  const preview = titleCaption('localhost');
  const live = titleCaption('inu-verse-tawny.vercel.app');
  assert.equal(mixesPreviewAndLive(preview), false);
  assert.equal(mixesPreviewAndLive(live), false);
  assert.match(preview, /preview/i);
  assert.doesNotMatch(preview, /live/i);
  assert.doesNotMatch(live, /preview/i);
  assert.notEqual(preview, live);
});

test('first day is one skippable path and leaves an existing save alone', () => {
  const fresh = { stats: {}, clockSec: 0 };
  assert.equal(veteran(fresh, mem(null)), false);
  beginFirstDay(fresh, mem(null));
  assert.equal(currentStep(fresh), 'tour');
  fresh.tourDone = 'skipped';
  assert.equal(currentStep(fresh), 'streak');
  markFirstDay(fresh, 'streak');
  assert.equal(currentStep(fresh), 'quests');
  markFirstDay(fresh, 'quests');
  assert.equal(currentStep(fresh), null);
  assert.equal(fresh.firstDay.done, true);

  const played = { stats: { bonesEarned: 40 }, clockSec: 9, wardrobe: { owned: ['cap_red'], equipped: { hat: 'cap_red' } }, bones: 500 };
  assert.equal(veteran(played, mem(null)), true);
  assert.equal(beginFirstDay(played, mem(null)), null);
  assert.equal(played.bones, 500);
  assert.equal(played.wardrobe.equipped.hat, 'cap_red');

  const seen = { stats: {}, clockSec: 0 };
  assert.equal(veteran(seen, mem('skipped:test')), true);
  const skip = { stats: {}, clockSec: 0, tourDone: 'done', firstDay: { v: 1 } };
  beginFirstDay(skip, mem(null));
  markFirstDay(skip, 'skip');
  assert.equal(currentStep(skip), null);
  for (const copy of Object.values(STEP_COPY)) {
    const text = `${copy.title} ${copy.next} ${copy.go}`;
    assert.doesNotMatch(text, /earnings|gambl|coach|18\+/i);
  }
});

test('landscape phones are the joystick default size', () => {
  assert.equal(phoneLandscape(667, 375), true);
  assert.equal(phoneLandscape(844, 390), true);
  assert.equal(phoneLandscape(390, 844), false);
  assert.equal(phoneLandscape(1280, 800), false);
});
