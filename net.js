// Online rooms with no login. Two kinds of route run side by side:
//  1. Relays: public MQTT servers over secure WebSockets. These work on any network,
//     mobile data included, because each phone only makes an ordinary web connection.
//  2. Direct: browser to browser (WebRTC through PeerJS). Faster, but some networks block it.
// Players find each other on whichever answers first, and use the direct route when it opens.
// Everyone keeps sending their whole current state with a counter, so repeats and losses are harmless.
window.FaceoffRoom = (() => {
  const PREFIX = 'faceoff-1v1-', TOPIC = 'faceoff1v1/r3/', ME = Math.random().toString(36).slice(2, 12).padEnd(10, 'x');
  const q = new URLSearchParams(location.search), local = location.hostname === 'localhost';
  const opts = local ? { host: 'localhost', port: +(q.get('broker') || 1), path: '/', config: { iceServers: [] } } : {};
  const RELAYS = local ? (q.get('relay') || '').split(',').filter(Boolean).map(p => 'ws://localhost:' + p) : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
  let mine = {}, seq = 0, timer = 0, key = '', lastRelay = 0;
  const others = new Map(), subs = [];
  const tell = () => { const peers = [{ peer: ME, sameTab: true, presence: mine }, ...[...others.values()].map(o => ({ peer: o.id, sameTab: false, presence: o.p }))]; subs.forEach(f => f({ peers })); };
  function heard(m) {
    if (!m || typeof m !== 'object' || typeof m.id !== 'string' || m.id === ME || m.id.length > 20 || typeof m.n !== 'number' || !mine.rm) return false;
    const o = others.get(m.id); if (o && m.n <= o.n) return true;
    if (m.bye) { if (o) { others.delete(m.id); tell(); } return true; }
    if (!m.p || typeof m.p !== 'object' || m.p.rm !== mine.rm || !o && others.size > 9) return false;
    others.set(m.id, { id: m.id, n: m.n, p: m.p, at: Date.now() }); tell(); return true;
  }

  // ---- relays: a very small MQTT client (connect, subscribe, publish, ping) ----
  const enc = new TextEncoder(), dec = new TextDecoder();
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  function packet(type, body) { const len = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); len.push(n ? d | 128 : d); } while (n); return new Uint8Array([type, ...len, ...body]); }
  class Relay {
    constructor(url) { this.url = url; this.ready = false; this.useful = 0; this.wait = 800; }
    open() {
      this.close(); let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return; }
      this.ws = ws; this.rx = Date.now(); this.buf = new Uint8Array(0); ws.binaryType = 'arraybuffer';
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('fo' + ME + Math.random().toString(36).slice(2, 8))]));
      ws.onmessage = e => { if (this.ws === ws) this.read(new Uint8Array(e.data)); };
      ws.onclose = () => { if (this.ws !== ws) return; this.ws = null; this.ready = false; if (mine.rm) { clearTimeout(this.t); this.t = setTimeout(() => mine.rm && !this.ws && this.open(), this.wait); this.wait = Math.min(8000, this.wait * 1.7); } };
    }
    close() { clearTimeout(this.t); const w = this.ws; this.ws = null; this.ready = false; if (w) try { w.close(); } catch (e) {} }
    read(chunk) {
      this.rx = Date.now(); const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); let i = 0;
      while (i + 2 <= b.length) {
        let len = 0, mul = 1, j = i + 1, d; do { if (j >= b.length) { this.buf = b.slice(i); return; } d = b[j++]; len += (d & 127) * mul; mul *= 128; } while (d & 128);
        if (j + len > b.length) break;
        const type = b[i] >> 4, body = b.subarray(j, j + len);
        if (type === 2 && body[1] === 0) { this.ws.send(packet(0x82, [0, 1, ...str(TOPIC + mine.rm + '/+'), 0])); }
        else if (type === 9) { this.ready = true; this.wait = 800; this.send(message()); }
        else if (type === 3 && len < 6000) { const tl = body[0] << 8 | body[1]; let m; try { m = JSON.parse(dec.decode(body.subarray(2 + tl))); } catch (e) {} if (heard(m)) this.useful = Date.now(); }
        i = j + len;
      }
      this.buf = b.slice(i);
    }
    send(m) { if (this.ready && this.ws && this.ws.readyState === 1 && this.ws.bufferedAmount < 30000) this.ws.send(packet(0x30, [...str(TOPIC + mine.rm + '/' + ME), ...enc.encode(JSON.stringify(m))])); }
    check() { if (!this.ws) return; if (Date.now() - this.rx > 9000) { this.open(); return; } if (this.ready && this.ws.readyState === 1) this.ws.send(packet(0xc0, [])); }
  }
  const relays = RELAYS.map(u => new Relay(u));

  // ---- direct route ----
  let peer = null, retry = 0, gen = 0; const conns = new Set();
  const direct = () => [...conns].some(c => c.open && Date.now() - (c.heardAt || 0) < 2500);
  function wire(c) {
    conns.add(c); c.on('open', () => c.send(message())); c.on('data', m => {
      const o = m && others.get(m.id), fresh = !o || m.n > o.n; if (!heard(m)) return; c.heardAt = Date.now();
      // with three or four players the host passes messages on, so guests hear each other too
      if (fresh && mine.role === 'h') for (const d of conns) if (d !== c && d.open) try { d.send(m); } catch (e) {}
    });
    const end = () => { conns.delete(c); if (mine.role === 'g') again(2500); }; c.on('close', end); c.on('error', end);
  }
  function stop() { gen++; clearTimeout(retry); retry = 0; const p = peer; peer = null; conns.clear(); if (p) try { p.destroy(); } catch (e) {} }
  function again(ms) { if (retry) return; const g = gen; retry = setTimeout(() => { retry = 0; if (g !== gen || direct()) return; if (mine.role === 'g' && peer && peer.open) dial(); else start(); }, ms); }
  function dial() { for (const c of [...conns]) if (!c.open) { conns.delete(c); try { c.close(); } catch (e) {} } clearTimeout(retry); retry = 0; wire(peer.connect(PREFIX + mine.rm, { serialization: 'json', reliable: false })); again(15000); }
  function start() {
    stop(); if (!mine.rm || typeof Peer === 'undefined') return; const g = gen;
    let p; try { p = peer = mine.role === 'h' ? new Peer(PREFIX + mine.rm, opts) : new Peer(opts); } catch (e) { return; }
    p.on('open', () => { if (g === gen && mine.role === 'g') dial(); });
    p.on('connection', c => { if (g === gen && mine.role === 'h') wire(c); });
    p.on('disconnected', () => { if (g === gen) setTimeout(() => { if (g === gen && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
    p.on('error', () => { if (g === gen && !direct()) { clearTimeout(retry); retry = 0; again(4000); } });
  }

  // ---- sending ----
  const message = () => ({ id: ME, n: ++seq, p: mine });
  function flush() {
    timer = 0; if (!mine.rm) return; const m = message(), t = Date.now();
    for (const c of conns) if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 30000)) try { c.send(m); } catch (e) {}
    const many = mine.np > 2;
    if ((many || !direct()) && t - lastRelay > (many ? 70 : 55)) { lastRelay = t; const best = relays.filter(r => r.ready && t - r.useful < 3000).slice(0, many ? 2 : 1); (best.length ? best : relays).forEach(r => r.send(m)); }
  }
  setInterval(() => {
    if (!mine.rm) return; const m = message(); relays.forEach(r => r.send(m)); for (const c of conns) if (c.open) try { c.send(m); } catch (e) {}
    let gone = false; for (const [k, o] of others) if (Date.now() - o.at > 6000) { others.delete(k); gone = true; } if (gone) tell();
  }, 700);
  setInterval(() => { if (mine.rm) relays.forEach(r => r.check()); }, 3000);
  // coming back from another app (to send the link, say): phones often cut connections meanwhile
  let hid = 0;
  function wake() { if (!mine.rm) return; const away = hid ? Date.now() - hid : 0; hid = 0; for (const r of relays) { r.wait = 800; if (!r.ws || away > 4000) r.open(); } if (!direct()) { clearTimeout(retry); retry = 0; again(400); } }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hid = Date.now(); else wake(); });
  addEventListener('online', wake); addEventListener('pageshow', e => { if (e.persisted) wake(); });

  return {
    presence(patch) {
      const old = mine, n = { ...mine, ...patch }; for (const k in n) if (n[k] === null || n[k] === undefined) delete n[k];
      if (old.rm && old.rm !== n.rm) { const b = { id: ME, n: ++seq, bye: 1 }; relays.forEach(r => r.send(b)); for (const c of conns) if (c.open) try { c.send(b); } catch (e) {} }
      mine = n;
      if (old.rm !== n.rm) { others.clear(); relays.forEach(r => { r.useful = 0; n.rm ? r.open() : r.close(); }); }
      const k = n.rm ? n.role + n.rm : ''; if (k !== key) { key = k; const g = gen; k ? start() : setTimeout(() => g === gen && stop(), 200); }
      if (!timer) timer = setTimeout(flush, 33); tell(); return Promise.resolve();
    },
    onPeers(f) { subs.push(f); setTimeout(tell, 0); },
    online: () => relays.some(r => r.ready) || !!(peer && peer.open),
    route: () => direct() ? 'direct' : relays.some(r => r.ready && Date.now() - r.useful < 3000) ? 'relay' : 'none',
  };
})();
