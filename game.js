{
const PAGE_URL = location.origin + location.pathname.replace(/index\.html$/, '');
const $ = id => document.getElementById(id), now = () => performance.now();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- rules ----------
const MATCH = 120, COUNT = 3.4;
const GUNS = [
  { id: 'deagle', name: 'Desert Eagle', note: 'Heavy pistol, steady aim', dmg: 24, rate: .42, mag: 7, rel: 1.4, spread: .018, kick: .05, speed: 2100, zoom: 1.12, lead: 220, shake: 5 },
  { id: 'sniper', name: 'Sniper', note: 'One headshot ends it', dmg: 50, rate: 1.6, mag: 4, rel: 2.3, spread: .05, kick: .1, speed: 3600, zoom: 1.3, lead: 620, shake: 9 },
  { id: 'ak47', name: 'AK-47', note: 'Sprays fast, kicks hard', dmg: 6, rate: .11, mag: 30, rel: 2, spread: .022, kick: .016, speed: 2300, zoom: 1.12, lead: 320, shake: 2.5 },
  { id: 'revolver', name: 'Double Revolver', note: 'Two guns, left then right', dmg: 14, rate: .2, mag: 12, rel: 1.8, spread: .03, kick: .025, speed: 2000, zoom: 1.08, lead: 200, shake: 3.5 },
  { id: 'uzi', name: 'Uzi', note: 'Tiny, very fast, sprays everywhere', dmg: 6, rate: .075, mag: 32, rel: 1.6, spread: .05, kick: .012, speed: 2000, zoom: 1.08, lead: 200, shake: 2 },
  { id: 'm14', name: 'M14', note: 'Long rifle, hard accurate shots', dmg: 20, rate: .3, mag: 20, rel: 2, spread: .012, kick: .045, speed: 2800, zoom: 1.18, lead: 420, shake: 4 },
  { id: 'shotgun', name: 'Shotgun', note: 'Deadly up close, useless far away', dmg: 9, pellets: 8, cone: .11, range: .34, rate: .85, mag: 6, rel: 2.4, spread: .02, kick: .09, speed: 1700, zoom: 1.05, lead: 160, shake: 8 },
];
const gunById = id => GUNS.find(g => g.id === id) || GUNS[0];
// from the head down, each part takes less
const ZONES = [['HEADSHOT', .7, 2], ['Chest', .45, 1], ['Belly', .32, .8], ['Legs', .1, .55], ['Foot', -1, .4]];

// what they shout; the recordings are voice/<key>.mp3
const LINES = [['win', 'Bongoboltu more nai!'], ['hit1', 'Ne, mair kha!'], ['hit2', 'Ne, guli kha!'], ['hit3', 'Shahosh thakle shamne ay!'], ['t1', 'Kothay lukay asos?'], ['t2', 'Eidik ay!'], ['t3', 'Shahosh thakle shamne ash!'], ['t4', 'Ekebare bhore dibo!'], ['t5', 'Apa abar ashbe!'], ['t6', 'Teri aukaad ab me dikha dungi!'], ['t7', 'Wow, what a beauty!']];
function speak(F, i) {
  const L = LINES[i]; if (!L) return; F.say = L[1]; F.sayT = now() + 2000; Snd.voice(L[0], F.ch.id, F === G.me ? 1 : .9);
  if (F === G.me) F.vo = [(F.vo ? F.vo[0] : 0) + 1, i];
}
function pickLine(F, from, n) { let i; do i = from + Math.floor(Math.random() * n); while (i === F.lastLine); F.lastLine = i; return i; }
function taunt(F) { if (G.ph !== 'play' || F.dead || now() < (F.tauntAt || 0)) return; F.tauntAt = now() + 2300; F.talkAt = now() + 2300; speak(F, pickLine(F, 4, 7)); }

// ---------- arena (mirrored left and right) ----------
const map = { W: 3400, GY: 1000, plats: [], solids: [] };
{
  const G = map.GY, both = (x, f) => { f(x, 0); f(x, 1); };
  const plat = (x, y, w) => both(x, (x, m) => map.plats.push({ x: m ? map.W - x - w : x, y, w, h: 18 }));
  const sol = (x, base, w, h, t) => both(x, (x, m) => map.solids.push({ x: m ? map.W - x - w : x, y: base - h, w, h, t, cover: t !== 'block' }));
  sol(-60, G, 250, 100, 'block'); sol(110, G - 100, 60, 58, 'crate');
  sol(440, G, 62, 58, 'crate'); sol(760, G, 80, 58, 'barrel'); sol(1040, G, 96, 56, 'bags');
  plat(290, 800, 300); plat(690, 640, 270); sol(800, 640, 60, 58, 'crate'); sol(400, 800, 90, 56, 'bags');
  plat(1080, 720, 280); sol(1190, 720, 62, 58, 'crate'); sol(1330, G, 80, 58, 'barrel');
  map.plats.push({ x: 1480, y: 800, w: 440, h: 18 }, { x: 1570, y: 600, w: 260, h: 18 });
  map.solids.push({ x: 1668, y: 742, w: 64, h: 58, t: 'crate', cover: true }, { x: 1660, y: 942, w: 80, h: 58, t: 'barrel', cover: true });
}

// ---------- state ----------
const save = (() => { try { return JSON.parse(localStorage.getItem('bs-pick')) || {}; } catch (e) { return {}; } })();
// names come from other players too: plain text, no hidden characters, 14 letters at most
const cleanName = v => typeof v === 'string' ? Array.from(v.replace(/(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Co}\p{Cs}]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, 14).join('') : '';
const nameOf = F => F.nm || F.ch.name;
const G = { name: cleanName(save.name), scr: 'home', mode: 'bot', role: 'h', code: '', ch: charById(save.ch).id, gun: gunById(save.gun).id, rd: 0, m: 0, ph: 'lobby', end: 0, res: null, tm: !!save.tm, myT: null, np: [2, 3, 4, 5, 6].includes(save.np) ? save.np : 2, me: null, all: [], bullets: [], parts: [], floats: [], shake: 0, hurt: 0, hurtDir: 0, mark: 0, koAt: 0, lastBeep: 99, msg: '', msgT: 0 };
const view = { x: 1700, y: 800, s: 1, W: 0, H: 0, rot: false, dpr: 1 };
const inpt = { keys: {}, mx: 0, my: 0, down: false, right: false, scope: false, touch: matchMedia('(pointer:coarse)').matches, joy: null, aim: null, jump: false, hide: false, reload: false, btn: {} };

// random starting places, far enough apart that nobody begins beside an enemy
function pickSpots(n) {
  const gap = [0, 0, 1000, 800, 580, 480, 400][n];
  for (let i = 0; i < 400; i++) { const c = SPOTS.map((_, i) => i).sort(() => Math.random() - .5).slice(0, n); if (c.every((a, i) => c.every((b, j) => j <= i || Math.abs(SPOTS[a][0] - SPOTS[b][0]) >= gap))) return c; }
  return [0, 1, 3, 4, 7, 8].slice(0, n);
}
function fighter(id, ch, gun, nm, spot) {
  const [x, y] = SPOTS[spot], f = 1, w = gunById(gun);
  return { id, nm, ch: charById(ch), gun: w, x, y, vx: 0, vy: 0, f, a: f > 0 ? 0 : Math.PI, k: 0, cr: false, gnd: true, ammo: w.mag, cool: 0, rel: 0, dm: {}, hits: [], shots: [], sid: 0, hid: 0, ph: 0, hurt: 0, flash: 0, recoil: 0, bloom: 0, scope: false, dead: 0, out: false, goneAt: 0, hand: 0, peek: 0, hideTo: null, drop: 0, run: 0, seenS: 0, seenH: 0, net: null };
}
// every fighter keeps a record of the damage they dealt to each other fighter (dm); HP follows from those
const hp = F => { let d = 0; for (const A of G.all) if (A !== F) d += A.dm[F.id] || 0; return Math.max(0, 100 - d); };
const alive = F => !F.dead && !F.out;
// teams of two: available with 4 or 6 players. Teammates can't hurt each other.
const TEAMS = [['Red', '#ff4f5e'], ['Blue', '#3f86ff'], ['Gold', '#ffc928']];
const teamsOn = () => G.tm && (G.np === 4 || G.np === 6);
const ally = (a, b) => a === b || (G.teams && a.tm === b.tm);
const foes = F => G.all.filter(A => !ally(A, F) && alive(A));
// players who picked a team keep it while there is room; everyone else fills the gaps
function assignTeams(want) {
  const k = want.length / 2, room = Array(k).fill(2), res = want.map(w => Number.isInteger(w) && w >= 0 && w < k && room[w] > 0 ? (room[w]--, w) : null);
  return res.map(t => t != null ? t : (t = room.indexOf(Math.max(...room)), room[t]--, t));
}
// teammates start side by side: left, right, and the middle for a third team
function teamSpots(tm) {
  const k = Math.max(...tm) + 1, pick = a => a[Math.floor(Math.random() * a.length)];
  const L = [[0, 7], [0, 3], [7, 9], [3, 9]], R = [[1, 8], [1, 4], [8, 10], [4, 10]], M = [[2, 11], [2, 12], [11, 12]];
  const zones = (k === 2 ? [L, R] : [L, M, R]).sort(() => Math.random() - .5).map(pick), used = Array(k).fill(0);
  return tm.map(t => zones[t][used[t]++]);
}
const nearest = F => { let b = null, d = 1e9; for (const A of foes(F)) { const q = Math.hypot(A.x - F.x, (A.y - F.y) * 1.5); if (q < d) { d = q; b = A; } } return b; };
// the living enemy closest to where F is aiming: [fighter, angle off, distance]
function aimedAt(F, a) { let r = null; const [sx, sy] = shoulder(F); for (const A of foes(F)) { const dx = A.x - sx, dy = A.y - tall(A) * .62 - sy, t = Math.atan2(dy, dx) - a, o = Math.atan2(Math.sin(t), Math.cos(t)); if (!r || Math.abs(o) < Math.abs(r[1])) r = [A, o, Math.hypot(dx, dy)]; } return r; }
const SPOTS = [[60, 900], [map.W - 60, 900], [map.W / 2, 600], [745, 640], [map.W - 745, 640], [1120, 720], [map.W - 1120, 720], [545, 800], [map.W - 545, 800], [930, 1000], [map.W - 930, 1000], [1560, 800], [map.W - 1560, 800], [300, 1000], [map.W - 300, 1000], [1250, 1000], [map.W - 1250, 1000], [1500, 1000], [map.W - 1500, 1000], [330, 800], [map.W - 330, 800], [920, 640], [map.W - 920, 640], [1320, 720], [map.W - 1320, 720]], TINT = ['#ff8a94', '#ffd23f', '#8fe0ff', '#c9a6ff', '#ffb36b'];
const tall = F => 96 - 42 * F.k;
const shoulder = F => [F.x, F.y - 66 + 30 * F.k];

// ---------- physics ----------
const hitsBox = (x, y, h, b) => x + 15 > b.x && x - 15 < b.x + b.w && y > b.y + .01 && y - h < b.y + b.h;
function nearCover(F) { return map.solids.find(b => b.cover && Math.abs(b.y + b.h - F.y) < 8 && F.x + 60 > b.x && F.x - 60 < b.x + b.w); }
function findCover(F, ex) {
  let best = null, bd = 620;
  for (const b of map.solids) if (b.cover && Math.abs(b.y + b.h - F.y) < 12) {
    const x = ex > b.x + b.w / 2 ? b.x - 18 : b.x + b.w + 18, d = Math.abs(x - F.x);
    if (x > 20 && x < map.W - 20 && d < bd) { bd = d; best = x; }
  }
  return best;
}
function step(F, i, dt, enemy) {
  const g = F.gun;
  if (F.hideTo != null) {
    if (Math.abs(i.mx) > .3 || i.jump) F.hideTo = null;
    else { const d = F.hideTo - F.x; if (Math.abs(d) < 7) { F.x = F.hideTo; F.hideTo = null; F.cr = true; F.f = (enemy ? enemy.x > F.x : F.f > 0) ? 1 : -1; if (F === G.me) Snd.play('cover', .8); } else { i.mx = Math.sign(d); i.run = true; if (F.block && F.gnd) i.jump = true; } }
  }
  F.peek = i.fire ? .4 : Math.max(0, F.peek - dt);
  const running = i.run && Math.abs(i.mx) > .3;
  if (running) F.cr = false;
  const squat = F.cr && !((F.peek > 0 || i.scope) && nearCover(F));
  F.k = clamp(F.k + (squat ? dt : -dt) * 8, 0, 1);
  F.scope = !!i.scope; F.a = i.a; F.f = Math.cos(F.a) >= 0 ? 1 : -1;
  const top = squat ? 95 : i.scope ? 90 : running ? 345 : 190;
  const want = Math.abs(i.mx) < .15 ? 0 : Math.sign(i.mx) * top;
  F.vx += clamp(want - F.vx, -1, 1) * Math.min(Math.abs(want - F.vx), (F.gnd ? 2600 : 1500) * dt);
  F.drop = Math.max(0, F.drop - dt);
  if (i.jump && F.gnd) {
    if (F.cr && map.plats.some(p => Math.abs(p.y - F.y) < 2)) { F.drop = .22; F.gnd = false; F.cr = false; }
    else { F.vy = -950; F.gnd = false; F.cr = false; if (F === G.me) Snd.play('jump', .8); dust(F.x, F.y, 6); }
  }
  F.vy = Math.min(1300, F.vy + 2050 * dt);
  // sideways
  F.block = false; let nx = clamp(F.x + F.vx * dt, 16, map.W - 16); const h = tall(F);
  for (const b of map.solids) if (hitsBox(nx, F.y, h, b)) { if (hitsBox(F.x, F.y, h, b)) continue; nx = F.vx > 0 ? b.x - 15 : b.x + b.w + 15; F.vx = 0; F.block = true; }
  // planks are solid from the side too; feet close to the top step up onto the edge
  if (!F.drop) for (const p of map.plats) if (hitsBox(nx, F.y, h, p) && !hitsBox(F.x, F.y, h, p)) {
    if (F.y - p.y < 26 && F.vy > -330) { F.y = p.y; F.vy = 0; nx = F.x < p.x ? Math.max(nx, p.x - 3) : Math.min(nx, p.x + p.w + 3); } else { nx = F.x < p.x ? p.x - 15 : p.x + p.w + 15; F.vx = 0; F.block = true; }
  }
  F.x = nx;
  // up and down
  const was = F.gnd, vy0 = F.vy; let ny = F.y + F.vy * dt; F.gnd = false;
  const land = y => { ny = y; F.vy = 0; F.gnd = true; };
  if (ny >= map.GY) land(map.GY);
  for (const b of map.solids) if (F.vy >= 0 && F.x + 15 > b.x && F.x - 15 < b.x + b.w && F.y <= b.y + 6 && ny >= b.y) land(b.y);
  if (!F.drop) for (const p of map.plats) if (F.vy >= 0 && F.x + 8 > p.x && F.x - 8 < p.x + p.w && F.y <= p.y + 1 && ny >= p.y) land(p.y);
  // jumping into a plank from below: bump the head and fall back
  if (F.vy < 0) for (const p of map.plats) { const under = p.y + p.h; if (F.x + 15 > p.x && F.x - 15 < p.x + p.w && F.y - h >= under - 1 && ny - h < under) {
    // only clipping the corner: slide out past the edge and keep rising
    if (F.x < p.x + 20) { F.x = p.x - 15; F.vx = 0; continue; } if (F.x > p.x + p.w - 20) { F.x = p.x + p.w + 15; F.vx = 0; continue; }
    ny = under + h; F.vy = 40; dust(F.x, under + 6, 4); if (F === G.me) Snd.play('cover', .6); } }
  F.y = ny;
  if (!was && F.gnd && vy0 > 350) { dust(F.x, F.y, 8); if (F === G.me) Snd.play('land', .9); }
  stride(F, dt);
  // gun
  F.cool -= dt; F.bloom = Math.max(0, F.bloom - dt * .22);
  if (F.rel > 0) { F.rel -= dt; if (F.rel <= 0) { F.ammo = g.mag; } }
  else if ((i.reload && F.ammo < g.mag) || F.ammo <= 0 && F.cool < .1) { F.rel = g.rel; Snd.play('reload', F === G.me ? 1 : vol(F.x) * .55, g.id); }
  else if (i.fire && F.cool <= 0 && F.ammo > 0 && (F.k < .3 || squat)) {
    F.ammo--; F.cool = g.rate; F.hand ^= 1;
    const move = (F.gnd ? Math.abs(F.vx) / 345 * .03 : .05), sp = (g.spread * (i.scope ? .08 : 1) + F.bloom * (i.scope ? .5 : 1) + move) * (g.id === 'sniper' && i.scope ? .25 : 1);
    const a = F.a + rnd(-1, 1) * sp; F.bloom = Math.min(.14, F.bloom + g.kick);
    const [sx, sy] = shoulder(F);
    // a shotgun fires a spray of pellets; only the first one makes the bang
    for (let k = 0; k < (g.pellets || 1); k++) { const ak = k ? a + rnd(-1, 1) * g.cone : a; F.sid++; F.shots.push([F.sid, Math.round(sx), Math.round(sy), +ak.toFixed(4), k ? 1 : 0]); shoot(F, sx, sy, ak, true, k > 0); }
    while (F.shots.length > 12) F.shots.shift();
    if (F === G.me) G.shake = Math.max(G.shake, g.shake);
  }
}
function stride(F, dt) {
  const sp = Math.abs(F.vx); F.run = lerp(F.run, clamp(sp / 230, 0, 1), Math.min(1, dt * 14));
  const old = F.ph; F.ph += dt * (5 + sp / 24) * (sp > 12 ? 1 : 0);
  if (F.gnd && sp > 30 && Math.floor(old / Math.PI) !== Math.floor(F.ph / Math.PI)) Snd.play('step', F === G.me ? (F.cr ? .4 : 1) : vol(F.x) * .8);
  F.recoil = Math.max(0, F.recoil - dt * 7); F.flash = Math.max(0, F.flash - dt * 14); F.hurt = Math.max(0, F.hurt - dt * 3.2);
}
const vol = x => clamp(1 - Math.abs(x - G.me.x) / 3000, .2, 1);

// ---------- bullets ----------
function shoot(F, x, y, a, real, extra) {
  const L = HOLD[F.gun.id].r + HOLD[F.gun.id].len, dx = Math.cos(a), dy = Math.sin(a);
  G.bullets.push({ x, y, px: x, py: y, vx: dx * F.gun.speed, vy: dy * F.gun.speed, own: F, real, extra, life: F.gun.range || 1.3, skip: L });
  if (extra) return;
  F.recoil = 1; F.flash = 1; F.lastShot = now();
  Snd.play(F.gun.id, F === G.me ? 1 : vol(F.x) * .85);
  G.parts.push({ t: 'shell', x: x + dx * 14, y: y - 4, vx: -dx * 90 + rnd(-30, 30), vy: rnd(-260, -170), g: 900, life: .7, max: .7, c: '#ffd24a', r: 3 });
}
function segBox(x0, y0, x1, y1, bx, by, bw, bh) {
  let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [p, d, lo, hi] of [[x0, dx, bx, bx + bw], [y0, dy, by, by + bh]]) {
    if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return -1; }
    else { let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1; }
  }
  return t0;
}
function wallHit(x0, y0, x1, y1) {
  let best = 2; for (const b of map.solids) { const t = segBox(x0, y0, x1, y1, b.x, b.y, b.w, b.h); if (t >= 0 && t < best) best = t; }
  for (const p of map.plats) { const t = segBox(x0, y0, x1, y1, p.x, p.y, p.w, p.h); if (t >= 0 && t < best) best = t; }
  if (y1 > map.GY && y1 !== y0) { const t = (map.GY - y0) / (y1 - y0); if (t >= 0 && t < best) best = t; }
  return best;
}
function moveBullets(dt) {
  for (const b of G.bullets) {
    const x1 = b.x + b.vx * dt, y1 = b.y + b.vy * dt;
    const w = wallHit(b.x, b.y, x1, y1); let h = -1, D = null;
    for (const T of G.all) if (!ally(T, b.own) && alive(T)) { const q = segBox(b.x, b.y, x1, y1, T.x - 17, T.y - tall(T), 34, tall(T)); if (q >= 0 && (h < 0 || q < h)) { h = q; D = T; } }
    b.px = b.x; b.py = b.y; b.life -= dt;
    if (h >= 0 && h <= w) {
      const hx = lerp(b.x, x1, h), hy = lerp(b.y, y1, h); b.life = 0;
      if (b.real && G.ph === 'play') {
        // take the height where the shot crosses the middle of the body
        const cx = Math.abs(b.vx) > 200 ? clamp(b.y + (D.x - b.x) * b.vy / b.vx, D.y - tall(D), D.y) : hy;
        const rel = (D.y - cx) / tall(D), zi = ZONES.findIndex(z => rel > z[1]), z = zi < 0 ? 4 : zi, dmg = Math.round(b.own.gun.dmg * ZONES[z][2]);
        b.own.dm[D.id] = (b.own.dm[D.id] || 0) + dmg; b.own.hid++; b.own.hits.push([b.own.hid, z, dmg, Math.round(hx), Math.round(cx), D.id]); if (b.own.hits.length > 10) b.own.hits.shift();
        onHit(b.own, D, z, dmg, hx, cx);
      }
    } else if (w <= 1) {
      const hx = lerp(b.x, x1, w), hy = lerp(b.y, y1, w); b.life = 0;
      for (let i = 0; i < 7; i++) G.parts.push({ x: hx, y: hy, vx: -b.vx * .05 + rnd(-130, 130), vy: rnd(-220, 60), g: 700, life: .4, max: .4, c: ['#ffd98a', '#f09a3e', '#fff'][i % 3], r: rnd(2, 4.5) });
      if (!b.extra) Snd.play('cover', vol(hx) * .5);
    } else { b.x = x1; b.y = y1; }
  }
  G.bullets = G.bullets.filter(b => b.life > 0 && b.x > -900 && b.x < map.W + 900 && b.y > -600);
}
function onHit(A, D, z, dmg, x, y) {
  const head = z === 0, mine = A === G.me, onMe = D === G.me; D.hurt = 1;
  if ((mine || G.mode === 'bot') && hp(D) > 0 && now() > (A.talkAt || 0)) { A.talkAt = now() + 3500; speak(A, pickLine(A, 1, 3)); }
  const dir = Math.sign(D.x - A.x) || 1;
  for (let i = 0; i < (head ? 22 : 12); i++) G.parts.push({ x, y, vx: dir * rnd(20, 330) + rnd(-90, 90), vy: rnd(-290, 70), g: 800, life: .6, max: .6, c: ['#ff4f5e', '#ff8a5c', '#ffd23f'][i % 3], r: rnd(2.5, 6) });
  G.parts.push({ t: 'ring', x, y, vx: 0, vy: 0, g: 0, life: .28, max: .28, c: '#fff', r: head ? 60 : 38 });
  // rapid hits on the same part add up in one label
  const same = G.floats.find(f => f.mine === mine && f.who === D && f.z === z && f.life > .7), n = dmg + (same ? same.n : 0), f = same || {};
  Object.assign(f, { x, y: y - 14, n, z, txt: (head ? 'HEADSHOT ' : ZONES[z][0] + ' ') + '-' + n, head, mine, who: D, life: 1.1 }); if (!same) G.floats.push(f);
  if (mine) { G.mark = 1; G.markHead = head; Snd.play('tick'); if (head) Snd.play('head'); Snd.play(D.ch.id, vol(D.x) * .7); }
  else if (!onMe) Snd.play(D.ch.id, vol(D.x) * .4);
  else { G.hurt = 1; G.hurtDir = A.x < D.x ? -1 : 1; G.shake = Math.max(G.shake, head ? 22 : 13); Snd.play('hurt'); Snd.play(D.ch.id, .8); try { navigator.vibrate && navigator.vibrate(head ? 120 : 60); } catch (e) {} }
}
function dust(x, y, n) { for (let i = 0; i < n; i++) G.parts.push({ x: x + rnd(-10, 10), y: y - 2, vx: rnd(-90, 90), vy: rnd(-70, -10), g: 60, life: .4, max: .4, c: '#fff3d0', r: rnd(3, 7) }); }

// ---------- input ----------
const KEY = { KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => {
  if (G.scr !== 'game' || e.target.tagName === 'INPUT') return;
  inpt.touch = false; if (KEY[e.code]) inpt.keys[KEY[e.code]] = 1;
  if (!e.repeat) {
    if (/^(KeyW|ArrowUp|Space)$/.test(e.code)) inpt.jump = true;
    if (/^(KeyS|ArrowDown|KeyC)$/.test(e.code)) squatBtn();
    if (e.code === 'KeyE') inpt.hide = true; if (e.code === 'KeyR') inpt.reload = true;
    if (e.code === 'KeyQ') scopeBtn(); if (e.code === 'KeyT' && G.me) taunt(G.me);
  }
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { if (KEY[e.code]) inpt.keys[KEY[e.code]] = 0; });
const clearInput = () => { inpt.keys = {}; inpt.down = inpt.right = inpt.scope = inpt.jump = inpt.hide = inpt.reload = false; inpt.joy = inpt.aim = inpt.look = null; inpt.low = false; inpt.btn = {}; };
addEventListener('blur', clearInput);
function squatBtn() { if (G.me) { G.me.cr = !G.me.cr; G.me.hideTo = null; Snd.play('click', .5); } }
function scopeBtn() { inpt.scope = !inpt.scope; Snd.play('scope'); }
const cv = $('bg'), g = cv.getContext('2d');
const toLogical = e => view.rot ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY];
function buttons() {
  const W = view.W, H = view.H, p = view.pad, u = clamp(H / 390, .82, 1.25);
  return { u, aim: [W - p - 88 * u, H - 92 * u, 58 * u], joy: [p + 88 * u, H - 92 * u, 58 * u], list: [
['fire', 'Fire', W - p - 208 * u, H - 206 * u, 44 * u], ['hide', 'Hide', W - p - 194 * u, H - 72 * u, 36 * u], ['reload', 'Reload', W - p - 88 * u, H - 194 * u, 29 * u], ['taunt', 'Taunt', p + 34 * u, H - 200 * u, 31 * u]] };
}
cv.addEventListener('pointerdown', e => {
  if (G.scr !== 'game') return; e.preventDefault();
  const [x, y] = toLogical(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  if (e.pointerType === 'mouse') { inpt.touch = false; inpt.mx = x; inpt.my = y; if (e.button === 2) { inpt.right = true; Snd.play('scope'); } else inpt.down = true; return; }
  inpt.touch = true; const B = buttons();
  for (const [id, , bx, by, r] of B.list) if (Math.hypot(x - bx, y - by) < r + 7) {
    inpt.btn[e.pointerId] = id;
    if (id === 'hide') inpt.hide = true; else if (id === 'taunt') taunt(G.me); else if (id === 'reload') inpt.reload = true;
    return;
  }
  if (x < view.W * .45) inpt.joy = inpt.joy || { id: e.pointerId, ox: x, oy: y, x, y };
  // the orange stick aims (it never fires); sliding anywhere else on the right side looks around
  else { const [ax, ay, r] = B.aim; if (!inpt.aim && Math.hypot(x - ax, y - ay) <= r + 4) inpt.aim = { id: e.pointerId, ox: ax, oy: ay, x, y, r, t: now() }; else if (!inpt.look) inpt.look = { id: e.pointerId, ox: x, oy: y, x, y, bx: view.lx || 0, by: view.ly || 0 }; }
});
cv.addEventListener('pointermove', e => {
  const [x, y] = toLogical(e); if (e.pointerType === 'mouse') { inpt.mx = x; inpt.my = y; return; }
  for (const s of [inpt.joy, inpt.aim, inpt.look]) if (s && s.id === e.pointerId) { s.x = x; s.y = y; }
});
const up = e => {
  if (e.pointerType === 'mouse') { if (e.button === 2) inpt.right = false; else inpt.down = false; if (!e.buttons) inpt.right = inpt.down = false; return; }
  if (inpt.joy && inpt.joy.id === e.pointerId) inpt.joy = null; if (inpt.aim && inpt.aim.id === e.pointerId) inpt.aim = null; if (inpt.look && inpt.look.id === e.pointerId) inpt.look = null; delete inpt.btn[e.pointerId];
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
const worldAt = (x, y) => [(x - view.W / 2) / view.s + view.x, (y - view.H / 2) / view.s + view.y];
function standUp(F) { if (inpt.low) { inpt.low = false; inpt.lowAt = now(); F.cr = false; } }
function readInput() {
  const F = G.me, i = { mx: 0, run: false, jump: inpt.jump, fire: false, scope: inpt.scope || inpt.right, reload: inpt.reload, a: F.a };
  inpt.jump = inpt.reload = false;
  if (inpt.touch) {
    const R = 58 * buttons().u;
    if (inpt.joy) {
      const j = inpt.joy, dx = (j.x - j.ox) / R, dy = (j.y - j.oy) / R; i.mx = Math.abs(dx) > .22 ? clamp(dx, -1, 1) : 0; i.run = Math.abs(dx) > .78;
      // up jumps, down squats for as long as the stick is held down; two quick pulls down drop through a plank
      if (dy < -.6 && !j.up) { i.jump = true; j.up = true; } if (dy > -.35) j.up = false;
      if (dy > .6) {
        i.run = false;
        if (!inpt.low) { inpt.low = true; if (now() - (inpt.lowAt || 0) < 420 && F.gnd && map.plats.some(p => Math.abs(p.y - F.y) < 2)) i.jump = true; F.cr = true; F.hideTo = null; }
      } else if (dy < .4) standUp(F);
    }
    else standUp(F);
    if (inpt.aim) {
      const j = inpt.aim, dx = j.x - j.ox, dy = j.y - j.oy, d = Math.hypot(dx, dy);
      // the sniper looks through its scope by itself while you hold the aim
      if (F.gun.id === 'sniper' && d > R * .2 && now() - j.t > 220) i.scope = true;
      if (d > R * .2) {
        let a = Math.atan2(dy, dx); const T = aimedAt(F, a);
        if (T && Math.abs(T[1]) < .1) a += T[1] * .55; // a light helping hand for thumbs
        const cur = Math.atan2(Math.sin(a - F.a), Math.cos(a - F.a)); i.a = F.a + cur * (i.scope ? .25 : .6);
      }
    }
    i.fire = Object.values(inpt.btn).includes('fire');
    if (!inpt.aim && i.mx) i.a = Math.abs(Math.cos(F.a)) > 0 && Math.sign(Math.cos(F.a)) !== Math.sign(i.mx) && now() - (F.lastShot || 0) > 700 && !i.scope && F.hideTo == null ? (i.mx > 0 ? 0 : Math.PI) : i.a;
  } else {
    i.mx = (inpt.keys.r ? 1 : 0) - (inpt.keys.l ? 1 : 0); i.run = !!inpt.keys.run; i.fire = inpt.down;
    const [wx, wy] = worldAt(inpt.mx, inpt.my), [sx, sy] = shoulder(F); if (Math.hypot(wx - sx, wy - sy) > 12) i.a = Math.atan2(wy - sy, wx - sx);
  }
  if (inpt.hide) {
    inpt.hide = false;
    if (F.hideTo != null) F.hideTo = null; else if (F.cr && nearCover(F)) F.cr = false;
    else { const E = nearest(F), x = findCover(F, E ? E.x : F.x + F.f * 500); if (x == null) say('No cover close by'); else F.hideTo = x; }
  }
  return i;
}
function say(m) { G.msg = m; G.msgT = 1.6; }

// ---------- practice bot ----------
function botInput(B, P, dt) {
  const b = B.ai || (B.ai = { mode: 'move', t: 0, x: B.x - 300, err: .2, see: 0, up: false });
  const i = { mx: 0, run: true, jump: false, fire: false, scope: false, reload: false, a: B.a }; b.t -= dt; if (!P) return i;
  const sy = B.y - 66, ty = P.y - tall(P) * .6, d = Math.abs(P.x - B.x), los = wallHit(B.x, sy, P.x, ty) > 1 && !P.dead;
  b.see = los ? b.see + dt : 0;
  if (b.mode === 'move') {
    const dx = b.x - B.x; i.mx = Math.abs(dx) > 10 ? Math.sign(dx) : 0;
    if (B.block || Math.random() < dt * .25) i.jump = true;
    if (!i.mx || b.t < -5) { b.mode = 'hold'; b.t = rnd(4, 8); b.sw = rnd(.6, 1.3); B.cr = true; }
  } else {
    b.sw -= dt; if (b.sw < 0) { b.up = !b.up; b.sw = b.up ? rnd(1, 2) : rnd(.7, 1.8); B.cr = !b.up; }
    if (b.t < 0) { const c = map.solids.filter(s => s.cover && s.y + s.h === map.GY && Math.abs(s.x - B.x) > 60 && Math.abs(s.x - P.x) > 230 && Math.abs(s.x - P.x) < 1000); const s = c[Math.floor(Math.random() * c.length)]; if (s) { b.x = P.x > s.x ? s.x - 18 : s.x + s.w + 18; b.mode = 'move'; b.t = 0; B.cr = false; } else b.t = 2; }
  }
  b.err = lerp(b.err, (los ? .075 : .22) * (G.all.length > 2 ? 2 : 1), dt * .8); if (Math.random() < dt * 3) b.w = rnd(-1, 1);
  if (Math.random() < dt / 11) taunt(B);
  const ta = Math.atan2(ty - sy, P.x - B.x) + (b.w || 0) * b.err, df = Math.atan2(Math.sin(ta - B.a), Math.cos(ta - B.a)); i.a = B.a + clamp(df, -5 * dt, 5 * dt);
  i.fire = b.see > .75 && d < 1200 && Math.abs(df) < .08 && (b.mode === 'move' ? Math.random() < .3 : b.up) && B.k < .3;
  if (B.gun.id === 'sniper') i.scope = b.mode === 'hold' && b.up;
  return i;
}

// ---------- live rooms: everything travels as presence, so anyone invited can play ----------
const Net = { room: null, tried: false, list: [], peers: [], last: 0 };
const num = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
async function connect() {
  let r = null; try { r = window.FaceoffRoom || null; } catch (e) {}
  Net.room = r; Net.tried = true;
  if (r) { r.onPeers(c => { Net.peers = c.peers; readPeers(); }, () => { Net.room = null; Net.list = []; status(); }); publish(); }
  else if (G.scr === 'home') note('Online rooms could not load. Check your connection and reload. Practice still works.');
  status();
}
function publish(full) {
  if (!Net.room || G.mode !== 'net') return;
  const p = { v: 1, rm: G.code, role: G.role, g: G.role === 'h' ? Net.list.map(o => o.peer) : null, np: G.np, tg: G.tm, tc: G.myT, ro: G.ph === 'play' ? G.ro : null, nm: G.name, ch: G.ch, gun: G.gun, rd: G.rd, m: G.m, ph: G.ph, t: +((G.end - now()) / 1000).toFixed(2), res: G.res ? G.res.net : null };
  if (full && G.me) { const F = G.me; p.s = [+F.x.toFixed(1), +F.y.toFixed(1), Math.round(F.vx), Math.round(F.vy), +F.a.toFixed(3), +F.k.toFixed(2), F.gnd ? 1 : 0, F.scope ? 1 : 0, F.rel > 0 ? 1 : 0]; p.dm = F.dm; p.sh = F.shots; p.ht = F.hits; p.vo = F.vo || null; }
  else { p.s = null; p.vo = null; p.sh = null; p.ht = null; p.dm = G.me ? G.me.dm : null; }
  Net.room.presence(p).catch(() => {});
}
// If the room maker's tab was lost and both players arrived by link, one of them takes over as host.
function sortRoles() {
  if (G.scr !== 'prep' || G.ph !== 'lobby') { Net.same = 0; return; }
  const me = Net.peers.find(p => p.sameTab), ps = Net.peers.filter(p => !p.sameTab && p.presence && p.presence.v === 1 && p.presence.rm === G.code), hosts = ps.filter(p => p.presence.role === 'h');
  // no host and several guests: the first one takes over. Two hosts: the first one stays.
  const clash = G.role === 'h' ? hosts.length : ps.length && !hosts.length; if (!me || !clash) { Net.same = 0; return; }
  if (!Net.same) { Net.same = now(); return; } if (now() - Net.same < 2500) return;
  const r = (G.role === 'h' ? hosts : ps).every(p => me.peer < p.peer) ? 'h' : 'g'; Net.same = 0; if (r === G.role) return;
  G.role = r; G.rd = 0; Net.list = []; try { r === 'h' ? sessionStorage.setItem('bs-host', G.code) : sessionStorage.removeItem('bs-host'); } catch (e) {} publish();
}
function readPeers() {
  if (G.mode !== 'net' || !G.code) return;
  sortRoles(); const me = Net.peers.find(p => p.sameTab); if (!me) return; Net.id = me.peer;
  const here = Net.peers.filter(p => !p.sameTab && p.presence && p.presence.v === 1 && p.presence.rm === G.code), old = Net.list.map(p => p.peer); let list; Net.full = false;
  if (G.ph === 'play') list = here.filter(p => G.ro.some(r => r[0] === p.peer));
  else if (G.role === 'h') { const gs = here.filter(p => p.presence.role === 'g'); list = [...old.map(id => gs.find(p => p.peer === id)).filter(Boolean), ...gs.filter(p => !old.includes(p.peer))].slice(0, G.np - 1); }
  else {
    const h = here.filter(p => p.presence.role === 'h').sort((a, b) => a.peer < b.peer ? -1 : 1)[0]; list = [];
    if (h) { const q = Array.isArray(h.presence.g) ? h.presence.g : []; if ([2, 3, 4, 5, 6].includes(h.presence.np)) G.np = h.presence.np; if (typeof h.presence.tg === 'boolean') G.tm = h.presence.tg; Net.full = !q.includes(me.peer) && q.length >= G.np - 1; if (!Net.full) list = [h, ...here.filter(p => p !== h && q.includes(p.peer))]; }
  }
  Net.list = list; const ids = list.map(p => p.peer);
  if (ids.join() !== old.join()) { if (ids.some(i => !old.includes(i)) && G.scr === 'prep') Snd.play('beep', .6); publish(); }
  for (const o of list) hear(o);
  if (G.role === 'h') tryStart();
  status();
}
// who decides the clock and the result: the first player on the list who is still here
const judge = () => (G.ro.find(r => { const F = G.all.find(f => f.id === r[0]); return F && !F.out; }) || [])[0];
function hear(o) {
  const p = o.presence, m = num(p.m, 0, 0, 1e6), t = num(p.t, 0, -5, MATCH + COUNT);
  if (G.role === 'g' && p.role === 'h') {
    if (p.ph === 'play' && m > G.m && G.rd === m && Array.isArray(p.ro) && p.ro.length > 1 && p.ro.length < 7 && p.ro.every(r => Array.isArray(r) && typeof r[0] === 'string') && p.ro.some(r => r[0] === Net.id)) startMatch(m, t, p.ro);
    else if (p.ph === 'lobby' && m > G.m) { G.m = m; G.rd = 0; }
  }
  if (p.m !== G.m || G.ph === 'lobby') return; const O = G.all.find(f => f.id === o.peer); if (!O) return; O.goneAt = 0;
  if (p.dm && typeof p.dm === 'object') for (const f of G.all) if (f !== O) O.dm[f.id] = Math.max(O.dm[f.id] || 0, num(p.dm[f.id], 0, 0, 9999));
  if (G.ph === 'play' && judge() === o.peer) {
    if (p.ph === 'play') { const e = now() + t * 1000; if (Math.abs(e - G.end) > 600) G.end = e; }
    else if (p.ph === 'over' && Array.isArray(p.res)) { const h = p.res[2] && typeof p.res[2] === 'object' ? p.res[2] : {}, left = {}; for (const f of G.all) left[f.id] = num(h[f.id], 0, 0, 100); finish(typeof p.res[0] === 'string' && /^T[0-2]$/.test(p.res[0]) ? { team: +p.res[0][1] } : G.all.find(f => f.id === p.res[0]) || null, ['ko', 'time', 'left'].includes(p.res[1]) ? p.res[1] : 'time', left); }
  }
  if (Array.isArray(p.s)) { const s = p.s; O.net = { x: num(s[0], O.x, 0, map.W), y: num(s[1], O.y, -500, map.GY), vx: num(s[2], 0, -600, 600), vy: num(s[3], 0, -1400, 1400), a: num(s[4], 0, -9999, 9999), k: num(s[5], 0, 0, 1), gnd: !!s[6], rel: !!s[8], at: now() }; }
  if (Array.isArray(p.vo) && num(p.vo[0], 0, 0, 1e9) > (O.seenV || 0)) { O.seenV = p.vo[0]; speak(O, Math.floor(num(p.vo[1], -1, -1, 10))); }
  if (Array.isArray(p.sh)) for (const s of p.sh.slice(-12)) if (Array.isArray(s) && num(s[0], 0, 0, 1e9) > O.seenS) { O.seenS = s[0]; if (!s[4]) O.hand ^= 1; shoot(O, num(s[1], O.x, 0, map.W), num(s[2], O.y, -500, 1100), num(s[3], 0, -9999, 9999), false, !!s[4]); }
  if (Array.isArray(p.ht)) for (const h of p.ht.slice(-10)) if (Array.isArray(h) && num(h[0], 0, 0, 1e9) > O.seenH) { O.seenH = h[0]; const D = G.all.find(f => f.id === h[5]), z = Math.floor(num(h[1], 1, 0, 4)); if (D && D !== O) onHit(O, D, z, Math.round(num(h[2], 0, 0, 200)), D.x, D.y - tall(D) * [.85, .6, .4, .2, .05][z]); }
}
function remote(O, dt) {
  const n = O.net; if (n) {
    const age = Math.min(.12, (now() - n.at) / 1000), tx = n.x + n.vx * age, ty = n.gnd ? n.y : Math.min(map.GY, n.y + n.vy * age), q = Math.min(1, dt * 16);
    if (Math.hypot(tx - O.x, ty - O.y) > 220) { O.x = tx; O.y = ty; } else { O.x = lerp(O.x, tx, q); O.y = lerp(O.y, ty, Math.min(1, dt * 22)); }
    O.a += Math.atan2(Math.sin(n.a - O.a), Math.cos(n.a - O.a)) * Math.min(1, dt * 20); O.k = lerp(O.k, n.k, q); O.vx = n.vx; O.gnd = n.gnd; O.f = Math.cos(O.a) >= 0 ? 1 : -1;
    if (n.rel) { if (!O.relS) { O.relS = 1; Snd.play('reload', vol(O.x) * .55, O.gun.id); } O.rel = O.rel > 0 ? O.rel - dt : O.gun.rel; } else { O.rel = 0; O.relS = 0; }
  }
  stride(O, dt);
}

// ---------- match flow ----------
function tryStart() {
  const n = G.m + 1; if (G.role !== 'h' || G.ph !== 'lobby' || G.rd !== n || Net.list.length !== G.np - 1 || Net.list.some(o => o.presence.rd !== n)) return;
  const tm = teamsOn() ? assignTeams([G.myT, ...Net.list.map(o => o.presence.tc)]) : null, at = tm ? teamSpots(tm) : pickSpots(G.np);
  startMatch(n, MATCH + COUNT, [[Net.id, G.ch, G.gun, G.name, at[0], tm && tm[0]], ...Net.list.map((o, i) => [o.peer, o.presence.ch, o.presence.gun, cleanName(o.presence.nm), at[i + 1], tm && tm[i + 1]])]);
}
// players-so-far board: each browser is counted once, the first time it starts a match (free Abacus counter; nothing else is sent)
// EARLIER: players from before the counter existed (Version 27), as estimated by the game's creator
const EARLIER = 10, COUNTER = 'https://abacus.jasoncameron.dev/%s/ohiosinper.github.io/faceoff-players', live = location.hostname !== 'localhost';
function players(hit) {
  if (!live) return;
  const show = d => { const v = d && d.value; if (Number.isInteger(v) && v >= 0) { $('pc').textContent = (v + EARLIER).toLocaleString('en'); $('board').hidden = false; } };
  // the service's own way for web pages: it answers by calling a function of ours (no cross-site rules in the way)
  const cb = 'foCount' + Math.random().toString(36).slice(2), s = document.createElement('script');
  window[cb] = d => { show(d); delete window[cb]; s.remove(); };
  s.src = COUNTER.replace('%s', hit ? 'hit' : 'get') + '?callback=' + cb + '&t=' + Date.now(); s.onerror = () => { delete window[cb]; s.remove(); };
  document.head.append(s);
}
function countMe() { let done = false; try { done = localStorage.getItem('bs-counted') === '1'; if (!done) localStorage.setItem('bs-counted', '1'); } catch (e) { done = true; } if (!done) players(true); }
function startMatch(m, t, ro) {
  countMe();
  if (G.mode === 'bot') { const cs = CHARS.filter(c => c.id !== G.ch).sort(() => Math.random() - .5); ro = [['me', G.ch, G.gun, G.name]]; for (let i = 1; i < G.np; i++) ro.push(['bot' + i, cs[(i - 1) % cs.length].id, GUNS[Math.floor(Math.random() * GUNS.length)].id, '']); }
  if (G.mode === 'bot') { const tm = teamsOn() ? assignTeams([G.myT, ...Array(G.np - 1).fill(null)]) : null, at = tm ? teamSpots(tm) : pickSpots(G.np); ro.forEach((r, i) => { r[4] = at[i]; r[5] = tm && tm[i]; }); }
  const spot = (r, i) => Number.isInteger(r[4]) && SPOTS[r[4]] ? r[4] : i, all = ro.map((r, i) => fighter(r[0], r[1], r[2], cleanName(r[3]), spot(r, i))), me = all.find(f => f.id === (G.mode === 'bot' ? 'me' : Net.id));
  for (const [i, f] of all.entries()) f.tm = Number.isInteger(ro[i][5]) && ro[i][5] >= 0 && ro[i][5] < 3 ? ro[i][5] : null;
  G.teams = all.every(f => f.tm != null);
  for (const f of all) { const n = all.filter(o => !(o === f || G.teams && o.tm === f.tm)).sort((a, b) => Math.abs(a.x - f.x) - Math.abs(b.x - f.x))[0]; f.f = n.x < f.x ? -1 : 1; f.a = f.f > 0 ? 0 : Math.PI; }
  all.filter(f => f !== me).forEach((f, i) => { f.tint = TINT[i]; }); if (G.teams) for (const f of all) f.tint = TEAMS[f.tm][1];
  Object.assign(G, { m, ph: 'play', ro, all, me, watch: null, end: now() + t * 1000, res: null, bullets: [], parts: [], floats: [], shake: 0, hurt: 0, koAt: 0, lastBeep: 99 });
  clearInput(); view.x = me.x; view.y = me.y - 100; show('game'); publish(true);
}
function finish(win, why, left) {
  if (G.ph !== 'play') return; G.ph = 'over'; G.rd = 0;
  if (!left) { left = {}; for (const f of G.all) left[f.id] = f.out ? 0 : hp(f); }
  const won = f => win && (win.team != null ? f.tm === win.team : f === win);
  G.res = { win, why, hp: left, won, net: [win ? (win.team != null ? 'T' + win.team : win.id) : null, why, left] }; G.koAt = now();
  if (why === 'ko') { G.shake = 16; for (const f of G.all) if (!won(f) && !f.dead) f.dead = .01; }
  publish(true); setTimeout(() => { if (G.ph === 'over' && G.scr === 'game') showEnd(); }, why === 'ko' ? 2100 : 900);
}
function showEnd() {
  const r = G.res, W = r.win, team = W && W.team != null, win = r.mine = !!W && r.won(G.me), two = G.all.length === 2; show('end'); G.conf = []; G.endAt = now();
  $('endTitle').textContent = !W ? 'It’s a draw' : team ? TEAMS[W.team][0] + ' team wins!' : nameOf(W) + ' wins!';
  $('endWhy').textContent = r.why === 'left' ? (two ? 'Your friend left the match.' : 'Everyone else left the match.') : r.why === 'ko' ? (win ? (team ? 'Your team is the last one standing.' : two ? 'Knockout. You took them down.' : 'Last one standing.') : W ? (team ? 'Your team was knocked out.' : 'You were knocked out.') : 'You knocked each other out.') : !W ? 'Time up with equal HP.' : win ? (team ? 'Time up. Your team had the most HP left.' : 'Time up. You had the most HP left.') : (team ? 'Time up. Your team had less HP left.' : 'Time up. You had less HP left.');
  const who = f => (f === G.me ? f.nm || 'You' : nameOf(f)) + ' ' + r.hp[f.id];
  $('endHp').textContent = G.teams ? TEAMS.slice(0, G.all.length / 2).map((t, i) => [t[0], G.all.filter(f => f.tm === i)]).sort((a, b) => b[1].reduce((s, f) => s + r.hp[f.id], 0) - a[1].reduce((s, f) => s + r.hp[f.id], 0)).map(([n, fs]) => n + ': ' + fs.map(who).join(', ')).join('  ·  ') + ' HP'
    : G.all.slice().sort((a, b) => r.hp[b.id] - r.hp[a.id]).map(f => who(f) + ' HP').join(', ');
  // winners hear the win recording (drums and crowd), losers hear "dheeetteri"; the plain tunes are for draws, or if a recording could not load
  if (!W || !Snd.voice(win ? 'win' : 'lose', 'party', 1, .15)) Snd.play(W && !win ? 'lose' : 'win');
}
function tick(dt) {
  if (G.scr !== 'game' || !G.me) return;
  const left = (G.end - now()) / 1000, live = G.ph === 'play' && left <= MATCH, bots = G.mode === 'bot', M = G.me;
  if (G.ph === 'over' && G.res.why === 'ko') dt *= .35;
  if (G.ph === 'play') { const c = Math.ceil(left - MATCH); if (c !== G.lastBeep && c <= 3 && c >= 0) { Snd.play(c ? 'beep' : 'go'); G.lastBeep = c; } const s = Math.ceil(left); if (live && s <= 10 && s > 0 && s !== G.lastSec) { G.lastSec = s; Snd.play('beep', .6); } }
  const i = readInput(); if (!live) { i.mx = 0; i.jump = i.fire = i.reload = false; M.hideTo = null; }
  for (const P of G.all) {
    if (P.dead) { P.vx = 0; fall(P, dt); } else if (P === M) step(M, i, dt, nearest(M));
    else if (bots) { const E = nearest(P); step(P, live ? botInput(P, E, dt) : { mx: 0, a: P.a }, dt, E); } else if (!P.out) remote(P, dt);
  }
  const n = Math.ceil(dt / .009); for (let k = 0; k < n; k++) moveBullets(dt / n);
  if (G.ph === 'play') {
    for (const P of G.all) {
      if (P !== M && !bots && !P.out && !Net.list.some(o => o.peer === P.id)) { if (!P.goneAt) P.goneAt = now(); if (now() - P.goneAt > 3000) { P.out = true; P.dead = P.dead || .01; } }
      if (hp(P) <= 0 && !P.dead) { P.dead = .01; if (P === M) clearInput(); }
    }
    const a = hp(M); if (a > 0 && a <= 25 && now() - (G.heart || 0) > 900) { G.heart = now(); Snd.play('heart', .8); }
    if (bots || judge() === M.id) {
      const up = G.all.filter(alive), ts = [...new Set(up.map(f => f.tm))], sum = t => G.all.filter(f => f.tm === t).reduce((s, f) => s + (f.out ? 0 : hp(f)), 0);
      if (G.teams) { if (ts.length < 2) finish(ts.length ? { team: ts[0] } : null, G.all.some(f => hp(f) <= 0) ? 'ko' : 'left'); else if (left <= 0) { const sc = ts.map(sum), top = Math.max(...sc); finish(sc.filter(x => x === top).length === 1 ? { team: ts[sc.indexOf(top)] } : null, 'time'); } }
      else if (up.length < 2) finish(up[0] || null, G.all.some(f => f !== up[0] && hp(f) <= 0) ? 'ko' : 'left');
      else if (left <= 0) { const top = Math.max(...up.map(hp)), best = up.filter(f => hp(f) === top); finish(best.length === 1 ? best[0] : null, 'time'); }
    }
    if (!bots && now() - Net.last > 45) { Net.last = now(); publish(true); }
  }
  for (const p of G.parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.t === 'shell' && p.y > map.GY) { p.y = map.GY; p.vy *= -.4; } }
  G.parts = G.parts.filter(p => p.life > 0); for (const f of G.floats) { f.life -= dt; f.y -= 55 * dt; } G.floats = G.floats.filter(f => f.life > 0);
  G.shake = Math.max(0, G.shake - dt * 45); G.hurt = Math.max(0, G.hurt - dt * 1.7); G.mark = Math.max(0, G.mark - dt * 4); G.msgT -= dt;
  // camera
  // once you are out, the camera follows someone who is still fighting
  if (M.dead && G.ph === 'play' && !(G.watch && alive(G.watch))) G.watch = G.all.find(f => f !== M && alive(f)) || null;
  const V = M.dead && G.watch || M, gun = V.gun, sc = V === M && M.scope && live, base = Math.max(view.H / 720, Math.min(view.W / 1180, view.H / 560)) * (view.W < view.H ? .8 : 1);  // zoomed out so you see more of the arena
  view.z = lerp(view.z || 1, sc ? gun.zoom : 1, Math.min(1, dt * 8)); view.s = base * view.z;
  // the lens reaches far, but settles on an enemy who is closer along the same line
  const T = sc ? aimedAt(M, M.a) : null, onLine = T && Math.abs(T[1]) < .2;
  // sliding on the screen moves the view; it drifts back to you after you let go
  if (inpt.look) { const k = 1.6 / view.s; view.lx = clamp(inpt.look.bx - (inpt.look.x - inpt.look.ox) * k, -800, 800); view.ly = clamp(inpt.look.by - (inpt.look.y - inpt.look.oy) * k, -380, 380); }
  else { const f = Math.exp(-dt * 1.4); view.lx = (view.lx || 0) * f; view.ly = (view.ly || 0) * f; }
  const ld = sc ? (onLine ? Math.min(gun.lead, T[2]) : gun.lead) : 110, tx = (view.ld = ld, V.x) + Math.cos(V.a) * ld + (view.lx || 0), ty = V.y - 75 + Math.sin(V.a) * ld * (sc ? 1 : .6) + (view.ly || 0), hw = view.W / 2 / view.s, hh = view.H / 2 / view.s, q = Math.min(1, dt * 7);
  view.x = lerp(view.x, clamp(tx, Math.min(map.W / 2, hw - 80), Math.max(map.W / 2, map.W + 80 - hw)), q); view.y = lerp(view.y, Math.min(ty, map.GY + 125 - hh), q);
}
function fall(F, dt) { F.dead = Math.min(1, F.dead + dt * 3.2); F.vy += 2050 * dt; F.y += F.vy * dt; F.k = 0; F.hurt = 0; let y = map.GY; for (const b of [...map.solids, ...map.plats]) if (F.x + 10 > b.x && F.x - 10 < b.x + b.w && F.y - F.vy * dt <= b.y + 6) y = Math.min(y, b.y); if (F.y >= y) { F.y = y; F.vy = 0; } }

// ---------- drawing ----------
function resize() {
  view.dpr = Math.min(2, devicePixelRatio || 1); const w = innerWidth, h = innerHeight;
  view.rot = G.scr === 'game' && h > w && matchMedia('(pointer:coarse)').matches; view.W = view.rot ? h : w; view.H = view.rot ? w : h;
  view.pad = inpt.touch ? (view.rot ? 34 : 24) : 16;
  const cw = Math.round(w * view.dpr), chh = Math.round(h * view.dpr); if (cv.width !== cw || cv.height !== chh) { cv.width = cw; cv.height = chh; }
}
const F = (px, b) => (b ? '"Baloo 2",sans-serif' : '"Lilita One","Baloo 2",Impact,sans-serif').replace(/^/, (b ? '700 ' : '') + px + 'px ');
function text(s, x, y, px, col = '#fff', al = 'center', o = px * .22, body) { g.font = F(px, body); g.textAlign = al; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (o) { g.strokeStyle = INK; g.lineWidth = o; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); }
const pose = (P, t) => ({ x: P.x, y: P.y, f: P.f, a: P.a, k: P.k, run: P.run, dir: Math.sign(P.vx) * P.f || 1, ph: P.ph, air: !P.gnd && !P.dead, gun: P.gun.id, recoil: P.recoil, flash: P.flash, hand: P.hand, hurt: P.hurt, dead: P.dead, rel: P.rel > 0 ? clamp(1 - P.rel / P.gun.rel, 0, 1) : 0, t });
function drawGame(t) {
  const { W, H } = view; drawSky(g, W, H, view.x * view.s, t);
  g.save(); const sh = calm ? 0 : G.shake; g.translate(W / 2 + rnd(-sh, sh) * .6, H / 2 + rnd(-sh, sh) * .6); g.scale(view.s, view.s); g.translate(-view.x, -view.y);
  drawWorld(g, map);
  // aim line
  if (!G.me.dead && G.ph === 'play' && (G.me.scope || inpt.touch && inpt.aim)) {
    const [sx, sy] = shoulder(G.me), dx = Math.cos(G.me.a), dy = Math.sin(G.me.a), L = G.me.scope ? 1700 : 620, w = Math.min(1, wallHit(sx, sy, sx + dx * L, sy + dy * L));
    g.setLineDash([3, 13]); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4; g.beginPath(); g.moveTo(sx + dx * 75, sy + dy * 75); g.lineTo(sx + dx * L * w, sy + dy * L * w); g.stroke(); g.setLineDash([]);
  }
  const draw = [...G.all.filter(f => f !== G.me), G.me];
  for (const P of draw) {
    if (P.out) continue;
    g.fillStyle = 'rgba(29,20,51,.22)'; if (P.gnd) { g.beginPath(); g.ellipse(P.x, P.y + 2, 24, 5, 0, 0, 7); g.fill(); }
    drawSoldier(g, pose(P, t), P.ch);
    if (P.hurt > .55) { g.globalAlpha = (P.hurt - .55) * 1.6; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(P.x, P.y - tall(P) / 2, 30, tall(P) / 2 + 8, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    // small name tags: you in white, teammates blue, opponents red
    if (!P.dead) text(P === G.me ? P.nm || 'You' : nameOf(P), P.x, P.y - tall(P) - 22, 11, P === G.me ? '#ffffff' : ally(P, G.me) ? '#6cb6ff' : '#ff6b78', 'center', 2.6);
  }
  for (const P of draw) if (P.say && P.sayT > now() && !P.dead) {
    g.font = F(19); const w = g.measureText(P.say).width + 24, y = P.y - tall(P) - 82;
    shape(g, '#fff', g => { g.moveTo(P.x - 7, y + 30); g.lineTo(P.x, y + 43); g.lineTo(P.x + 9, y + 30); g.closePath(); }, 3); shape(g, '#fff', g => rr(g, P.x - w / 2, y, w, 33, 12), 3); g.fillStyle = '#fff'; g.fillRect(P.x - 6, y + 27, 14, 5); text(P.say, P.x, y + 17, 19, INK, 'center', 0);
  }
  for (const b of G.bullets) { const v = Math.hypot(b.vx, b.vy), dx = b.vx / v, dy = b.vy / v, far = Math.hypot(b.x - b.own.x, b.y - b.own.y); if (far < b.skip) continue; const L = Math.min(58, far - b.skip + 6); line(g, '#ff9a1f', 6, [[b.x - dx * L, b.y - dy * L], [b.x, b.y]]); line(g, '#fff8c9', 3, [[b.x - dx * L * .6, b.y - dy * L * .6], [b.x, b.y]]); }
  for (const p of G.parts) { const q = p.life / p.max; g.globalAlpha = Math.min(1, q * 1.6); if (p.t === 'ring') { g.strokeStyle = p.c; g.lineWidth = 6 * q; g.beginPath(); g.arc(p.x, p.y, p.r * (1 - q) + 6, 0, 7); g.stroke(); } else { g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (p.t ? 1 : q), 0, 7); g.fill(); } } g.globalAlpha = 1;
  for (const f of G.floats) { g.globalAlpha = Math.min(1, f.life * 2); text(f.txt, f.x, f.y, f.head ? 30 : 21, f.head ? '#ffd23f' : f.mine ? '#fff' : '#ff6a76'); } g.globalAlpha = 1;
  g.restore(); hud(t);
}
function hud(t) {
  const { W, H } = view, p = view.pad, M = G.me, left = (G.end - now()) / 1000, u = clamp(Math.min(W / 800, H / 390), .62, 1.3);
  // scope
  if (M.scope && G.ph === 'play' && !M.dead) {
    const sn = M.gun.id === 'sniper', R = H * (sn ? .44 : .62);
    g.fillStyle = sn ? 'rgba(18,10,36,.86)' : 'rgba(18,10,36,.38)'; g.beginPath(); g.rect(0, 0, W, H); g.moveTo(W / 2 + R, H / 2); g.arc(W / 2, H / 2, R, 0, Math.PI * 2, true); g.closePath(); g.fill();
    if (sn) { g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, H / 2, R, 0, 7); g.stroke(); }
  }
  // getting hit
  if (G.hurt > 0) { const q = G.hurt, r = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, W * .62); r.addColorStop(0, 'rgba(255,40,60,0)'); r.addColorStop(1, `rgba(255,30,55,${.85 * q})`); g.fillStyle = r; g.fillRect(0, 0, W, H); const x = G.hurtDir < 0 ? p + 10 : W - p - 10; g.globalAlpha = q; shape(g, '#fff', g => { g.moveTo(x, H / 2); g.lineTo(x - G.hurtDir * 30, H / 2 - 26); g.lineTo(x - G.hurtDir * 30, H / 2 + 26); g.closePath(); }, 4); g.globalAlpha = 1; }
  else if (hp(M) <= 25 && hp(M) > 0) { const r = g.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .62); r.addColorStop(0, 'rgba(255,40,60,0)'); r.addColorStop(1, `rgba(255,30,55,${.25 + .12 * Math.sin(t * 7)})`); g.fillStyle = r; g.fillRect(0, 0, W, H); }
  // health bars and clock
  const bw = Math.min(250 * u, W / 2 - 62 * u - p), y = 14 * u;
  const others = G.all.filter(f => f !== M), many = others.length > 1;
  const bar = (P, x, y, h, flip, small) => {
    const v = P.out ? 0 : hp(P); P.show = lerp(P.show == null ? 100 : P.show, v, .06); shape(g, '#fff', g => rr(g, x, y, bw, h, 8 * u), small ? 3 : 4); g.save(); g.beginPath(); rr(g, x + 2, y + 2, bw - 4, h - 4, 6 * u); g.clip(); g.fillStyle = '#e9dfe8'; g.fillRect(x, y, bw, 40);
    const f = (n, c) => { g.fillStyle = c; const w = bw * n / 100; g.fillRect(flip ? x + bw - w : x, y, w, 40); }; f(P.show, '#ffb0b6'); f(v, v > 50 ? '#57c437' : v > 25 ? '#ffb41f' : '#ff3f52'); g.restore();
    text(P.out ? 'Left' : v ? v + ' HP' : 'Out', flip ? x + 10 * u : x + bw - 10 * u, y + h * .53, (small ? 13 : 15) * u, '#fff', flip ? 'left' : 'right');
    small ? text(nameOf(P), x + bw - 9 * u, y + h * .53, 13 * u, P.tint, 'right') : text(nameOf(P), flip ? x + bw : x, y + 38 * u, 16 * u, '#fff', flip ? 'right' : 'left');
  };
  bar(M, p, y, 24 * u, 0); others.forEach((P, i) => many ? bar(P, W - p - bw, y - 4 * u + i * 24 * u, 20 * u, 1, 1) : bar(P, W - p - bw, y, 24 * u, 1));
  const s = Math.ceil(clamp(left, 0, MATCH)), hot = s <= 10; text(Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'), W / 2, y + 16 * u, (hot ? 38 + 4 * Math.sin(t * 12) : 34) * u, hot ? '#ff6a76' : '#ffd23f');
  // arrow to an enemy who has just fired off screen
  others.forEach((O, i) => { const ox = (O.x - view.x) * view.s + W / 2; if (alive(O) && (ox < 0 || ox > W) && now() - (O.lastShot || -1e9) < 2200) { const x = ox < 0 ? p + 16 : W - p - 16, d = ox < 0 ? -1 : 1, yy = H * .42 + i * 38; shape(g, O.tint, g => { g.moveTo(x + d * 14, yy); g.lineTo(x - d * 10, yy - 15); g.lineTo(x - d * 10, yy + 15); g.closePath(); }, 4); } });
  // ammo
  const ax = W / 2, ay = H - 24 * u; text(M.rel > 0 ? 'Reloading' : M.ammo + ' / ' + M.gun.mag, ax, ay, 24 * u, M.ammo <= 2 || M.rel > 0 ? '#ffd23f' : '#fff');
  if (M.rel > 0) { shape(g, '#fff', g => rr(g, ax - 50, ay - 26 * u, 100, 8, 4), 3); g.fillStyle = '#ff4f5e'; g.fillRect(ax - 48, ay - 26 * u + 2, 96 * clamp(1 - M.rel / M.gun.rel, 0, 1), 4); } else text(M.gun.name, ax, ay - 22 * u, 14 * u);
  // crosshair / hit marker
  let cx, cy; if (inpt.touch) { const [sx, sy] = shoulder(M); cx = (sx + Math.cos(M.a) * (M.scope ? (view.ld || M.gun.lead) : 290) - view.x) * view.s + W / 2; cy = (sy + Math.sin(M.a) * (M.scope ? (view.ld || M.gun.lead) : 290) - view.y) * view.s + H / 2; } else { cx = inpt.mx; cy = inpt.my; }
  if (!M.dead) { const r = 11 + M.bloom * 130; g.lineCap = 'round'; for (const [c, w] of [[INK, 6], ['#fff', 2.6]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + a * r, cy + b * r); g.lineTo(cx + a * (r + 9), cy + b * (r + 9)); } g.moveTo(cx, cy); g.lineTo(cx + .1, cy); g.stroke(); } }
  if (G.mark > 0) { const r = 8 + 10 * G.mark; for (const [c, w] of [[INK, 8], [G.markHead ? '#ffd23f' : '#ff4f5e', 4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.moveTo(cx + a * 6, cy + b * 6); g.lineTo(cx + a * r * 1.4, cy + b * r * 1.4); } g.stroke(); } }
  if (inpt.touch && G.ph === 'play' && !M.dead) pads();
  const c = left - MATCH; if (G.ph === 'play' && c > 0) { const n = Math.ceil(c), q = c % 1; text(n > 3 ? 'Ready' : n, W / 2, H * .42, (n > 3 ? 60 : 90 + q * 60) * u, '#ffd23f'); text([M, ...others].map(nameOf).join('  vs  '), W / 2, H * .7, (many ? 20 : 26) * u); }
  else if (G.ph === 'play' && c > -.8) text('Fight!', W / 2, H * .42, 100 * u, '#ff5b6a');
  else if (G.ph === 'over') text(G.res.why === 'ko' ? 'K.O.!' : G.res.why === 'time' ? 'Time up!' : 'They left', W / 2, H * .42, 100 * u, '#ffd23f');
  else if (G.msgT > 0) text(G.msg, W / 2, H * .3, 22 * u);
  const lost = others.find(O => O.goneAt && !O.out && now() - O.goneAt > 900); if (lost && G.ph === 'play') text(nameOf(lost) + ' lost connection…', W / 2, H * .3, 22 * u);
  if (M.dead && G.ph === 'play') { text('You’re out', W / 2, H * .24, 40 * u, '#ff6a76'); if (G.watch) text('Watching ' + nameOf(G.watch), W / 2, H * .24 + 34 * u, 18 * u); }
}
function pads() {
  const B = buttons(), M = G.me, held = Object.values(inpt.btn);
  const stick = ([x, y, r], s, col) => { const ox = s ? s.ox : x, oy = s ? s.oy : y; g.globalAlpha = .42; g.fillStyle = '#fff'; g.beginPath(); g.arc(ox, oy, r, 0, 7); g.fill(); g.globalAlpha = .9; g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); let kx = ox, ky = oy; if (s) { const dx = s.x - ox, dy = s.y - oy, d = Math.hypot(dx, dy) || 1, m = Math.min(d, r); kx += dx / d * m; ky += dy / d * m; } shape(g, col, g => g.arc(kx, ky, r * .44, 0, 7), 3); g.globalAlpha = 1; return [kx, ky]; };
  const a = stick(B.joy, inpt.joy, '#ffc928'); if (!inpt.joy) text('Move', a[0], a[1], 13, INK, 'center', 0, 1);
  const b = stick(B.aim, inpt.aim, '#ff8a3d'); text('Aim', b[0], b[1], 14, '#fff', 'center', 0, 1);
  for (const [id, nm, x, y, r] of B.list) { const on = held.includes(id) || id === 'hide' && M.hideTo != null, fire = id === 'fire'; g.globalAlpha = .9; shape(g, fire ? (on ? '#c8203a' : '#ff4f5e') : on ? '#ffc928' : '#fff', g => g.arc(x, y, r, 0, 7), 3); g.globalAlpha = 1; text(nm, x, y + 1, Math.max(12, r * .42), fire ? '#fff' : INK, 'center', 0, 1); }
}
function drawEnd(t) {
  const { W, H } = view, r = G.res, win = !r.win ? G.me : r.win.team != null ? G.all.find(f => r.won(f) && !f.out && f.dead < 1 && hp(f) > 0) || G.all.find(r.won) : r.win, lost = G.all.filter(f => !(r.win ? r.won(f) : f === win)), e = (now() - G.endAt) / 1000;
  g.fillStyle = !r.win ? '#1fb5d8' : win.ch.bg; g.fillRect(0, 0, W, H); const top = $('end').children[0].getBoundingClientRect().bottom, bot = $('end').children[1].getBoundingClientRect().top;
  const wide = H < 520 && W > H, base = wide ? H - 46 : bot - 14, s = clamp(wide ? (H - 80) / 150 : Math.min((bot - top - 30) / 150, W / (lost.length > 1 ? 330 : 300)), .6, 4), cx = wide ? W * .72 : W / 2 - (lost.length > 1 ? 4 : 24) * s;
  g.save(); g.translate(cx, base - 60 * s); g.rotate(calm ? 0 : t * .25); g.fillStyle = 'rgba(255,255,255,.2)'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(W + H, -(W + H) * .13); g.lineTo(W + H, (W + H) * .13); g.fill(); } g.restore();
  g.fillStyle = 'rgba(29,20,51,.9)'; g.fillRect(0, base, W, H); 
  const pop = e < .5 ? 1 - Math.pow(1 - e * 2, 3) : 1;
  if (!r.win) { const n = G.all.length; G.all.forEach((P, i) => { const x = (i - (n - 1) / 2) * (n > 2 ? 74 : 110), f = x < 0 ? 1 : -1, q = n > 2 ? .7 : 1; g.save(); g.translate(cx + x * s, base); g.scale(s * q, s * q); drawSoldier(g, { x: 0, y: 0, f, a: f > 0 ? .4 : Math.PI - .4, gun: P.gun.id, t, hurt: .4 + .1 * Math.sin(t * 5) }, P.ch); g.restore(); }); }
  else {
    g.save(); g.translate(cx, base); g.scale(s, s);
    if (r.why !== 'left') lost.slice(0, 3).forEach((P, i) => { const [x, y, q, f] = [[62, 0, .8, -1], [-74, 0, .7, 1], [70, 24, .62, -1]][i]; g.save(); g.translate(x, y); g.scale(q, q); drawSoldier(g, { x: 0, y: 0, f, a: f > 0 ? 0 : Math.PI, gun: P.gun.id, t, dead: 1 }, P.ch); g.restore(); });
    shape(g, '#ffc928', g => rr(g, -50, -22, 84, 24, 4), 3); text('1', -8, -10, 17, '#fff');
    const j = calm ? 0 : Math.abs(Math.sin(t * 5)); drawSoldier(g, { x: -10, y: -22 - j * 16 + (1 - pop) * -160, f: Math.sin(t * 1.6) > 0 ? 1 : -1, a: -1.2, gun: win.gun.id, t, win: 1, air: j > .35, flash: Math.sin(t * 9) > .75 ? 1 : 0, hand: 1 }, win.ch); g.restore();
  }
  if ((!r.win || r.mine) && !calm) { while (G.conf.length < 110) G.conf.push({ x: rnd(0, W), y: rnd(-H, 0), v: rnd(120, 280), p: rnd(0, 7), c: ['#ff4f5e', '#ffc928', '#57c437', '#1fb5d8', '#fff', '#9b6cf0'][G.conf.length % 6] }); for (const c of G.conf) { const y = (c.y + e * c.v) % (H + 40); g.save(); g.translate(c.x + Math.sin(t * 2 + c.p) * 18, y); g.rotate(t * 3 + c.p); g.scale(1, Math.sin(t * 6 + c.p)); g.fillStyle = c.c; g.fillRect(-6, -4, 12, 8); g.restore(); } }
}
function drawHome(t) {
  const { W, H } = view; drawSky(g, W, H, t * 12, t); const a = $('home').children[0].getBoundingClientRect().bottom, b = $('home').children[1].getBoundingClientRect().top, room = b - a;
  const s = Math.min((room - 16) / 118, W / 520, 3), gy = room > 120 ? b - 8 : H * .9;
  g.fillStyle = '#9be33f'; g.fillRect(0, gy, W, H); g.fillStyle = '#5fb52f'; g.fillRect(0, gy + 9, W, 12); g.fillStyle = '#c4573f'; g.fillRect(0, gy + 21, W, H);
  if (room < 120) return; const G4 = ['ak47', 'revolver', 'deagle', 'sniper', 'deagle', 'revolver'];
  [2, 0, 4, 5, 1, 3].forEach((ci, i) => { const f = i < 3 ? 1 : -1, x = W / 2 + (i - 2.5) * 70 * s; g.save(); g.translate(x, gy + 2); g.scale(s, s); drawSoldier(g, { x: 0, y: 0, f, a: f > 0 ? -.5 + Math.sin(t + i) * .1 : Math.PI + .5 + Math.sin(t + i) * .1, gun: G4[ci], t: t + i }, CHARS[ci]); g.restore(); });
}
let prev = now();
function frame() {
  const n = now(), dt = Math.min(.04, (n - prev) / 1000); prev = n; resize(); tick(dt);
  const d = view.dpr; view.rot ? g.setTransform(0, d, -d, 0, innerWidth * d, 0) : g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = 'round';
  if (G.scr === 'game') drawGame(n / 1000); else if (G.scr === 'home') drawHome(n / 1000); else if (G.scr === 'end') drawEnd(n / 1000);
  requestAnimationFrame(frame);
}
setInterval(() => { if (document.hidden) { prev = now(); tick(.03); } }, 250); // keeps the clock honest in a background tab

// ---------- screens ----------
function show(s) { G.scr = s; for (const id of ['home', 'prep', 'end']) $(id).hidden = id !== s; $('bar').hidden = s !== 'prep'; $('tools').hidden = s === 'game'; cv.style.cursor = s === 'game' ? 'none' : ''; resize(); status(); }
function note(m) { $('homeNote').textContent = m; $('homeNote').hidden = !m; }
function status() {
  if (G.scr === 'end') { $('again').textContent = G.mode === 'net' ? 'Rematch' : 'Play again'; return; }
  if (G.scr === 'home') markCount();
  if (G.scr !== 'prep') return; lobby();
  const b = $('ready'), n = G.m + 1; b.textContent = G.mode === 'bot' ? 'Start' : G.rd ? 'Not ready' : 'Ready'; b.disabled = false; let m = '';
  if (G.mode === 'bot') m = G.np === 2 ? 'Pick your fighter and gun, then start.' : teamsOn() ? 'You and a bot teammate against ' + (G.np - 2) + ' bots.' : 'You against ' + (G.np - 1) + ' bots. They fight each other too.';
  else if (!Net.tried) m = 'Connecting…';
  else if (!Net.room) { m = 'Can’t connect. Check your internet and reload the page.'; b.disabled = true; }
  else if (Net.full) { m = G.np === 2 ? 'This room already has two players.' : 'This room is full.'; b.disabled = true; }
  else if (!Net.list.length) m = !Net.room.online() ? 'Connecting…' : G.role === 'h' ? (G.np === 2 ? 'Waiting for your friend to join…' : 'Waiting for your friends to join…') : 'Looking for your friend. Ask them to open the game screen.';
  else {
    const left = G.np - 1 - Net.list.length, wait = Net.list.filter(o => o.presence.rd !== n).map(peerName), one = peerName(Net.list[0]);
    m = left > 0 ? `${Net.list.length + 1} of ${G.np} players here. Waiting for ${left} more.` : !wait.length ? (G.rd ? 'Starting…' : G.np === 2 ? one + ' is ready. Your turn.' : 'Everyone else is ready. Your turn.') : G.rd ? 'Waiting for ' + wait.join(', ') + ' to be ready…' : (G.np === 2 ? one + ' is here.' : 'Everyone is here.') + ' Pick, then press Ready.';
  }
  $('status').textContent = m;
}
function peerName(o) { return cleanName(o.presence.nm) || charById(o.presence.ch).name; }
// the player count can be picked on the first screen and changed later in the room
function markCount() { for (const b of document.querySelectorAll('.count button')) b.setAttribute('aria-pressed', +b.dataset.n === G.np); $('create').textContent = `Create a ${G.np}-player room`; }
// how many players, and who is here
function lobby() {
  const guest = G.mode === 'net' && G.role === 'g', even = G.np === 4 || G.np === 6, on = teamsOn();
  markCount(); for (const b of $('count').children) b.disabled = guest;
  $('countNote').textContent = guest ? 'The room maker chooses this.' : G.np === 2 ? 'One against one.' : on ? 'Teams of 2. No friendly fire. Last team standing wins.' : 'Everyone for themselves. Last one standing wins.';
  $('teamBox').hidden = !even; $('teamMode').textContent = 'Teams of 2: ' + (G.tm ? 'On' : 'Off'); $('teamMode').setAttribute('aria-pressed', !!G.tm); $('teamMode').disabled = guest;
  $('teamPick').hidden = !on;
  if (on) { const k = G.np / 2, key = k + ':' + G.myT; if ($('teams').dataset.k !== key) { $('teams').dataset.k = key; $('teams').replaceChildren(...TEAMS.slice(0, k).map(([n, c], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.style.background = c; b.style.color = i === 2 ? INK : '#fff'; b.setAttribute('aria-pressed', G.myT === i); b.onclick = () => { G.myT = G.myT === i ? null : i; G.rd = 0; publish(); status(); }; return b; })); } }
  const ul = $('who'); ul.hidden = G.mode !== 'net'; if (ul.hidden) return;
  const rows = [[G.name ? G.name + ' (you)' : 'You', !!G.rd, G.myT], ...Net.list.map(o => [peerName(o), o.presence.rd === G.m + 1, o.presence.tc])], key = JSON.stringify([rows, G.np, on]); if (ul.dataset.k === key) return; ul.dataset.k = key;
  ul.replaceChildren(...Array.from({ length: G.np }, (_, i) => { const li = document.createElement('li'), r = rows[i]; li.textContent = r ? r[0] + (r[1] ? ': ready' : ': choosing') : 'Empty place'; li.className = r ? r[1] ? 'ok' : '' : 'empty'; if (on && r && Number.isInteger(r[2]) && TEAMS[r[2]]) li.style.borderColor = TEAMS[r[2]][1], li.style.borderWidth = '5px'; return li; }));
}
function openRoom(code, role) {
  G.mode = 'net'; G.code = code; G.role = role; G.m = 0; G.rd = 0; G.ph = 'lobby'; G.res = null; G.me = null; G.all = []; Net.list = []; Net.full = false;
  try { role === 'h' ? sessionStorage.setItem('bs-host', code) : sessionStorage.removeItem('bs-host'); } catch (e) {}
  try { history.replaceState(null, '', location.pathname + (location.hostname === 'localhost' ? location.search : '') + '#room-' + code); } catch (e) { location.hash = 'room-' + code; }
  $('prepTitle').textContent = role === 'h' ? 'Invite your friend' : 'You joined the room'; $('roomBox').hidden = role !== 'h'; $('roomCode').textContent = code.toUpperCase(); $('link').value = PAGE_URL + '?room=' + code;
  show('prep'); publish(); readPeers();
}
function leave() {
  if (G.mode === 'net' && Net.room) Net.room.presence({ v: null, rm: null, role: null, g: null, s: null, sh: null, ht: null, ph: null, rd: null, res: null }).catch(() => {});
  G.mode = 'bot'; G.code = ''; G.role = 'h'; G.ph = 'lobby'; G.rd = 0; G.m = 0; Net.list = []; Net.full = false; try { sessionStorage.removeItem('bs-host'); } catch (e) {}
  try { history.replaceState(null, '', location.pathname); } catch (e) { location.hash = 'home'; } players(false); show('home');
}
function thumb(c, w, h, f) { c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); x.scale(2, 2); f(x); }
function picks() {
  $('chars').innerHTML = CHARS.map(c => `<button type="button" data-ch="${c.id}"><canvas></canvas><span>${c.name}</span><small>${c.tag}</small></button>`).join('');
  $('guns').innerHTML = GUNS.map(w => `<button type="button" data-gun="${w.id}"><canvas></canvas><span>${w.name}</span><small>${w.note}</small><div class="bars">${[['Damage', Math.min(1, w.dmg * (w.pellets ? 4 : 1) / 50)], ['Speed', Math.min(1, .11 / w.rate)], ['Ammo', Math.min(1, w.mag / 30)]].map(([n, v]) => `<b>${n}</b><i style="--v:${Math.round(8 + v * 92)}%"></i>`).join('')}</div></button>`).join('');
  for (const b of $('chars').children) { const c = charById(b.dataset.ch); thumb(b.firstChild, 200, 160, x => { x.fillStyle = c.bg; x.fillRect(0, 0, 200, 160); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.arc(100, 90, 72, 0, 7); x.fill(); x.translate(88, 252); x.scale(2.1, 2.1); drawSoldier(x, { x: 0, y: 0, f: 1, a: .75, gun: 'deagle', t: .4 }, c); }); b.onclick = () => choose('ch', c.id); }
  for (const b of $('guns').children) { const w = gunById(b.dataset.gun); thumb(b.firstChild, 200, 96, x => { x.fillStyle = '#bff0ea'; x.fillRect(0, 0, 200, 96); const s = { deagle: 4, revolver: 3.4, ak47: 2.2, sniper: 1.85, uzi: 2.8, m14: 1.95, shotgun: 2 }[w.id], o = { deagle: -8, revolver: -10, ak47: -12, sniper: -19, uzi: -9, m14: -17, shotgun: -16 }[w.id]; if (w.id === 'revolver') { x.save(); x.translate(116, 46); x.scale(-s, s); x.rotate(-.35); drawGun(x, w.id); x.restore(); x.translate(84, 56); x.scale(s, s); x.rotate(-.35); drawGun(x, w.id); } else { x.translate(100 + o * s, w.id === 'uzi' ? 44 : 52); x.scale(s, s); drawGun(x, w.id); } }); b.onclick = () => choose('gun', w.id); }
  mark();
}
function mark() { for (const b of $('chars').children) b.setAttribute('aria-pressed', b.dataset.ch === G.ch); for (const b of $('guns').children) b.setAttribute('aria-pressed', b.dataset.gun === G.gun); }
function keep() { try { localStorage.setItem('bs-pick', JSON.stringify({ ch: G.ch, gun: G.gun, name: G.name, np: G.np, tm: G.tm })); } catch (e) {} }
function choose(k, v) { G[k] = v; G.rd = 0; mark(); keep(); publish(); status(); }
$('teamMode').onclick = () => { G.tm = !G.tm; G.rd = 0; keep(); publish(); status(); };
$('myName').value = G.name;
// every menu button clicks; typing a name taps
document.addEventListener('click', e => { if (G.scr !== 'game' && e.target.closest('button')) Snd.play('click'); }, true);
$('myName').addEventListener('input', () => Snd.play('key'));
$('myName').addEventListener('focus', () => Snd.play('click'));
$('myName').oninput = e => { G.name = cleanName(e.target.value); keep(); publish(); };
$('myName').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('create').onclick = () => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)]; openRoom(c, 'h'); };
$('joinForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim().toLowerCase().replace(/^.*room[-=]/, ''); if (/^[a-z0-9]{4,8}$/.test(c)) { note(''); openRoom(c, 'g'); } else note('Type the 5-character room code your friend sees.'); };
$('solo').onclick = () => { G.mode = 'bot'; G.role = 'h'; G.ph = 'lobby'; $('prepTitle').textContent = 'Practice match'; $('roomBox').hidden = true; show('prep'); };
$('ready').onclick = () => { Snd.play('ready'); if (G.mode === 'bot') return startMatch(G.m + 1, MATCH + COUNT); G.rd = G.rd ? 0 : G.m + 1; publish(); tryStart(); status(); };
$('leave').onclick = leave; $('quit').onclick = () => { Snd.hush('party'); leave(); };
$('again').onclick = () => { Snd.hush('party'); G.ph = 'lobby'; G.rd = 0; G.res = null; G.me = null; G.all = []; show('prep'); publish(); readPeers(); };
for (const b of document.querySelectorAll('.count button')) b.onclick = () => { G.np = +b.dataset.n; G.rd = 0; keep(); if (G.mode === 'net') { Net.list = Net.list.slice(0, G.np - 1); publish(); readPeers(); } markCount(); status(); };
$('copy').onclick = async () => { const l = $('link'); try { await navigator.clipboard.writeText(l.value); $('copy').textContent = 'Copied'; } catch (e) { l.focus(); l.select(); $('copy').textContent = 'Press and hold to copy'; } setTimeout(() => $('copy').textContent = 'Copy link', 2200); };
$('share').hidden = !navigator.share;
$('share').onclick = () => navigator.share({ title: 'FACEOFF', text: 'Fight me in FACEOFF. Room code ' + G.code.toUpperCase(), url: $('link').value }).catch(() => {});
$('full').hidden = !document.fullscreenEnabled;
$('full').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
$('mute').textContent = Snd.muted ? 'Sound off' : 'Sound on'; $('mute').onclick = () => { $('mute').textContent = Snd.toggle() ? 'Sound off' : 'Sound on'; };
$('howto').innerHTML = (inpt.touch ? ['Left stick: push a little to walk, all the way to run. Push up to jump. Hold down to squat.', 'Aim with the orange stick. Aiming never shoots.', 'Hold the red Fire button to shoot. Use another finger to aim at the same time.', 'Slide anywhere else on the right side to look around. The view comes back when you let go.', 'The sniper scopes in by itself while you hold the aim.', 'Hide runs you behind the nearest crate. Firing pops you up, then you duck again.'] : ['A and D move, hold Shift to run, W or Space jumps, S squats.', 'Mouse aims, left click fires, hold right click (or press Q) to scope in. R reloads.', 'E runs you behind the nearest crate. Firing pops you up, then you duck again.']).concat([inpt.touch ? 'Taunt shouts at your friend. They hear it too.' : 'Press T to taunt. Your friend hears it too.', inpt.touch ? 'Pull the left stick down twice, quickly, to drop through a plank.' : 'Squat, then jump, to drop through a plank.', 'Head hurts most, then chest, belly, legs and feet.', 'Last one standing wins. If time runs out, the most HP wins.']).map(x => `<li>${x}</li>`).join('');
function route() { const m = /^#room-([a-z0-9]{4,8})$/i.exec(location.hash) || /[?&]room=([a-z0-9]{4,8})(?:&|$)/i.exec(location.search); if (!m) return; const c = m[1].toLowerCase(); if (G.mode === 'net' && G.code === c) return; let h = ''; try { h = sessionStorage.getItem('bs-host'); } catch (e) {} openRoom(c, h === c ? 'h' : 'g'); }
addEventListener('hashchange', route);
setInterval(() => { if (G.mode === 'net' && (G.scr === 'prep' || G.scr === 'end')) { readPeers(); status(); } }, 1000);
picks(); if (document.fonts && document.fonts.load) document.fonts.load('20px "Lilita One"').catch(() => {});
show('home'); markCount(); players(false); route(); connect(); frame();
if (location.hostname === 'localhost') window.__bs = { foe: () => G.all.find(f => f !== G.me), hp, G, view, map, inpt, Net, wallHit };
}
