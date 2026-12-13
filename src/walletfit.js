// Keeps the shared Connect Wallet pill off buttons, the joystick, and the screen edges.
// The pill is positioned by the wallet widget; this only picks a clear slot.

const PAD = 6;

export function overlaps(a, b, pad = PAD) {
  return a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
}

/** First clear rectangle for a pill, or null when every tried slot hits a control. */
export function findSlot(view, pill, blocks) {
  const w = Math.max(44, pill.w | 0), h = Math.max(44, pill.h | 0);
  const safeL = view.safeL || 0, safeT = view.safeT || 0, safeR = view.safeR || 0, safeB = view.safeB || 0;
  const hit = (r) => blocks.some((b) => overlaps(r, b));
  const ok = (r) => r.l >= safeL && r.t >= safeT && r.r <= view.w - safeR && r.b <= view.h - safeB && !hit(r);
  const hud = Number.isFinite(view.hudBottom) ? view.hudBottom : safeT + 48;
  const seeds = [
    { l: Math.round((view.w - w) / 2), t: Math.round(hud + 8) },
    { l: Math.round(view.w - safeR - w - 8), t: Math.round(safeT + 4) },
    { l: Math.round(safeL + 8), t: Math.round(hud + 8) },
  ];
  for (const s of seeds) {
    for (let dy = 0; dy <= 96; dy += 8) {
      for (const dx of [0, 24, -24, 48, -48, 72, -72]) {
        const r = { l: s.l + dx, t: s.t + dy, r: s.l + dx + w, b: s.t + dy + h };
        if (ok(r)) return r;
      }
    }
  }
  return null;
}

const BLOCKS = 'button, .tb, .chip, #joy2-pad, #stick, #map-peek, #land-chat, #qchat, #mp-chip';

export function fitWallet(doc = document, win = doc.defaultView || globalThis) {
  const pill = doc.getElementById?.('inu-wallet');
  const body = doc.body;
  if (!pill || !body?.classList.contains('inworld')) return null;
  const pr = pill.getBoundingClientRect();
  const pw = Math.max(44, Math.round(pr.width || pill.offsetWidth || 140));
  const ph = Math.max(44, Math.round(pr.height || pill.offsetHeight || 44));
  const blocks = [];
  for (const el of doc.querySelectorAll(BLOCKS)) {
    if (pill.contains(el) || el.closest?.('#inu-wallet')) continue;
    if (el.hidden || el.closest('[hidden]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    blocks.push({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  }
  const hud = doc.getElementById('hud');
  const hb = hud && !hud.hidden ? hud.getBoundingClientRect().bottom : 48;
  const slot = findSlot({
    w: win.innerWidth || 0, h: win.innerHeight || 0,
    safeL: 8, safeT: 8, safeR: 8, safeB: 8, hudBottom: hb,
  }, { w: pw, h: ph }, blocks);
  if (!slot) return null;
  pill.style.setProperty('left', slot.l + 'px', 'important');
  pill.style.setProperty('top', slot.t + 'px', 'important');
  pill.style.setProperty('right', 'auto', 'important');
  pill.style.setProperty('bottom', 'auto', 'important');
  pill.style.setProperty('transform', 'none', 'important');
  return slot;
}
