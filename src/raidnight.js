// Saturday Raid Night, Australia/Sydney, 18:00 to 21:00. The hourly boss stays free and skill-only.
// This only names the next window. It does not change scores, pay, or who can enter.

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Australia/Sydney', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function sydneyWall(ms) {
  const p = Object.fromEntries(fmt.formatToParts(new Date(ms)).filter((x) => x.type !== 'literal').map((x) => [x.type, x.value]));
  return { weekday: p.weekday.slice(0, 3), y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute };
}

function wallUtc(y, m, d, h, min) {
  let utc = Date.UTC(y, m - 1, d, h - 11, min);
  for (let i = 0; i < 4; i++) {
    const w = sydneyWall(utc);
    const want = Date.UTC(y, m - 1, d, h, min);
    const got = Date.UTC(w.y, w.m - 1, w.d, w.h, w.min);
    utc += want - got;
  }
  return utc;
}

/** { live, start, end, msLeft } for the current or next Saturday 18:00-21:00 Sydney window. */
export function raidNightAt(ms = Date.now()) {
  const w = sydneyWall(ms);
  const wd = WD.indexOf(w.weekday);
  const add = (6 - wd + 7) % 7;
  const noon = wallUtc(w.y, w.m, w.d, 12, 0);
  let start = wallUtc(sydneyWall(noon + add * 864e5).y, sydneyWall(noon + add * 864e5).m, sydneyWall(noon + add * 864e5).d, 18, 0);
  if (ms >= start + 3 * 3600e3) {
    const n = sydneyWall(start + 7 * 864e5);
    start = wallUtc(n.y, n.m, n.d, 18, 0);
  }
  const end = start + 3 * 3600e3;
  const live = ms >= start && ms < end;
  return { live, start, end, msLeft: (live ? end : start) - ms };
}

export function countdownLabel(ms = Date.now()) {
  const n = raidNightAt(ms);
  const m = Math.max(0, Math.ceil(n.msLeft / 60000));
  const h = Math.floor(m / 60), min = m % 60;
  const left = h ? `${h}h ${min}m` : `${min}m`;
  return n.live ? `Raid Night ${left} left` : `Raid Night in ${left}`;
}
