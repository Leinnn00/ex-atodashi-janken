// 通信: まず直接接続(WebRTC)を試し、だめなら中継(Supabase Realtime)に切り替える。
// 部屋を作った人(ホスト)に全員がつながる星形。
import { Peer } from 'peerjs'; import { createClient } from '@supabase/supabase-js';
export const VER = 'exj3'; const PRE = 'exjanken-', AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', LEN = 5;
export const clean = s => [...String(s).toUpperCase().normalize('NFKC')].filter(c => AB.includes(c)).join('').slice(0, LEN);
const code = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => AB[b % AB.length]).join('');
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const RELAY = globalThis.__relay || { url: 'https://dchxyzxcbouqhtyxrojg.supabase.co', key: 'sb_publishable_Fll10HbQox-Ewe4_xUaxbw_iCLKZ8Y6' };
const now = () => performance.now();
// 一人分のつながり
class Link {
  constructor(id, via, c) { this.id = id; this.via = via; this.c = c; this.rtt = 0; this.last = now(); this.dead = false; }
  tell(o) { if (!this.dead) this.net.out(this, o, true); }      // 必ず届ける
  fast(o) { if (!this.dead) this.net.out(this, o, false); }     // 速さ優先(抜けてもよい)
}
export class Net {
  constructor(cb) { this.cb = cb; this.links = new Map(); this.end = false; this.er = {}; this.lag = 0; this.jit = 0; this.loss = 0; this.vio = e => { if (/connect/.test(e.effectiveDirective)) this.csp = 1; }; addEventListener('securitypolicyviolation', this.vio); this.iv = setInterval(() => this.beat(), 700); }
  host() { this.isHost = true; this.code = code(LEN); this.gid = 'host'; this.start(); }
  join(c) { this.isHost = false; this.code = c; this.gid = code(10); this.start(); this.tm = setTimeout(() => { if (!this.up && !this.end) this.fail(this.seen ? '部屋は見つかりましたが つながりませんでした。もう一度試してください' : 'その部屋が見つかりません。合言葉を確かめてください'); }, 20000); }
  start() { this.p2p(); this.relay(); setTimeout(() => { if (!this.end && !this.up && this.er.p && this.er.r) this.fail(this.csp ? 'このページの上では 外との通信が止められています。ファイル版か GitHub Pages 版で遊んでください' : '接続用のサーバーにつながりません。ネット接続を確かめてください'); }, 9000); }
  // ---- 直接接続 ----
  p2p() {
    if (globalThis.__nop2p) { this.er.p = 1; return; } let p; try { p = this.p = new Peer(PRE + (this.isHost ? this.code : 'g-' + this.gid), globalThis.__peer || { config: { iceServers: ICE } }); } catch { this.er.p = 1; return; }
    p.on('error', e => { if (e.type === 'peer-unavailable') { if (!this.end && !this.up) setTimeout(() => { if (!this.end && !this.up && !p.destroyed) this.dial(); }, 1500); } else if (e.type !== 'network' || !this.up) this.er.p = e.type; });
    p.on('open', () => { this.er.p = 0; if (this.isHost) this.ready(); else this.dial(); }); p.on('disconnected', () => { if (!this.end && this.isHost && !p.destroyed) setTimeout(() => { try { p.reconnect(); } catch { } }, 2000); }); p.on('connection', c => this.wire(c));
  }
  dial() { if (this.c?.open) return; try { this.c = this.p.connect(PRE + this.code, { reliable: true, serialization: 'json', metadata: { g: this.gid } }); this.wire(this.c); } catch { this.er.p = 1; } }
  wire(c) {
    let L = null; c.on('open', () => {
      if (this.end) return; const g = this.isHost ? String(c.metadata?.g || c.peer) : 'host'; if (this.links.has(g)) { if (this.isHost) c.close(); return; } if (!this.isHost && this.up) return;
      L = this.add(new Link(g, 'p2p', c)); const d = L.d = c.peerConnection.createDataChannel('fast', { negotiated: true, id: 77, ordered: false, maxRetransmits: 0 }); d.onmessage = e => { if (!L.dead) this.got(L, e.data); }; if (this.isHost) this.rs('h', { use: 'p2p', g });
    });
    c.on('data', o => { if (L && !L.dead) this.got(L, o); }); const x = () => { if (L) this.drop(L); else if (this.c === c) this.c = null; }; c.on('close', x); c.on('error', x); c.on('iceStateChanged', s => { if (s === 'failed') x(); });
  }
  // ---- 中継 ----
  relay() {
    if (globalThis.__norelay) { this.er.r = 1; return; } try { this.sb = createClient(RELAY.url, RELAY.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }, realtime: { params: { eventsPerSecond: 60 } } }); } catch { this.er.r = 1; return; }
    const ch = this.ch = this.sb.channel('exjanken:' + this.code, { config: { broadcast: { self: false, ack: false } } }), wait = this.wait = new Map();
    ch.on('broadcast', { event: 'h' }, ({ payload: q }) => {
      if (this.end || !q) return; if (this.isHost) {
        if (!q.g || q.hi || q.use) return; const g = String(q.g).slice(0, 12); this.rs('h', { hi: 1, g }); const L = this.links.get(g); if (L) { if (L.via === 'relay') this.rs('h', { use: 'relay', g }); return; }
        if (!wait.has(g)) wait.set(g, setTimeout(() => { wait.delete(g); if (this.end || this.links.has(g)) return; this.rs('h', { use: 'relay', g }); this.add(new Link(g, 'relay')); }, globalThis.__nop2p ? 300 : 6000));
      } else if (q.g === this.gid) { if (q.hi && !this.seen) { this.seen = 1; this.cb.state?.('部屋が見つかりました。つないでいます'); } if (q.use === 'relay' && !this.up) { try { this.c?.close(); this.p?.destroy(); } catch { } this.add(new Link('host', 'relay')); } }
    });
    ch.on('broadcast', { event: 'd' }, ({ payload: q }) => { if (this.end || !q) return; if (this.isHost ? q.to !== 'host' : !(q.to === this.gid || q.to === '*') || q.f !== 'host') return; const L = this.links.get(this.isHost ? q.f : 'host'); if (L && L.via === 'relay' && !L.dead) this.got(L, q.m); });
    ch.subscribe(s => { if (s === 'SUBSCRIBED') { this.er.r = 0; this.rUp = 1; if (this.isHost) this.ready(); else { const hi = () => { if (this.end || this.up) return; this.rs('h', { g: this.gid }); this.ht = setTimeout(hi, 1200); }; hi(); } } else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') { this.er.r = s; } });
  }
  rs(e, payload) { if (this.rUp) try { this.ch.send({ type: 'broadcast', event: e, payload }); } catch { } }
  ready() { if (!this.rd) { this.rd = 1; this.cb.ready?.(this.code); } }
  add(L) { L.net = this; this.links.set(L.id, L); if (!this.isHost) { this.up = 1; clearTimeout(this.tm); clearTimeout(this.ht); } this.cb.open?.(L); return L; }
  out(L, o, rel) {
    const go = () => { if (L.dead) return; try { if (L.via === 'p2p') { if (rel) L.c.send(o); else if (L.d?.readyState === 'open' && L.d.bufferedAmount < 60000) L.d.send(typeof o === 'string' ? o : JSON.stringify(o)); } else this.rs('d', { f: this.gid, to: L.id, m: o }); } catch { } };
    if (this.lag) { if (rel || Math.random() >= this.loss) setTimeout(go, this.lag + (rel ? 0 : Math.random() * this.jit)); } else go();
  }
  got(L, o) { L.last = now(); if (typeof o === 'string') { try { o = JSON.parse(o); } catch { return; } } if (!o || typeof o !== 'object') return; if (o.t === '_p') return L.fast({ t: '_q', n: o.n }); if (o.t === '_q') { const r = now() - o.n; if (r >= 0 && r < 9000) L.rtt = L.rtt ? L.rtt * .75 + r * .25 : r; return; } if (o.t === '_bye') return this.drop(L); this.cb.msg?.(L, o); }
  beat() { if (this.end) return; for (const L of [...this.links.values()]) { if (now() - L.last > 9000) this.drop(L); else L.fast({ t: '_p', n: now() }); } }
  drop(L) { if (L.dead) return; L.dead = true; this.links.delete(L.id); try { L.c?.close(); } catch { } if (!this.end) this.cb.lost?.(L); }
  fail(m) { if (!this.end) { this.close(1); this.cb.fail?.(m); } }
  close(q) { if (this.end) return; if (!q) for (const L of this.links.values()) L.tell({ t: '_bye' }); this.end = true; clearInterval(this.iv); clearTimeout(this.tm); clearTimeout(this.ht); removeEventListener('securitypolicyviolation', this.vio); setTimeout(() => { try { this.p?.destroy(); } catch { } try { this.sb?.removeChannel(this.ch); } catch { } }, q ? 0 : 400); }
}
