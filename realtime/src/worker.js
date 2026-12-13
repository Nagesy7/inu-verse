// Inu Verse realtime: Cloudflare Worker + SQLite-backed Durable Objects (Workers Free plan compatible).
//   GET /            -> health JSON
//   GET /count       -> { ok, online, rooms, at }: players connected right now across EVERY room instance (counts only; cached 10 s)
//   GET /ws?room=city (WebSocket upgrade) -> joins "city#1" (cap ROOM_CAP), overflow to "city#2", ... up to MAX_INSTANCES
// One Durable Object per room instance. It uses the WebSocket Hibernation API (no timers, no setInterval), so an idle room
// costs no duration; per-player state (name, look, last position, rate-limit buckets) lives in the socket attachment and
// survives hibernation. The server is a relay: every accepted update is fanned out immediately (outgoing messages are free).
import { MP, validRoom, instanceKey, take, newBuckets, cleanChat, cleanName, cleanState, cleanLook, emoteOk, byteLen, shortAddr } from '../../src/mpshared.js';
import { validHomeId } from '../../src/homeshare.js';
import { makeKennelLookup, stripKennel, KENNEL_TTL_MS } from './kennel.js';

const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', ...h } });
export function originAllowed(origin, list) { if (!origin) return false; const pats = String(list || '').split(',').map((s) => s.trim()).filter(Boolean);
  return pats.some((p) => p === '*' || p === origin || (p.endsWith(':*') && origin.startsWith(p.slice(0, -1)) && /^\d+$/.test(origin.slice(p.length - 1)))); }

// ---- public "players online" count (counts only: no names, ids, wallets or IPs) ----
// Rooms are created on demand (city, shop interiors, ...), so a global count needs a registry: every Room object reports its joined
// player count to one well-known registry object ("__registry__": ROOM_RE rooms can't start with "_", so players can never reach it).
// /count asks each room that reported players for its live number (self-healing), so a missed report can't leave a stale count.
const REGISTRY = '__registry__';
const COUNT_ORIGINS = ['https://kibbleinu.com', 'https://www.kibbleinu.com', 'https://kibble-pay.vercel.app', 'https://inu-verse-tawny.vercel.app'];
const countCors = (origin) => (COUNT_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin || '') ? { 'access-control-allow-origin': origin, vary: 'Origin' } : { vary: 'Origin' });
const countJson = (o, origin, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=10', ...countCors(origin) } });

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/count') { const origin = req.headers.get('origin') || '';
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...countCors(origin), 'access-control-allow-methods': 'GET,OPTIONS', 'access-control-max-age': '600' } });
      if (req.method !== 'GET') return countJson({ error: 'GET only' }, origin, 405);
      const cache = globalThis.caches?.default, ck = new Request('https://count.inu-verse.internal/v1'); let body = null;
      try { const hit = cache && await cache.match(ck); if (hit) body = await hit.json(); } catch {}
      if (!body) { try { const r = await env.ROOM.get(env.ROOM.idFromName(REGISTRY)).fetch('https://registry.internal/count'); body = await r.json();
          if (cache && body?.ok) { const put = cache.put(ck, new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=10' } })); ctx?.waitUntil ? ctx.waitUntil(put) : await put; } } catch { return countJson({ ok: false, error: 'count unavailable' }, origin, 503); } }
      return countJson(body, origin); }
    if (url.pathname === '/' || url.pathname === '/health') return json({ ok: true, service: 'inu-verse-realtime', cap: Number(env.ROOM_CAP) || MP.ROOM_CAP });
    if (url.pathname !== '/ws') return json({ error: 'not found' }, 404);
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'expected websocket' }, 426);
    if (!originAllowed(req.headers.get('origin'), env.ALLOWED_ORIGINS)) return json({ error: 'origin not allowed' }, 403);
    const room = url.searchParams.get('room') || 'city'; if (!validRoom(room)) return json({ error: 'bad room' }, 400);
    const max = Math.min(Number(env.MAX_INSTANCES) || MP.MAX_INSTANCES, 16);
    for (let i = 1; i <= max; i++) { // overflow: instance 1 first, then 2, ...
      const stub = env.ROOM.get(env.ROOM.idFromName(instanceKey(room, i)));
      const u = new URL(req.url); u.searchParams.set('room', room); u.searchParams.set('inst', String(i));
      const res = await stub.fetch(new Request(u.toString(), req));
      if (res.status !== 429) return res; }
    return json({ error: 'all instances full' }, 503);
  },
};

export class Room {
  constructor(ctx, env) { this.ctx = ctx; this.env = env;
    this.kennel = makeKennelLookup({ kpUrl: env.KP_URL || 'https://kibble-pay.vercel.app', cache: globalThis.caches?.default || null });
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); } catch {} } // keepalive without waking the object
  get cap() { return Number(this.env.ROOM_CAP) || MP.ROOM_CAP; }
  live() { return this.ctx.getWebSockets().filter((w) => w.readyState === 1); }
  joinedCount() { let n = 0; for (const w of this.ctx.getWebSockets()) { if (w.readyState !== 1) continue; try { if (w.deserializeAttachment()?.joined) n++; } catch {} } return n; }
  // tell the registry how many joined players this room instance has now (fire and forget; /count re-checks live numbers)
  report(room, inst) { try { const reg = this.env.ROOM.get(this.env.ROOM.idFromName(REGISTRY));
      this.ctx.waitUntil(reg.fetch(`https://registry.internal/set?k=${encodeURIComponent(`${room}#${inst}`)}&n=${this.joinedCount()}&t=${Date.now()}`).then((r) => r.arrayBuffer()).catch(() => {})); } catch {} }
  // registry side (only the "__registry__" object is ever called on these paths)
  async regMap() { if (!this.reg) this.reg = new Map(Object.entries((await this.ctx.storage.get('reg')) || {})); return this.reg; }
  async regFetch(url) {
    const reg = await this.regMap(), save = () => this.ctx.storage.put('reg', Object.fromEntries(reg));
    if (url.pathname === '/set') { const k = url.searchParams.get('k') || '', n = Math.max(0, Math.min(1000, Number(url.searchParams.get('n')) | 0)), t = Number(url.searchParams.get('t')) || Date.now();
      if (!/^[a-z0-9][a-z0-9:_-]{0,31}#\d{1,2}$/.test(k)) return new Response('bad', { status: 400 });
      const cur = reg.get(k); if (!cur || t >= cur.t) { reg.set(k, { n, t }); await save(); } return new Response('ok'); }
    // /count: re-ask every instance that has (or recently had) players for its live number
    const now = Date.now(); let online = 0, rooms = 0;
    await Promise.all([...reg.entries()].map(async ([k, v]) => { let n = v.n;
      if (v.n > 0 || now - v.t < 60_000) { try { const r = await this.env.ROOM.get(this.env.ROOM.idFromName(k)).fetch('https://room.internal/n'); n = Number((await r.json()).n) || 0; } catch {} }
      if (n !== v.n) reg.set(k, { n, t: now }); if (n <= 0 && now - v.t > 60_000) reg.delete(k); if (n > 0) { online += n; rooms++; } }));
    await save(); return new Response(JSON.stringify({ ok: true, online, rooms, at: now }), { headers: { 'content-type': 'application/json' } });
  }
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/n') return new Response(JSON.stringify({ n: this.joinedCount() }), { headers: { 'content-type': 'application/json' } });
    if (url.pathname === '/set' || url.pathname === '/count') return this.regFetch(url);
    if (this.live().length >= this.cap) return new Response('full', { status: 429 });
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), room: url.searchParams.get('room'), inst: Number(url.searchParams.get('inst')) || 1, joined: false, b: newBuckets(), strikes: 0 });
    return new Response(null, { status: 101, webSocket: client });
  }
  peers(except) { const out = []; for (const w of this.ctx.getWebSockets()) { if (w === except || w.readyState !== 1) continue; const a = w.deserializeAttachment(); if (a?.joined) out.push([w, a]); } return out; }
  cast(msg, except) { const s = JSON.stringify(msg); for (const [w] of this.peers(except)) try { w.send(s); } catch {} }
  save(ws, a) { let s = JSON.stringify(a); if (s.length > 2000 && a.look?.pl) { delete a.look.pl; } ws.serializeAttachment(a); }
  pub(a) { return { id: a.id, name: a.name, w: a.w || null, k: (a.w && a.k) || null, lf: !!(a.w && a.lf), h: a.h || null, look: a.look, s: a.s || null }; }
  // (re)check the verified wallet's tier + Locked flair (Kennel API v2) at most once per TTL; broadcast only what the server looked up
  async refreshKennel(ws) { let a = ws.deserializeAttachment(); if (!a?.wf || (a.kAt && Date.now() - a.kAt < KENNEL_TTL_MS)) return;
    a.kAt = Date.now(); ws.serializeAttachment(a); let r; try { r = await this.kennel.lookup(a.wf); } catch { r = null; }
    const tier = r && typeof r.k === 'string' ? r.k : null, lf = r?.lf === true; // fail closed
    a = ws.deserializeAttachment(); if (!a) return; const was = a.k || null, wasLf = !!a.lf; a.k = tier; a.lf = lf; a.kAt = Date.now(); ws.serializeAttachment(a);
    if (tier !== was || lf !== wasLf || tier || lf) { const m = { t: 'k', id: a.id, k: tier, lf }; this.cast(m, ws); try { ws.send(JSON.stringify(m)); } catch {} } }
  async verifyWallet(tok) { if (!tok || typeof tok !== 'string' || tok.length > 512) return null;
    try { const r = await fetch(`${this.env.KP_URL || 'https://kibble-pay.vercel.app'}/api/save?game=inu-verse`, { headers: { authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(3000) });
      if (!r.ok) return null; const j = await r.json(); return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(j.wallet || '') ? j.wallet : null; } catch { return null; } }
  async webSocketMessage(ws, raw) {
    const a = ws.deserializeAttachment(); if (!a) return; const now = Date.now();
    const strike = (n = 1) => { a.strikes += n; if (a.strikes > MP.MAX_STRIKES) { try { ws.close(1008, 'rate limit'); } catch {} } this.save(ws, a); };
    if (typeof raw !== 'string' || byteLen(raw) > MP.MAX_MSG) return strike(5); // message size cap
    if (!take(a.b.any, now, MP.ANY_RATE, MP.ANY_BURST)) return strike();
    let m; try { m = JSON.parse(raw); } catch { return strike(); } if (!m || typeof m !== 'object') return strike();
    if (m.t === 'hi') { if (a.joined) return;
      const wallet = await this.verifyWallet(m.tok); a.w = wallet ? shortAddr(wallet) : null; a.wf = wallet || null; a.k = null; a.lf = false; a.kAt = 0;
      const guest = typeof m.guest === 'string' && /^Pup\d{4}$/.test(m.guest) ? m.guest : 'Pup' + (1000 + Math.floor(Math.random() * 9000));
      a.name = wallet ? cleanName(m.name, a.w) : guest; a.look = stripKennel(cleanLook(m.look)); a.s = cleanState(m.s) || null; a.h = validHomeId(m.h) ? m.h : null; a.joined = true; this.save(ws, a);
      const players = this.peers(ws).map(([, p]) => this.pub(p));
      ws.send(JSON.stringify({ t: 'w', id: a.id, name: a.name, room: a.room, inst: a.inst, cap: this.cap, players })); this.report(a.room, a.inst);
      this.cast({ t: 'j', p: this.pub(a) }, ws); return this.refreshKennel(ws); }
    if (!a.joined) return strike();
    if (m.t === 's') { if (raw.length > MP.MAX_STATE || !take(a.b.s, now, MP.STATE_RATE, MP.STATE_BURST)) return; // too fast / too big: dropped
      const s = cleanState(m); if (!s) return; a.s = s; this.save(ws, a); return this.cast({ t: 's', id: a.id, ...s }, ws); }
    if (m.t === 'c') { if (!take(a.b.c, now, MP.CHAT_RATE, MP.CHAT_BURST)) { this.save(ws, a); return ws.send(JSON.stringify({ t: 'no', why: 'Slow down: one message every 2 seconds.' })); }
      const r = cleanChat(m.text); this.save(ws, a); if (!r.ok) return ws.send(JSON.stringify({ t: 'no', why: r.reason }));
      return this.cast({ t: 'c', id: a.id, text: r.text }, ws); }
    if (m.t === 'e') { if (!emoteOk(m.k) || !take(a.b.e, now, MP.EMOTE_RATE, MP.EMOTE_BURST)) { this.save(ws, a); return; } this.save(ws, a); return this.cast({ t: 'e', id: a.id, k: m.k }, ws); }
    if (m.t === 'h') { if (!take(a.b.l, now, MP.LOOK_RATE, MP.LOOK_BURST)) { this.save(ws, a); return; } const h = validHomeId(m.h) ? m.h : null; if (h === a.h) return; a.h = h; this.save(ws, a); this.cast({ t: 'h', id: a.id, h }, ws); return; } // shared home id ("Visit home")
    if (m.t === 'l') { if (!take(a.b.l, now, MP.LOOK_RATE, MP.LOOK_BURST)) { this.save(ws, a); return; } a.look = stripKennel(cleanLook(m.look)); this.save(ws, a); this.cast({ t: 'l', id: a.id, look: a.look }, ws); return this.refreshKennel(ws); }
    return strike();
  }
  async webSocketClose(ws, code) { const a = ws.deserializeAttachment(); try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch {} if (a?.joined) { this.cast({ t: 'q', id: a.id }, ws); this.report(a.room, a.inst); } }
  async webSocketError(ws) { const a = ws.deserializeAttachment(); if (a?.joined) { this.cast({ t: 'q', id: a.id }, ws); this.report(a.room, a.inst); } }
}
