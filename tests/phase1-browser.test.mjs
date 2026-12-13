import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveRoot } from './serve-root.mjs';
import { mixesPreviewAndLive } from '../src/buildkind.js';

function hit(a, b) {
  if (!a || !b || a.w < 1 || b.w < 1) return false;
  return a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
}

test('preview title wording and a landscape joystick stay clear', { timeout: 120000 }, async () => {
  const srv = await serveRoot();
  const browser = await chromium.launch();
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 667, height: 375 }, { width: 1280, height: 800 }]) {
      const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 1100, hasTouch: true, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(srv.url + '?mp=off');
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('inuverse.tour.v1', 'skipped:test'); });
      await page.reload();
      const cap = await page.locator('#pv-cap').innerText();
      assert.equal(mixesPreviewAndLive(cap), false, cap);
      assert.match(cap, /preview/i);
      await page.click('#start');
      await page.waitForFunction(() => document.getElementById('hud')?.classList.contains('in'));
      await page.waitForTimeout(700);
      const boxes = await page.evaluate(() => {
        const q = (id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height, radius: s.borderRadius, hidden: el.hidden || s.display === 'none' };
        };
        return { joy: document.body.classList.contains('joy-on'), stick: q('stick'), joy2: q('joy2-pad'), chip: q('npcwork-chip'), chips: document.querySelectorAll('#npcwork-chip').length, first: q('firstday') };
      });
      const landscape = viewport.width > viewport.height && viewport.height <= 520;
      assert.equal(boxes.joy, landscape, `joy @${viewport.width}x${viewport.height}`);
      assert.equal(boxes.chips <= 1, true);
      if (boxes.chip && !boxes.chip.hidden) assert.equal(hit(boxes.stick, boxes.chip), false);
      if (landscape) {
        assert.ok(boxes.joy2 && !boxes.joy2.hidden, 'round joystick pad');
        assert.ok(boxes.joy2.radius === '50%' || parseFloat(boxes.joy2.radius) >= boxes.joy2.w / 2);
        assert.ok(!boxes.stick || boxes.stick.hidden || boxes.stick.w < 1, 'old stick hidden while joystick is on');
      }
      assert.ok(!boxes.first || boxes.first.hidden, 'existing tour flag skips first day');
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.close();
  }
});

test('a new pup gets a skippable first-day card that stays off the controls', { timeout: 120000 }, async () => {
  const srv = await serveRoot();
  const browser = await chromium.launch();
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 667, height: 375 }, { width: 1280, height: 800 }]) {
      const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 1100, hasTouch: true, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(srv.url + '?mp=off');
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.click('#start');
      await page.waitForFunction(() => document.getElementById('hud')?.classList.contains('in'));
      await page.waitForTimeout(600);
      const skip = page.locator('#t-skip');
      if (await skip.count()) await skip.click({ force: true });
      await page.waitForFunction(() => {
        const card = document.getElementById('firstday');
        if (!card || card.hidden || document.body.classList.contains('touring')) return false;
        const r = card.getBoundingClientRect();
        return r.width >= 44 && r.height >= 44 && /First day/.test(card.textContent || '');
      }, null, { timeout: 8000 });
      const boxes = await page.evaluate(() => {
        const q = (id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (r.width < 1 || s.display === 'none' || el.hidden) return null;
          return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
        };
        return { card: q('firstday'), stick: q('stick'), joy: q('joy2-pad'), a: q('btn-a'), ja: q('joy2-a'), emo: q('btn-emo'), chip: q('npcwork-chip'), prompt: q('prompt') };
      });
      assert.ok(boxes.card && boxes.card.w >= 44 && boxes.card.h >= 44, `card @${viewport.width}`);
      for (const [name, box] of Object.entries(boxes)) {
        if (name === 'card' || !box) continue;
        assert.equal(hit(boxes.card, box), false, `first day hits ${name} @${viewport.width}x${viewport.height}`);
      }
      await page.click('#fd-skip');
      await page.waitForFunction(() => document.getElementById('firstday')?.hidden === true);
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.close();
  }
});
