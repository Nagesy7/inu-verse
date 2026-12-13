// Neighbourhood boards. Skill only, no prizes, no Bones. Demo rows are labelled as on this device.
export const GB_PRESETS = Object.freeze(['Lovely home!', 'Thanks for having me', 'Nice day', 'See you around', 'Good luck']);
export const PHOTO_PRESETS = Object.freeze([
  { id: 'plaza', text: 'Plaza morning' },
  { id: 'cafe', text: 'Cafe window' },
  { id: 'park', text: 'Park path' },
  { id: 'porch', text: 'Home porch' },
]);
const DEMO_DINER = Object.freeze([{ name: 'Mochi', stars: 3, served: 14 }, { name: 'Hana', stars: 2, served: 9 }]);
const DEMO_ACADEMY = Object.freeze([{ name: 'Kuro', streak: 4 }, { name: 'Yuzu', streak: 2 }]);
const DEMO_PHOTOS = Object.freeze([{ id: 'npc-mochi', by: 'Mochi', text: 'Plaza morning' }, { id: 'npc-hana', by: 'Hana', text: 'Park path' }]);
const LOCAL = 'On this device. Demo names are not a live board. No prizes.';

export function ensureHood(s) {
  s.hood ||= {};
  const H = s.hood;
  H.diner ||= { stars: 0, served: 0 };
  H.hidden ||= [];
  H.reported ||= [];
  H.demoBook ||= [];
  return H;
}

export function noteDiner(s, shift) {
  const bones = s.bones;
  const H = ensureHood(s);
  const stars = shift?.stars | 0, served = shift?.served | 0;
  if (stars > H.diner.stars || (stars === H.diner.stars && served > H.diner.served)) H.diner = { stars, served };
  if (s.bones !== bones) s.bones = bones;
  return H.diner;
}

const better = (a, b) => a.stars - b.stars || a.served - b.served;
export function dinerBoard(s) {
  const H = ensureHood(s);
  const rows = [...DEMO_DINER.map((r) => ({ ...r, demo: true })), { name: s.player?.name || 'You', stars: H.diner.stars, served: H.diner.served, me: true }];
  rows.sort((a, b) => better(b, a));
  return { local: true, label: LOCAL, rows };
}

export function academyBoard(s) {
  const mine = s.academy?.streak?.count | 0;
  const rows = [...DEMO_ACADEMY.map((r) => ({ ...r, demo: true })), { name: s.player?.name || 'You', streak: mine, me: true }];
  rows.sort((a, b) => b.streak - a.streak);
  return { local: true, label: LOCAL, rows };
}

export function photoWall(s) {
  const H = ensureHood(s);
  const hide = new Set(H.hidden);
  const mine = H.photo && !hide.has('mine') ? [{ id: 'mine', by: s.player?.name || 'You', text: H.photo.text, me: true }] : [];
  const wall = [...DEMO_PHOTOS, ...mine].filter((p) => !hide.has(p.id));
  return { local: true, label: 'Photo of the Week stays on this device. No prize.', wall, picked: H.photo?.id || null };
}

export function pickPhoto(s, id) {
  const p = PHOTO_PRESETS.find((x) => x.id === id);
  if (!p) return { ok: false, reason: 'Pick one of the lines.' };
  const H = ensureHood(s);
  H.photo = { id: p.id, text: p.text };
  H.hidden = H.hidden.filter((x) => x !== 'mine');
  return { ok: true, photo: H.photo };
}

export function hideItem(s, id) {
  const H = ensureHood(s);
  if (!H.hidden.includes(id)) H.hidden.push(id);
  return H.hidden;
}

export function reportItem(s, id) {
  const H = ensureHood(s);
  hideItem(s, id);
  if (!H.reported.includes(id)) H.reported.push(id);
  return { hidden: true, live: false };
}

export function signDemo(s, preset) {
  if (!GB_PRESETS.includes(preset)) return { ok: false, reason: 'Pick one of the lines.' };
  const H = ensureHood(s);
  const entry = { i: 'd' + (H.demoBook.length + 1), name: s.player?.name || 'You', text: preset };
  H.demoBook = [entry, ...H.demoBook].slice(0, 12);
  return { ok: true, entry };
}

export function demoBook(s) {
  const H = ensureHood(s);
  const hide = new Set(H.hidden);
  return H.demoBook.filter((e) => !hide.has(e.i));
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const btn = (attr, label, alt) => `<button class="btn ${alt ? 'alt' : 'ghost'}" style="min-height:44px;min-width:44px" ${attr}>${esc(label)}</button>`;

export function panelHtml(s) {
  const d = dinerBoard(s), a = academyBoard(s), p = photoWall(s), book = demoBook(s);
  const dinerRows = d.rows.map((r) => `<div class="dqc"><b>${esc(r.name)}</b> <small>${r.stars} stars · ${r.served} served${r.me ? ' · you' : ' · demo'}</small></div>`).join('');
  const acadRows = a.rows.map((r) => `<div class="dqc"><b>${esc(r.name)}</b> <small>${r.streak}-day Academy streak${r.me ? ' · you' : ' · demo'}</small></div>`).join('');
  const wall = p.wall.map((r) => `<div class="dqc"><div class="tx"><b>${esc(r.by)}</b><br><small>${esc(r.text)}${r.me ? ' · you' : ' · demo'}</small></div>${btn(`data-hood="hide:${r.id}"`, 'Hide')}${btn(`data-hood="report:${r.id}"`, 'Report')}</div>`).join('');
  const signs = book.length ? book.map((e) => `<div class="dqc"><div class="tx"><b>${esc(e.name)}</b> ${esc(e.text)}</div>${btn(`data-hood="hide:${e.i}"`, 'Hide')}${btn(`data-hood="report:${e.i}"`, 'Report')}</div>`).join('') : '<p><small>No practice lines yet.</small></p>';
  return `<div class="dqp"><h3>Neighbourhood</h3><p><small>${esc(d.label)}</small></p>
    <h3>Diner Dash best</h3>${dinerRows}
    <h3>Academy streak</h3>${acadRows}
    <h3>Photo of the Week</h3><p><small>${esc(p.label)} Preset lines only.</small></p>
    <div class="row" style="flex-wrap:wrap;gap:8px">${PHOTO_PRESETS.map((x) => btn(`data-hood="photo:${x.id}"`, x.text, p.picked === x.id)).join('')}</div>
    ${wall || '<p><small>The wall is clear.</small></p>'}
    <h3>Practice guestbook</h3><p><small>Friends online still use Visit home. This book is on this device. Preset lines only.</small></p>
    <div class="row" style="flex-wrap:wrap;gap:8px">${GB_PRESETS.map((t) => btn(`data-hood="sign:${t}"`, t, true)).join('')}</div>
    ${signs}</div>`;
}

export function onPanelClick(s, act) {
  const [op, rest] = String(act || '').split(':');
  const arg = String(act || '').slice(op.length + 1);
  if (op === 'photo') return pickPhoto(s, arg);
  if (op === 'hide') { hideItem(s, arg); return { ok: true, note: 'Hidden on this device.' }; }
  if (op === 'report') { reportItem(s, arg); return { ok: true, note: 'Hidden on this device. No live report desk yet.' }; }
  if (op === 'sign') return signDemo(s, arg);
  return { ok: false };
}
