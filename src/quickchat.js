// Preset friendly lines. No text field: each phrase is a fixed button and goes out through the existing chat path.
import { cleanChat } from './mpshared.js';

export const PHRASES = Object.freeze([
  'Hello!',
  'See you',
  'Nice day',
  'Thank you',
  'On my way',
  'Good luck',
]);

export const MIN_TARGET = 44;

export function phraseOk(text) {
  const c = cleanChat(text);
  return !!(c.ok && c.text === text);
}

const CSS = `#qchat{display:none}
#qchat-wheel{position:fixed;inset:0;z-index:10006;display:flex;align-items:center;justify-content:center;background:rgba(8,10,24,.42)}
#qchat-wheel[hidden]{display:none}
#qchat-wheel .qw{position:relative;border-radius:50%;background:radial-gradient(circle,#1b2550 0 28%,#121a36 29% 100%);border:4px solid #d4a640;box-shadow:0 0 0 4px #0c1022}
#qchat-wheel button{position:absolute;transform:translate(-50%,-50%);min-width:44px;min-height:44px;max-width:72px;padding:4px 6px;border-radius:8px;border:3px solid #8f6a22;background:#24305c;color:#fff6e0;font:10px Silkscreen,monospace;line-height:1.15;cursor:pointer}
#qchat-wheel button.qw-x{width:44px;height:44px;min-width:44px;max-width:44px;border-radius:50%;background:#b3202c;border-color:#f2cc68;font-size:18px;padding:0}`;

export function wheelSlots(n, size = 260) {
  const c = size / 2, r = size * 0.4;
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { i, x: Math.round(c + Math.cos(a) * r), y: Math.round(c + Math.sin(a) * r) };
  });
}

export function mountQuickChat(doc, { say } = {}) {
  if (!doc?.body) return { show() {}, open() {}, close() {} };
  let btn = doc.getElementById('qchat'), wheel = null;
  if (!doc.getElementById('qchat-css')) {
    const st = doc.createElement('style'); st.id = 'qchat-css'; st.textContent = CSS; doc.head.appendChild(st);
  }
  if (!btn) {
    btn = doc.createElement('button');
    btn.id = 'qchat'; btn.type = 'button'; btn.hidden = true; btn.textContent = 'Hi';
    btn.setAttribute('aria-label', 'Quick chat'); btn.title = 'Friendly phrases';
    doc.body.appendChild(btn);
  }
  function close() { if (wheel) wheel.hidden = true; btn?.setAttribute('aria-expanded', 'false'); }
  function layout() {
    const ring = wheel.querySelector('.qw');
    const size = Math.max(220, Math.min(300, Math.min(doc.defaultView.innerWidth, doc.defaultView.innerHeight) - 24));
    ring.style.width = ring.style.height = size + 'px';
    const slots = wheelSlots(PHRASES.length, size);
    ring.querySelectorAll('[data-phrase]').forEach((b, i) => { b.style.left = slots[i].x + 'px'; b.style.top = slots[i].y + 'px'; });
    const x = ring.querySelector('.qw-x'); x.style.left = size / 2 + 'px'; x.style.top = size / 2 + 'px';
  }
  function open() {
    if (!wheel) {
      wheel = doc.createElement('div'); wheel.id = 'qchat-wheel'; wheel.hidden = true; wheel.setAttribute('role', 'dialog'); wheel.setAttribute('aria-label', 'Quick chat');
      wheel.innerHTML = `<div class="qw">${PHRASES.map((p, i) => `<button type="button" data-phrase="${i}">${p}</button>`).join('')}<button type="button" class="qw-x" aria-label="Close quick chat">×</button></div>`;
      wheel.addEventListener('pointerdown', (e) => e.stopPropagation());
      wheel.addEventListener('click', (e) => {
        e.stopPropagation();
        const b = e.target.closest('button');
        if (!b) { if (e.target === wheel) close(); return; }
        if (b.dataset.phrase != null) { const text = PHRASES[+b.dataset.phrase]; if (text && phraseOk(text)) say?.(text); }
        close();
      });
      doc.body.appendChild(wheel);
    }
    wheel.hidden = false; layout(); btn.setAttribute('aria-expanded', 'true');
  }
  btn.onclick = (e) => { e.stopPropagation(); if (wheel && !wheel.hidden) close(); else open(); };
  return { show(v) { btn.hidden = !v; if (!v) close(); }, open, close };
}
