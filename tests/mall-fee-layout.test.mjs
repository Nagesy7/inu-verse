// The Mall fee line stays whole on a phone: not cut by the card, and not hidden under the learn card.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveRoot } from './serve-root.mjs';

const VIEWS = [
  { width: 667, height: 375 },
  { width: 844, height: 390 },
  { width: 390, height: 844 },
];

test('mall fee copy is fully on screen at 667, 844 and 390', { timeout: 120000 }, async () => {
  const srv = await serveRoot();
  const browser = await chromium.launch();
  try {
    for (const viewport of VIEWS) {
      const ctx = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(srv.url + '?mp=off');
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('inuverse.tour.v1', 'skipped:test'); });
      await page.reload();
      await page.click('#start');
      await page.waitForFunction(() => document.getElementById('hud')?.classList.contains('in'));
      await page.evaluate(() => {
        let chip = document.getElementById('mp-chip');
        if (!chip) { chip = document.createElement('div'); chip.id = 'mp-chip'; chip.textContent = '1 online'; document.body.appendChild(chip); }
        __inu.open('mall', { cat: 'jewelry' });
      });
      await page.waitForSelector('#mallgrid .fee-toggle');
      await page.locator('#mallgrid .fee-toggle').first().click();
      await page.waitForSelector('#mallgrid .checkout.open .mall-split');
      await page.waitForFunction(() => { const ob = document.getElementById('obcard'); return ob && !ob.hidden; }, null, { timeout: 4000 });
      const at = `${viewport.width}x${viewport.height}`;
      const rows = await page.evaluate(() => {
        const ob = document.getElementById('obcard');
        const obR = ob && !ob.hidden ? ob.getBoundingClientRect() : null;
        const hits = (a, b) => !!(a && b && a.right > b.left + 2 && a.left < b.right - 2 && a.bottom > b.top + 2 && a.top < b.bottom - 2);
        const sub = document.querySelector('#panel-body .sub');
        const subR = sub.getBoundingClientRect();
        return {
          sub: (sub.innerText || '').replace(/\s+/g, ' ').trim(),
          subClip: sub.scrollHeight - sub.clientHeight,
          subUnder: hits(subR, obR),
          chip: (() => { const c = document.getElementById('mp-chip'); if (!c) return null; const r = c.getBoundingClientRect(); return { show: getComputedStyle(c).display !== 'none' && r.width > 2, hit: hits(subR, r) }; })(),
          fees: [...document.querySelectorAll('#mallgrid .checkout.open .mall-split')].map((el) => {
            const card = el.closest('.card').getBoundingClientRect();
            const r = el.getBoundingClientRect();
            const lines = [...el.getClientRects()];
            return {
              text: (el.innerText || '').replace(/\s+/g, ' ').trim(),
              clip: el.scrollWidth - el.clientWidth,
              cut: lines.some((ln) => ln.right > card.right + 1 || ln.left < card.left - 1 || ln.bottom > card.bottom + 1),
              under: hits(r, obR),
              w: Math.round(r.width),
            };
          }),
        };
      });
      assert.match(rows.sub, /price includes 2%/i, at);
      assert.match(rows.sub, /prize pools/i, at);
      assert.ok(rows.subClip <= 2, `subtitle clipped @${at}`);
      assert.equal(rows.subUnder, false, `subtitle under the learn card @${at}`);
      assert.equal(rows.chip?.hit, false, `online chip covers the fee line @${at}`);
      assert.ok(rows.fees.length >= 1, at);
      assert.equal(rows.fees[0].under, false, `first fee under the learn card @${at} ${rows.fees[0].text}`);
      const clear = rows.fees.filter((fee) => !fee.under);
      for (const fee of rows.fees) {
        assert.match(fee.text, /2% fee/i, at + ' ' + fee.text);
        assert.match(fee.text, /pools/i, at + ' ' + fee.text);
        assert.ok(fee.clip <= 2, `fee clipped @${at} ${fee.text}`);
        assert.equal(fee.cut, false, `fee outside its card @${at}`);
        assert.ok(fee.w >= 120, `fee column too narrow @${at} ${fee.w}`);
      }
      for (const fee of clear.slice(0, 2)) assert.equal(fee.under, false, `fee under the learn card @${at} ${fee.text}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.close();
  }
});
