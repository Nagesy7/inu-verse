// Fetch Fashion: clothing catalog + wardrobe logic (headless, no DOM).
import { markBought } from './trade.js';
import { inSeason, THEME_LABEL } from './seasons.js';
export const SLOTS = ['hat', 'eyes', 'neck', 'top', 'bottom', 'feet'];
export const SLOT_NAMES = { hat: 'Hat', eyes: 'Eyewear', neck: 'Neck', top: 'Top', bottom: 'Bottoms', feet: 'Shoes' };
// look: drawing hints consumed by src/sprite.js
export const OUTFITS = {
  // free limited drops from President Inu visits (also on the City Board)
  pres_scarf:   { slot: 'neck', name: "President's Scarf", price: 0, drop: true, look: { kind: 'scarf', c: '#c8282e', d: '#8e1a20', accent: '#e3b341' } },
  pres_pin:     { slot: 'neck', name: 'Golden Seal Pin', price: 0, drop: true, look: { kind: 'pin', c: '#e3b341', d: '#9c7424' } },
  pres_cap:     { slot: 'hat', name: 'Visit Day Cap', price: 0, drop: true, look: { kind: 'cap', c: '#1f2d5c', d: '#141e40', band: '#e3b341' } },
  cap_red:      { slot: 'hat', name: 'Red Cap', price: 60, look: { kind: 'cap', c: '#c8282e', d: '#8e1a20' } },
  top_hat:      { slot: 'hat', name: 'Top Hat', price: 140, look: { kind: 'tophat', c: '#1b1b22', d: '#0c0c10', band: '#d4a640' } },
  shades:       { slot: 'eyes', name: 'Sunglasses', price: 50, look: { c: '#15151c', frame: '#15151c' } },
  gold_shades:  { slot: 'eyes', name: 'Gold Shades', price: 110, look: { c: '#15151c', frame: '#e3b341' } },
  tie_red:      { slot: 'neck', name: 'Red Tie', price: 40, look: { kind: 'tie', c: '#c8282e' } },
  bowtie:       { slot: 'neck', name: 'Bow Tie', price: 40, look: { kind: 'bow', c: '#111' } },
  chain_gold:   { slot: 'neck', name: 'Gold Chain', price: 150, look: { kind: 'chain', c: '#f0c24b' } },
  suit_navy:    { slot: 'top', name: 'Navy Suit Jacket', price: 220, look: { kind: 'suit', c: '#1f2d5c', d: '#141e40', shirt: '#f4f1ea', pin: '#e3b341' } },
  tux_black:    { slot: 'top', name: 'Black Tuxedo', price: 260, look: { kind: 'suit', c: '#1a1a20', d: '#0e0e12', shirt: '#ffffff', pin: '#e3b341' } },
  hoodie_maroon:{ slot: 'top', name: 'Maroon Paw Hoodie', price: 120, look: { kind: 'hoodie', c: '#7c1e2c', d: '#58131e', accent: '#e3b341', hair: { c: '#a8321e', d: '#6e1c10', l: '#d0502c' } } },
  jacket_black: { slot: 'top', name: 'Black Jacket', price: 160, look: { kind: 'jacket', c: '#202026', d: '#121216', accent: '#e3b341', hair: { c: '#3a2418', d: '#22140c', l: '#5a3a26' } } },
  hawaiian:     { slot: 'top', name: 'Hawaiian Shirt', price: 90, look: { kind: 'hawaiian', c: '#1c2a52', d: '#121c3a', accent: '#e3b341' } },
  gown_white:   { slot: 'top', name: 'White & Gold Gown', price: 300, full: true, look: { kind: 'gown', c: '#f6f1e4', d: '#d9cfb8', accent: '#e3b341', hair: { long: true, c: '#e9c25a', d: '#b88a2a', l: '#f8e08a' } } },
  gold_suit:    { slot: 'top', name: 'Gold Designer Suit', price: 999, mall: true, look: { kind: 'suit', c: '#d4a640', d: '#9c7424', shirt: '#121a36', pin: '#ffffff' } },
  velvet_gown:  { slot: 'top', name: 'Midnight Velvet Gown', price: 999, mall: true, full: true, look: { kind: 'gown', c: '#24305c', d: '#121a36', accent: '#f2cc68', hair: { long: true, c: '#3a2418', d: '#22140c', l: '#6a4a30' } } },
  crown:        { slot: 'hat', name: 'Little Gold Crown', price: 999, mall: true, look: { kind: 'tophat', c: '#e3b341', d: '#9c7424', band: '#d8425a' } },
  diamond_chain:{ slot: 'neck', name: 'Diamond Paw Chain', price: 999, mall: true, look: { kind: 'chain', c: '#cfe8ff' } },
  plat_shades:  { slot: 'eyes', name: 'Platinum Shades', price: 999, mall: true, look: { c: '#15151c', frame: '#dfe4ea' } },
  // luxury mall stock, round 5 (art: scripts/mall_art.py re-colours our own verse-outfits layers)
  rose_tiara:    { slot: 'hat', name: 'Rose Gold Tiara', price: 999, mall: true, look: { kind: 'tophat', c: '#e8a0a8', d: '#a8606a', band: '#ffffff' } },
  sapphire_crown:{ slot: 'hat', name: 'Sapphire Crown', price: 999, mall: true, look: { kind: 'tophat', c: '#3a5ad8', d: '#22348c', band: '#e3b341' } },
  ruby_chain:    { slot: 'neck', name: 'Ruby Paw Chain', price: 999, mall: true, look: { kind: 'chain', c: '#d8323c' } },
  emerald_chain: { slot: 'neck', name: 'Emerald Link Chain', price: 999, mall: true, look: { kind: 'chain', c: '#2a9a5a' } },
  rose_shades:   { slot: 'eyes', name: 'Rose Gold Shades', price: 999, mall: true, look: { c: '#15151c', frame: '#e8a0a8' } },
  pearl_brooch:  { slot: 'neck', name: 'Pearl Paw Brooch', price: 999, mall: true, look: { kind: 'pin', c: '#f4efe6', d: '#c9c2b2' } },
  plat_suit:     { slot: 'top', name: 'Platinum Designer Suit', price: 999, mall: true, look: { kind: 'suit', c: '#cfd6de', d: '#8f98a4', shirt: '#121a36', pin: '#ffffff' } },
  rose_gown:     { slot: 'top', name: 'Rose Velvet Gown', price: 999, mall: true, full: true, look: { kind: 'gown', c: '#a8325a', d: '#6a1a38', accent: '#f2cc68', hair: { long: true, c: '#3a2418', d: '#22140c', l: '#6a4a30' } } },
  emerald_gown:  { slot: 'top', name: 'Emerald Velvet Gown', price: 999, mall: true, full: true, look: { kind: 'gown', c: '#1f6a4a', d: '#123a2a', accent: '#f2cc68', hair: { long: true, c: '#3a2418', d: '#22140c', l: '#6a4a30' } } },
  royal_tux:     { slot: 'top', name: 'Royal Plum Tuxedo', price: 999, mall: true, look: { kind: 'suit', c: '#4a1f5c', d: '#2a1236', shirt: '#ffffff', pin: '#e3b341' } },
  champagne_gown:{ slot: 'top', name: 'Champagne Silk Gown', price: 999, mall: true, full: true, look: { kind: 'gown', c: '#f0d9a8', d: '#c9a970', accent: '#e3b341', hair: { long: true, c: '#e9c25a', d: '#b88a2a', l: '#f8e08a' } } },
  gilded_hoodie: { slot: 'top', name: 'Gilded Paw Hoodie', price: 999, mall: true, look: { kind: 'hoodie', c: '#d4a640', d: '#9c7424', accent: '#121a36', hair: { c: '#a8321e', d: '#6e1c10', l: '#d0502c' } } },
  ivory_suit:    { slot: 'top', name: 'Ivory Silk Suit', price: 999, mall: true, look: { kind: 'suit', c: '#f2ead8', d: '#c9bea4', shirt: '#1f2d5c', pin: '#e3b341' } },
  slacks_navy:  { slot: 'bottom', name: 'Navy Slacks', price: 90, look: { c: '#1f2d5c', d: '#141e40' } },
  slacks_black: { slot: 'bottom', name: 'Black Slacks', price: 90, look: { c: '#1a1a20', d: '#0e0e12' } },
  jeans_ripped: { slot: 'bottom', name: 'Ripped Jeans', price: 70, look: { c: '#4a6fa5', d: '#34507c', rip: '#c9d6e8' } },
  chinos:       { slot: 'bottom', name: 'Chinos', price: 60, look: { c: '#d8c8a2', d: '#b7a57c' } },
  sneakers_red: { slot: 'feet', name: 'Red Sneakers', price: 80, look: { c: '#b3202c', sole: '#f4f1ea' } },
  sneakers_gold:{ slot: 'feet', name: 'Black & Gold Sneakers', price: 120, look: { c: '#18181e', sole: '#e3b341' } },
  loafers:      { slot: 'feet', name: 'Shiny Loafers', price: 70, look: { c: '#141418', sole: '#3a3a44' } },
  // seasonal hats (src/seasons.js + src/seasonhats.js): sold / free to claim only while their Sydney-date window or season is on;
  // owned ones stay wearable all year. Bones price or free — never $KIBBLE.
  ss_santa:    { slot: 'hat', name: 'Santa Pup Hat', price: 0, season: 'xmas', look: { kind: 'proc', proc: 'santa' } },
  xmas_holly:  { slot: 'hat', name: 'Holly Band', price: 0, quest: true, season: 'xmas', look: { kind: 'proc', proc: 'holly' } },
  ss_antlers:  { slot: 'hat', name: 'Reindeer Antlers', price: 60, season: 'xmas', look: { kind: 'proc', proc: 'antlers' } },
  ss_witch:    { slot: 'hat', name: 'Spooky Witch Hat', price: 50, season: 'halloween', look: { kind: 'proc', proc: 'witch' } },
  ss_party:    { slot: 'hat', name: 'Countdown Party Hat', price: 0, season: 'newyear', look: { kind: 'proc', proc: 'party' } },
  ss_lucky:    { slot: 'hat', name: 'Lucky Knot Band', price: 0, season: 'lunar', look: { kind: 'proc', proc: 'lucky' } },
  ss_bunny:    { slot: 'hat', name: 'Bunny Ear Band', price: 0, season: 'easter', look: { kind: 'proc', proc: 'bunny' } },
  ss_flowers:  { slot: 'hat', name: 'Spring Flower Crown', price: 40, season: 'spring', look: { kind: 'proc', proc: 'flowers' } },
  ss_sunhat:   { slot: 'hat', name: 'Beach Sun Hat', price: 45, season: 'summer', look: { kind: 'proc', proc: 'sunhat', c: '#e8c878', band: '#2a9ad8' } },
  // Verse quest onboarding rewards (inventory-only, never sold — champion / quest rules)
  // bonesBonus: flat extra Bones on top of each base earn while worn (neck slot → only one at a time). Modest onboarding perk.
  ob_apron_pin:     { slot: 'neck', name: 'Café Apron Pin', price: 0, quest: true, bonesBonus: 2, look: { kind: 'pin', c: '#f4efe6', d: '#c8282e' } },
  ob_scout_bandana: { slot: 'neck', name: 'Verse Scout Bandana', price: 0, quest: true, bonesBonus: 3, look: { kind: 'scarf', c: '#2a9a5a', d: '#1a6a3a', accent: '#e3b341' } },
  ob_verse_pin:     { slot: 'neck', name: 'Verse Graduate Pin', price: 0, quest: true, bonesBonus: 5, look: { kind: 'pin', c: '#e3b341', d: '#9c7424' } },
  // Login-streak looks: free, cosmetic, never sold. A missed day does not take them back.
  streak_week_scarf: { slot: 'neck', name: 'Week Pup Scarf', price: 0, quest: true, look: { kind: 'scarf', c: '#c47a3a', d: '#8a4e22', accent: '#f2cc68' } },
  streak_month_cap:  { slot: 'hat', name: 'Month Pup Cap', price: 0, quest: true, look: { kind: 'cap', c: '#d4a640', d: '#8f6a22', band: '#fff6e0' } },
  raid_night_band: { slot: 'neck', name: 'Raid Night Band', price: 0, quest: true, look: { kind: 'scarf', c: '#5e5870', d: '#2a2438', accent: '#d84a54' } },
  almanac_ribbon: { slot: 'neck', name: 'Almanac Ribbon', price: 0, quest: true, look: { kind: 'scarf', c: '#6a8f4a', d: '#3d5a28', accent: '#f2cc68' } },
  lantern_walk_glow: { slot: 'neck', name: 'Lantern Glow', price: 0, quest: true, look: { kind: 'scarf', c: '#e0a050', d: '#a06020', accent: '#fff0b0' } },
};

const fail = (reason) => ({ ok: false, reason });
export function ensureWardrobe(s) {
  if (!s.wardrobe || typeof s.wardrobe !== 'object') s.wardrobe = {};
  if (!Array.isArray(s.wardrobe.owned)) s.wardrobe.owned = [];
  if (!s.wardrobe.equipped || typeof s.wardrobe.equipped !== 'object') s.wardrobe.equipped = {};
  s.wardrobe.owned = s.wardrobe.owned.filter((id) => OUTFITS[id]);
  for (const [slot, id] of Object.entries(s.wardrobe.equipped)) if (!OUTFITS[id] || OUTFITS[id].slot !== slot || !s.wardrobe.owned.includes(id)) delete s.wardrobe.equipped[slot];
  return s.wardrobe;
}
export const owns = (s, id) => !!s.wardrobe?.owned?.includes(id);
export function buyOutfit(s, id) {
  const d = OUTFITS[id]; if (!d) return fail('Unknown item');
  if (d.mall) return fail('Sold at Kibble Mall');
  if (d.drop) return fail('Free drop from President Inu visits - not for sale');
  if (d.quest) return fail('Quest reward — inventory only, never sold');
  const w = ensureWardrobe(s);
  if (w.owned.includes(id)) return fail('Already owned');
  if (d.season && !inSeason(d.season)) return fail(`Seasonal — back for ${THEME_LABEL[d.season] || d.season}`);
  if (s.bones < d.price) return fail('Not enough bones');
  s.bones -= d.price; w.owned.push(id); markBought(s, 'w:' + id); return { ok: true }; // Bones-bought copies are tradeable (src/trade.js)
}
export function equipOutfit(s, id) {
  const d = OUTFITS[id]; if (!d) return fail('Unknown item');
  const w = ensureWardrobe(s);
  if (!w.owned.includes(id)) return fail('Buy it at Fetch Fashion first');
  w.equipped[d.slot] = id;
  if (d.full) delete w.equipped.bottom; // gowns replace bottoms
  if (d.slot === 'bottom' && OUTFITS[w.equipped.top]?.full) delete w.equipped.top;
  return { ok: true };
}
export function unequipSlot(s, slot) {
  const w = ensureWardrobe(s);
  if (!w.equipped[slot]) return fail('Nothing equipped');
  delete w.equipped[slot]; return { ok: true };
}
// resolved look for rendering: { slot: lookObject }
export function outfitLook(equipped = {}) {
  const o = {}; for (const [slot, id] of Object.entries(equipped || {})) if (OUTFITS[id]) o[slot] = { id, full: !!OUTFITS[id].full, ...OUTFITS[id].look };
  return o;
}

/** Flat Bones bonus from currently equipped outfits (sum of bonesBonus fields). */
export function wornBonesBonus(s) {
  ensureWardrobe(s);
  let n = 0;
  for (const id of Object.values(s.wardrobe.equipped || {})) {
    const b = OUTFITS[id]?.bonesBonus;
    if (Number.isFinite(b) && b > 0) n += Math.floor(b);
  }
  return n;
}
/** Credit Bones for an earn event, adding worn outfit bonus when base > 0. Returns { base, bonus, total }. */
export function earnBones(s, base) {
  const amt = Math.max(0, Math.floor(Number(base) || 0));
  const bonus = amt > 0 ? wornBonesBonus(s) : 0;
  const total = amt + bonus;
  if (total) {
    s.bones = (s.bones || 0) + total;
    s.stats ||= { shifts: 0, bonesEarned: 0, served: 0 };
    s.stats.bonesEarned = (s.stats.bonesEarned || 0) + total;
    if (typeof globalThis.dispatchEvent === 'function') { try { globalThis.dispatchEvent(new CustomEvent('inu:bones', { detail: { n: total } })); } catch { /* tests without a DOM event target */ } }
  }
  return { base: amt, bonus, total };
}

/** seasonal items on sale right now (theme from src/seasons.js) */
export const seasonalNow = (S) => Object.keys(OUTFITS).filter((id) => OUTFITS[id].season && inSeason(OUTFITS[id].season, S));
