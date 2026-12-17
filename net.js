// Direct browser-to-browser rooms (WebRTC through PeerJS). The room maker opens the room
// code as an address and the friend connects to it. No login and no game server.
// Each player keeps sending their whole current state, so a lost message never matters.
window.FaceoffRoom = (() => {
  const PREFIX = 'faceoff-1v1-', ME = Math.random().toString(36).slice(2, 12);
  const local = location.hostname === 'localhost' && new URLSearchParams(location.search).get('broker');
  const opts = local ? { host: 'localhost', port: +local, path: '/', config: { iceServers: [] } } : {};
  let mine = {}, peer = null, key = '', seq = 0, timer = 0, retry = 0, gen = 0;
  const conns = new Set(), others = new Map(), subs = [];
  const tell = () => { const peers = [{ peer: ME, sameTab: true, presence: mine }, ...[...others.values()].map(o => ({ peer: o.id, sameTab: false, presence: o.p }))]; subs.forEach(f => f({ peers })); };
  const sendAll = () => { timer = 0; if (!mine.rm) return; const m = { id: ME, n: ++seq, p: mine }; for (const c of conns) if (c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 30000)) try { c.send(m); } catch (e) {} };
  const later = () => { if (!timer) timer = setTimeout(sendAll, 33); };
  function wire(c) {
    conns.add(c);
    c.on('open', () => { sendAll(); });
    c.on('data', m => {
      if (!m || typeof m !== 'object' || typeof m.id !== 'string' || m.id === ME || m.id.length > 20 || !m.p || typeof m.p !== 'object') return;
      const o = others.get(m.id); if (o && m.n <= o.n && o.c === c) return;
      if (!o && others.size > 6) return;
      others.set(m.id, { id: m.id, n: m.n, p: m.p, c, at: Date.now() }); tell();
    });
    const end = () => { conns.delete(c); for (const [k, o] of others) if (o.c === c) others.delete(k); tell(); if (mine.role === 'g') again(1500); };
    c.on('close', end); c.on('error', end);
  }
  function stop() { gen++; clearTimeout(retry); retry = 0; const p = peer; peer = null; conns.clear(); others.clear(); if (p) try { p.destroy(); } catch (e) {} }
  function again(ms) { if (retry) return; const g = gen; retry = setTimeout(() => { retry = 0; if (g !== gen) return; if (mine.role === 'g' && peer && peer.open) { if (![...conns].some(c => c.open)) dial(); } else start(); }, ms); }
  function dial() { for (const c of conns) if (!c.open) { conns.delete(c); try { c.close(); } catch (e) {} } wire(peer.connect(PREFIX + mine.rm, { serialization: 'json', reliable: false })); again(7000); }
  function start() {
    stop(); if (!mine.rm || typeof Peer === 'undefined') return; const g = gen;
    const p = peer = mine.role === 'h' ? new Peer(PREFIX + mine.rm, opts) : new Peer(opts);
    p.on('open', () => { if (g === gen && mine.role === 'g') dial(); });
    p.on('connection', c => { if (g === gen && mine.role === 'h') wire(c); });
    p.on('disconnected', () => { if (g === gen && !p.destroyed) setTimeout(() => { if (g === gen && p.disconnected && !p.destroyed) try { p.reconnect(); } catch (e) {} }, 1500); });
    p.on('error', e => { if (g !== gen) return; if (e.type === 'peer-unavailable') again(2500); else if (![...conns].some(c => c.open)) { if (retry) { clearTimeout(retry); retry = 0; } again(3000); } });
  }
  // keep-alive, and forget anyone who has gone silent
  setInterval(() => { sendAll(); let gone = false; for (const [k, o] of others) if (Date.now() - o.at > 6000) { others.delete(k); conns.delete(o.c); try { o.c.close(); } catch (e) {} gone = true; } if (gone) { tell(); if (mine.role === 'g') again(500); } }, 700);
  return {
    presence(patch) {
      const q = { ...mine, ...patch }; for (const k in q) if (q[k] === null || q[k] === undefined) delete q[k]; mine = q;
      const k = mine.rm ? mine.role + mine.rm : ''; if (k !== key) { key = k; k ? start() : stop(); }
      later(); tell(); return Promise.resolve();
    },
    onPeers(f) { subs.push(f); setTimeout(tell, 0); },
  };
})();
