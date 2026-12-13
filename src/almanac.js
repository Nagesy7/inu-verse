// Town Almanac and the Lantern Walk. Reading and carrying a lantern are free.
// The town lantern count is the same on every device. It does not use a server and it does not pay Bones.
import { sydneyDay, dayNumber } from './events.js';
import { OUTFITS, ensureWardrobe } from './outfits.js';

export const RIBBON = 'almanac_ribbon';
export const GLOW = 'lantern_walk_glow';
export const PAGES = Object.freeze([
  { id: 'plaza', title: 'Kibble Plaza', fact: 'The town board in the plaza lists three short quests. The same three for every pup that day.' },
  { id: 'jobs', title: 'Shift pace', fact: 'Apprentice, Regular and Pro only change how fast a timing shift moves. The pay rate and the cap stay put.' },
  { id: 'raid', title: 'Saturday night', fact: 'Saturday evening in Sydney is Raid Night. Entry is free. Skill only.' },
  { id: 'boards', title: 'Neighbourhood', fact: 'Diner Dash best and the Academy streak are on this device. No prizes.' },
  { id: 'book', title: 'Guestbook', fact: 'A visit uses preset lines. Hide and report stay on this device.' },
]);
export const READS_FOR_RIBBON = 4;
export const LIGHTS_FOR_GLOW = 3;

export function ensureAlmanac(s) {
  s.almanac ||= {};
  if (!Array.isArray(s.almanac.read)) s.almanac.read = [];
  s.almanac.lit = s.almanac.lit | 0;
  return s.almanac;
}

function grant(s, id) {
  if (!OUTFITS[id]) return false;
  const w = ensureWardrobe(s);
  if (w.owned.includes(id)) return false;
  w.owned.push(id);
  return true;
}

export function readPage(s, id) {
  const bones = s.bones;
  const page = PAGES.find((p) => p.id === id);
  if (!page) return { ok: false, reason: 'That page is not in the book.' };
  const A = ensureAlmanac(s);
  if (!A.read.includes(id)) A.read.push(id);
  const ribbon = A.read.length >= READS_FOR_RIBBON && grant(s, RIBBON);
  if (s.bones !== bones) s.bones = bones;
  return { ok: true, page, read: A.read.length, of: PAGES.length, ribbon };
}

export function sharedLanterns(day = sydneyDay()) {
  const n = dayNumber(day);
  return 24 + (n % 60);
}

export function lightLantern(s, day = sydneyDay()) {
  const bones = s.bones;
  const A = ensureAlmanac(s);
  if (A.litDay === day) return { ok: false, reason: 'You already carried one today.', shared: sharedLanterns(day), lit: A.lit };
  A.litDay = day;
  A.lit += 1;
  const glow = A.lit >= LIGHTS_FOR_GLOW && grant(s, GLOW);
  if (s.bones !== bones) s.bones = bones;
  return { ok: true, lit: A.lit, of: LIGHTS_FOR_GLOW, shared: sharedLanterns(day), glow };
}

export function view(s, day = sydneyDay()) {
  const A = ensureAlmanac(s);
  return {
    pages: PAGES.map((p) => ({ ...p, read: A.read.includes(p.id) })),
    read: A.read.length,
    of: PAGES.length,
    ribbon: !!s.wardrobe?.owned?.includes(RIBBON),
    shared: sharedLanterns(day),
    lit: A.lit,
    litToday: A.litDay === day,
    glow: !!s.wardrobe?.owned?.includes(GLOW),
    label: 'The town count is the same on every device. Your pages and carries stay in your save. Nothing to pay.',
  };
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export function panelHtml(s, day) {
  const v = view(s, day);
  const pages = v.pages.map((p) => `<div class="dqc${p.read ? ' ok' : ''}"><div class="tx"><b>${esc(p.title)}</b><br><small>${p.read ? esc(p.fact) : 'Unread'}</small></div><button class="btn ${p.read ? 'ghost' : 'alt'}" style="min-height:44px;min-width:44px" data-alm="read:${p.id}">${p.read ? 'Read' : 'Open'}</button></div>`).join('');
  return `<div class="dqp"><h3>Town Almanac</h3><p><small>${esc(v.label)}</small></p>
    <p><small>Pages ${v.read}/${v.of}${v.ribbon ? ' · Almanac ribbon' : ''}</small></p>${pages}
    <h3>Lantern Walk</h3><p><small>Town lanterns ${v.shared}. You have carried ${v.lit}. A glow at ${LIGHTS_FOR_GLOW}. Free, and the same town count everywhere.</small></p>
    <button class="btn alt" style="min-height:44px" data-alm="light" ${v.litToday ? 'disabled' : ''}>${v.litToday ? 'Carried today' : 'Carry a lantern'}</button>
    ${v.glow ? '<p><small>Lantern glow is in your wardrobe.</small></p>' : ''}</div>`;
}
