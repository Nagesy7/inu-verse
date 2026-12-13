// Landscape chat sits between the round joystick and the right-hand buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import { chromium } from 'playwright';
import { serveRoot } from './serve-root.mjs';

function startLocalChat() {
  const srv = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
  srv.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (!key) { socket.destroy(); return; }
    const accept = crypto.createHash('sha1').update(String(key) + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    const send = (text) => {
      const payload = Buffer.from(text);
      socket.write(Buffer.concat([Buffer.from([0x81, payload.length]), payload]));
    };
    socket.on('data', (chunk) => {
      if (chunk.length < 2 || (chunk[0] & 15) !== 1) return;
      let len = chunk[1] & 127;
      let off = 2;
      if (len === 126) { len = chunk.readUInt16BE(2); off = 4; }
      const mask = chunk.subarray(off, off + 4);
      const data = Buffer.from(chunk.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < data.length; i++) data[i] ^= mask[i % 4];
      let msg; try { msg = JSON.parse(data.toString()); } catch { return; }
      if (msg.t === 'hi') send(JSON.stringify({ t: 'w', id: 'local-test', name: msg.name || 'Pup', inst: 1, room: 'city', players: [] }));
    });
  });
  return new Promise((ok) => srv.listen(0, '127.0.0.1', () => ok({ url: `ws://127.0.0.1:${srv.address().port}`, close: () => srv.close() })));
}

const VIEWS = [
  { width: 390, height: 844, landscape: false },
  { width: 667, height: 375, landscape: true },
  { width: 844, height: 390, landscape: true },
  { width: 1280, height: 800, landscape: false },
];

function hit(a, b) {
  if (!a || !b || a.w < 2 || b.w < 2) return false;
  return a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y;
}

test('landscape chat clears the joystick and the right-hand buttons', { timeout: 120000 }, async () => {
  const srv = await serveRoot();
  const chat = await startLocalChat();
  const browser = await chromium.launch();
  try {
    for (const viewport of VIEWS) {
      const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 1100, hasTouch: true, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(srv.url + '?mp=' + encodeURIComponent(chat.url));
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('inuverse.tour.v1', 'skipped:test'); localStorage.removeItem('inuverse.mp.off'); });
      await page.reload();
      await page.click('#start');
      await page.waitForFunction(() => document.getElementById('hud')?.classList.contains('in') && document.getElementById('mp-chat'), null, { timeout: 15000 });
      if (viewport.landscape) {
        const tucked = await page.evaluate(() => { const r = document.getElementById('mp-chat').getBoundingClientRect(); return r.width < 2; });
        assert.equal(tucked, true, 'chat tucked @' + viewport.width);
        await page.click('#land-chat');
      }
      await page.waitForFunction(() => document.getElementById('mp-chat').getBoundingClientRect().width > 20, null, { timeout: 8000 });
      await page.waitForTimeout(300);
      const at = `${viewport.width}x${viewport.height}`;
      const boxes = await page.evaluate(() => {
        const q = (id) => {
          const el = document.getElementById(id);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (el.hidden || s.display === 'none' || r.width < 2) return null;
          return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
        };
        return {
          joyOn: document.body.classList.contains('joy-on'),
          chat: q('mp-chat'),
          send: q('mp-send'),
          joy: q('joy2-pad'),
          joyA: q('joy2-a'),
          joyB: q('joy2-b'),
          emo: q('btn-emo'),
          map: q('map-peek'),
          stick: q('stick'),
          a: q('btn-a'),
          chips: document.querySelectorAll('#npcwork-chip').length,
          chatLeft: getComputedStyle(document.documentElement).getPropertyValue('--iv-chat-left').trim(),
        };
      });
      assert.equal(boxes.chips <= 1, true, at);
      assert.ok(boxes.chat, 'chat visible ' + at);
      assert.equal(boxes.joyOn, viewport.landscape, 'joystick default ' + at);
      if (viewport.landscape) {
        for (const [name, box] of [['joy', boxes.joy], ['joyA', boxes.joyA], ['joyB', boxes.joyB], ['emo', boxes.emo], ['map', boxes.map]]) {
          assert.ok(box && box.w >= 44 && box.h >= 44, `${name} 44px @${at} ${JSON.stringify(box)}`);
          assert.equal(hit(boxes.chat, box), false, `chat hits ${name} @${at}`);
        }
        assert.ok(!boxes.stick || boxes.stick.w < 2, 'old stick hidden ' + at);
        assert.ok(boxes.send && boxes.send.w >= 44, 'send stays tappable ' + at);
      } else if (viewport.width === 390) {
        assert.equal(hit(boxes.chat, boxes.stick), false, 'portrait chat hits stick');
        assert.ok(boxes.chat.w >= 200, 'portrait chat stays wide ' + boxes.chat.w);
      } else {
        assert.ok(boxes.chat.w >= 300, 'desktop chat stays wide ' + boxes.chat.w);
        assert.ok(Math.abs((boxes.chat.x + boxes.chat.right) / 2 - viewport.width / 2) < 80, 'desktop chat stays centred');
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.close();
    chat.close();
  }
});
