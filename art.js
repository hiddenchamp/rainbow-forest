// Pixel art for the Rainbow Forest. Every picture is drawn in code, pixel by pixel.
const mix = (a, b, t) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const rng = s => () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0), ((s ^ (s >>> 13)) >>> 0) / 4294967296);
const RAINBOW = ['#ff6f91', '#ffa55c', '#ffe066', '#8fe388', '#6fc8f5', '#a58bf0', '#e58be8'];

// A small grid of pixels. s scales the shapes, so the same drawing can be made big with fine detail.
class Px {
  constructor(w, h, s = 1) { this.s = s; this.w = Math.ceil(w * s); this.h = Math.ceil(h * s); this.d = new Array(this.w * this.h).fill(null); }
  raw(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = typeof c === 'function' ? c(x / this.s, y / this.s) : c; }
  rect(x, y, w, h, c) {
    const s = this.s, x0 = Math.round(x * s), y0 = Math.round(y * s), x1 = Math.max(x0 + 1, Math.round((x + w) * s)), y1 = Math.max(y0 + 1, Math.round((y + h) * s));
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) this.raw(i, j, c);
  }
  // Shaded round shape. cols runs from dark to light, or is a function (light, x, y).
  ball(cx, cy, rx, ry, cols, clip) {
    const s = this.s; cx *= s; cy *= s; rx *= s; ry *= s;
    if (!cols || typeof cols === 'string') cols = [cols];
    for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) {
      const nx = (i + .5 - cx) / rx, ny = (j + .5 - cy) / ry;
      if (nx * nx + ny * ny > 1 || (clip && !clip((i + .5) / s, (j + .5) / s))) continue;
      const v = Math.min(.999, Math.max(0, .55 - nx * .25 - ny * .5));
      this.raw(i, j, typeof cols === 'function' ? cols(v, i / s, j / s) : cols[Math.floor(v * cols.length)]);
    }
  }
  poly(pts, c) {
    const s = this.s, P = pts.map(p => [p[0] * s, p[1] * s]);
    const ys = P.map(p => p[1]);
    for (let j = Math.floor(Math.min(...ys)); j <= Math.max(...ys); j++) {
      const y = j + .5, xs = [];
      P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); });
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.round(xs[k]); i < xs[k + 1]; i++) this.raw(i, j, c);
    }
  }
  line(x0, y0, x1, y1, t, c) {
    const s = this.s, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * s) + 1, tt = Math.max(1, Math.round(t * s));
    for (let k = 0; k <= n; k++) {
      const x = Math.round((x0 + (x1 - x0) * k / n) * s - tt / 2), y = Math.round((y0 + (y1 - y0) * k / n) * s - tt / 2);
      for (let j = 0; j < tt; j++) for (let i = 0; i < tt; i++) this.raw(x + i, y + j, c);
    }
  }
  heart(x, y, c) { for (const [i, j] of [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]]) this.rect(x + i, y + j, 1, 1, c); }
  // Dark edge in a darker shade of the colour it touches
  outline(k = .62, ink = '#3b1640') {
    const o = this.d.slice(), W = this.w, H = this.h;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!o[y * W + x]) {
      const n = (x && o[y * W + x - 1]) || (x < W - 1 && o[y * W + x + 1]) || (y && o[(y - 1) * W + x]) || (y < H - 1 && o[(y + 1) * W + x]);
      if (n) this.d[y * W + x] = mix(n, ink, k);
    }
    return this;
  }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const g = c.getContext('2d');
    this.d.forEach((v, i) => { if (v) { g.fillStyle = v; g.fillRect(i % this.w, i / this.w | 0, 1, 1); } });
    return c;
  }
}
const make = (w, h, fn, s, k) => { const p = new Px(w, h, s); fn(p); return p.outline(k).canvas(); };
const paint = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; };

// ---------- People ----------
const GIRL = {
  hair: ['#bd8430', '#dfab42', '#f6cf63', '#ffe996'], skin: ['#e09a78', '#f6bb95', '#ffd3b0'], dress: ['#dd6fa4', '#f593c0', '#ffb5d6'],
  hearts: ['#7cc7ff', '#b48cf2', '#ffe27a', '#ffffff', '#ff5d8f'], shoe: '#ff6fa5', belt: '#b48cf2', eye: '#2f7be0', lash: '#4a3050'
};
const BOY = {
  hair: ['#3d291f', '#573b2b', '#73523c', '#957252'], skin: ['#dd9a7a', '#f3ba97', '#ffd6b6'], dress: ['#4c5638', '#66724a', '#828f60'], hearts: RAINBOW,
  shirt: ['#232b4d', '#33406e'], jeans: ['#34548c', '#4a72b8'], shoe: '#f2f2f8', belt: '#3a2a20', eye: '#6b3f22', lash: '#2e1c14', boy: true
};
const FRIEND = {
  hair: ['#6b432c', '#8d5c3c', '#ad7850', '#cc9a6c'], skin: ['#7fb08a', '#a3d3a3', '#c6ebba'], dress: ['#e87fb0', '#ffa3ca', '#ffc6df'], hearts: ['#ffffff', '#ffe27a', '#c9a5ff'],
  shoe: '#ff6fa5', belt: '#ffd84a', eye: '#3a2440', zombie: true, gown: true, glasses: true
};
const ZOMBIE = {
  hair: ['#b8478c', '#dd69ab', '#f58fc6', '#ffb4dc'], skin: ['#7fb08a', '#9fcf9f', '#bfe6b4'], dress: ['#7a4fb8', '#9a6cd6', '#b78cec'], top: ['#f27fb2', '#ffa9cd', '#ffc9e0'],
  hearts: RAINBOW, shoe: '#6b4a9c', belt: '#ff7fb6', eye: '#3a2440', zombie: true
};
const QUEEN = {
  hair: ['#6a2a8c', '#8d3fb0', '#b25fd0', '#d68aec'], skin: ['#7fb08a', '#a3d3a3', '#c6ebba'], dress: ['#8d2f7c', '#b8449c', '#dd6abb'], hearts: ['#ffe27a', '#ffb5e6', '#fff4b8'],
  shoe: '#5a2a78', belt: '#ffd84a', eye: '#3a1440', zombie: true, queen: true
};
// pose: f1,f2 feet [x,y]; a1 front hand, a2 back hand; sway hair/skirt; face 'smile','open','ouch'
function girl(o, pose, s = 1) {
  const W = o.queen ? 60 : 46, H = o.queen ? 62 : o.hero ? 68 : 52, dx = o.queen ? 7 : 1, dy = o.queen ? 10 : o.hero ? 18 : 2; // Heroes have room for a hat
  return make(W, H, p => {
    const q = { ball: (x, y, a, b, c, k) => p.ball(x + dx, y + dy, a, b, c, k && ((X, Y) => k(X - dx, Y - dy))), rect: (x, y, w, h, c) => p.rect(x + dx, y + dy, w, h, c),
      poly: (P, c) => p.poly(P.map(a => [a[0] + dx, a[1] + dy]), c), line: (a, b, c, d, t, k) => p.line(a + dx, b + dy, c + dx, d + dy, t, k), heart: (x, y, c) => p.heart(x + dx, y + dy, c) };
    const sw = pose.sway || 0, by = pose.by || 0, Y = v => v + by, top = o.top || o.dress;
    const arm = (sx, hand, dark) => {
      const sk = o.boy ? o.dress[dark ? 0 : 1] : dark ? o.skin[0] : o.skin[1], mx = (sx + hand[0]) / 2, my = (Y(27) + hand[1]) / 2 + 1;
      q.line(sx, Y(27), mx, my, 3, sk); q.line(mx, my, hand[0], hand[1], 3, sk); q.ball(hand[0], hand[1], 2, 2, dark ? o.skin[0] : o.skin[2]);
    };
    if (o.queen) q.poly([[17, Y(22)], [8, Y(15)], [10, Y(28)], [18, Y(32)], [29, Y(32)], [37, Y(27)], [38, Y(15)], [29, Y(22)]], '#5e2486');
    if (o.cape) q.poly([[17, Y(23)], [28, Y(23)], [22, Y(33)], [13 - sw * 1.5, Y(43)], [3 - sw * 2, Y(40)], [9 - sw, Y(31)]], x => Math.floor((x + sw) / 3) % 2 ? o.cape : mix(o.cape, '#5a1040', .25));
    arm(28, pose.a2, true); q.ball(28, Y(26), 3, 2.6, [top[0], top[1]]);
    // Long hair at the back
    if (o.boy) q.ball(19.5, Y(12.5), 9.5, 9.5, o.hair); else q.ball(19, Y(15), 11, 11, o.hair);
    if (!o.boy) q.poly([[10, Y(12)], [7 - sw, Y(20)], [5 - sw * 1.6, Y(27)], [9 - sw * 1.3, Y(26)], [9 - sw, Y(30)], [13 - sw * .6, Y(28)], [16, Y(30)], [21, Y(25)], [21, Y(12)]], (x, y) => o.hair[(Math.floor((x + y * .35 + sw) / 2.1) & 3) === 0 ? 0 : (Math.floor((x + y * .35) / 2.1) & 3) === 2 ? 2 : 1]);
    // Legs
    if (!o.queen && !o.gown) for (const [hx, f, dark] of [[25, pose.f2, true], [20, pose.f1, false]]) {
      const sk = o.boy ? o.jeans[dark ? 0 : 1] : dark ? o.skin[0] : o.skin[1], kx = (hx + f[0]) / 2 + 1.2, ky = (Y(36) + f[1]) / 2;
      q.line(hx, Y(35), kx, ky, o.boy ? 5 : 3, sk); q.line(kx, ky, f[0], f[1] - 3, o.boy ? 4 : 3, sk);
      if (!o.boy) q.rect(f[0] - 1.5, f[1] - 4, 3, 2, o.zombie ? '#e9c6ff' : '#ffffff');
      q.rect(f[0] - 2, f[1] - 2, 5, 2, dark ? mix(o.shoe, '#7a2a5a', .3) : o.shoe); q.rect(f[0] - 2, f[1], 6, 1, o.boy ? '#ff6f91' : '#ffffff');
    }
    // Dress
    const sh = x => x - sw * .5;
    const pat = (x, y, c) => o.pat ? o.pat(x - dx, y - dy - by, c) || c : c;
    const fold = pal => (x, y) => { const u = x - dx, c = pal[u < 17 ? 0 : (Math.floor((u - (y - dy - 29) * .12) / 3) % 3 === 0 ? 0 : u > 26 ? 1 : 2) || 1]; return pat(x, y, c); };
    if (o.queen || o.gown) {
      q.poly([[19, Y(29)], [28, Y(29)], [33, Y(38)], [37 - sw, 49], [8 - sw, 49], [14, Y(38)]], fold(o.dress));
      for (let i = 0; i < 7; i++) q.ball(10 - sw + i * 4.2, 48, 2.6, 2, ['#ffb5e6', '#ffd9f3']);
      for (const [x, y, c] of [[15, 40, 0], [21, 36, 1], [26, 41, 0], [19, 43, 2], [30, 44, 1]]) q.heart(x, Y(y) - by, o.hearts[c]);
    } else if (!o.boy) {
      q.poly([[19, Y(29)], [28, Y(29)], [sh(34), Y(38)], [sh(12), Y(38)]], fold(o.dress));
      q.rect(sh(12), Y(37), 22, 1, o.zombie ? '#ffb4dc' : '#fff0f7');
      if (!o.zombie && o.hearts) for (const [x, y, c] of [[15, 34, 0], [20, 31, 2], [20, 35, 1], [25, 33, 0], [25, 36, 2], [29, 34, 1]].map(a => a)) q.heart(sh(x), Y(y) - (y > 34 ? 1 : 0), o.hearts[c]);
    }
    if (o.boy) {
      q.poly([[17, Y(23)], [30, Y(23)], [30, Y(37)], [17, Y(37)]], (x, y) => pat(x, y, o.dress[x - dx < 20 ? 0 : x - dx > 27 ? 2 : 1]));
      q.rect(23, Y(23), 4, 13, o.shirt[0]); q.rect(24, Y(23), 2, 13, o.shirt[1]); q.rect(18, Y(33), 4, 1, o.dress[0]); q.rect(28, Y(33), 2, 1, o.dress[0]); q.rect(22, Y(23), 1, 14, o.zip || '#ffd45c');
    } else q.poly([[18, Y(23)], [29, Y(23)], [28, Y(30)], [19, Y(30)]], fold(top));
    if (o.zombie && !o.queen && !o.gown) { q.rect(20.5, Y(24), 1, 4, RAINBOW[0]); ['#ff6f91', '#ffe066', '#8fe388', '#6fc8f5'].forEach((c, i) => q.rect(22 + i * 1.25, Y(25 + (i === 0 || i === 3 ? 0 : 1)), 1.4, i === 0 || i === 3 ? 2 : 2, c)); q.rect(23.5, Y(28), 2, 1, '#a58bf0'); }
    else if (!o.queen && !o.boy && o.hearts) { q.heart(23, Y(25), '#ffffff'); }
    if (!o.boy) q.rect(18.5, Y(29), 10, 1.4, o.belt);
    // Head and face
    q.rect(21, Y(21), 5, 3, o.skin[0]); if (o.boy) { q.rect(20, Y(22), 8, 2, o.shirt[1]); q.rect(20, Y(23.4), 8, 1, o.shirt[0]); }
    q.ball(24, Y(14.5), 8.6, 8.2, [o.skin[0], o.skin[1], o.skin[1], o.skin[2]]);
    const f = pose.face || 'smile';
    if (f === 'blink') { q.rect(22, Y(16), 3, 1, o.eye); q.rect(28, Y(16), 3, 1, o.eye); }
    else if (f === 'ouch') { for (const x of [22, 28]) { q.rect(x, Y(14), 1, 1, o.eye); q.rect(x + 1, Y(15), 1, 1, o.eye); q.rect(x, Y(16), 1, 1, o.eye); } }
    else if (o.zombie) {
      q.rect(21, Y(13), 4, 4, '#fffbe0'); q.rect(27, Y(13), 4, 4, '#fffbe0'); q.rect(23, Y(14), 2, 2, o.eye); q.rect(28.4, Y(15), 2, 2, o.eye);
      if (o.queen) { q.line(20.5, Y(11), 25, Y(13), 1.2, '#6a2a8c'); q.line(31, Y(11), 27, Y(13), 1.2, '#6a2a8c'); }
    } else { for (const x of [22, 28]) { q.rect(x, Y(13), 2, 4, o.eye); q.rect(x, Y(13), 2, 1, o.lash); q.rect(x, Y(14), 1, 1, '#ffffff'); } q.rect(21, Y(11), 3, 1, o.hair[1]); q.rect(28, Y(11), 3, 1, o.hair[1]); }
    q.rect(19, Y(18), 2, 1, '#ff9fb0'); q.rect(30, Y(18), 2, 1, '#ff9fb0');
    if (f === 'open' || f === 'ouch') { q.rect(24, Y(19), 4, 2, '#a8324e'); q.rect(25, Y(20), 2, 1, '#ff8fa5'); }
    else if (o.zombie) { q.rect(23, Y(19), 6, 1, '#5b3a63'); q.rect(24, Y(20), 1, 1, '#fff'); q.rect(27, Y(20), 1, 1, '#fff'); }
    else { q.rect(24, Y(19), 4, 1, '#b8405c'); q.rect(23, Y(18), 1, 1, '#b8405c'); q.rect(28, Y(18), 1, 1, '#b8405c'); }
    if (o.glasses) { for (const x of [20, 26]) for (const [a, b, w, h] of [[0, 0, 6, 1], [0, 5, 6, 1], [0, 0, 1, 6], [5, 0, 1, 6]]) q.rect(x + a, Y(12 + b), w, h, '#ff4f9a'); }
    // Fringe and side lock
    if (o.boy) { // short messy hair, swept to one side
      q.ball(17, Y(17), 2, 2.4, [o.skin[0], o.skin[1]]);
      const H = (x, y) => o.hair[(Math.floor((x + y * .6) / 2) & 3) === 0 ? 1 : (Math.floor((x + y * .6) / 2) & 3) === 2 ? 3 : 2];
      q.ball(21.5, Y(8.5), 10.5, 7, o.hair, (x, y) => y < Y(11));
      q.poly([[11, Y(8)], [8 - sw * .5, Y(9)], [11, Y(11)], [9 - sw * .4, Y(14)], [13, Y(14)], [12, Y(19)], [16, Y(18)], [17, Y(13)], [18, Y(7)]], (x, y) => o.hair[Math.floor(x + y) % 3 ? 1 : 0]);
      q.poly([[13, Y(6)], [14, Y(1)], [17, Y(2.5)], [20, Y(-1.5)], [23, Y(1)], [27, Y(-1)], [28, Y(2)], [32, Y(2)], [32, Y(6)], [35, Y(8)], [33, Y(10)], [34, Y(14)], [31, Y(12)], [30, Y(14.5)], [28, Y(11)], [25, Y(12.5)], [23, Y(10)], [19, Y(13)], [16, Y(11)]], H);
    } else {
    q.ball(23, Y(11.5), 10, 9.5, o.hair, (x, y) => y < Y(9) + (x < 24 ? (24 - x) * .55 : (x - 24) * .28));
    q.poly([[13, Y(9)], [18, Y(9)], [18.5, Y(16)], [17, Y(23)], [13 - sw * .4, Y(25)]], (x, y) => o.hair[Math.floor(x) % 3 ? 2 : 1]);
    if (o.queen) { q.poly([[15, Y(5)], [14, Y(-4)], [18, Y(0)], [21, Y(-7)], [24, Y(-1)], [28, Y(-7)], [30, Y(0)], [34, Y(-3)], [32, Y(5)]], (x, y) => y - dy - by < 0 ? '#ffe98a' : '#ffc93c'); for (const [x, c] of [[18, 0], [23, 4], [28, 5]]) q.rect(x, Y(2), 2, 2, RAINBOW[c]); }
    else if (o.glasses) ['#ff6f91', '#ffe066', '#8fe388', '#6fc8f5'].forEach((c, i) => q.rect(14 + i, Y(8 - i), 3, 1.4, c));
    else q.heart(15, Y(7), o.zombie ? '#8fe388' : '#ff6fa5');
    }
    if (o.specs) o.specs(q, Y); if (o.hat) o.hat(q, Y, sw);
    // Front arm
    arm(19, pose.a1, false); q.ball(19, Y(26), 3.4, 3, top);
    if (pose.wand) { const [x, y] = pose.a1, a = pose.wand; q.line(x, y, x + a[0] * 8, y + a[1] * 8, 1.3, '#fff2c0'); const tx = x + a[0] * 10, ty = y + a[1] * 10;
      q.poly(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 1.9 : 4.4, t = -Math.PI / 2 + i * Math.PI / 5; return [tx + Math.cos(t) * r, ty + Math.sin(t) * r]; }), '#ffe04a'); q.rect(tx - 1, ty - 1, 1, 1, '#fff'); }
  }, s);
}
// ---------- Things to wear ----------
// Everything a player can put on. The first two clothes are there from day one, all the others are unlocked one by one.
const near0 = (a, n) => ((Math.floor(a) % n) + n) % n;
const dots = (c, n = 5) => (x, y) => near0(x + (near0(y / n, 2) ? n / 2 : 0), n) < 2 && near0(y, n) < 2 ? c : 0;
const bandsY = (cs, h = 2) => (x, y) => cs[near0(y / h, cs.length)];
const WEAR = {
  c: {
    hearts: { name: 'Sweetheart', start: 1, girl: {}, boy: {} },
    sky: { name: 'Sky blue', start: 1, girl: { dress: ['#4f8fd8', '#7cb8f2', '#a9d6ff'], hearts: ['#ffe27a', '#ffffff', '#ffb5d6', '#ffffff', '#ffe27a'], shoe: '#4f8fd8', belt: '#ffe27a' }, boy: { dress: ['#b8364a', '#dd5263', '#f47c86'], shirt: ['#e8e4f2', '#ffffff'], jeans: ['#3a3f60', '#525a86'], shoe: '#ffd84a' } },
    rainbow: { name: 'Rainbow', pat: (x, y) => RAINBOW[near0((y - 22) / 2.3, 7)], girl: { hearts: null, shoe: '#a58bf0', belt: '#ffffff' }, boy: { shirt: ['#ffe9f4', '#ffffff'], jeans: ['#7a63c8', '#a58bf0'], shoe: '#ff6f91' } },
    royal: { name: 'Royal', cape: '#a04fd0', girl: { dress: ['#e0a92f', '#ffd24a', '#ffe98a'], hearts: ['#c77df0', '#ffffff', '#c77df0', '#ffffff', '#c77df0'], shoe: '#ffc93c', belt: '#a04fd0' }, boy: { dress: ['#7a3fb0', '#9a5cd6', '#b98cf0'], shirt: ['#ffd24a', '#ffe98a'], jeans: ['#e8e0f6', '#ffffff'], shoe: '#ffc93c' } },
    pirate: { name: 'Pirate', girl: { dress: ['#3a2a44', '#523c5e', '#6b5278'], pat: (x, y) => y < 30 ? (near0(y, 4) < 2 ? '#ffffff' : '#e0425a') : 0, hearts: null, shoe: '#5a3328', belt: '#ffc93c' }, boy: { dress: ['#3a2a44', '#523c5e', '#6b5278'], shirt: ['#e0425a', '#ffffff'], jeans: ['#6b4a34', '#8a6246'], shoe: '#3a2a20' } },
    space: { name: 'Astronaut', girl: { dress: ['#c3cbe0', '#e4e9f6', '#ffffff'], pat: (x, y) => near0(y, 8) === 2 ? '#ff8a3c' : 0, hearts: null, shoe: '#8f9ac0', belt: '#4f9df0' }, boy: { dress: ['#c3cbe0', '#e4e9f6', '#ffffff'], shirt: ['#4f9df0', '#9fd0ff'], jeans: ['#c3cbe0', '#eef1fa'], shoe: '#8f9ac0', zip: '#ff8a3c' } },
    hero: { name: 'Superhero', cape: '#ff4d6a', girl: { dress: ['#2f5fd0', '#4a80f0', '#74a4ff'], hearts: null, pat: (x, y) => Math.abs(x - 23.5) + Math.abs(y - 26) < 3 ? '#ffe04a' : 0, shoe: '#ff4d6a', belt: '#ffe04a' }, boy: { dress: ['#2f5fd0', '#4a80f0', '#74a4ff'], shirt: ['#ffe04a', '#ffe04a'], jeans: ['#2f5fd0', '#4a80f0'], shoe: '#ff4d6a', zip: '#4a80f0' } },
    ladybird: { name: 'Ladybird', pat: dots('#3a2030', 5), girl: { dress: ['#c9304a', '#ee4f62', '#ff7a84'], hearts: null, shoe: '#3a2030', belt: '#3a2030' }, boy: { dress: ['#c9304a', '#ee4f62', '#ff7a84'], shirt: ['#3a2030', '#54344a'], jeans: ['#3a2c40', '#544262'], shoe: '#ee4f62', zip: '#3a2030' } },
    ocean: { name: 'Ocean', pat: (x, y) => near0(y, 4) === 3 - (near0(x, 4) % 3 ? 1 : 0) ? '#c0fff0' : 0, girl: { dress: ['#1f9fa8', '#3cc8c4', '#7ce8d8'], hearts: null, shoe: '#c77df0', belt: '#c77df0' }, boy: { dress: ['#1f9fa8', '#3cc8c4', '#7ce8d8'], shirt: ['#ffe9b8', '#fff6dc'], jeans: ['#2b6f9c', '#4a97c8'], shoe: '#ffb45c' } },
    cane: { name: 'Candy cane', pat: (x, y) => near0(x + y, 6) < 3 ? '#ffffff' : '#f0566e', girl: { hearts: null, shoe: '#e0425a', belt: '#5cc878' }, boy: { shirt: ['#3fae62', '#5cc878'], jeans: ['#c9304a', '#ee4f62'], shoe: '#ffffff' } },
    night: { name: 'Starry night', pat: dots('#ffe98a', 6), girl: { dress: ['#2b2a78', '#3f3fa0', '#5a5cc8'], hearts: null, shoe: '#ffe27a', belt: '#ffe27a' }, boy: { dress: ['#2b2a78', '#3f3fa0', '#5a5cc8'], shirt: ['#a46bc9', '#c99af0'], jeans: ['#23224f', '#35346e'], shoe: '#ffe27a' } },
    gold: { name: 'Golden party', pat: (x, y) => near0(x * 3 + y * 5, 11) < 2 ? '#ffffff' : near0(x * 5 + y * 3, 13) < 2 ? '#ff9fcb' : 0, girl: { dress: ['#dd9a1f', '#ffc62e', '#ffe36a'], hearts: null, shoe: '#ff6fa5', belt: '#ff6fa5' }, boy: { dress: ['#dd9a1f', '#ffc62e', '#ffe36a'], shirt: ['#3a2a44', '#523c5e'], jeans: ['#3a2a44', '#523c5e'], shoe: '#ffc62e', zip: '#ffffff' } }
  },
  g: {
    round: { name: 'Round glasses', f: (q, Y) => rims(q, Y, '#ff4f9a', '#ffe0ef') }, square: { name: 'Blue glasses', f: (q, Y) => { for (const x of [19.5, 26.5]) { q.rect(x, Y(12), 6, 1, '#2f6fe0'); q.rect(x, Y(17), 6, 1, '#2f6fe0'); q.rect(x, Y(12), 1, 6, '#2f6fe0'); q.rect(x + 5, Y(12), 1, 6, '#2f6fe0'); } q.rect(25, Y(13), 2, 1, '#2f6fe0'); } },
    sun: { name: 'Sunglasses', f: (q, Y) => { for (const x of [19, 26.5]) { q.rect(x, Y(12), 7, 4, '#2a2440'); q.rect(x + 1, Y(16), 5, 1, '#2a2440'); q.rect(x + 1, Y(13), 2, 1, '#8f8ad0'); } q.rect(25, Y(12), 2, 1, '#2a2440'); } },
    heart: { name: 'Heart glasses', f: (q, Y) => { for (const x of [19, 26]) { q.rect(x, Y(12), 3, 3, '#ff3f6c'); q.rect(x + 4, Y(12), 3, 3, '#ff3f6c'); q.rect(x + 1, Y(13), 5, 3, '#ff6f91'); q.rect(x + 2, Y(16), 3, 1, '#ff3f6c'); q.rect(x + 3, Y(17), 1, 1, '#ff3f6c'); q.rect(x + 1, Y(13), 1, 1, '#ffffff'); } } },
    star: { name: 'Star glasses', f: (q, Y) => { for (const x of [22.2, 29.6]) { q.poly(STARP(x, Y(14.8), 4.6, 2.3), '#ffd23f'); q.rect(x - 1, Y(14), 2, 2, '#fff6c0'); } q.rect(25, Y(13), 2, 1, '#e0a020'); } },
    cinema: { name: 'Cinema glasses', f: (q, Y) => { q.rect(18.5, Y(11), 15, 1, '#ffffff'); q.rect(18.5, Y(17), 15, 1, '#ffffff'); q.rect(18.5, Y(11), 1, 7, '#ffffff'); q.rect(32.5, Y(11), 1, 7, '#ffffff'); q.rect(25.5, Y(11), 1, 7, '#ffffff'); q.rect(19.5, Y(12), 6, 5, '#ff4d5e'); q.rect(26.5, Y(12), 6, 5, '#3f9df0'); q.rect(20.5, Y(13), 1, 2, '#ffb0b8'); q.rect(27.5, Y(13), 1, 2, '#b5dcff'); } },
    ski: { name: 'Ski goggles', f: (q, Y) => { q.rect(12, Y(13), 8, 2, '#5a3fb0'); q.rect(18.5, Y(11), 15, 7, '#ffffff'); q.rect(19.5, Y(12), 13, 5, (x, y) => RAINBOW[near0((x + y) / 2.4, 7)]); q.rect(21, Y(12), 2, 2, '#ffffff'); } },
    flower: { name: 'Flower glasses', f: (q, Y) => { for (const x of [22, 29.4]) { for (let i = 0; i < 5; i++) { const a = i * TAU_ / 5 - 1.57; q.ball(x + Math.cos(a) * 3.2, Y(14.6) + Math.sin(a) * 3.2, 1.9, 1.9, '#ffffff'); } q.ball(x, Y(14.6), 1.9, 1.9, '#ffd23f'); } } },
    swim: { name: 'Swim goggles', f: (q, Y) => { q.rect(12, Y(13.5), 9, 1.4, '#2f9f6a'); for (const x of [22.2, 29.4]) { q.ball(x, Y(14.6), 3.8, 3.2, '#3fc884'); q.ball(x, Y(14.6), 2.6, 2.1, '#b5f4ff'); q.rect(x - 1, Y(13.5), 1, 1, '#ffffff'); } } },
    rainbow: { name: 'Rainbow glasses', f: (q, Y) => { for (const x of [22.2, 29.4]) { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU_; q.rect(x + Math.cos(a) * 3.5 - .5, Y(14.6) + Math.sin(a) * 3.5 - .5, 1.3, 1.3, RAINBOW[Math.floor(i / 4)]); } } q.rect(25.4, Y(13.6), 1, 1, '#ff6f91'); } }
  },
  h: {
    party: { name: 'Party hat', f: (q, Y) => { q.poly([[16, Y(4.5)], [22.5, Y(-11)], [30, Y(3)]], (x, y) => RAINBOW[near0((y * 1.2 + x * .6) / 3, 7)]); q.ball(22.5, Y(-11.5), 2.6, 2.6, ['#ffc4de', '#ffffff']); for (let i = 0; i < 5; i++) q.ball(16.5 + i * 3.3, Y(4.6 - i * .3), 1.7, 1.5, '#ffffff'); } },
    crown: { name: 'Crown', f: (q, Y) => { q.poly([[14, Y(4)], [12.5, Y(-6)], [18, Y(-1)], [23, Y(-9)], [28, Y(-1)], [33.5, Y(-6)], [32, Y(4)]], (x, y) => near0(x, 5) < 1 ? '#fff0a8' : '#ffc93c'); q.rect(14, Y(2), 18, 2.4, '#f0a020'); for (const [x, c] of [[16, 0], [22, 4], [28, 3]]) q.rect(x, Y(2), 2, 2, RAINBOW[c]); } },
    pirate: { name: 'Pirate hat', f: (q, Y) => { q.poly([[7, Y(5)], [10, Y(-1)], [16, Y(-5)], [23, Y(-9)], [30, Y(-5)], [36, Y(-1)], [39, Y(5)], [31, Y(2.5)], [23, Y(2)], [15, Y(2.5)]], '#352a48'); q.line(8, Y(4), 16, Y(1.6), 1, '#ffd23f'); q.line(30, Y(1.6), 38, Y(4), 1, '#ffd23f'); q.line(16, Y(1.6), 30, Y(1.6), 1, '#ffd23f'); q.ball(23, Y(-3.5), 2.8, 2.5, '#ffffff'); q.rect(21.5, Y(-4), 1, 1, '#352a48'); q.rect(24, Y(-4), 1, 1, '#352a48'); q.rect(22, Y(-1.5), 2, 1.4, '#ffffff'); } },
    wizard: { name: 'Wizard hat', f: (q, Y) => { q.poly([[14, Y(3)], [18, Y(-7)], [13, Y(-13)], [24, Y(-9)], [32, Y(3)]], '#6a3fc8'); q.ball(23, Y(3.5), 15, 2.6, ['#4f2aa0', '#6a3fc8', '#8a63e0']); q.rect(15, Y(0), 16, 2, '#ffd23f'); q.heart(20, Y(-5), '#ffe27a'); q.rect(25, Y(-3), 1.4, 1.4, '#ffe27a'); } },
    cap: { name: 'Baseball cap', f: (q, Y) => { q.ball(23, Y(4), 11, 9, ['#2f6fd0', '#4f9df0', '#7cc0ff'], (x, y) => y < Y(4)); q.poly([[27, Y(2)], [40, Y(3.6)], [40, Y(5.6)], [27, Y(4.6)]], '#ff6fa5'); q.rect(21.5, Y(-6), 2.4, 1.4, '#ff6fa5'); q.heart(25, Y(-1), '#ffffff'); } },
    bunny: { name: 'Bunny ears', f: (q, Y, sw) => { for (const x of [18, 27]) { q.ball(x - sw * .5, Y(-5), 3, 8.5, ['#e8d4ea', '#ffffff']); q.ball(x - sw * .5, Y(-4.5), 1.4, 6, '#ff9fcb'); } q.poly([[13, Y(6)], [16, Y(1.6)], [23, Y(.2)], [30, Y(1.6)], [32, Y(5)], [28, Y(3)], [18, Y(3)]], '#ffffff'); } },
    horn: { name: 'Unicorn horn', f: (q, Y) => { q.poly([[20.5, Y(3)], [25.5, Y(-13)], [27.5, Y(3)]], (x, y) => near0((y * 1.4 + x * .5) / 2.4, 2) ? '#ffd23f' : '#fff6c8'); [['#ff8fbd', 16], ['#a58bf0', 19.5], ['#ffffff', 23.5], ['#6fc8f5', 27.5], ['#ff8fbd', 31]].forEach(([c, x], i) => { q.ball(x, Y(3.4 - (i % 2)), 2.3, 2.1, c); q.rect(x - .5, Y(3 - (i % 2)), 1, 1, '#ffe27a'); }); } },
    cowboy: { name: 'Cowboy hat', f: (q, Y) => { q.poly([[15, Y(3)], [15.5, Y(-6)], [19, Y(-8)], [23, Y(-6)], [27, Y(-8)], [30.5, Y(-6)], [31, Y(3)]], (x, y) => near0(x + y, 7) < 1 ? '#c98a52' : '#b3733f'); q.rect(15, Y(-.4), 16, 2, '#ff6fa5'); q.poly([[6, Y(.5)], [11, Y(3)], [35, Y(3)], [40, Y(.5)], [36, Y(6)], [10, Y(6)]], '#9a5f32'); } },
    top: { name: 'Magic top hat', f: (q, Y) => { q.rect(15, Y(-11), 17, 14, x => near0(x, 6) < 2 ? '#4a3a66' : '#352a48'); q.rect(15, Y(-1.5), 17, 3, '#ff6fa5'); q.rect(10, Y(2.4), 27, 2.4, '#352a48'); q.ball(29, Y(-7), 2, 2, '#ffffff'); q.heart(21, Y(-7), '#ffe27a'); } },
    lolly: { name: 'Cupcake hat', f: (q, Y) => { q.poly([[13, Y(-1)], [33, Y(-1)], [31, Y(5)], [15, Y(5)]], x => near0(x / 2, 2) ? '#8fd4f5' : '#d9f2ff'); q.ball(23, Y(-3), 11.5, 4, ['#e87fb0', '#ffa9cd', '#ffd0e4']); q.ball(23, Y(-7.5), 7.5, 4, ['#e87fb0', '#ffa9cd', '#ffd0e4']); q.ball(23, Y(-12.5), 2.5, 2.5, ['#d9264f', '#ff5d7f']); [[15, -3], [20, -5], [27, -3], [25, -8], [30, -4], [20, -8.4]].forEach(([x, y], i) => q.rect(x, Y(y), 2, 1, RAINBOW[i + 1])); } }
  }
};
const rims = (q, Y, c, glass) => { for (const x of [22.2, 29.4]) for (let i = 0; i < 28; i++) { const a = i / 28 * TAU_; q.rect(x + Math.cos(a) * 3.5 - .5, Y(14.6) + Math.sin(a) * 3.5 - .5, 1.3, 1.3, c); } q.rect(25.4, Y(13.6), 1, 1, c); };
const LOCKED = ['c', 'g', 'h'].flatMap(k => Object.keys(WEAR[k]).filter(i => !WEAR[k][i].start).map(i => k + ':' + i)); // The 30 pieces to unlock
const wearable = w => { const o = { c: 'hearts', g: '', h: '' }; if (w && typeof w === 'object') for (const k of ['c', 'g', 'h']) if (typeof w[k] === 'string' && Object.hasOwn(WEAR[k], w[k])) o[k] = w[k]; return o; };
const dressed = (who, w) => { const c = WEAR.c[w.c], o = { ...(who === 'boy' ? BOY : GIRL), hero: true }; if (c.pat) o.pat = c.pat; if (c.cape) o.cape = c.cape; Object.assign(o, c[who]); if (w.g) o.specs = WEAR.g[w.g].f; if (w.h) o.hat = WEAR.h[w.h].f; return o; };

const runPose = (i, n, z) => { const t = i / n * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = z ? 4 : 7;
  return { f1: [22 + c * r, 46 - Math.max(0, s) * (z ? 2 : 6)], f2: [23 - c * r, 46 - Math.max(0, -s) * (z ? 2 : 6)], a1: z ? [33, 26 + s] : [21 - c * 8, 30 - Math.abs(c) * 2], a2: z ? [37, 24 - s] : [27 + c * 8, 30 - Math.abs(c) * 2], sway: (z ? 0 : 3) + s * .8, by: -Math.round(Math.abs(s) * 1), face: z ? 'smile' : 'smile' }; };

// ---------- Unicorn ----------
function unicorn(t, opt = {}) { // t is the phase 0..1
  const s = opt.s || 1, rb = opt.rainbow, W = 72, H = 62, a = t * Math.PI * 2;
  const body = ['#c9b3e6', '#e8dcf8', '#fff6ff', '#ffffff'];
  const rc = (v, x, y) => { const B = opt.bands || RAINBOW, c = B[((Math.floor((x * .9 + y * .55) / (opt.bands ? 7 : 5.2)) % B.length) + B.length) % B.length]; return v < .3 ? mix(c, '#8a4fc0', .28) : v > .68 ? mix(c, '#ffffff', .45) : mix(c, '#ffffff', .14); };
  const C = rb ? rc : body, flat = (v) => rb ? (x, y) => rc(v, x, y) : body[Math.floor(v * 4)];
  const mane = rb ? ['#fff3b0', '#ffd6ec', '#c9f0ff', '#ffffff', '#ffe27a', '#f3c9ff'] : RAINBOW;
  return make(W, H, p => {
    const leg = (x, y, ph, far) => { const k = Math.cos(a + ph), l = Math.max(0, Math.sin(a + ph)), kx = x + k * 4, ky = y + 7 - l * 2, fx = x + k * 7 - l * 3, fy = y + 13 - l * 4;
      p.line(x, y, kx, ky, 4, flat(far ? .1 : .6)); p.line(kx, ky, fx, fy, 3, flat(far ? .1 : .4)); p.rect(fx - 2, fy, 4, 2.4, far ? '#d98ab8' : '#ff9fcb'); };
    const wing = (x, y, far) => { const u = Math.sin(a) * 9; const f = far ? ['#b7a4e8', '#d9c8f6'] : ['#a9dcff', '#ffffff'];
      for (let i = 4; i >= 0; i--) { const tx = x - 15 + i * 2.6 - 2, ty = y - 15 + i * 3.6 + u * (1 - i * .12); p.poly([[x + 2, y + 1], [x - 2 + i, y - 4 + i], [tx, ty], [tx + 1 - i * .2, ty + 4.5], [x - 2, y + 4]], i % 2 ? f[0] : f[1]); }
      if (!far) p.ball(x, y, 3.6, 3, ['#ffc4e2', '#ffe3f1']); };
    wing(36, 29, true); leg(41, 41, 2.4, true); leg(23, 41, 1, true);
    for (let i = 0; i < 6; i++) { const y = 31 + i * 1.5; let x0 = 19, y0 = y; for (let k = 1; k <= 7; k++) { const x1 = 19 - k * 2.2, y1 = y + Math.sin(k * .7 + a) * 2.2 + k * (.5 + i * .22) - (k < 4 ? 2.4 : 0); p.line(x0, y0, x1, y1, 2.2, mane[i]); x0 = x1; y0 = y1; } }
    p.ball(31, 36, 14.5, 8.6, C); p.ball(42, 34, 7.5, 8, C);
    p.poly([[36, 34], [44, 17], [52, 21], [49, 37]], flat(.6));
    leg(44, 41, 0, false); leg(22, 40, 3.5, false);
    p.poly([[45, 16], [45, 9], [49, 14]], flat(.5)); p.ball(50, 19, 7, 6, C); p.ball(56.5, 22, 4.4, 3.7, rb ? (v => v > .6 ? '#ffe9f6' : '#ffc4e2') : ['#f2b6d6', '#ffd9ea', '#ffeaf5']);
    p.poly([[49, 13.5], [57, 2], [53.5, 15]], (x, y) => Math.floor((y * 1.4 + x * .5) / 2.2) % 2 ? '#ffd23f' : '#fff0a8');
    [[49, 11], [45, 13], [43, 17], [41, 21], [39, 25], [38, 29]].forEach(([x, y], i) => p.ball(x - Math.sin(a + i) * .8, y, 3.9, 3.6, [mix(mane[i], '#8a3f9c', .25), mane[i], mix(mane[i], '#ffffff', .35)]));
    p.rect(51.5, 17.5, 2.2, 4, '#4b2a6b'); p.rect(51.5, 17.5, 1, 1.3, '#fff'); p.rect(50, 22.5, 2.6, 1, '#ffa3c4'); p.rect(57.5, 21, 1, 1, '#b0608c'); p.rect(55.5, 24, 3, .8, '#b0608c');
    wing(31, 31, false);
  }, s);
}

// ---------- Small pink animals ----------
const PINKS = ['#d86f9e', '#f094bb', '#ffb3d0', '#ffd0e2'];
function pet(kind, hop) {
  return make(28, 28, p0 => {
    const p = { ball: (x, y, ...a) => p0.ball(x, y + 4, ...a), rect: (x, y, ...a) => p0.rect(x, y + 4, ...a), line: (a, b, c, d, t, k) => p0.line(a, b + 4, c, d + 4, t, k), poly: (P, c) => p0.poly(P.map(q => [q[0], q[1] + 4]), c) };
    const y = hop ? -2 : 0, d = '#5a2444', P = kind === 'puppy' ? ['#cf6a98', '#e889b0', '#ffa9c8', '#ffc4da'] : PINKS;
    if (kind === 'bunny') { p.ball(5, 16 + y, 2.6, 2.6, ['#ffe3ee', '#ffffff']); }
    if (kind === 'puppy') { p.line(6, 15 + y, 2, hop ? 8 : 11, 2, P[1]); }
    if (kind === 'kitten') { p.line(6, 17 + y, 3, 12 + y, 2, P[1]); p.line(3, 12 + y, hop ? 2 : 5, 7 + y, 2, P[2]); }
    if (kind === 'squirrel') { p.ball(5, 11 + y, 4.6, 7, P); p.ball(6, 7 + y, 3, 3, ['#ffc4da', '#ffe3ee']); }
    if (kind === 'mouse') { p.line(5, 18 + y, 1, 15 + y, 1, P[1]); p.line(1, 15 + y, 2, 10 + y, 1, P[1]); for (const x of [14, 21]) { p.ball(x, 6 + y, 3.6, 3.6, P); p.ball(x, 6.5 + y, 2, 2, '#ff8fb5'); } }
    if (kind === 'hamster') { for (const x of [14, 21]) p.ball(x, 7.5 + y, 2, 2, [P[0], P[1]]); }
    if (kind === 'chick') { p.poly([[17, 7 + y], [16, 3 + y], [18.5, 5 + y], [20, 2 + y], [20.5, 7 + y]], P[1]); }
    p.ball(11, 17 + y, 7, kind === 'hamster' ? 5.6 : 5, P); p.ball(18, 12 + y, kind === 'hamster' ? 6.6 : 5.8, 5.2, P);
    if (kind === 'chick') { p.poly([[13, 15 + y], [4, hop ? 9 + y : 14 + y], [7, 19 + y]], P[1]); }
    if (kind === 'bunny') for (const x of [14.5, 18.5]) { p.ball(x - (hop ? 2 : 0), 4 + y, 1.8, 5.2, P); p.rect(x - .5 - (hop ? 2 : 0), 2 + y, 1, 5, '#ff8fb5'); }
    if (kind === 'puppy') { p.ball(13.6, 12 + y, 2, 4.6, [P[0], '#d9749f']); p.ball(22.4, 11.5 + y, 1.6, 4, [P[0], '#d9749f']); }
    if (kind === 'kitten' || kind === 'squirrel') { p.poly([[13, 9 + y], [13.5, 4 + y], [17, 7.5 + y]], P[1]); p.poly([[19, 7.5 + y], [22.5, 4 + y], [23, 9 + y]], P[1]); }
    if (kind === 'hedgehog') { for (let i = 0; i < 6; i++) p.poly([[3 + i * 2.2, 15 + y - Math.sin(i / 2) * 2], [4 + i * 2.4, 6 + y + Math.abs(2.5 - i)], [8 + i * 2, 13 + y]], i % 2 ? '#b8508a' : '#d676a8'); p.ball(9.5, 15 + y, 6, 3.6, ['#b8508a', '#d676a8']); }
    if (hop) { p.rect(4, 19, 4, 2, P[1]); p.rect(15, 20, 4, 2, P[1]); } else { p.rect(6, 20, 5, 2, P[2]); p.rect(14, 20, 4, 2, P[2]); }
    p.rect(17, 11 + y, 1.6, 2.6, d); p.rect(21, 11 + y, 1.6, 2.6, d); p.rect(17, 11 + y, 1, 1, '#fff'); p.rect(21, 11 + y, 1, 1, '#fff');
    if (kind === 'chick') p.rect(21, 13.5 + y, 4, 2, '#ffb03a'); else p.rect(19, 14 + y, 2, 1, '#e0457e'); p.rect(15, 14 + y, 2, 1, '#ff86ad');
  });
}

// ---------- Party creeper ----------
function creeper(step, flash) {
  const r = rng(7), pal = ['#8fdcb4', '#a8ebc6', '#7fcfa6', '#c6f7db'];
  return make(26, 46, p => {
    const tex = (x, y, w, h) => { for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) { const k = r(); p.rect(x + i, y + j, 2, 2, flash ? (k > .5 ? '#ffffff' : '#fff0c8') : k > .93 ? RAINBOW[Math.floor(r() * 7)] : pal[Math.floor(k * 4)]); } };
    p.poly([[8, 11], [13, 1], [18, 11]], (x, y) => Math.floor((y + x * .6) / 2.4) % 2 ? '#ff7fb6' : '#ffe27a'); p.ball(13, 2, 2, 2, flash ? '#ff5d3a' : '#ffffff');
    tex(5, 11, 16, 14); tex(8, 25, 10, 12);
    const a = step ? 1 : 0; tex(5 - a, 37 - a, 7, 6); tex(14 + a, 36 + a, 7, 6);
    const d = '#2d4a4a';
    p.rect(8, 15, 3, 4, d); p.rect(15, 15, 3, 4, d); p.rect(8, 15, 1, 1, '#fff'); p.rect(15, 15, 1, 1, '#fff'); p.rect(7, 13, 3, 1, d); p.rect(16, 13, 3, 1, d);
    for (let i = 0; i < 4; i++) p.rect(9 + i * 2, i % 2 ? 21 : 22, 2, 1, d);
    p.rect(6, 20, 2, 1, '#ff9fb0'); p.rect(18, 20, 2, 1, '#ff9fb0');
  });
}

// ---------- Scenery ----------
function block(g, x, y, w, h, c, r, hi = '#ffffff', lo = '#b04a86') {
  g.fillStyle = mix(c, lo, .45); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle = c; g.fillRect(x, y, w, h);
  for (let i = 0; i < w * h / 16; i++) { g.fillStyle = r() > .5 ? mix(c, hi, .28) : mix(c, lo, .14); g.fillRect(x + 2 * Math.floor(r() * w / 2), y + 2 * Math.floor(r() * h / 2), 2, 2); }
  g.fillStyle = mix(c, hi, .5); g.fillRect(x, y, w, 3); for (let i = 0; i < w; i += 4) if (r() > .4) g.fillRect(x + i, y + 3, 3, 2);
  g.fillStyle = mix(c, lo, .22); g.fillRect(x + w - 3, y + 3, 3, h - 3); g.fillRect(x, y + h - 3, w, 3);
}
function tree(seed, c = '#f9a9cb') {
  return paint(126, 140, g => {
    const r = rng(seed), W = 63;
    for (let y = 62; y < 140; y++) { const f = y > 124 ? (y - 124) * .6 : 0, w = 8 + f + (y < 80 ? (80 - y) * .1 : 0), x0 = Math.round(W - w), x1 = Math.round(W + w);
      for (let x = x0; x <= x1; x++) { const e = x === x0 || x === x1; g.fillStyle = e ? '#3d2026' : ['#6b4030', '#7d4d38', '#8d5b42', '#5c3529'][(Math.floor((x + Math.sin(y * .2) * 1.5) / 3) + (r() > .86 ? 1 : 0) + 8) % 4]; g.fillRect(x, y, 1, 1); } }
    g.fillStyle = '#5c3529'; for (let i = 0; i < 22; i++) { g.fillRect(W + 6 + i, 84 - i, 5, 5); g.fillRect(W - 11 - i, 92 - i, 5, 5); }
    const B = [[12, 30, 40, 40, -.16], [66, 28, 42, 42, -.16], [34, 6, 50, 44, -.05], [2, 46, 34, 30, 0], [82, 48, 34, 28, 0], [22, 18, 34, 34, .08], [60, 16, 34, 32, .08], [30, 42, 30, 28, .12], [58, 44, 32, 28, .1], [44, 30, 28, 26, .2], [12, 62, 24, 18, .06], [76, 66, 24, 18, .06]];
    for (const [x, y, w, h, t] of B) { const j = Math.floor(r() * 5) - 2; block(g, x + j + 4, y + Math.floor(r() * 4), w, h, t < 0 ? mix(c, '#d9679f', -t * 2) : mix(c, '#ffffff', t), r); }
  });
}
function lolly(r, pal, stick) {
  const S = r * 2 + 4;
  return make(S, S + stick, p => {
    p.rect(r + 1, r * 2, 3, stick + 3, (x, y) => Math.floor((y + x) / 4) % 2 ? '#ffffff' : '#ff9fc4');
    p.ball(r + 2, r + 2, r, r, (v, x, y) => { const X = x - r - 1.5, Y = y - r - 1.5, d = Math.hypot(X, Y), a = Math.atan2(Y, X); const k = Math.floor(((a / Math.PI / 2 * pal.length + d / r * pal.length * .9) % pal.length + pal.length) % pal.length); return v > .78 ? mix(pal[k], '#ffffff', .4) : v < .25 ? mix(pal[k], '#b04a86', .2) : pal[k]; });
  });
}
const candyBar = (w, c) => make(w + 2, 16, p => {
  p.rect(1, 1, w, 13, mix(c, '#7a2a6a', .28));
  p.rect(1, 1, w, 9, (x, y) => { const k = (x + y) % 16; return k < 5 ? '#ffffff' : k < 6 ? mix(c, '#ffffff', .5) : c; }); p.rect(1, 1, w, 2, (x, y) => (x + y) % 16 < 6 ? '#ffffff' : mix(c, '#ffffff', .55));
  for (const [x, y] of [[0, 0], [w + 1, 0], [1, 1], [w, 1], [1, 13], [w, 13]]) p.d[y * p.w + x] = null;
});
const cloud = (seed, w, c = '#ffffff', lo = '#bfe0f7') => paint(w + 8, Math.round(w * .5) + 6, g => {
  const r = rng(seed), h = Math.round(w * .5), B = []; B.push([2, h * .55, w, h * .38]); B.push([w * .18, h * .28, w * .42, h * .5]); B.push([w * .42, h * .08, w * .34, h * .6]); B.push([w * .68, h * .38, w * .24, h * .4]);
  const q = v => Math.round(v / 3) * 3 + 1;
  for (const k of [0, 1, 2]) for (const [x, y, a, b] of B) { g.fillStyle = [mix(lo, '#7fa8dd', .45), lo, c][k]; const e = k === 0 ? 1 : 0; g.fillRect(q(x) - e, q(y) - e, q(a) + 2 * e, q(b) + 2 * e - (k === 2 ? 5 : 0)); }
  g.fillStyle = mix(c, lo, .35); for (let i = 0; i < w / 5; i++) { const b = B[Math.floor(r() * 4)]; g.fillRect(q(b[0] + r() * (b[2] - 6)), q(b[1] + b[3] * .5), 6, 2); }
});
const rainbow = (R, band) => paint(R * 2, R, g => {
  for (let y = 0; y < R; y += 3) for (let x = 0; x < R * 2; x += 3) { const d = R - Math.hypot(x + 1.5 - R, y + 1.5 - R), k = Math.floor(d / band); if (k >= 0 && k < 7) { g.fillStyle = RAINBOW[k]; g.fillRect(x, y, 3, 3); } }
});
const STARP = (x, y, R, r) => Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r : R, t = -Math.PI / 2 + i * Math.PI / 5; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; });
const star = (R, c) => make(R * 2 + 4, R * 2 + 4, p => { p.poly(STARP(R + 2, R + 2, R, R * .48), (x, y) => x + y < R * 2 ? mix(c, '#ffffff', .55) : c); });
const balloon = c => make(20, 36, p => { p.ball(10, 11, 8, 9.5, [mix(c, '#7a2a8a', .3), c, c, mix(c, '#ffffff', .35)]); p.rect(6, 5, 2, 4, '#ffffff'); p.poly([[8, 22], [10, 19], [12, 22]], c); for (let i = 0; i < 12; i++) p.rect(9.5 + Math.sin(i * .6), 22 + i, 1, 1, '#ffffff'); }, 1, .4);
const candy = c => make(18, 12, p => { p.poly([[1, 2], [6, 5], [6, 7], [1, 10]], mix(c, '#ffffff', .4)); p.poly([[17, 2], [12, 5], [12, 7], [17, 10]], mix(c, '#ffffff', .4)); p.ball(9, 6, 4.4, 4.4, (v, x, y) => Math.floor((x + y) / 2.5) % 2 ? '#ffffff' : c); });
const heartSpr = (c, full = true) => make(13, 12, p => { const a = full ? c : '#8d6a86'; p.ball(4, 4.2, 3.2, 3.2, a); p.ball(9, 4.2, 3.2, 3.2, a); p.poly([[1, 5], [12, 5], [6.5, 11]], a); if (full) p.rect(3, 2.5, 2, 2, '#ffffff'); });
const cane = () => make(20, 54, p => { const c = (x, y) => Math.floor((x + y) / 4) % 2 ? '#ffffff' : '#ff6f9f'; p.rect(13, 8, 4, 45, c); for (let i = 0; i <= 20; i++) { const t = Math.PI + i / 20 * Math.PI; p.line(9 + Math.cos(t) * 6, 9 + Math.sin(t) * 7, 9 + Math.cos(t) * 6, 9 + Math.sin(t) * 7, 4, c); } });
const cupcake = () => make(26, 28, p => { p.poly([[4, 15], [22, 15], [19, 27], [7, 27]], x => Math.floor(x / 2) % 2 ? '#8fd4f5' : '#c9ecff'); p.ball(13, 13, 10, 5, ['#e87fb0', '#ffa9cd', '#ffd0e4']); p.ball(13, 8, 7, 4.5, ['#e87fb0', '#ffa9cd', '#ffd0e4']); p.ball(13, 3.5, 2.5, 2.5, ['#d9264f', '#ff5d7f']); [[7, 12], [11, 14], [17, 11], [14, 8], [9, 7]].forEach(([x, y], i) => p.rect(x, y, 2, 1, RAINBOW[i + 1])); });
const gumdrop = c => make(18, 16, p => { p.ball(9, 9, 7.5, 7.5, [mix(c, '#7a2a8a', .25), c, c, mix(c, '#ffffff', .4)]); p.rect(1, 13, 16, 3, null); [[5, 6], [9, 4], [12, 8], [6, 10], [10, 11]].forEach(([x, y]) => p.rect(x, y, 1, 1, '#ffffff')); });
const house = () => make(112, 108, p => {
  p.rect(20, 48, 72, 56, (x, y) => (Math.floor(x / 6) + Math.floor(y / 5)) % 2 ? '#d99a62' : '#e0a56d');
  p.rect(78, 14, 10, 26, (x, y) => Math.floor((x + y) / 4) % 2 ? '#fff' : '#ff6f9f'); p.ball(83, 13, 8, 4, ['#f2d6ea', '#ffffff']);
  p.poly([[8, 56], [56, 10], [104, 56]], (x, y) => { const k = Math.floor(y / 7); return (Math.floor((x + (k % 2) * 5) / 10) + k) % 3 === 0 ? '#ff8fbd' : (Math.floor((x + (k % 2) * 5) / 10) + k) % 3 === 1 ? '#ffb5d6' : '#f7a0ca'; });
  p.line(8, 55, 56, 9, 5, '#ffffff'); p.line(56, 9, 104, 55, 5, '#ffffff');
  for (let i = 0; i < 12; i++) p.ball(12 + i * 8, 57, 4.5, 3 + (i * 7 % 4), '#ffffff');
  for (const x of [17, 89]) p.rect(x, 56, 6, 48, (X, y) => Math.floor((X + y) / 5) % 2 ? '#fff' : '#6fc8f5');
  p.rect(46, 72, 20, 32, '#8a4f34'); p.ball(56, 72, 10, 9, ['#8a4f34']); p.rect(48, 74, 16, 30, x => Math.floor(x / 4) % 2 ? '#b0653f' : '#c0764c'); p.ball(56, 74, 6, 5, ['#ffe27a', '#fff3b8']); p.ball(61, 89, 1.6, 1.6, '#ffe04a');
  for (const x of [28, 72]) { p.rect(x - 1, 68, 14, 16, '#ffffff'); p.rect(x + 1, 70, 10, 12, '#ffe98a'); p.rect(x + 5, 70, 2, 12, '#fff'); p.rect(x + 1, 75, 10, 2, '#fff'); }
  p.ball(56, 36, 8, 8, ['#ffffff']); p.ball(56, 36, 6, 6, (v, x, y) => RAINBOW[Math.floor((Math.atan2(y - 36, x - 56) / 6.283 + .5) * 6.99)]);
  [[26, 92], [34, 97], [74, 95], [82, 90], [42, 64], [68, 64]].forEach(([x, y], i) => p.ball(x, y, 2.6, 2.6, [RAINBOW[i], mix(RAINBOW[i], '#ffffff', .4)]));
});
const storm = mad => make(64, 40, p => {
  const c = mad ? ['#57407f', '#7357a3', '#8f70c4', '#a98bdc'] : ['#8877b0', '#a594cc', '#bfb0e0', '#d6caf0'];
  p.ball(16, 24, 13, 10, c); p.ball(46, 24, 14, 11, c); p.ball(31, 17, 15, 14, c); p.rect(10, 26, 44, 8, c[1]);
  p.rect(22, 18, 5, 5, '#fff'); p.rect(37, 18, 5, 5, '#fff'); p.rect(24, 20, 2, 3, '#3a2460'); p.rect(38, 20, 2, 3, '#3a2460'); p.line(20, 15, 27, 18, 2, '#3a2460'); p.line(44, 15, 37, 18, 2, '#3a2460');
  if (mad) { p.rect(27, 27, 10, 4, '#3a2460'); p.rect(29, 27, 2, 1.4, '#fff'); p.rect(33, 27, 2, 1.4, '#fff'); } else p.rect(28, 28, 8, 1.4, '#3a2460');
});
const moon = () => paint(44, 44, g => { for (let y = 0; y < 44; y += 2) for (let x = 0; x < 44; x += 2) { const d = Math.hypot(x - 21, y - 21); if (d < 21) { g.fillStyle = d > 19 ? '#ffe9b0' : '#fff8d8'; g.fillRect(x, y, 2, 2); } } g.fillStyle = '#f3dfae'; [[10, 12, 6], [26, 8, 4], [28, 26, 8], [14, 28, 5]].forEach(([x, y, s]) => g.fillRect(x, y, s, s)); });
const dirt = seed => paint(16, 16, g => { const r = rng(seed); g.fillStyle = '#94604a'; g.fillRect(0, 0, 16, 16); for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) { const k = r(); if (k < .62) { g.fillStyle = k < .2 ? '#845340' : k < .4 ? '#a36d53' : k < .55 ? '#8c5a45' : '#b07a5d'; g.fillRect(x, y, 2, 2); } } if (r() > .45) { g.fillStyle = RAINBOW[Math.floor(r() * 7)]; g.fillRect(2 + 2 * Math.floor(r() * 5), 4 + 2 * Math.floor(r() * 5), 4, 2); } });
const grass = seed => paint(16, 18, g => { const r = rng(seed); for (let x = 0; x < 16; x += 2) { const h = 8 + 2 * Math.floor(r() * 3); g.fillStyle = '#5d9c4c'; g.fillRect(x, 4, 2, h + 2); g.fillStyle = '#7cc05e'; g.fillRect(x, 4, 2, h - 2); g.fillStyle = r() > .5 ? '#a2da78' : '#93d06d'; g.fillRect(x, 4, 2, 4); if (r() > .6) { g.fillStyle = '#8acb66'; g.fillRect(x, 2, 2, 2); } } });
const flower = c => paint(7, 10, g => { g.fillStyle = '#5d9c4c'; g.fillRect(3, 5, 1, 5); g.fillStyle = c; g.fillRect(1, 2, 5, 3); g.fillRect(2, 1, 3, 5); g.fillStyle = '#ffe27a'; g.fillRect(3, 3, 1, 1); });
const tinted = (c, col, a) => paint(c.width, c.height, g => { g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); });

// ---------- Parts 4 and 5 ----------
// The rainbow dog. wings: false when small, true after the magic tea
function dog(t, wings, s = 1) {
  const a = t * TAU_, bands = ['#ff6f7f', '#ff9a4d', '#ffd84f', '#ffb04d'];
  const C = (v, x, y) => { const c = bands[((Math.floor((x * .8 + y * .6) / 6) % 4) + 4) % 4]; return v < .3 ? mix(c, '#a03a7a', .25) : v > .68 ? mix(c, '#ffffff', .45) : c; }, F = v => (x, y) => C(v, x, y);
  return make(66, 54, p => {
    const leg = (x, y, ph, far) => { const k = wings ? Math.cos(a + ph) : 0, fx = x + k * 5, fy = y + 11 - Math.max(0, Math.sin(a + ph)) * (wings ? 3 : 0); p.line(x, y, fx, fy, 5, F(far ? .1 : .5)); p.rect(fx - 3, fy, 7, 2.6, far ? '#f2c6a0' : '#fff3d8'); };
    const wing = (x, y, far) => { const u = Math.sin(a) * 9, f = far ? ['#4f9fe0', '#7cc0f2'] : ['#6fb8f5', '#b5defc']; for (let i = 4; i >= 0; i--) { const tx = x - 16 + i * 2.8, ty = y - 15 + i * 3.8 + u * (1 - i * .12); p.poly([[x + 2, y + 1], [x - 2 + i, y - 4 + i], [tx, ty], [tx + 1, ty + 5], [x - 2, y + 4]], f[i % 2]); } if (!far) p.ball(x, y, 3.6, 3, ['#8fd0fa', '#d6eeff']); };
    if (wings) wing(33, 25, true); leg(38, 38, 2.4, true); leg(20, 38, 1, true);
    const w = Math.sin(a * 2) * 3; p.line(14, 30, 7, 24 + w, 5, F(.5)); p.line(7, 24 + w, 5, 16 + w, 4, F(.8));
    p.ball(28, 33, 15, 8.4, C); p.ball(39, 31, 8, 8, C); leg(41, 38, 0, false); leg(18, 38, 3.5, false);
    p.ball(46, 18, 10.5, 9.5, C); p.ball(54, 22, 6, 4.6, ['#ffdca8', '#fff0d0', '#fff8e6']); p.ball(58.5, 19, 2.4, 2, ['#5a2444', '#8a4a6a']);
    p.ball(38.5, 18, 3.6, 8.6, [mix(bands[0], '#a03a7a', .3), bands[0], mix(bands[0], '#ffffff', .2)]);
    p.rect(47, 14, 2.4, 4.4, '#4a2444'); p.rect(47, 14, 1, 1.4, '#fff'); p.rect(53, 14, 2, 4, '#4a2444'); p.rect(53, 14, 1, 1.4, '#fff'); p.rect(45, 20, 3, 1.4, '#ff9fb0'); p.rect(53, 25, 4, 1, '#b04a6a'); p.rect(54, 26, 2.4, 2, '#ff7f9f');
    p.line(38, 27, 44, 28.5, 2.4, '#b48cf2'); p.ball(43, 30.5, 2, 2, ['#ffc93c', '#fff0a8']);
    if (wings) wing(28, 27, false);
  }, s);
}
const TAU_ = Math.PI * 2;
function ghost(t, pal, o = {}, s = 1) {
  return make(o.crown ? 48 : 30, o.crown ? 60 : 34, p => {
    const k = o.crown ? 1.55 : 1, dy = o.crown ? 11 : 0, B = (x, y, a, b, c) => p.ball(x * k, y * k + dy, a * k, b * k, c), Rr = (x, y, w, h, c) => p.rect(x * k, y * k + dy, w * k, h * k, c);
    const col = (v, x, y) => { const c = o.two ? mix('#ff9fd0', '#8fcbff', Math.min(1, Math.max(0, (y - dy) / 44))) : pal; return v < .28 ? mix(c, '#7a5ac0', .25) : v > .62 ? mix(c, '#ffffff', .6) : mix(c, '#ffffff', .25); };
    B(15, 13, 11, 11, col); Rr(4, 13, 22, 11, (x, y) => col(x < 8 * k ? .2 : .5, x, y)); for (let i = 0; i < 4; i++) B(6.7 + i * 5.5, 24 + Math.sin(t * TAU_ + i * 1.6) * 1.6, 2.9, 4, (v, x, y) => col(.5, x, y));
    B(3.5, 18, 2.6, 3, col); B(26.5, 18, 2.6, 3, col);
    Rr(10, 10, 3, 5, '#4a2a78'); Rr(18, 10, 3, 5, '#4a2a78'); Rr(10, 10, 1, 1.6, '#fff'); Rr(18, 10, 1, 1.6, '#fff'); Rr(7, 16, 3, 1.4, '#ff8fc0'); Rr(21, 16, 3, 1.4, '#ff8fc0');
    if (o.sad) Rr(13.5, 18.4, 4, 1, '#4a2a78'); else { Rr(13, 17, 5, 2, '#4a2a78'); Rr(14, 18.4, 3, 1, '#ff8fb0'); }
    if (o.crown) { p.poly([[13, 16], [10, 3], [17, 9], [23, 0], [30, 9], [37, 3], [34, 16]], '#ffd84a'); p.rect(13, 13, 21, 3, '#ffb93a'); [[16, 0], [22, 4], [28, 5]].forEach(([x, c]) => p.rect(x, 13, 3, 3, RAINBOW[c])); }
  }, s);
}
const cup = () => make(18, 15, p => { p.ball(13.5, 7, 3, 3, '#8fd4f5'); p.ball(13.5, 7, 1.4, 1.4, null); p.poly([[2, 3], [14, 3], [12, 12], [4, 12]], (x, y) => x < 5 ? '#ffc4de' : '#fff4fa'); p.rect(2, 3, 12, 1.4, '#c4743c'); p.heart(6, 6, '#ff5d8f'); p.rect(1, 12, 14, 1.4, '#8fd4f5'); });
const teaTable = () => make(130, 60, p => {
  p.rect(12, 30, 4, 28, '#b0653f'); p.rect(112, 30, 4, 28, '#b0653f'); p.rect(4, 26, 120, 5, '#ffffff');
  p.rect(4, 30, 120, 8, (x, y) => (Math.floor(x / 6) + Math.floor(y / 4)) % 2 ? '#ffb5d6' : '#ffffff'); for (let i = 0; i < 13; i++) p.ball(9 + i * 9.2, 38, 4.6, 4, i % 2 ? '#ffb5d6' : '#ffffff');
  p.ball(64, 17, 12, 9, ['#8f7ae0', '#b79cf5', '#d6c6ff']); p.rect(58, 6, 12, 3, '#d6c6ff'); p.ball(64, 5, 2.4, 2.4, '#ffd84a'); p.line(75, 17, 84, 9, 3, '#b79cf5'); p.line(53, 12, 46, 14, 2, '#b79cf5'); p.line(46, 14, 50, 22, 2, '#b79cf5'); p.heart(62, 15, '#ffe27a');
  for (const x of [22, 100]) { p.rect(x - 11, 24, 22, 2, '#8fd4f5'); p.rect(x - 9, 16, 18, 8, '#ffd9a0'); p.rect(x - 9, 15, 18, 4, '#ff8fbd'); p.rect(x - 6, 9, 12, 7, '#fff0d8'); p.rect(x - 6, 8, 12, 3, '#c9a5ff'); p.ball(x, 5, 2.4, 2.4, ['#d9264f', '#ff5d7f']); }
  for (const x of [38, 88]) { p.rect(x, 19, 8, 6, '#ffffff'); p.rect(x, 19, 8, 1.4, '#c4743c'); p.rect(x + 8, 20, 2, 3, '#ffffff'); }
});
const bigStar = mood => make(128, 124, p => {
  p.poly(STARP(64, 66, 62, 35), (x, y) => { const d = Math.hypot(x - 50, y - 48); return d < 26 ? '#fff3a0' : d < 46 ? '#ffe35c' : d < 62 ? '#ffd23f' : '#f7b530'; });
  for (const x of [50, 72]) { p.rect(x, 54, 7, 12, '#5a3050'); p.rect(x + 1, 55, 3, 4, '#fff'); p.ball(x + (x < 60 ? -5 : 12), 71, 5, 3, '#ffa37f'); }
  if (mood) { p.ball(64.5, 73, 7, 7, '#a8324e', (x, y) => y > 72); p.ball(64.5, 78, 4, 2.4, '#ff8fa5'); } else for (let i = -5; i <= 5; i++) p.rect(64 + i, 75 - i * i * .12, 1.4, 2, '#a8324e');
});
const starHouse = () => make(120, 116, p => {
  p.poly(STARP(60, 62, 58, 33), (x, y) => ['#ffc2dd', '#bfe2ff', '#fff0b0', '#d9c6ff'][Math.floor((Math.atan2(y - 62, x - 60) / TAU_ + 1.05) * 8) % 4]);
  p.rect(36, 62, 48, 46, (x, y) => (Math.floor(x / 8) + Math.floor(y / 6)) % 2 ? '#fff6fb' : '#ffe6f2'); p.poly([[30, 64], [60, 36], [90, 64]], (x, y) => Math.floor(y / 5) % 2 ? '#c9b3ff' : '#dccbff');
  p.ball(60, 88, 9, 9, ['#8fc8ff']); p.rect(51, 88, 18, 20, '#8fc8ff'); p.ball(65, 98, 1.6, 1.6, '#ffd84a'); for (const x of [39, 72]) { p.rect(x, 74, 10, 10, '#fff0a0'); p.rect(x + 4, 74, 1.6, 10, '#fff'); p.rect(x, 78, 10, 1.6, '#fff'); } p.poly(STARP(60, 54, 7, 3.4), '#ffe04a');
});
const castle = (pal = ['#a8c8ff', '#b9b0f5', '#ffc2e0', '#ff9fd0', '#7fbcff'], s = 1) => make(170, 150, p => {
  const wall = (x, y, w, h, c) => { p.rect(x, y, w, h, (X, Y) => (Math.floor((X + (Math.floor(Y / 6) % 2) * 5) / 10) + Math.floor(Y / 6)) % 3 === 0 ? mix(c, '#ffffff', .4) : c); for (let i = 0; i < w; i += 10) p.rect(x + i, y - 5, 6, 6, mix(c, '#ffffff', .3)); };
  const roof = (x, y, w, h, c) => { p.poly([[x - w / 2, y], [x, y - h], [x + w / 2, y]], (X, Y) => Math.floor(Y / 5) % 2 ? c : mix(c, '#ffffff', .25)); p.line(x, y - h, x, y - h - 9, 1.4, '#7a5ac0'); p.poly([[x + 1, y - h - 9], [x + 10, y - h - 6], [x + 1, y - h - 3]], '#ffe27a'); };
  wall(60, 48, 50, 100, pal[0]); roof(85, 46, 62, 32, pal[3]); wall(14, 74, 32, 74, pal[1]); roof(30, 70, 42, 34, pal[4]); wall(124, 74, 32, 74, pal[1]); roof(140, 70, 42, 34, pal[4]); wall(40, 96, 90, 52, pal[2]);
  p.ball(85, 120, 14, 14, '#6a4ab0'); p.rect(71, 120, 28, 30, '#6a4ab0'); for (let i = 0; i < 4; i++) p.rect(74 + i * 7, 108, 2, 42, '#ffd84a');
  for (const [x, y] of [[26, 90], [136, 90], [80, 66]]) { p.ball(x + 5, y, 5, 5, '#fff3a0'); p.rect(x, y, 10, 11, '#fff3a0'); p.rect(x + 4, y - 4, 2, 15, '#7a5ac0'); }
}, s);
const jaw = c => make(34, 34, p => p.ball(17, 17, 15, 15, (v, x, y) => { const b = [c, '#ffffff', mix(c, '#ffffff', .5)][Math.floor((y + Math.sin(x * .2) * 3) / 5) % 3]; return v < .25 ? mix(b, '#5a2a8a', .35) : v > .8 ? '#ffffff' : b; }));
const ring = front => { const q = new Px(34, 72); for (let i = 0; i < 700; i++) { const t = i / 700 * TAU_, c = Math.cos(t); if (front ? c > 0 : c <= 0) for (let b = 0; b < 7; b++) q.rect(17 + c * (15 - b * .7), 36 + Math.sin(t) * (34 - b * 1.1), 1, 1, RAINBOW[b]); } return q.canvas(); };

// ---------- The grey magic (parts 6 to 15) ----------
const ICE = { hair: ['#2f6fb8', '#4f97dc', '#7fc0f5', '#b8e4ff'], skin: ['#6fa8dc', '#94c8f2', '#bfe4ff'], dress: ['#2f7fd0', '#58a8f0', '#9fd8ff'], hearts: ['#ffffff', '#d8f4ff', '#ffffff'], shoe: '#2f6fb8', belt: '#ffffff', eye: '#1a3f78', zombie: true, queen: true };
function tiger(t, s = 1) {
  const a = t * TAU_, C = (v, x, y) => { const c = RAINBOW[near0((x * .8 + y * .5) / 7, 7)], st = near0(x * .9 - y * .25, 9) < 2 && v > .2; return st ? '#5a2f78' : v < .3 ? mix(c, '#7a3f9a', .28) : v > .7 ? mix(c, '#ffffff', .5) : mix(c, '#ffffff', .12); }, F = v => (x, y) => C(v, x, y);
  return make(80, 54, p => {
    const leg = (x, y, ph, far) => { const k = Math.cos(a + ph), l = Math.max(0, Math.sin(a + ph)), fx = x + k * 7, fy = y + 12 - l * 5; p.line(x, y, x + k * 3, y + 6, 6, F(far ? .1 : .5)); p.line(x + k * 3, y + 6, fx, fy, 5, F(far ? .1 : .5)); p.rect(fx - 3, fy, 8, 3, far ? '#e8cfe8' : '#ffffff'); };
    leg(50, 37, 2.4, true); leg(24, 37, 1, true);
    let x0 = 15, y0 = 30; for (let k = 1; k <= 8; k++) { const x1 = 15 - k * 1.5, y1 = 30 - k * 2.6 + Math.sin(k * .6 + a) * 2; p.line(x0, y0, x1, y1, 4, k > 6 ? '#5a2f78' : RAINBOW[k % 7]); x0 = x1; y0 = y1; }
    p.ball(34, 32, 20, 9.5, C); p.ball(50, 30, 9, 9, C); p.ball(33, 38, 13, 3, ['#ffe6f4', '#ffffff']); leg(53, 37, 0, false); leg(21, 37, 3.5, false);
    for (const x of [52, 66]) { p.ball(x, 9, 3.8, 3.8, C); p.ball(x, 9.6, 1.9, 1.9, '#ffb5d6'); }
    p.ball(60, 19, 12, 10.5, C); p.ball(65, 24, 7.4, 5, ['#ffe6f4', '#ffffff']); p.ball(67, 21, 2.4, 1.7, '#ff6fa5');
    p.rect(57, 15, 3, 4.4, '#3a2050'); p.rect(57, 15, 1, 1.5, '#fff'); p.rect(67, 14, 2.4, 4, '#3a2050'); p.rect(67, 14, 1, 1.5, '#fff'); p.rect(64, 26.4, 7, 1, '#a8326e'); p.rect(66, 27.4, 1.4, 1.6, '#ffffff'); for (const [x, y, w] of [[57, 9, 1.6], [60, 8, 1.6], [63, 9, 1.6], [50, 19, 4], [50, 22.5, 4]]) p.rect(x, y, w, w > 2 ? 1.4 : 3.6, '#5a2f78');
  }, s);
}
const gummy = (c, f) => make(34, 38, p => {
  const C = [mix(c, '#5a1a5a', .35), c, mix(c, '#ffffff', .2), mix(c, '#ffffff', .5)], k = f ? 2 : 0;
  p.ball(11 - k, 33, 4.6, 4, C); p.ball(21 + k, 33 - k, 4.6, 4, C); p.ball(16, 25, 9, 9, C); p.ball(9, 6, 3.6, 3.6, C); p.ball(23, 6, 3.6, 3.6, C); p.ball(16, 12, 10, 9, C); p.ball(7, 23 + k, 3.4, 4.4, C); p.ball(25, 22 - k, 3.4, 4.4, C); p.ball(16, 26, 4.6, 5, C.slice(2));
  const d = '#3a1438'; p.line(10, 7.5, 15, 10, 1.6, d); p.line(23, 7.5, 18, 10, 1.6, d); p.rect(12, 10, 2, 3, d); p.rect(19, 10, 2, 3, d); p.rect(11, 15.4, 11, 3, d); for (let i = 0; i < 4; i++) p.rect(12 + i * 2.6, 15.4, 1.3, 1.6, '#ffffff'); p.rect(10, 20, 2, 4, '#ffffff');
});
const fish = (c, s = 1, pal) => make(32, 20, p => { p.poly([[1, 3], [10, 10], [1, 17], [4, 10]], mix(c, '#5a2a8a', .2)); p.poly([[14, 5], [19, 0], [22, 5]], mix(c, '#5a2a8a', .2)); p.ball(19, 10, 11, 6.6, pal ? (v, x, y) => v > .75 ? '#ffffff' : RAINBOW[near0(x / 3.2, 7)] : [mix(c, '#5a2a8a', .3), c, c, mix(c, '#ffffff', .5)]); p.rect(24, 7, 2, 3, '#3a2050'); p.rect(24, 7, 1, 1, '#fff'); p.rect(26, 12, 3, 1, '#3a2050'); for (const x of [14, 18]) p.rect(x, 9, 1, 3, '#ffffff'); }, s);
// Candy swords. Nobody gets really hurt: only hearts and stars fly out
const sword = pal => make(12, 32, p => { p.poly([[6, 1], [9, 6], [9, 21], [3, 21], [3, 6]], (x, y) => x < 5 ? '#ffffff' : pal[near0(y / 3, pal.length)]); p.rect(1, 21, 10, 2.4, '#ffd23f'); p.rect(4.6, 23, 3, 7, '#b0653f'); p.heart(4.6, 10, '#ffffff'); });
const turned = s => paint(s.height, s.width, g => { g.translate(s.height, 0); g.rotate(Math.PI / 2); g.drawImage(s, 0, 0); });
const blaster = () => make(26, 18, p => { p.rect(2, 4, 16, 6, (x, y) => RAINBOW[near0(x / 2.6, 7)]); p.rect(5, 10, 5, 6, '#8a63e0'); p.ball(20, 7, 4.4, 4.4, ['#ffc93c', '#ffe98a']); p.ball(21, 7, 2, 2, '#ffffff'); p.ball(7, 4, 3, 2.6, '#ff8fbd'); p.rect(11, 10, 2, 3, '#5a2f78'); });
const chest = open => make(44, 38, p => { const w = (x, y) => near0(y, 6) < 1 ? '#8a4f34' : '#b8743f'; if (open) { p.rect(5, 2, 34, 9, '#8a4f34'); p.rect(7, 11, 30, 6, '#fff3a0'); } else p.ball(22, 18, 18, 10, w, (x, y) => y < 18); p.rect(4, 17, 36, 18, w); for (const x of [4, 21, 37]) p.rect(x, 17, 3, 18, '#ffd23f'); p.rect(4, 17, 36, 2, '#ffd23f'); p.rect(19, 19, 7, 6, '#ffe98a'); p.heart(21, 21, '#ff5d8f'); });
const potion = c => make(18, 24, p => { p.rect(6, 1, 6, 3, '#b0653f'); p.rect(7, 4, 4, 5, '#dff4ff'); p.ball(9, 15, 7, 7, (v, x, y) => y < 12 ? '#dff4ff' : Array.isArray(c) ? c[near0((x + Math.sin(y) * 2) / 2.4, c.length)] : v > .7 ? mix(c, '#ffffff', .5) : c); p.rect(5, 12, 2, 2, '#ffffff'); });
const flour = pal => make(28, 30, p => { p.rect(3, 6, 22, 22, '#f2dcb4'); p.rect(3, 6, 22, 3, '#d9b27a'); p.ball(14, 6, 10, 4.4, (v, x, y) => pal[near0((x + y) / 3, pal.length)]); p.rect(7, 13, 14, 10, '#ffffff'); p.ball(14, 18, 3.6, 3.6, (v, x, y) => pal[near0(x / 2, pal.length)]); });
const bowl = () => make(60, 34, p => { p.ball(30, 10, 27, 7, '#5a2f78'); p.ball(30, 10, 27, 22, ['#c9478a', '#ff7fb6', '#ffa9cd', '#ffd0e4'], (x, y) => y > 11); p.ball(30, 10, 25, 5.6, '#8a7f9a'); for (let i = 0; i < 5; i++) p.heart(12 + i * 8, 18 + (i % 2) * 3, '#ffffff'); });
const airBalloon = pal => make(72, 110, p => { for (const [a, b] of [[14, 23], [58, 49], [28, 29], [44, 43]]) p.line(a, 52, b, 84, 1, '#8a5a3a'); p.ball(36, 34, 33, 33, (v, x, y) => { const k = Math.floor((x - 36) / Math.sqrt(Math.max(.05, 1 - ((y - 34) / 34) ** 2)) / 9.5 + 20), c = pal[near0(k, pal.length)]; return v < .28 ? mix(c, '#7a3f9a', .25) : v > .8 ? mix(c, '#ffffff', .5) : c; }); p.poly([[14, 55], [58, 55], [49, 66], [23, 66]], pal[1]); p.rect(20, 84, 32, 22, (x, y) => (near0(x / 4, 2) + near0(y / 4, 2)) % 2 ? '#d99a62' : '#b8743f'); p.rect(18, 82, 36, 4, '#ff8fbd'); });
const magicWand = () => make(26, 50, p => { p.line(13, 22, 13, 47, 3.4, (x, y) => near0(y / 3, 2) ? '#ffffff' : '#c77df0'); p.poly(STARP(13, 13, 12, 6), (x, y) => RAINBOW[near0((x + y) / 4, 7)]); p.ball(13, 13, 3, 3, '#ffffff'); });
const hammer = () => make(34, 36, p => { p.line(9, 33, 21, 14, 3.6, '#b8743f'); p.poly([[9, 6], [17, 1], [33, 14], [27, 22]], (x, y) => near0((x + y) / 5, 2) ? '#ff7fb6' : '#ffb5d6'); });
const bottle = () => make(30, 42, p => { p.rect(11, 1, 8, 5, '#b0653f'); p.rect(11, 6, 8, 7, '#dff4ff'); p.ball(15, 27, 13, 13, ['#a8d8f0', '#c9ecff', '#dff4ff', '#ffffff']); p.rect(8, 20, 3, 6, '#ffffff'); });
const iceBlock = () => paint(40, 60, g => { g.fillStyle = '#8fd4ffaa'; g.fillRect(2, 2, 36, 56); g.fillStyle = '#e4f8ffcc'; g.fillRect(2, 2, 36, 3); g.fillRect(2, 2, 3, 56); g.fillRect(10, 8, 3, 18); g.fillRect(15, 8, 3, 10); g.fillStyle = '#4f97dccc'; g.fillRect(35, 2, 3, 56); g.fillRect(2, 55, 36, 3); });
const plank = w => make(w + 2, 12, p => { p.rect(1, 1, w, 8, (x, y) => near0(x, 12) < 1 ? '#7a4630' : near0(y, 4) < 1 ? '#a86a40' : '#c98a52'); });
const bricks = () => paint(512, 240, g => { const r = rng(88), c = ['#f7b3d2', '#f9dc98', '#a9cdf5']; for (let y = 0; y < 240; y += 12) for (let x = -12; x < 512; x += 24) { const k = c[Math.floor((x + 12) / 171) % 3]; g.fillStyle = mix(k, '#7a3f8a', .25); g.fillRect(x + (y / 12 % 2) * 12, y, 24, 12); g.fillStyle = mix(k, '#ffffff', r() * .35); g.fillRect(x + (y / 12 % 2) * 12 + 1, y + 1, 22, 10); }
  for (const x of [60, 230, 402]) { g.fillStyle = '#7a4ab0'; g.fillRect(x - 3, 47, 46, 66); g.fillRect(x + 3, 41, 34, 8); g.fillStyle = '#5a68c8'; g.fillRect(x, 50, 40, 60); g.fillStyle = '#fff3a0'; for (const [a, b] of [[8, 60], [26, 72], [14, 92], [32, 98]]) g.fillRect(x + a, b, 2, 2); g.fillStyle = '#ffd84a'; g.fillRect(x + 18, 50, 3, 60); g.fillRect(x, 78, 40, 3); } });

const A = {};
function buildArt() {
  const still = { f1: [20, 46], f2: [26, 46], a1: [16, 34], a2: [31, 34], sway: 0 };
  const heroSet = H => ({
    idle: [girl(H, still), girl(H, { ...still, by: 1, sway: .6 }), girl(H, { ...still, face: 'blink' })],
    run: [0, 1, 2, 3, 4, 5, 6, 7].map(i => girl(H, runPose(i, 8))),
    jump: [girl(H, { f1: [13, 42], f2: [33, 43], a1: [8, 23], a2: [37, 17], sway: 3, face: 'open' })],
    fall: [girl(H, { f1: [16, 45], f2: [29, 43], a1: [8, 19], a2: [37, 20], sway: -2, face: 'open' })],
    ouch: [girl(H, { f1: [14, 44], f2: [31, 44], a1: [9, 20], a2: [36, 20], sway: -2, face: 'ouch' })],
    ride: [girl(H, { f1: [26, 44], f2: [28, 43], a1: [30, 31], a2: [34, 30], sway: 4 }), girl(H, { f1: [26, 44], f2: [28, 43], a1: [30, 31], a2: [34, 30], sway: 5.5, by: 1 })],
    cheer: [girl(H, { ...still, a1: [10, 16], a2: [37, 15], face: 'open' }), girl(H, { ...still, a1: [8, 19], a2: [39, 18], face: 'open', by: 1, sway: 1 })],
    wand: [girl(H, { ...still, a1: [9, 17], a2: [33, 32], wand: [-.3, -.95], face: 'open' }), girl(H, { ...still, a1: [31, 20], a2: [35, 31], wand: [.5, -.85], face: 'open', sway: 2 })]
  });
  const eight0 = f => [0, 1, 2, 3, 4, 5, 6, 7].map(i => f(i / 8));
  A.tiger = eight0(t => tiger(t)); A.tigerB = eight0(t => tiger(t, 2)); A.tigerS = eight0(t => tiger(t, .45)); A.ice = { idle: [girl(ICE, { f1: [0, 0], f2: [0, 0], a2: [34, 34], a1: [10, 30], wand: [-.5, -.85] }, 1.1), girl(ICE, { f1: [0, 0], f2: [0, 0], a2: [34, 34], a1: [10, 30], wand: [-.5, -.85], by: 1, sway: 1 }, 1.1)], cast: girl(ICE, { f1: [0, 0], f2: [0, 0], a2: [34, 34], a1: [34, 20], wand: [.6, -.8] }, 1.1), ouch: girl(ICE, { f1: [0, 0], f2: [0, 0], a1: [9, 20], a2: [37, 20], face: 'ouch', sway: -2 }, 1.1) };
  A.gummies = [RAINBOW[0], RAINBOW[1], RAINBOW[2], RAINBOW[3], RAINBOW[4], RAINBOW[5]].map(c => [gummy(c, 0), gummy(c, 1)]); A.fish = [RAINBOW[4], RAINBOW[0], RAINBOW[1]].map(c => fish(c)); A.fishUp = A.fish.map(s => paint(20, 32, g => { g.translate(0, 32); g.rotate(-Math.PI / 2); g.drawImage(s, 0, 0); })); A.superFish = fish('#ff9fcb', 1.3, 1);
  A.heartSword = sword(['#ff6f91', '#ffb5c8']); A.rainSword = sword(RAINBOW); A.swordFlat = [turned(A.heartSword), turned(A.rainSword)]; A.gun = blaster(); A.chest = [chest(0), chest(1)]; A.potions = [potion('#c77df0'), potion(['#8a8a98', '#ff6f91', '#8a8a98', '#6fc8f5', '#8a8a98', '#ffe066']), potion('#2a2438')]; A.flours = [flour(RAINBOW), flour(['#77778a', '#a0a0b0', '#c4c4d0'])]; A.bowl = bowl(); A.air = [airBalloon(RAINBOW), airBalloon(['#6fb8f5', '#ffffff', '#b48cf2', '#ffffff'])]; A.wand = magicWand(); A.hammer = hammer(); A.bottle = bottle(); A.iceBlock = iceBlock(); A.bricks = bricks();
  A.ant = tiger(0, .12);
  A.bigGhost = [0, .25, .5, .75].map(t => ghost(t, '#c9c4f5', {}, 3)); A.tinyQueen = [0, .25, .5, .75].map(t => ghost(t, '', { crown: 1, two: 1 }, .36)); A.castle2 = castle(['#ffe08a', '#9fd0ff', '#ffb0d4', '#ff8fbd', '#ffd24a'], 1.35); A.plank = {}; A.getPlank = w => A.plank[w] || (A.plank[w] = plank(w));
  const sets = {}; // Made the first time somebody wears it
  A.hero = (who, w) => { const k = [who, w.c, w.g, w.h].join(); return sets[k] || (sets[k] = heroSet(dressed(who, w))); };
  A.portrait = (who, w) => { const k = [who, w.c, w.g, w.h].join(); return sets[k] ? sets[k].idle[0] : girl(dressed(who, w), still); };
  A.friend = [girl(FRIEND, { f1: [0, 0], f2: [0, 0], a1: [14, 34], a2: [33, 33] }), girl(FRIEND, { f1: [0, 0], f2: [0, 0], a1: [14, 34], a2: [35, 31], by: 1, sway: .8 })]; A.friendCheer = [girl(FRIEND, { f1: [0, 0], f2: [0, 0], a1: [10, 17], a2: [37, 16] }), girl(FRIEND, { f1: [0, 0], f2: [0, 0], a1: [8, 20], a2: [39, 19], by: 1, sway: 1 })];
  A.zombie = { walk: [0, 1, 2, 3].map(i => girl(ZOMBIE, runPose(i, 4, true))), dizzy: [girl(ZOMBIE, { f1: [16, 46], f2: [31, 46], a1: [13, 35], a2: [35, 35], face: 'ouch', by: 4 })], cheer: [girl(ZOMBIE, { ...still, a1: [10, 16], a2: [37, 15] }), girl(ZOMBIE, { ...still, a1: [8, 19], a2: [39, 18], by: 1 })] };
  const q = { f1: [0, 0], f2: [0, 0], a2: [34, 34], a1: [10, 30] };
  A.queen = { idle: [girl(QUEEN, { ...q, wand: [-.5, -.85] }, 1.4), girl(QUEEN, { ...q, wand: [-.5, -.85], by: 1, sway: 1 }, 1.4)], cast: [girl(QUEEN, { ...q, a1: [34, 20], wand: [.6, -.8], face: 'smile', sway: 2 }, 1.4)], ouch: [girl(QUEEN, { ...q, a1: [9, 20], a2: [37, 20], face: 'ouch', sway: -2 }, 1.4)] };
  A.uni = [0, 1, 2, 3, 4, 5, 6, 7].map(i => unicorn(i / 8));
  A.giant = [0, 1, 2, 3, 4, 5, 6, 7].map(i => unicorn(i / 8, { s: 1.75, rainbow: true }));
  A.giant2 = [0, 1, 2, 3, 4, 5, 6, 7].map(i => unicorn(i / 8, { s: 1.25, rainbow: true })); // Two fit on one screen
  A.pets = {}; for (const k of ['bunny', 'puppy', 'kitten', 'squirrel', 'hedgehog', 'mouse', 'hamster', 'chick']) A.pets[k] = [pet(k, 0), pet(k, 1)];
  const eight = f => [0, 1, 2, 3, 4, 5, 6, 7].map(i => f(i / 8));
  A.cool = eight(t => unicorn(t, { rainbow: true, bands: ['#a46cf0', '#ff7fc0', '#6fdc9a', '#5fb4ff'] })); A.dog = eight(t => dog(t, true)); A.pup = [dog(0, false, .55), dog(.12, false, .55)]; A.pupBig = [dog(0, false), dog(.12, false)];
  A.ghosts = ['#ffa6d6', '#9fd0ff'].map(c => [0, .25, .5, .75].map(t => ghost(t, c))); A.gqueen = [0, .25, .5, .75].map(t => ghost(t, '', { crown: 1, two: 1 })); A.gqueenNo = ghost(0, '', { crown: 1, two: 1, sad: 1 });
  A.cup = cup(); A.table = teaTable(); A.bigStar = [bigStar(0), bigStar(1)]; A.starHouse = starHouse(); A.castle = castle(); A.jaws = [RAINBOW[0], RAINBOW[4], RAINBOW[5]].map(jaw); A.ring = [ring(false), ring(true)];
  A.spring = [0, 1].map(q => make(36, 26, p => { const y = q ? 5 : 0; p.ball(18, 16 + y, 15, 14 - y, ['#7a52d0', '#a57bf2', '#c7a8ff', '#eaddff'], (X, Y) => Y < 23); for (let i = 0; i < 9; i++) p.rect(7 + i * 2.7, 8 + y + (i * 5 % 9), 1, 1, '#ffffff'); p.rect(3, 22, 30, 3, '#ff9fcb'); }));
  A.creeper = [creeper(0), creeper(1), creeper(0, true)];
  A.trees = [tree(3), tree(11, '#f7b6d6'), tree(23, '#f59ac4'), tree(31, '#eab4ea')];
  A.lollies = [lolly(15, ['#ff8fbd', '#ffffff', '#ffc4de', '#ffffff'], 42), lolly(11, [RAINBOW[0], RAINBOW[2], RAINBOW[3], RAINBOW[4], RAINBOW[5]], 24), lolly(19, ['#f77fb0', '#ffc9df'], 60), lolly(9, ['#b48cf2', '#ffffff', '#8fd4f5', '#ffffff'], 18)];
  A.bar = {}; A.barCol = { p: '#ff8fb8', b: '#7cc7f5', y: '#ffd45c', v: '#b795f0' };
  A.getBar = (w, c) => A.bar[w + c] || (A.bar[w + c] = candyBar(w, A.barCol[c]));
  A.clouds = [cloud(1, 62), cloud(5, 90), cloud(9, 44), cloud(14, 130)];
  A.rainbow = rainbow(132, 7); A.rainbowS = rainbow(75, 5);
  A.star = star(6, '#ffd23f'); A.starP = star(6, '#ff7fb6'); A.starS = star(3, '#ffe27a'); A.starPS = star(3, '#ff9fcb'); A.starB = star(11, '#ffd23f'); A.starQ = star(6, '#c77df0');
  A.balloons = RAINBOW.map(balloon); A.candies = [RAINBOW[0], RAINBOW[4], RAINBOW[5], RAINBOW[1]].map(candy);
  A.heart = heartSpr('#ff4d7e'); A.heartOff = heartSpr('', false); A.cane = cane(); A.cupcake = cupcake(); A.gum = [RAINBOW[4], RAINBOW[5], RAINBOW[2], RAINBOW[0]].map(gumdrop);
  A.house = house(); A.storm = [storm(false), storm(true)]; A.moon = moon();
  A.dirt = [1, 2, 3, 4, 5, 6].map(i => dirt(i * 77)); A.grass = [1, 2, 3, 4].map(i => grass(i * 31)); A.flowers = ['#ff8fbd', '#ffffff', '#c9a5ff'].map(flower);
  // Soft far-away forest that repeats sideways
  const far = (seed, n, tint, a, sc) => paint(512, 170, g => { g.imageSmoothingEnabled = false; const r = rng(seed); for (let i = 0; i < n; i++) { const t = r() > .45, s = t ? A.trees[Math.floor(r() * 4)] : A.lollies[Math.floor(r() * 3)], k = sc * (.8 + r() * .4) * (t ? 1 : 1.25), w = Math.round(s.width * k), h = Math.round(s.height * k), x = Math.round((i + r() * .5) * 512 / n); const im = tinted(s, tint, a); for (const o of [0, -512]) g.drawImage(im, x + o, 170 - h, w, h); } });
  A.far = far(5, 9, '#ffcfe2', .78, .62); A.mid = far(17, 7, '#fbb3d1', .55, .9);
}
