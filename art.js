// Characters, guns and scenery. Everything is drawn with canvas paths, in "units":
// a standing soldier is 96 units tall, feet at y=0, facing +x.
const INK = '#1d1433';
const CHARS = [
  { id: 'zahi', name: 'Rizzler Zahi', tag: 'The ultimate aura farmer. Zero hesitation, unlimited rizz. 🗿', bg: '#ff5b4d', skin: '#d99a6c', shade: '#bd7c52',
    suit: '#23232e', suitHi: '#3d3d4d', pants: '#1b1b25', shirt: '#ffffff', tie: '#e01f3d', shoe: '#0e0e14', hat: '#1a1a23', band: '#f2b61c', lens: '#12222c', frame: '#f2b61c', hair: '#17110f' },
  { id: 'mahi', name: 'Saddy Waddy', tag: 'Professional yapper. Part-time heartbreaker, full-time disappointment. 100% aura, 0% responsibility. 💀🗿', bg: '#17b3a6', skin: '#e3ab7d', shade: '#c88c5f',
    suit: '#dcc193', suitHi: '#f2deb6', pants: '#cdb080', shirt: '#4a2740', tie: '#f0c24a', shoe: '#7a4526', hat: '#e6cfa2', band: '#5b2c4c', lens: '#4c1f3f', frame: '#3a2118', hair: '#3b2117' },
  { id: 'aunty', name: 'Gulshan Aunty', tag: 'Silk saree, designer shades, zero chill. Shoots you, then asks about your CGPA. 💅', bg: '#ff6fae', skin: '#e8a77a', shade: '#c98457',
    saree: true, pants: '#c4166b', blouse: '#f2b61c', hair: '#1a1210', lens: '#2a1030', frame: '#ffffff', lip: '#d81b3c' },
  { id: 'manik', name: 'Kala Manik', tag: 'Black goat, tight lungi, beard on point. Headbutts first, asks questions never. 🐐', bg: '#9ad94a', skin: '#2a2730', shade: '#17151b',
    goat: true, lungi: true, pants: '#2b54a8', check: '#d23a3a', horn: '#b9a98c', beard: '#8a8794' },
  { id: 'kutta', name: 'NPC Kutta', tag: 'Street dog with nothing to lose', bg: '#ffab2e', skin: '#b9794a', shade: '#935a33',
    pants: '#5b6f93', patch: '#d65b4a', vest: '#d9d3c4', wrap: '#f0e6cf', band: '#d42f3c' },
  { id: 'bilai', name: 'Bhitu Bilai', tag: 'Terrified, but still shooting', bg: '#9b6cf0', skin: '#f2993f', shade: '#cf7424',
    pants: '#7c6a4c', patch: '#4e8f76', vest: '#7fa35a', wrap: '#efe7d8', band: '#3f86c9' },
];
const charById = id => CHARS.find(c => c.id === id) || CHARS[0];

function shape(g, fill, fn, lw = 2.4) {
  g.beginPath(); fn(g);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (lw) { g.strokeStyle = INK; g.lineWidth = lw; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
}
function line(g, col, w, pts) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}
function limb(g, pts, w, col) { line(g, INK, w + 4, pts); line(g, col, w, pts); }
function ik(ax, ay, bx, by, l1, l2, bend) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .01;
  const m = l1 + l2 - .5;
  if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * bend;
  return [[ax + dx / d * a + dy / d * h, ay + dy / d * a - dx / d * h], [bx, by]];
}
const rr = (g, x, y, w, h, r) => g.roundRect(x, y, w, h, r);

// ---- guns: grip at 0,0, barrel toward +x ----
function drawGun(g, id, recoil = 0, mag = 1) {
  if (id === 'deagle') {
    shape(g, '#5b5f70', g => { g.moveTo(-5, -3); g.lineTo(3, -3); g.lineTo(0, 10); g.lineTo(-8, 9); g.closePath(); }, 2);
    shape(g, '#8b90a3', g => rr(g, -4, -5, 24, 4, 1), 1.8);
    shape(g, '#e7ebf2', g => rr(g, -6 - recoil * 5, -10, 28, 6, 1.5), 2);
    line(g, '#8b90a3', 1.4, [[-2 - recoil * 5, -9], [-2 - recoil * 5, -6]]); line(g, '#8b90a3', 1.4, [[1 - recoil * 5, -9], [1 - recoil * 5, -6]]);
  } else if (id === 'revolver') {
    shape(g, '#8a4a24', g => { g.moveTo(-5, -4); g.quadraticCurveTo(-9, 4, -8, 10); g.lineTo(-1, 10); g.lineTo(2, -3); g.closePath(); }, 2);
    shape(g, '#f4c542', g => rr(g, 6, -9, 16, 4.5, 1), 2);
    shape(g, '#d99b1e', g => rr(g, -3, -10, 11, 8, 2.5), 2);
    line(g, '#8a5a10', 1.3, [[0, -7.5], [5, -7.5]]); line(g, '#8a5a10', 1.3, [[0, -4.5], [5, -4.5]]);
    line(g, INK, 2.5, [[-4, -9], [-7, -12]]);
  } else if (id === 'uzi') {
    // boxy little gun, magazine in the grip
    shape(g, '#2f323c', g => { g.moveTo(-3, -2); g.lineTo(4, -2); g.lineTo(3, 15); g.lineTo(-3, 15); g.closePath(); }, 2);
    shape(g, '#3b3f4b', g => rr(g, 8, -1, 4, 7, 1.5), 1.6);
    shape(g, '#4a4f5e', g => rr(g, -7, -9, 28, 9, 2), 2);
    shape(g, '#2f323c', g => rr(g, 21, -7, 7, 3.4, 1), 1.6);
    line(g, '#8b90a3', 1.6, [[-4, -6.5], [16, -6.5]]); line(g, INK, 2.4, [[-5, -9], [-9, -12]]);
  } else if (id === 'm14') {
    // long wooden rifle with a dark barrel and a short curved magazine
    shape(g, '#a3612b', g => { g.moveTo(-4, -7); g.lineTo(-26, -6); g.quadraticCurveTo(-28, 0, -26, 6); g.lineTo(-19, 6); g.lineTo(-4, 1); g.closePath(); }, 2);
    shape(g, '#2f323c', g => { g.moveTo(6, -1); g.quadraticCurveTo(8, 8, 13, 11); g.lineTo(18, 8); g.quadraticCurveTo(14, 5, 14, -1); g.closePath(); }, 2);
    shape(g, '#a3612b', g => rr(g, -6, -9, 40, 8, 2.5), 2);
    shape(g, '#3a3d4a', g => rr(g, -2, -10.5, 16, 4, 1), 1.6);
    shape(g, '#35373f', g => rr(g, 33, -7.5, 25, 3, 1), 1.8);
    line(g, INK, 2.4, [[54, -7], [54, -11]]); line(g, '#c98a4c', 1.6, [[0, -3], [30, -3]]);
  } else if (id === 'shotgun') {
    // pump action: wide barrel over a tube, wooden pump and stock
    shape(g, '#8a4a24', g => { g.moveTo(-3, -6); g.lineTo(-25, -4); g.quadraticCurveTo(-27, 2, -25, 7); g.lineTo(-18, 7); g.lineTo(-3, 2); g.closePath(); }, 2);
    shape(g, '#3a3d4a', g => rr(g, -5, -9, 20, 9, 2), 2);
    shape(g, '#2f323c', g => rr(g, 12, -9, 46, 4.4, 1.5), 1.8);
    shape(g, '#2f323c', g => rr(g, 12, -4.4, 40, 3.4, 1.5), 1.6);
    shape(g, '#b5602a', g => rr(g, 22 - recoil * 4, -5.6, 16, 6, 2), 1.8);
    for (const x of [25, 29, 33]) line(g, '#7a3b14', 1.2, [[x - recoil * 4, -5], [x - recoil * 4, -.5]]);
    line(g, INK, 2.4, [[54, -9], [54, -12]]);
  } else if (id === 'ak47') {
    shape(g, '#b5602a', g => { g.moveTo(-5, -7); g.lineTo(-24, -5); g.lineTo(-25, 5); g.lineTo(-19, 5); g.lineTo(-5, 0); g.closePath(); }, 2);
    shape(g, '#3a3d4a', g => { g.moveTo(8, -1); g.quadraticCurveTo(10, 10, 18, 15); g.lineTo(24, 11); g.quadraticCurveTo(16, 6, 16, -1); g.closePath(); }, 2);
    shape(g, '#b5602a', g => { g.moveTo(-3, -1); g.lineTo(3, -1); g.lineTo(0, 9); g.lineTo(-6, 8); g.closePath(); }, 2);
    shape(g, '#3a3d4a', g => rr(g, 34, -7.5, 16, 3, 1), 1.8);
    shape(g, '#4a4e5e', g => rr(g, -6, -9, 26, 8, 2), 2);
    shape(g, '#d07a38', g => rr(g, 19, -9, 17, 6.5, 2), 2);
    line(g, INK, 2.4, [[46, -7], [46, -12]]);
    line(g, '#8b90a3', 1.5, [[-2, -6.5], [12, -6.5]]);
  } else {
    shape(g, '#4d7a3c', g => { g.moveTo(-3, -7); g.lineTo(-26, -8); g.lineTo(-27, 5); g.lineTo(-20, 5); g.lineTo(-3, 1); g.closePath(); }, 2);
    shape(g, '#35582a', g => { g.moveTo(-3, -1); g.lineTo(3, -1); g.lineTo(0, 9); g.lineTo(-6, 8); g.closePath(); }, 2);
    shape(g, '#35373f', g => rr(g, 28, -6.5, 34, 3, 1), 1.8);
    shape(g, '#35373f', g => rr(g, 58, -8, 7, 6, 1.5), 1.8);
    shape(g, '#5f9348', g => rr(g, -5, -8, 36, 8, 2), 2);
    shape(g, '#35373f', g => rr(g, 8, 0, 8, 7, 1), 1.8);
    line(g, INK, 2.5, [[4, -8], [4, -12]]); line(g, INK, 2.5, [[16, -8], [16, -12]]);
    shape(g, '#35373f', g => rr(g, -2, -18, 24, 6.5, 2), 2);
    shape(g, '#5fe0ff', g => rr(g, 19, -18.5, 4, 7.5, 1.5), 1.6);
  }
}
// grip distance from the shoulder, and where the muzzle is from the grip
const HOLD = { deagle: { r: 25, len: 22 }, revolver: { r: 24, len: 22 }, ak47: { r: 12, len: 50 }, sniper: { r: 12, len: 65 }, uzi: { r: 23, len: 25 }, m14: { r: 12, len: 60 }, shotgun: { r: 12, len: 58 } };

// ---- heads: centred at 0,0, radius about 15 ----
function bossHead(g, c) {
  shape(g, c.hair, g => { g.moveTo(-13, -6); g.quadraticCurveTo(-16, 5, -10, 9); g.lineTo(-3, 4); g.lineTo(0, -8); g.closePath(); }, 2);
  shape(g, c.skin, g => { g.moveTo(-9, -9); g.lineTo(-9, 3); g.quadraticCurveTo(-7, 12, 2, 15.5); g.quadraticCurveTo(8, 16.5, 11, 11); g.quadraticCurveTo(13, 5, 13, 1); g.lineTo(12.5, -9); g.closePath(); });
  // beard / jaw
  g.save(); g.beginPath(); g.moveTo(-9, -9); g.lineTo(-9, 3); g.quadraticCurveTo(-7, 12, 2, 15.5); g.quadraticCurveTo(8, 16.5, 11, 11); g.quadraticCurveTo(13, 5, 13, 1); g.lineTo(12.5, -9); g.closePath(); g.clip();
  g.fillStyle = c.shade; g.fillRect(-10, -10, 5, 20);
  if (c.id === 'zahi') {
    g.fillStyle = c.hair; g.beginPath(); g.moveTo(-10, -2); g.lineTo(-6, 0); g.quadraticCurveTo(-4, 8, 3, 8.2); g.lineTo(13, 7.2); g.lineTo(13, 18); g.lineTo(-10, 18); g.closePath(); g.fill();
    g.fillStyle = c.skin; g.beginPath(); g.ellipse(8, 10.6, 3.4, 1.5, -.12, 0, 7); g.fill();
  } else { g.fillStyle = c.hair; g.beginPath(); g.moveTo(-10, -6); g.lineTo(-5.5, -6); g.lineTo(-6.5, 5); g.lineTo(-10, 5); g.fill(); }
  g.restore();
  shape(g, c.skin, g => g.ellipse(-6.5, 1.5, 2.8, 3.8, 0, 0, 7), 1.6);
  if (c.id === 'zahi') { line(g, '#fff', 1.6, [[6, 10.4], [10, 9.8]]); g.fillStyle = c.band; g.beginPath(); g.arc(-6.5, 6, 1.5, 0, 7); g.fill(); }
  else { g.beginPath(); g.moveTo(4.5, 9.6); g.quadraticCurveTo(8, 11.6, 11.4, 8.4); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke(); }
  // nose
  line(g, c.shade, 1.8, [[10.6, 2.5], [12.4, 5.2], [9.8, 5.9]]);
  // sunglasses
  line(g, c.frame, 2, [[-6, -1.6], [2, -2.2], [14, -2.4]]);
  const lens = (x, w) => { shape(g, c.lens, g => { g.moveTo(x, -3); g.lineTo(x + w, -3); g.quadraticCurveTo(x + w + .5, 3.6, x + w / 2 + .5, 3.8); g.quadraticCurveTo(x, 3.6, x, -3); }, 0); g.strokeStyle = c.frame; g.lineWidth = .9; g.stroke(); line(g, 'rgba(255,255,255,.85)', 1.3, [[x + 1.8, .6], [x + 3.8, -1.8]]); };
  lens(-.8, 7.8); lens(8, 6.2);
  // fedora
  shape(g, c.hat, g => { g.moveTo(-11, -8); g.quadraticCurveTo(-11, -21, -5, -22.5); g.quadraticCurveTo(0, -19.5, 4, -22.5); g.quadraticCurveTo(12, -22, 13, -8); g.closePath(); });
  g.save(); g.beginPath(); g.moveTo(-11, -8); g.quadraticCurveTo(-11, -21, -5, -22.5); g.quadraticCurveTo(0, -19.5, 4, -22.5); g.quadraticCurveTo(12, -22, 13, -8); g.clip();
  g.fillStyle = c.band; g.fillRect(-14, -13, 30, 5); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(4, -24, 5, 11); g.restore();
  shape(g, c.hat, g => { g.moveTo(-18, -8.5); g.quadraticCurveTo(0, -12.5, 20, -8); g.quadraticCurveTo(21, -5.4, 17, -5.4); g.quadraticCurveTo(2, -8.5, -14, -5); g.quadraticCurveTo(-19, -5, -18, -8.5); });
}
function goatHead(g, c, t, mood) {
  // horns curling back, long droopy ear, goat eye, beard
  shape(g, c.horn, g => { g.moveTo(-3, -11); g.quadraticCurveTo(-8, -24, -19, -21); g.quadraticCurveTo(-24, -17, -20, -11); g.quadraticCurveTo(-18, -16, -13, -16); g.quadraticCurveTo(-8, -15, -7, -9); g.closePath(); }, 2.2);
  for (const q of [.3, .55, .8]) line(g, 'rgba(0,0,0,.25)', 1.4, [[-4 - q * 15, -12 - Math.sin(q * 3) * 9], [-6 - q * 15, -9 - Math.sin(q * 3) * 9]]);
  const head = g => { g.moveTo(-11, 2); g.quadraticCurveTo(-12, -13, 0, -13); g.quadraticCurveTo(9, -13, 13, -4); g.lineTo(21, 4); g.quadraticCurveTo(23, 10, 17, 11); g.lineTo(6, 11); g.quadraticCurveTo(-4, 12, -11, 2); };
  shape(g, c.skin, head);
  g.save(); g.beginPath(); head(g); g.clip(); g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(6, -7, 9, 3.4, .2, 0, 7); g.fill(); g.restore();
  shape(g, '#3f3a46', g => g.ellipse(19.6, 6.4, 2.8, 2.2, .3, 0, 7), 1.2); g.fillStyle = INK; g.beginPath(); g.ellipse(20.4, 5.6, 1.1, .7, .4, 0, 7); g.fill();
  line(g, '#5a5560', 1.5, [[14, 9.4], [19, 9]]);
  // beard
  const sw = Math.sin(t * 4) * 1.2;
  shape(g, c.beard, g => { g.moveTo(8, 9.5); g.quadraticCurveTo(9 + sw, 18, 11 + sw, 23); g.quadraticCurveTo(13 + sw, 19, 15, 10.4); g.closePath(); }, 1.8);
  line(g, 'rgba(255,255,255,.4)', 1.2, [[11, 12], [11.6 + sw, 19]]);
  if (mood === 'hurt') line(g, '#ffcf33', 2, [[2, -6], [6, -4], [2, -2]]);
  else { shape(g, '#ffcf33', g => g.ellipse(4, -4.5, 3.6, 3, 0, 0, 7), 1.4); g.fillStyle = INK; g.fillRect(2, -5.3, 4.2, 1.6); line(g, INK, 2.2, [[0, -8.6], [7.6, -7.2]]); }
  shape(g, c.skin, g => { g.moveTo(-6, -7); g.quadraticCurveTo(-17, -6 + Math.sin(t * 3) * 1.4, -19, 3); g.quadraticCurveTo(-13, 4, -5, -2); g.closePath(); }, 2);
  g.fillStyle = '#5a4f63'; g.beginPath(); g.ellipse(-12, -2, 4.4, 1.6, -.4, 0, 7); g.fill();
}
function auntyHead(g, c, t, mood) {
  // bun with a flower, then face, then the hair over the forehead
  shape(g, c.hair, g => g.arc(-12, -7, 8.5, 0, 7), 2);
  for (const [x, y] of [[-15, -12], [-11, -14.5], [-8.5, -11.5]]) shape(g, '#fff', g => g.arc(x, y, 2.6, 0, 7), 1.2);
  g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(-11.5, -12.6, 1.6, 0, 7); g.fill();
  const face = g => { g.moveTo(-8, -8); g.lineTo(-8, 4); g.quadraticCurveTo(-6, 13, 2, 14.5); g.quadraticCurveTo(9, 15.2, 11.5, 9.5); g.quadraticCurveTo(13, 4, 13, 0); g.lineTo(12, -8); g.closePath(); };
  shape(g, c.skin, face);
  g.save(); g.beginPath(); face(g); g.clip(); g.fillStyle = c.shade; g.fillRect(-9, -9, 4, 20); g.fillStyle = 'rgba(255,110,140,.45)'; g.beginPath(); g.ellipse(5.5, 6, 3.4, 2.2, 0, 0, 7); g.fill(); g.restore();
  shape(g, c.hair, g => { g.moveTo(-11, 3); g.quadraticCurveTo(-13, -14, 1, -15.5); g.quadraticCurveTo(12.5, -15.5, 13.4, -6); g.quadraticCurveTo(6, -11, -2, -7.5); g.lineTo(-5.5, 3); g.closePath(); });
  line(g, 'rgba(255,255,255,.25)', 1.6, [[-3, -12.5], [5, -13.5]]);
  shape(g, c.skin, g => g.ellipse(-6.5, 2, 2.6, 3.6, 0, 0, 7), 1.5);
  g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.arc(-6.6, 8.6, 3.4, 0, 7); g.stroke(); g.strokeStyle = '#f2b61c'; g.lineWidth = 1.8; g.stroke();
  line(g, c.shade, 1.8, [[10.8, 1.5], [12.6, 4.6], [10, 5.4]]);
  shape(g, '#d81b3c', g => g.arc(11.6, -6.3, 1.1, 0, 7), 0);
  if (mood === 'hurt') shape(g, '#5a0d1c', g => g.ellipse(8.4, 10.4, 2.2, 2.8, 0, 0, 7), 1.4);
  else { shape(g, c.lip, g => { g.moveTo(5, 9.6); g.quadraticCurveTo(8, 8, 11, 9.2); g.quadraticCurveTo(8.4, 12.4, 5, 9.6); }, 1.2); }
  // big round shades
  line(g, c.frame, 1.6, [[-5, -2], [0, -2]]);
  for (const [x, r] of [[4, 4.6], [11.6, 3.7]]) { shape(g, c.lens, g => g.arc(x, -1.6, r, 0, 7), 0); g.strokeStyle = c.frame; g.lineWidth = 1.5; g.stroke(); line(g, 'rgba(255,255,255,.85)', 1.3, [[x - r * .35, -.6], [x + r * .1, -3.4]]); }
}
function dogHead(g, c, t, mood) {
  // far ear, skull, snout
  shape(g, c.shade, g => { g.moveTo(3, -12); g.quadraticCurveTo(12, -19, 12, -8); g.lineTo(7, -8); g.closePath(); }, 2);
  shape(g, c.skin, g => { g.moveTo(-11, 3); g.quadraticCurveTo(-13, -14, 2, -14); g.quadraticCurveTo(10, -13, 11, -5); g.quadraticCurveTo(21, -4, 21, 2); g.quadraticCurveTo(20, 8, 10, 9); g.quadraticCurveTo(2, 14, -6, 10); g.quadraticCurveTo(-11, 8, -11, 3); });
  g.fillStyle = '#ead2b0'; g.beginPath(); g.moveTo(9, -1); g.quadraticCurveTo(19, -3, 19.6, 2); g.quadraticCurveTo(19, 6.8, 10, 7.6); g.quadraticCurveTo(4, 7, 9, -1); g.fill();
  shape(g, '#241820', g => g.ellipse(19.4, -2.6, 3, 2.4, 0, 0, 7), 0);
  g.beginPath(); g.moveTo(18, 2.5); g.quadraticCurveTo(13, 6, 7, 4); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
  shape(g, '#fff', g => { g.moveTo(13.6, 4.6); g.lineTo(14.8, 8); g.lineTo(16, 4); g.closePath(); }, 1);
  if (mood !== 'hurt') shape(g, '#ff7d93', g => { g.moveTo(8.5, 4.6); g.quadraticCurveTo(8, 12, 10.5, 12); g.quadraticCurveTo(13, 11, 12.4, 5); }, 1.2);
  // eye with scar, bandage
  if (mood === 'hurt') { line(g, INK, 1.8, [[2, -6], [6, -4], [2, -2]]); }
  else { shape(g, '#fff', g => g.ellipse(4.5, -4, 3, 3.6, 0, 0, 7), 1.4); g.fillStyle = INK; g.beginPath(); g.arc(5.8, -3.7, 1.6, 0, 7); g.fill(); line(g, INK, 2.2, [[.6, -8.4], [8, -6.4]]); }
  line(g, '#7d3f2b', 1.3, [[8.6, -9], [10.5, -1]]);
  // headband + ear
  shape(g, c.band, g => { g.moveTo(-11.5, -5); g.quadraticCurveTo(-1, -13, 9.6, -9.4); g.lineTo(8, -13); g.quadraticCurveTo(-4, -16, -11, -9); g.closePath(); }, 1.8);
  const w = Math.sin(t * 7) * 3;
  shape(g, c.band, g => { g.moveTo(-11, -8); g.quadraticCurveTo(-18, -10 + w, -23, -5 + w); g.lineTo(-20, -2 + w); g.quadraticCurveTo(-16, -6 + w, -11, -5); }, 1.6);
  shape(g, c.shade, g => { g.moveTo(-5, -12); g.quadraticCurveTo(-15, -14, -16, 1); g.quadraticCurveTo(-14, 10, -9, 5); g.quadraticCurveTo(-8, -3, -2, -8); g.closePath(); }, 2);
}
function catHead(g, c, t, mood) {
  shape(g, c.shade, g => { g.moveTo(5, -11); g.lineTo(15, -17); g.lineTo(13, -5); g.closePath(); }, 2);
  shape(g, c.skin, g => { g.moveTo(-13, 0); g.quadraticCurveTo(-13, -13, 1, -13); g.quadraticCurveTo(14, -13, 15, 0); g.quadraticCurveTo(15, 11, 2, 12); g.quadraticCurveTo(-13, 12, -13, 0); });
  shape(g, c.skin, g => { g.moveTo(-12, -6); g.lineTo(-19, -13); g.lineTo(-4, -12.5); g.closePath(); }, 2);
  g.fillStyle = '#ffc7b0'; g.beginPath(); g.moveTo(-11.5, -8); g.lineTo(-15.4, -11.8); g.lineTo(-7, -11.4); g.fill();
  line(g, c.shade, 2.2, [[-1, -12], [0, -8.5]]); line(g, c.shade, 2.2, [[3.4, -12], [3.6, -9]]); line(g, c.shade, 2.2, [[-12, 2], [-8, 2.4]]); line(g, c.shade, 2.2, [[-11, 6], [-7.4, 5.4]]);
  g.fillStyle = '#ffe9cf'; g.beginPath(); g.ellipse(7, 6, 7, 4.8, 0, 0, 7); g.fill();
  if (mood === 'hurt') { line(g, INK, 1.8, [[-3, -4], [1, -2], [-3, 0]]); line(g, INK, 1.8, [[13, -4], [9, -2], [13, 0]]); }
  else {
    shape(g, '#fff', g => g.ellipse(-.4, -2, 4.4, 5.2, 0, 0, 7), 1.5); shape(g, '#fff', g => g.ellipse(9.6, -2, 3.8, 5, 0, 0, 7), 1.5);
    const j = Math.sin(t * 23) * .5; g.fillStyle = INK; g.beginPath(); g.arc(.8 + j, -1.6, 1.4, 0, 7); g.arc(10.4 + j, -1.6, 1.4, 0, 7); g.fill();
    line(g, INK, 1.7, [[-4.6, -8], [.4, -10]]); line(g, INK, 1.7, [[13, -8.4], [9, -10]]);
  }
  shape(g, '#e0566a', g => { g.moveTo(5.6, 3.4); g.lineTo(9, 3.4); g.lineTo(7.3, 5.4); g.closePath(); }, 1);
  g.beginPath(); g.moveTo(3, 8.8); for (let i = 1; i < 6; i++) g.lineTo(3 + i * 1.7, 8.8 + (i % 2 ? -1.6 : .4)); g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke();
  line(g, INK, 1, [[-1, 5], [-8, 4]]); line(g, INK, 1, [[-1, 7], [-7, 8.6]]);
  // sticking plaster + sweat
  g.save(); g.translate(-6, 6.5); g.rotate(-.6); shape(g, '#f6d9b4', g => rr(g, -4, -1.8, 8, 3.6, 1.6), 1.2); g.restore();
  const s = (t * .9) % 1; g.globalAlpha *= 1 - s; shape(g, '#8fe6ff', g => { const y = -15 + s * 12; g.moveTo(-16, y - 4); g.quadraticCurveTo(-12.6, y + 3, -16, y + 3); g.quadraticCurveTo(-19.4, y + 3, -16, y - 4); }, 1.2); g.globalAlpha /= (1 - s) || 1;
}

/* s: {x,y,f:+-1,a:aim angle (world), k:crouch 0..1, run:0..1, dir:1|-1, ph:stride, air, gun, recoil, flash, hurt:0..1, dead:0..1, win, t, rel:0..1} */
function drawSoldier(g, s, c) {
  const t = s.t || 0, boss = !!c.suit, k = s.k || 0, dual = s.gun === 'revolver';
  g.save(); g.translate(s.x, s.y);
  if (s.dead) { g.translate(0, -Math.sin(Math.min(1, s.dead) * Math.PI) * 26); }
  g.scale(s.f || 1, 1);
  if (s.dead) { const d = Math.min(1, s.dead); g.translate(-d * 30, -d * 9); g.rotate(-d * 1.5); }
  let la = s.a || 0; if ((s.f || 1) < 0) la = Math.PI - la; la = Math.atan2(Math.sin(la), Math.cos(la));
  const run = s.air || s.dead ? 0 : (s.run || 0), hurt = s.hurt || 0, mood = hurt > .25 || s.dead ? 'hurt' : '';
  const breathe = run ? 0 : Math.sin(t * 3) * .8, scared = c.id === 'bilai' && !s.dead ? Math.sin(t * 34) * .5 : 0;
  const bob = run ? -Math.abs(Math.sin(s.ph)) * 3 * run : 0;
  const hipX = -2 * k + scared, hipY = -38 + 24 * k + bob, lean = run * .16 * (s.dir || 1) + k * .12 - hurt * .3 + (s.air ? .08 : 0);
  const th = 27 - 8 * k + breathe;
  // tail
  if (c.goat) { const w = Math.sin(t * 9) * 3; shape(g, c.skin, g => { g.moveTo(hipX - 7, hipY - 4); g.quadraticCurveTo(hipX - 15, hipY - 10 + w, hipX - 13, hipY - 17 + w); g.quadraticCurveTo(hipX - 9, hipY - 10, hipX - 4, hipY - 6); g.closePath(); }, 2); }
  else if (!boss && !c.saree) {
    const w = Math.sin(t * (c.id === 'kutta' ? 12 : 5)) * 6, fat = c.id === 'bilai';
    g.beginPath(); g.moveTo(hipX - 6, hipY - 2); g.quadraticCurveTo(hipX - 22, hipY + 2, hipX - 22 + w * .4, hipY - 20 + w);
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = fat ? 13 : 9; g.stroke(); g.strokeStyle = c.skin; g.lineWidth = fat ? 9 : 5; g.stroke();
  }
  const foot = i => {
    if (s.dead) return [i ? 9 : -5, i ? -3 : 0, 0];
    if (s.air) return [i ? 12 : -10, i ? -10 : -3, i ? -.2 : .5];
    const p = (s.ph || 0) * (s.dir || 1) + i * Math.PI, st = (18 - 6 * k) * run, up = Math.max(0, -Math.sin(p)) * 13 * run;
    return [(i ? 9 + 3 * k : -8 - 2 * k) * (1 - run) + Math.cos(p) * st, -up, up * .035];
  };
  const sh = [hipX + lean * th, hipY - th + 3];
  const win = s.win ? Math.sin(t * 9) : 0;
  if (s.win) la = -1.25 + win * .18;
  const H = HOLD[s.gun] || HOLD.deagle, rc = s.recoil || 0, ga = la - rc * .22 + (s.rel ? Math.sin(s.rel * Math.PI) * .7 : 0), gr = H.r - rc * 5;
  const grip = [sh[0] + Math.cos(ga) * gr + Math.sin(ga) * -3, sh[1] + Math.sin(ga) * gr + Math.cos(ga) * 3];
  const sleeve = boss ? c.suit : c.skin, aw = boss ? 8.5 : 7;
  const arm = (from, hand, far) => {
    const [e, h] = ik(from[0], from[1], hand[0], hand[1], 15, 15, -1);
    if (far) { limb(g, [from, e, h], aw, boss ? c.pants : c.shade); }
    else limb(g, [from, e, h], aw, sleeve);
    if (c.saree) {
      const s1 = [from[0] + (e[0] - from[0]) * .5, from[1] + (e[1] - from[1]) * .5]; line(g, INK, aw + 4.4, [from, s1]); line(g, far ? shadeOf(c.blouse) : c.blouse, aw + 1.2, [from, s1]);
      for (const q of [.7, .79]) { const bx = e[0] + (h[0] - e[0]) * q, by = e[1] + (h[1] - e[1]) * q, n = Math.atan2(h[1] - e[1], h[0] - e[0]) + 1.57; line(g, '#f2b61c', 2.4, [[bx - Math.cos(n) * 4.3, by - Math.sin(n) * 4.3], [bx + Math.cos(n) * 4.3, by + Math.sin(n) * 4.3]]); }
    }
    else if (boss) { const q = .78, cx = e[0] + (h[0] - e[0]) * q, cy = e[1] + (h[1] - e[1]) * q; line(g, c.shirt, aw - 1, [[cx, cy], [h[0], h[1]]]); }
    else if (c.goat) {}
    else for (let q = .45; q < 1; q += .22) { const cx = e[0] + (h[0] - e[0]) * q, cy = e[1] + (h[1] - e[1]) * q, n = Math.atan2(h[1] - e[1], h[0] - e[0]) + 1.3; line(g, c.wrap, 2.6, [[cx - Math.cos(n) * 3.2, cy - Math.sin(n) * 3.2], [cx + Math.cos(n) * 3.2, cy + Math.sin(n) * 3.2]]); }
    shape(g, far ? c.shade : c.skin, g => g.arc(h[0], h[1], 4.4, 0, 7), 2);
  };
  const gunAt = (x, y, flash) => {
    g.save(); g.translate(x, y); g.rotate(ga); drawGun(g, s.gun, rc);
    if (flash) { g.translate(H.len + 2, -6); g.fillStyle = '#fff3a8'; star(g, 0, 0, 17 * flash, 6 * flash, 7, t * 40); g.fillStyle = '#ff9a1f'; star(g, 0, 0, 10 * flash, 4 * flash, 6, t * 30); }
    g.restore();
  };
  // far arm
  if (dual) { const gx = grip[0] + 5 - Math.sin(ga) * 4, gy = grip[1] - 7; gunAt(gx, gy, s.hand ? s.flash : 0); arm([sh[0] + 3, sh[1] + 2], [gx, gy], true); }
  else if (s.gun === 'deagle' || s.gun === 'uzi') arm([sh[0] + 4, sh[1] + 3], [grip[0] - 1, grip[1] + 3], true);
  else { const d = s.gun === 'sniper' ? 24 : s.gun === 'shotgun' ? 30 + (s.pump || 0) * -6 : s.gun === 'm14' ? 28 : 26; arm([sh[0] + 4, sh[1] + 3], [grip[0] + Math.cos(ga) * d, grip[1] + Math.sin(ga) * d], true); }
  // legs
  for (const i of [1, 0]) {
    const [fx, fy, fr] = foot(i), an = [fx, fy - 5], hx = hipX + (i ? 2.5 : -2.5);
    const [kn, ft] = ik(hx, hipY, an[0], an[1], 18, 18, 1), col = i ? shadeOf(c.pants) : c.pants;
    if (c.goat) limb(g, [[hx, hipY], kn, ft], 7, i ? c.shade : c.skin);
    else if (c.saree) limb(g, [[hx, hipY], kn, ft], 11, col);
    else if (boss) limb(g, [[hx, hipY], kn, ft], 10, col);
    else { limb(g, [[hx, hipY], kn, ft], 7, i ? c.shade : c.skin); const m = [kn[0] + (ft[0] - kn[0]) * .42, kn[1] + (ft[1] - kn[1]) * .42]; limb(g, [[hx, hipY], kn, m], 10.5, col);
      if (!i) { g.save(); g.translate(kn[0], kn[1]); shape(g, c.patch, g => rr(g, -4, -4, 8, 7, 1), 1.2); g.restore(); } }
    g.save(); g.translate(ft[0], ft[1]); g.rotate(fr);
    if (c.goat) { shape(g, '#4a4552', g => { g.moveTo(-3, -2); g.lineTo(4, -2); g.lineTo(7, 5); g.lineTo(-3, 5); g.closePath(); }, 2); line(g, INK, 1.4, [[2.5, 0], [3.5, 5]]); }
    else if (c.saree) { shape(g, i ? c.shade : c.skin, g => { g.moveTo(-4, -2); g.lineTo(3, -2); g.quadraticCurveTo(11, 0, 11, 4); g.lineTo(-4, 4); g.closePath(); }, 2); shape(g, '#7a3b14', g => rr(g, -5, 3.4, 17, 2.6, 1), 1.4); line(g, '#f2b61c', 2.2, [[-1, -1.5], [5, 3]]); }
    else if (boss) { shape(g, c.shoe, g => { g.moveTo(-5, -2); g.lineTo(4, -2); g.quadraticCurveTo(13, 0, 13, 5); g.lineTo(-5, 5); g.closePath(); }, 2); line(g, 'rgba(255,255,255,.45)', 1.4, [[5, .6], [9, 2]]); }
    else { shape(g, i ? c.shade : c.skin, g => { g.moveTo(-4, -2); g.lineTo(4, -2); g.quadraticCurveTo(12, 0, 11, 5); g.lineTo(-5, 5); g.closePath(); }, 2); line(g, c.wrap, 2.6, [[-3.6, -1], [4.4, 0]]); }
    g.restore();
  }
  // saree skirt, with its gold border, flaring with the stride
  if (c.saree || c.lungi) {
    const f0 = foot(0), f1 = foot(1), lo = Math.min(f0[0], f1[0], hipX - 5) - 8, hi = Math.max(f0[0], f1[0], hipX + 5) + 9, hem = Math.max(hipY + 9, Math.min(f0[1], f1[1]) - 8);
    shape(g, c.pants, g => { g.moveTo(hipX - 9, hipY - 4); g.lineTo(hipX + 10, hipY - 4); g.quadraticCurveTo(hi - 3, (hipY + hem) / 2, hi, hem); g.lineTo(lo, hem); g.quadraticCurveTo(lo + 3, (hipY + hem) / 2, hipX - 9, hipY - 4); });
    for (const q of [.32, .5, .68]) line(g, shadeOf(c.pants), 1.6, [[hipX - 6 + q * 14, hipY + 1], [lo + (hi - lo) * q, hem - 3]]);
    if (c.lungi) { g.save(); g.beginPath(); g.moveTo(hipX - 9, hipY - 4); g.lineTo(hipX + 10, hipY - 4); g.lineTo(hi, hem); g.lineTo(lo, hem); g.closePath(); g.clip(); g.fillStyle = c.check; g.globalAlpha = .55; for (let x = lo - 4; x < hi; x += 7) g.fillRect(x, hipY - 6, 2.5, 60); for (let y = hipY - 2; y < hem; y += 7) g.fillRect(lo - 6, y, hi - lo + 12, 2.5); g.restore(); line(g, INK, 5, [[lo + 1, hem - 2], [hi - 1, hem - 2]]); line(g, c.check, 3, [[lo + 1, hem - 2], [hi - 1, hem - 2]]); }
    else { line(g, INK, 6.4, [[lo + 1, hem - 2.6], [hi - 1, hem - 2.6]]); line(g, '#f2b61c', 3.6, [[lo + 1, hem - 2.6], [hi - 1, hem - 2.6]]); }
  }
  // torso
  g.save(); g.translate(hipX, hipY); g.rotate(lean); const y0 = 4, yT = -th - 1;
  const body = g => { g.moveTo(-8, y0); g.lineTo(-11.5, yT + 6); g.quadraticCurveTo(-11, yT, -5, yT); g.lineTo(6, yT); g.quadraticCurveTo(12, yT, 12, yT + 7); g.lineTo(9, y0); g.closePath(); };
  if (c.saree) {
    const fl = run * 6 + (s.air ? 5 : 0);
    shape(g, c.pants, g => { g.moveTo(-8, yT + 2); g.quadraticCurveTo(-15 - fl, (yT + y0) / 2, -13 - fl * 1.6, y0 + 7 - 5 * k); g.lineTo(-6 - fl, y0 + 5 - 5 * k); g.quadraticCurveTo(-8, (yT + y0) / 2, -4, yT + 3); g.closePath(); }, 2);
    line(g, '#f2b61c', 2.4, [[-13 - fl * 1.6, y0 + 6 - 5 * k], [-6.5 - fl, y0 + 4.5 - 5 * k]]);
    shape(g, c.blouse, body);
    shape(g, c.pants, g => { g.moveTo(1, y0 + 1); g.lineTo(10, y0 - 3); g.lineTo(2, yT + 1); g.lineTo(-7, yT - 1); g.lineTo(-11.4, yT + 6); g.closePath(); }, 2);
    line(g, '#f2b61c', 2.6, [[9.6, y0 - 3.4], [1.6, yT + 1.6]]);
    g.beginPath(); g.moveTo(3, yT); g.quadraticCurveTo(7, yT + 8, 11.4, yT + 1); g.strokeStyle = '#f2b61c'; g.lineWidth = 2; g.stroke();
  } else if (boss) {
    const fl = run * 5 + (s.air ? 4 : 0);
    shape(g, c.suit, g => { g.moveTo(-8, -4); g.quadraticCurveTo(-11 - fl, 4, -11 - fl, 10 - 4 * k); g.lineTo(7, 9 - 4 * k); g.lineTo(9, -4); g.closePath(); }, 2);
    shape(g, c.suit, body);
    g.save(); g.beginPath(); body(g); g.clip();
    g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-13, yT, 6, th + 8);
    g.fillStyle = c.shirt; g.beginPath(); g.moveTo(0, yT - 1); g.lineTo(12, yT - 1); g.lineTo(7, yT + th * .7); g.closePath(); g.fill();
    g.restore();
    shape(g, c.tie, g => { g.moveTo(5.6, yT + 1); g.lineTo(8, yT + 1); g.lineTo(9, yT + th * .5); g.lineTo(7, yT + th * .62); g.lineTo(5, yT + th * .5); g.closePath(); }, 1.1);
    shape(g, c.suitHi, g => { g.moveTo(-1, yT); g.lineTo(-3, yT + 8); g.lineTo(.5, yT + 8.5); g.lineTo(6.4, yT + th * .72); g.lineTo(3, yT); g.closePath(); }, 1.4);
    line(g, c.id === 'zahi' ? '#e01f3d' : '#5b2c4c', 3, [[-5.6, yT + 12], [-2.2, yT + 10.5]]);
    g.fillStyle = c.id === 'zahi' ? c.band : c.shoe; g.beginPath(); g.arc(6.4, -5, 1.4, 0, 7); g.arc(6.6, -1, 1.4, 0, 7); g.fill();
    if (c.id === 'zahi') { g.beginPath(); g.moveTo(1.5, yT + 1); g.quadraticCurveTo(6, yT + 12, 11, yT + 2); g.strokeStyle = c.band; g.lineWidth = 2; g.stroke(); }
  } else {
    shape(g, c.skin, body);
    // torn vest (a goat goes bare-chested)
    g.save(); g.beginPath(); body(g); g.clip();
    if (c.goat) { g.fillStyle = 'rgba(255,255,255,.1)'; for (const [x, y] of [[4, .3], [7, .45], [3, .55]]) { g.beginPath(); g.ellipse(x, yT + th * y, 3, 1.4, .4, 0, 7); g.fill(); } } else
    shape(g, c.vest, g => { g.moveTo(-14, yT + 9); g.lineTo(-7, yT - 2); g.lineTo(-3, yT - 2); g.quadraticCurveTo(2, yT + 9, 6, yT - 2); g.lineTo(9, yT - 2); g.lineTo(14, yT + 10); g.lineTo(12, -3); g.lineTo(8, -7); g.lineTo(5, -1); g.lineTo(1, -6); g.lineTo(-3, 0); g.lineTo(-7, -5); g.lineTo(-12, -1); g.closePath(); }, 1.8);
    if (!c.goat) { line(g, c.skin, 2.6, [[3, yT + 14], [7, yT + 17]]); line(g, 'rgba(60,30,20,.35)', 3, [[-6, yT + 12], [-4, yT + 18]]); }
    g.fillStyle = c.pants; g.fillRect(-14, -.5, 30, 8); g.restore();
    if (c.lungi) { shape(g, c.pants, g => rr(g, -10, -2, 21, 7, 3), 2); line(g, c.check, 1.8, [[-9, 1.2], [10, 1.2]]); shape(g, c.pants, g => g.ellipse(8.5, 2, 3.4, 2.8, 0, 0, 7), 1.6); }
    else { line(g, INK, 4.4, [[-8, 0], [9, 0]]); line(g, '#d8c08a', 2.2, [[-8, 0], [9, 0]]);
    line(g, '#d8c08a', 2, [[6, 0], [8, 7]]); }
  }
  g.restore();
  // neck, head
  const look = Math.max(-.4, Math.min(.4, la * .35));
  g.save(); g.translate(sh[0] + 1, sh[1] - 3); line(g, INK, 11, [[0, 0], [1, -3]]); line(g, boss ? c.shade : c.skin, 7, [[0, 0], [1, -3]]);
  g.translate(1, -15 + 2 * k); g.rotate((s.win ? win * .1 : look) + lean * .4 - hurt * .35); g.scale(.97, .97);
  if (c.goat) goatHead(g, c, t, mood); else if (c.saree) auntyHead(g, c, t, mood); else if (boss) bossHead(g, c); else if (c.id === 'kutta') dogHead(g, c, t, mood); else catHead(g, c, t, mood);
  g.restore();
  if (c.id === 'kutta') { line(g, INK, 5, [[sh[0] - 5, sh[1] - 1], [sh[0] + 7, sh[1]]]); line(g, c.band, 2.6, [[sh[0] - 5, sh[1] - 1], [sh[0] + 7, sh[1]]]); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(sh[0] + 6, sh[1] + 3, 2.6, 0, 7); g.fill(); }
  // gun and near arm
  gunAt(grip[0], grip[1], dual && s.hand ? 0 : s.flash);
  arm([sh[0] - 4, sh[1] + 4], grip, false);
  g.restore();
}
function shadeOf(hex) { const n = parseInt(hex.slice(1), 16), f = v => Math.round(v * .78); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }
function star(g, x, y, R, r, n, rot = 0) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }

// ---- scenery ----
function drawSky(g, w, h, cx, t) {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#1fb5d8'); s.addColorStop(.55, '#8fe3d2'); s.addColorStop(1, '#ffe7a3');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(w * .72 - cx * .02, h * .26, h * .17, 0, 7); g.fill();
  g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(w * .72 - cx * .02, h * .26, h * .115, 0, 7); g.fill();
  const cloud = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.arc(x + r * 1.1, y - r * .45, r * 1.15, 0, 7); g.arc(x + r * 2.3, y, r * .9, 0, 7); g.rect(x, y, r * 2.3, r * .9); g.fill(); };
  for (let i = 0; i < 6; i++) { const W = w + h * 1.2, x = (((i * 397 + t * (5 + i) - cx * .08) % W) + W) % W - h * .5; cloud(x, h * (.1 + (i * 37 % 34) / 100), h * (.035 + i % 3 * .012), i % 2 ? '#ffffff' : '#ffe1dc'); }
  // far islands
  const hill = (c, y, amp, par, seed) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) { const u = (x + cx * par) / h * 3 + seed; g.lineTo(x, h * y - (Math.sin(u) + Math.sin(u * 2.3 + 1) * .5 + 1) * h * amp); } g.lineTo(w, h); g.fill(); };
  hill('#6cc5cb', .72, .06, .08, 0); hill('#3fae9f', .82, .06, .18, 4);
  for (let i = -1; i < 12; i++) { const sp = h * .55, x = i * sp - ((cx * .3) % (sp * 2)); palm(g, x + (i & 1) * h * .12, h * .95, h * (.42 + (i & 1) * .1), '#2b8f80', t + i); }
}
function palm(g, x, y, s, c, t) {
  const sw = Math.sin(t * .8) * s * .02, tx = x + s * .16 + sw, ty = y - s;
  g.strokeStyle = c; g.lineWidth = s * .05; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - s * .6, tx, ty); g.stroke();
  g.fillStyle = c; for (const a of [-2.9, -2.3, -1.4, -.7, -.1]) { const L = s * .42, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .5 + s * .14; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * L * .6, ty + Math.sin(a) * L * .7 - s * .1, ex, ey); g.quadraticCurveTo(tx + Math.cos(a) * L * .45, ty + Math.sin(a) * L * .35 + s * .02, tx, ty); g.fill(); }
}
function drawWorld(g, map) {
  const { W, GY } = map;
  g.fillStyle = '#c4573f'; g.fillRect(-900, GY, W + 1800, 900);
  for (let x = -880; x < W + 900; x += 90) { const q = Math.abs(x * 7 % 50); g.fillStyle = '#a8432f'; g.beginPath(); g.ellipse(x + q, GY + 62 + q, 24, 12, 0, 0, 7); g.fill(); g.fillStyle = '#e07a53'; g.beginPath(); g.ellipse(x + 45 + q * .4, GY + 112 - q * .6, 13, 7, 0, 0, 7); g.fill(); }
  g.fillStyle = '#5fb52f'; g.fillRect(-900, GY, W + 1800, 22); g.fillStyle = '#9be33f'; g.fillRect(-900, GY - 3, W + 1800, 11);
  g.fillStyle = '#5fb52f'; g.beginPath(); for (let x = -900; x < W + 900; x += 24) { g.moveTo(x, GY + 20); g.arc(x + 12, GY + 21, 11, 0, Math.PI); } g.fill();
  for (let x = 60; x < W; x += 137) { const q = x * 13 % 7; g.strokeStyle = '#7fce36'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); for (const d of [-5, 0, 5]) { g.moveTo(x + q * 9, GY); g.lineTo(x + q * 9 + d, GY - 10 - q); } g.stroke(); if (q % 2) { g.fillStyle = q > 3 ? '#ff6f91' : '#fff'; g.beginPath(); g.arc(x + q * 9 + 5, GY - 12 - q, 4, 0, 7); g.fill(); } }
  for (const p of map.plats) {
    g.strokeStyle = '#8a4b23'; g.lineWidth = 7; g.beginPath(); for (const x of [p.x + 26, p.x + p.w - 26]) { g.moveTo(x, p.y + 10); g.lineTo(x, GY); } g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1;
    shape(g, '#f09a3e', g => rr(g, p.x, p.y, p.w, 18, 5), 3);
    g.fillStyle = '#ffc36b'; g.fillRect(p.x + 3, p.y + 2, p.w - 6, 5);
    g.strokeStyle = '#a85a22'; g.lineWidth = 2; g.beginPath(); for (let x = p.x + 50; x < p.x + p.w - 10; x += 50) { g.moveTo(x, p.y + 2); g.lineTo(x, p.y + 16); } g.stroke();
  }
  for (const b of map.solids) {
    const { x, y, w, h } = b;
    if (b.t === 'block') { shape(g, '#7a66d9', g => rr(g, x, y, w, h + 4, 8), 3); g.fillStyle = '#9d8bf2'; g.fillRect(x + 4, y + 3, w - 8, 10); g.fillStyle = '#6250bd'; for (let i = 0; i * 64 < w - 40; i++) g.fillRect(x + 16 + i * 64, y + 30 + (i % 2) * 24, 40, 14); }
    else if (b.t === 'crate') { shape(g, '#ffbf3f', g => rr(g, x, y, w, h, 4), 3); line(g, '#d98a1c', 7, [[x + 9, y + 9], [x + w - 9, y + h - 9]]); line(g, '#d98a1c', 7, [[x + w - 9, y + 9], [x + 9, y + h - 9]]); g.strokeStyle = '#d98a1c'; g.lineWidth = 6; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x + 4, y + 3, w - 8, 3); }
    else if (b.t === 'bags') { for (let r = 0; r < 3; r++) { const bh = h / 3, n = 3 - (r === 0 ? 1 : 0) * 0, bw = w / n; for (let i = 0; i < n; i++) shape(g, r % 2 ? '#e4cb8f' : '#f3dfae', g => rr(g, x + i * bw, y + r * bh, bw, bh, 9), 2.5); } }
    else { const n = Math.round(w / 40); for (let i = 0; i < n; i++) { const X = x + i * w / n, B = w / n; shape(g, i % 2 ? '#22b8c9' : '#f0477e', g => rr(g, X, y, B, h, 6), 3); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X + 7, y + 4, 6, h - 8); line(g, INK, 2, [[X + 2, y + h * .34], [X + B - 2, y + h * .34]]); line(g, INK, 2, [[X + 2, y + h * .68], [X + B - 2, y + h * .68]]); } }
  }
}
