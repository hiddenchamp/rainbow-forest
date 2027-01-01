// Sophie's Rainbow Forest: game rules, levels and scenes.
buildArt();
const cv = $('c'), g = cv.getContext('2d');
let W = 320, H = 234, SC = 3, OY = 10;             // Size of the pixel picture, and how far it is shifted down
// Two linked devices each run the whole game, so they must calculate exactly the same. Browsers may
// round sine and friends differently, so the game uses its own, made only from exact operations.
const PI = Math.PI, wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
const sin = a => { a = wrap(a); if (a > PI / 2) a = PI - a; else if (a < -PI / 2) a = -PI - a; const q = a * a; return a * (1 - q / 6 * (1 - q / 20 * (1 - q / 42 * (1 - q / 72 * (1 - q / 110 * (1 - q / 156)))))); }, cos = a => sin(a + PI / 2);
const hypot = (x, y) => Math.sqrt(x * x + y * y);
const atan1 = z => { let k = 1; for (let i = 0; i < 3; i++) { z = z / (1 + Math.sqrt(1 + z * z)); k *= 2; } const q = z * z; return k * z * (1 - q * (1 / 3 - q * (1 / 5 - q * (1 / 7 - q * (1 / 9 - q / 11))))); };
const atan2 = (y, x) => x === 0 ? (y > 0 ? PI / 2 : y < 0 ? -PI / 2 : 0) : atan1(y / x) + (x < 0 ? (y < 0 ? -PI : PI) : 0);
let simRng = rng(1), inSim = false; // Chance inside the game rules is shared, chance in the drawing is not
const R = () => inSim ? simRng() : Math.random(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
// Names used in the story. Change them here and they change everywhere.
const NAMES = { sophie: 'Sophie', mark: 'Mark', dog: 'Sprinkle', friend: 'Rosie' };
const G = { scene: null, t: 0, hearts: 5, max: 5, np: 1, who: ['sophie', 'mark'], candy: 0, cups: 0, pets: [], friends: 0, part: 1, paused: false, shake: 0, flash: 0, fade: 0, fadeTo: null, parts: [], talk: null, touch: matchMedia('(pointer:coarse)').matches };
const K = [0, 1].map(() => ({ l: 0, r: 0, u: 0, d: 0, j: 0, jp: 0 }));  // One set of controls per player. jp: jump was pressed a moment ago
const store = { get() { try { return JSON.parse(localStorage.rainbowForest || '{}'); } catch (e) { return {}; } }, set(o) { try { localStorage.rainbowForest = JSON.stringify({ ...this.get(), ...o }); } catch (e) { } } };

// ---------- Drawing helpers ----------
const shade = col => { const M = new WeakMap(); return s => M.get(s) || (M.set(s, paint(s.width, s.height, q => { q.drawImage(s, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = col; q.fillRect(0, 0, s.width, s.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(s, 0, 0); })), M.get(s)); };
// Times of day. f recolours the scenery.
const THEMES = {
  day: { sky: ['#f79cc8', '#ffe6ef'], f: s => s, mist: '#f9b3d0' }, land: { sky: ['#8fd0f7', '#ffe3f0'], f: s => s, mist: '#ffc9df', bows: 1 },
  night: { sky: ['#2f2a78', '#a46bc9'], f: shade('#7d6ad2'), mist: '#5a3f9e', dark: 1 }, ghost: { sky: ['#5a68c8', '#f2a9dc'], f: shade('#b4b2f8'), mist: '#a78fdc', dark: 1 }
};
const nite = THEMES.night.f;
let camX = 0, camY = 0;
function spr(s, x, y, flip) { // world position of the top left corner
  x = Math.round(x - camX); y = Math.round(y - camY) + OY;
  if (x > W || x + s.width < 0) return;
  if (flip) { g.save(); g.translate(x + s.width, y); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore(); } else g.drawImage(s, x, y);
}
const person = (s, x, y, flip) => spr(s, x - (flip ? s.width - 23 : 23), y - 49, flip);   // standing at x,y
const petSpr = (k, x, y, flip, hop) => spr(A.pets[k][hop ? 1 : 0], x - 14, y - 26, flip);
function grad(a, b) { const n = 12; for (let i = 0; i < n; i++) { g.fillStyle = mix(a, b, i / (n - 1)); const y = Math.floor(i * H / n); g.fillRect(0, y, W, Math.floor((i + 1) * H / n) - y); } }
const starsBg = Array.from({ length: 70 }, (_, i) => { const r = rng(i * 91 + 5); r(); return [r() * 900, r() * 130 - 10, r()]; });
function backdrop(theme) {
  const T = THEMES[theme], f = T.f; grad(...T.sky);
  const sky = (s, x, y) => g.drawImage(s, Math.round(x), Math.round(y + OY - camY * .3));
  if (T.dark) { starfield(1); sky(A.moon, W * .72 - camX * .03, 18); }
  else if (T.bows) for (let i = 0; i < 4; i++) sky(i % 2 ? A.rainbowS : A.rainbow, (((i * 260 - camX * .12) % 1040) + 1040) % 1040 - 264, i % 2 ? 96 : 46);
  else sky(A.rainbow, W * .5 - 120 - camX * .05 % 700, 46);
  for (let i = 0; i < 7; i++) { const c = A.clouds[i % 4], span = 760, x = (((i * 137 - camX * (.1 + i % 3 * .04) + G.t * .04) % span) + span) % span - 130; sky(f(c), x, [14, 52, 30, 4, 66, 24, 44][i]); }
  const lay = (s, k, dy) => { const o = -(((camX * k) % 512) + 512) % 512; for (let x = o; x < W; x += 512) g.drawImage(f(s), Math.round(x), Math.round(8 + dy + OY - camY * .6)); };
  lay(A.far, .25, -8); lay(A.mid, .45, 4);
  g.fillStyle = T.mist; g.fillRect(0, 176 + OY - Math.round(camY * .6), W, H);
}
function starfield(a) { for (const [x, y, k] of starsBg) { if (k > a) continue; const X = ((x - camX * .05) % 900 + 900) % 900, v = sin(G.t * .05 + k * 40) > .3 ? 2 : 1; g.fillStyle = k > .6 ? '#ffe27a' : k > .3 ? '#ffb5e0' : '#ffffff'; g.fillRect(Math.round(X), Math.round(y + OY), v, v); } }
function drawGround(segs, theme) {
  const f = THEMES[theme].f, bot = Math.ceil((H - OY + camY) / 16) * 16;
  for (const [a, b, y] of segs) for (let x = Math.max(a, Math.floor(camX / 16) * 16); x < Math.min(b, camX + W); x += 16) {
    for (let v = y; v < bot + 16; v += 16) spr(f(A.dirt[Math.abs(x * 7 + v * 13 >> 4) % 6]), x, v);
    spr(f(A.grass[Math.abs(x * 5 >> 4) % 4]), x, y - 5);
    if (x === a || x + 16 >= b) { g.fillStyle = '#5a332899'; g.fillRect(Math.round((x === a ? a : b - 2) - camX), Math.round(y + 6 - camY + OY), 2, H); }
  }
}
function decorate(segs, seed, end) {
  const r = rng(seed), D = [];
  for (const [a, b, y] of segs) for (let x = a + 14; x < b - 20;) {
    const k = r(); let s, w;
    if (k < .34 && b - x > 70) { s = A.trees[Math.floor(r() * 4)]; w = 84; } else if (k < .56) { s = A.lollies[Math.floor(r() * 4)]; w = 34; } else if (k < .66) { s = A.cane; w = 26; } else if (k < .76) { s = A.cupcake; w = 32; } else if (k < .86) { s = A.gum[Math.floor(r() * 4)]; w = 24; } else { s = A.flowers[Math.floor(r() * 3)]; w = 12; }
    D.push([s, x, y - s.height + 2 + (s === A.trees[0] ? 0 : 0)]); x += w * (.7 + r() * .7);
  }
  return D.sort((p, q) => q[0].height - p[0].height);
}

// ---------- Particles ----------
const P = [];
const puff = (x, y, n, o = {}) => { for (let i = 0; i < n; i++) { const a = R() * TAU, v = (o.v || 2) * (.3 + R()); P.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - (o.up || 0), g: o.g ?? .05, life: (o.life || 40) * (.6 + R() * .6), c: o.cols ? o.cols[Math.floor(R() * o.cols.length)] : RAINBOW[Math.floor(R() * 7)], s: o.s || 2, img: o.img && o.img[Math.floor(R() * o.img.length)], fix: o.fix }); } };
const confetti = (x, y, n = 60) => puff(x, y, n, { v: 3.4, up: 1.6, g: .07, life: 90, s: 3 });
const hearts = (x, y) => puff(x, y, 5, { v: .8, up: .9, g: 0, life: 40, img: [heartSmall] });
const heartSmall = make(7, 6, p => { p.heart(2, 1, '#ff4d7e'); });
function stepP() { for (let i = P.length; i--;) { const p = P[i]; p.x += p.vx; p.y += p.vy; p.vy += p.g; p.vx *= .97; if (p.g) p.vy = Math.min(p.vy, 1.3); if (--p.life <= 0) P.splice(i, 1); } if (P.length > 400) P.splice(0, P.length - 400); }
function drawP() { for (const p of P) { if (p.life < 10 && G.t & 1) continue; if (p.img) spr(p.img, p.x - p.img.width / 2, p.y - p.img.height / 2); else { g.fillStyle = p.c; g.fillRect(Math.round(p.x - camX), Math.round(p.y - camY) + OY, p.s, Math.abs(Math.round(sin(p.life * .3) * p.s)) + 1); } } }

// ---------- Words on screen ----------
const heroName = i => NAMES[G.who[i]] + (i && G.who[0] === G.who[1] ? ' 2' : '');
// Who can speak: name, picture, and where the face is in the picture
const VOICES = {
  1: () => [heroName(0), A[G.who[0]].idle[0], 11, 4], 2: () => [heroName(1), A[G.who[1]].idle[0], 11, 4], zombies: () => ['Zombies', A.zombie.walk[0], 11, 4], queen: () => ['Zombie Queen', A.queen.idle[0], 29, 18],
  unicorn: () => ['Unicorn', A.uni[0], 38, 2], giant: () => ['Rainbow Unicorn', A.giant[0], 78, 14], friend: () => [NAMES.friend, A.friend[0], 11, 4], dog: () => [NAMES.dog, A.pupBig[0], 34, 6], star: () => ['Big Star', A.starFace, 0, 0], ghost: () => ['Ghost Queen', A.gqueen[0], 10, 18]
};
A.starFace = paint(28, 28, q => q.drawImage(A.bigStar[0], 36, 36, 56, 56, 0, 0, 28, 28));
let hintT = 0, cardT = 0;
const fill = t => t.replace(/\{(\w+)\}/g, (_, k) => k === '1' ? heroName(0) : k === '2' ? heroName(1) : k === 'us' ? (G.np > 1 ? `${heroName(0)} and ${heroName(1)}` : heroName(0)) : NAMES[k]);
const hint = (t, f = 240) => { $('hint').textContent = fill(t); $('hint').classList.add('on'); hintT = f; };
const card = (a, b) => { $('card').innerHTML = `<small>${a}</small>${b}`; $('card').classList.add('on'); cardT = 150; };
function showLine() {
  const T = G.talk, [who, text] = T.lines[T.i], [name, s, x, y] = VOICES[who](); $('talk').hidden = false; $('who').textContent = name; $('line').textContent = fill(text); T.age = 0;
  const q = $('face').getContext('2d'); q.clearRect(0, 0, 28, 28); q.drawImage(s, x, y, 28, 28, 0, 0, 28, 28); Snd.play('talk'); pads();
}
const calm = () => { for (const k of K) k.l = k.r = k.u = k.d = k.j = k.jp = 0; };
function nextLine() { const T = G.talk; if (!T || T.age < 22) return; if (++T.i < T.lines.length) showLine(); else { G.talk = null; $('talk').hidden = true; for (const k of K) k.jp = 0; pads(); } }
// Lines spoken by player 2 are skipped when one person plays
function* say(...lines) { calm(); lines = lines.filter(l => l && (l[0] !== 2 || G.np > 1)); G.talk = { lines, i: 0, age: 0 }; showLine(); while (G.talk) yield; }
function* wait(n) { while (n-- > 0) yield; }
const bar = (name, v) => { $('bar').hidden = v == null; if (v != null) { $('barname').textContent = name; $('fill').style.width = clamp(v, 0, 1) * 100 + '%'; } };
let hudKey = '';
function hud() {
  const k = [G.hearts, G.max, G.candy].join(); if (k === hudKey) return; hudKey = k; const box = $('hearts'); while (box.children.length < G.max) { const e = new Image(); e.alt = ''; box.append(e); } while (box.children.length > G.max) box.lastChild.remove();
  [...box.children].forEach((e, i) => e.src = i < G.hearts ? IMG.full : IMG.empty); $('num').textContent = G.candy;
}
const IMG = { full: A.heart.toDataURL(), empty: A.heartOff.toDataURL() }; $('cicon').src = A.candies[0].toDataURL();

// ---------- Scene changes ----------
function go(fn) { if (!G.fadeTo) G.fadeTo = fn; }
function start(scene) { P.length = 0; camX = camY = 0; bar(null, null); G.talk = null; $('talk').hidden = true; G.scene = scene; G.shake = G.flash = 0; pads(); }
const PARTS = { 1: () => start(forest()), 2: () => start(sky()), 3: () => start(nightWalk()), 4: () => start(candyLand()), 5: () => start(wayDown()) };
function enter(n) { G.part = n; store.set({ part: n }); PARTS[n](); }
function playPart(n) { G.max = G.np > 1 ? 8 : 5; G.hearts = G.max; enter(n); }
const heal = () => { G.hearts = Math.min(G.max, G.hearts + 1); };
function lose(x, y) { if (G.fadeTo) return; G.hearts--; G.shake = 10; Snd.play('hurt'); puff(x, y, 12, { cols: ['#ff4d7e', '#ffb5d6', '#ffffff'] }); if (G.hearts <= 0) { const s = G.scene; s.out = true; go(() => { G.hearts = G.max; s.out = false; s.restart(); hint('All your hearts are back. Try again!', 160); }); return true; } }

// ---------- The heroes ----------
const heroes = o => Array.from({ length: G.np }, (_, i) => ({ i, k: K[i], art: A[G.who[i]], ...o(i) }));
const tag = (p, x, y) => { if (G.np < 2) return; x = Math.round(x - camX); y = Math.round(y - camY + OY); for (const [c, d] of [['#ffffff', 1], [p.i ? '#3d8bff' : '#ff3f86', 0]]) { g.fillStyle = c; for (let j = 0; j < 4 + d; j++) g.fillRect(x - 3 - d + j, y + j - d, 7 + 2 * d - 2 * j, 1 + d); } };
const blink = p => p.inv && G.t >> 2 & 1;
const MOUNTS = { uni: () => A.uni, cool: () => A.cool, dog: () => A.dog };
const rider = (p, x, y, t, m = 'uni') => { spr(MOUNTS[m]()[Math.floor(t) % 8], x - (m === 'dog' ? 29 : 31), y - (m === 'dog' ? 31 : 34)); person(p.art.ride[(G.t >> 4) & 1], x - 1, y + 6); tag(p, x - 1, y - 52); };
const tears = (x, y) => { if (G.t % 3 === 0) for (const d of [0, 6]) P.push({ x: x + d, y, vx: (R() - .3) * 1.1, vy: -.6, g: .08, life: 46, c: RAINBOW[Math.floor(R() * 7)], s: 2 }); };

// ---------- Walking and jumping ----------
function walker(L) {
  const S = { kind: 'walk', L, out: false }, T = THEMES[L.theme], f = T.f, ps = S.ps = heroes(i => ({ x: (L.start || 60) - i * 26, y: 176, vx: 0, vy: 0, dir: 1, on: true, coyote: 0, dbl: 1, inv: 0, run: 0, plat: null, auto: 0, push: 0, safe: null })), lead = S.p = ps[0];
  const decor = decorate(L.segs, L.seed);
  let check = { x: lead.x, y: lead.y }, script = null; const trail = [];
  const gy = x => { let y = 1e4; for (const s of L.segs) if (x >= s[0] && x < s[1]) y = Math.min(y, s[2]); return y; };
  const plats = L.plats.map(a => ({ x: a[0], y: a[1], w: a[2], c: a[3], mv: a[4], bx: a[0], by: a[1] })), springs = (L.springs || []).map(x => ({ x, y: gy(x), t: 0 }));
  const items = L.items.map(a => ({ ...a })), foes = L.foes.map(a => ({ ...a, x0: a.x, y: gy(a.x), cy: 0, dir: -1, s: 'walk', t: Math.floor(a.x) % 90, seg: L.segs.find(s => a.x >= s[0] && a.x < s[1]) })), loons = [];
  const checks = L.checks.map(x => ({ x, y: gy(x), on: false })), hints = L.hints.map(h => ({ at: h[0], text: h[1] }));
  for (const p of ps) p.safe = { x: p.x, y: p.y };
  Object.assign(S, { foes, items, plats, gy, springs, play(gen) { script = gen; } });
  Object.defineProperty(S, 'busy', { get: () => !!script });
  const place = (p, s, d = 0) => { p.x = s.x - d; p.y = s.y; p.vx = p.vy = 0; p.inv = 100; p.plat = null; p.fell = false; };
  const aim = () => camX = clamp(lead.x - W * .4, 0, Math.max(0, L.len - W));
  S.restart = () => { ps.forEach((p, i) => place(p, check, i * 16)); aim(); for (const e of foes) if (e.s !== 'gone') { e.x = e.x0; e.s = 'walk'; } };
  S.hurt = (p, from) => { if (p.inv || S.out || script || G.fadeTo) return; p.inv = 110; p.vx = (p.x < from ? -1 : 1) * 2.6; p.vy = -3; lose(p.x, p.y - 20); };
  // Two players: pop back beside your partner
  S.bring = (p, o) => { const t = o && o.on && !o.fell ? o : (o || p).safe; puff(p.x, Math.min(p.y, 200) - 20, 10, { img: [A.starS, A.starPS] }); place(p, t); p.x = clamp(p.x, 12, L.len - 12); p.vy = -3.4; p.on = false; p.push = 0; puff(p.x, p.y - 24, 12, { img: [A.starS, A.starPS] }); Snd.play('dbl'); };
  // Story scenes: everyone walks to their mark
  S.walkTo = function* (x) { for (let n = 0; n < 220; n++) { let ok = true; ps.forEach((p, i) => { const d = x - i * 28 - p.x; p.auto = Math.abs(d) < 3 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 12 + .2); if (p.auto) ok = false; }); if (ok) break; yield; } for (const p of ps) { p.auto = 0; p.dir = 1; } };
  S.trigger = (x, story) => { if (script || S.out || G.fadeTo) return; const q = ps.find(p => p.x > x && p.on); if (q) { for (const p of ps) if (p !== q && (Math.abs(p.x - q.x) > 50 || !p.on)) S.bring(p, q); script = story(S); } };
  S.step = () => {
    for (const q of plats) if (q.mv) { const ox = q.x, a = G.t / q.mv[2] * TAU; q.x = q.bx + sin(a) * q.mv[0]; q.y = q.by + sin(a) * q.mv[1]; for (const p of ps) if (p.plat === q) { p.x += q.x - ox; p.y = q.y; } }
    for (const s of springs) if (s.t) s.t--;
    if (script && script.next().done) script = null;
    for (const p of ps) move(p);
    if (lead.vx || !lead.on) { trail.unshift([lead.x, lead.y, lead.dir]); if (trail.length > 200) trail.pop(); }
    for (const c of checks) if (!c.on && ps.some(p => p.x > c.x && p.y < 200)) { c.on = true; check = { x: c.x, y: c.y }; heal(); Snd.play('check'); puff(c.x, c.y - 44, 18, { v: 2, img: [A.starS, A.starPS] }); }
    for (const h of hints) if (!h.done && lead.x > h.at) { h.done = true; hint(typeof h.text === 'function' ? h.text() : h.text, 300); }
    for (const e of foes) (e.k === 'creeper' ? creep : e.k === 'ghost' ? floaty : shuffle)(e);
    for (let i = loons.length; i--;) { const b = loons[i]; b.y -= b.v; b.x += sin(G.t * .05 + b.ph) * .2; if (b.pop || b.y < -60) loons.splice(i, 1); }
    L.tick && L.tick(S);
    const mx = ps.reduce((a, p) => a + p.x, 0) / ps.length, my = ps.reduce((a, p) => a + Math.min(p.y, 190), 0) / ps.length;
    camX += (clamp(mx - W * (ps.length > 1 ? .47 : .42) + (ps.length > 1 ? 0 : lead.dir * 18), 0, Math.max(0, L.len - W)) - camX) * .09;
    camY += (Math.min(0, my - 104) - camY) * .1;
    if (ps.length > 1 && !script && !S.out) for (const p of ps) { const o = ps[1 - p.i]; if (p.x < camX - 12 && o.x > p.x) S.bring(p, o); else if (p.push > 35) { p.push = 0; S.bring(o, p); } }
  };
  function move(p) {
    const k = p.k, free = !script && !S.out && !G.fadeTo, ax = free ? k.r - k.l : p.auto;
    p.vx += (ax * 1.9 - p.vx) * (p.on ? .22 : .12); if (Math.abs(p.vx) < .05) p.vx = 0; if (ax) p.dir = Math.sign(ax);
    // Jump, with a little forgiveness, and a second jump in the air
    if (p.on) { p.coyote = 7; p.dbl = 1; } else if (p.coyote) p.coyote--;
    if (free && k.jp > 0) {
      if (p.coyote) { p.vy = -5.5; p.on = false; p.plat = null; p.coyote = 0; k.jp = 0; p.cut = true; Snd.play('jump'); puff(p.x, p.y, 5, { v: 1, cols: ['#ffffff', '#ffd6e8'] }); }
      else if (p.dbl) { p.dbl = 0; p.vy = -4.8; k.jp = 0; p.cut = true; Snd.play('dbl'); puff(p.x, p.y - 4, 8, { v: 1.4, img: [A.starS, A.starPS], life: 26 }); }
    }
    if (!k.j && p.cut && p.vy < -2.2 && free) p.vy = -2.2; if (p.vy >= 0) p.cut = false;
    const py = p.y; p.vy = Math.min(p.vy + .28, 5.5);
    let nx = clamp(p.x + p.vx, 10, L.len - 10);
    if (ps.length > 1 && free) { if (nx > camX + W - 14 && p.vx > 0) { nx = Math.min(p.x, nx); p.push++; } else { p.push = 0; if (nx < camX + 10 && p.vx < 0) nx = Math.max(p.x, nx); } }
    const side = nx > p.x ? 7 : -7; if (nx !== p.x && p.y > gy(nx + side) + 2) { nx = p.x; p.vx = 0; } p.x = nx;
    p.y += p.vy; p.on = false; p.plat = null;
    if (p.vy >= 0) {
      const top = Math.min(gy(p.x - 5), gy(p.x + 5)); if (py <= top + 3 && p.y >= top) { p.y = top; p.on = true; }
      if (!p.on) for (const q of plats) if (p.x > q.x - 6 && p.x < q.x + q.w + 6 && py <= q.y + 3 && p.y >= q.y) { p.y = q.y; p.on = true; p.plat = q; }
      if (p.on) p.vy = 0;
      for (const b of loons) if (!p.on && !b.pop && Math.abs(p.x - b.x) < 15 && p.y > b.y - 4 && p.y < b.y + 12) { b.pop = true; p.vy = -7; p.dbl = 1; p.cut = false; Snd.play('bounce'); confetti(b.x, b.y, 16); }
      for (const s of springs) if (!p.on && Math.abs(p.x - s.x) < 18 && py <= s.y - 15 && p.y >= s.y - 18) { s.t = 12; p.vy = -8.2; p.dbl = 1; p.cut = false; Snd.play('bounce'); puff(s.x, s.y - 20, 8, { v: 1.6 }); }
    }
    if (p.on && !p.plat && gy(p.x - 24) === p.y && gy(p.x + 24) === p.y) p.safe = { x: p.x, y: p.y };
    if (p.y > 262 && !S.out) { p.y = 262; p.vy = 0; if (!p.fell) { p.fell = true; if (!lose(p.x, 210)) { if (ps.length > 1) S.bring(p, ps[1 - p.i].y < 230 ? ps[1 - p.i] : null); else go(() => { place(p, p.safe); aim(); }); } } } else if (p.y < 250) p.fell = false;
    if (p.inv) p.inv--; p.run += Math.abs(p.vx) * .13;
    if (p.on && Math.abs(p.vx) > 1.5 && G.t % 9 === 0) puff(p.x - p.dir * 5, p.y - 1, 1, { v: .5, cols: ['#ffffff', '#ffd6e8'], life: 18 });
    for (const i of items) if (!i.got && Math.abs(i.x - p.x) < 15 && i.y > p.y - 48 && i.y < p.y + 6) {
      i.got = true;
      if (i.k === 'heart') { heal(); Snd.play('pet'); hearts(i.x, i.y); }
      else if (i.k === 'pet') { G.pets.push(i.pet); S.found = (S.found || 0) + 1; Snd.play('pet'); hearts(i.x, i.y - 12); hint(`A ${i.pet} is coming with you! ${S.found} of ${L.pets}`, 130); }
      else if (i.k === 'cup') { G.cups++; Snd.play('check'); hearts(i.x, i.y - 10); hint(`A teacup! ${G.cups} of 6`, 130); }
      else { G.candy++; Snd.play('candy'); puff(i.x, i.y, 5, { v: 1.2, life: 20, cols: ['#ffffff', '#ffe27a'] }); }
    }
  }
  const near = (e, a, b) => ps.some(p => Math.abs(e.x - p.x) < a && Math.abs(e.y - p.y) < b), closest = e => ps.reduce((a, p) => Math.abs(p.x - e.x) + Math.abs(p.y - e.y) < Math.abs(a.x - e.x) + Math.abs(a.y - e.y) ? p : a);
  function creep(e) {
    if (e.s === 'gone') return; e.t++;
    if (e.s === 'walk') { e.x += e.dir * .35; if (Math.abs(e.x - e.x0) > 34 || e.x < e.seg[0] + 14 || e.x > e.seg[1] - 14) { e.x = clamp(e.x, Math.max(e.x0 - 34, e.seg[0] + 14), Math.min(e.x0 + 34, e.seg[1] - 14)); e.dir *= -1; } if (near(e, 62, 56) && !script) { e.s = 'fuse'; e.t = 0; Snd.play('fuse'); } }
    else { if (e.t % 26 === 0) Snd.play('fuse'); if (e.t > 62) { e.s = 'gone'; Snd.play('boom'); G.shake = 8; confetti(e.x, e.y - 22, 90); for (let i = 0; i < 4; i++) loons.push({ x: e.x + (i - 1.5) * 24, y: e.y - 26 - (i % 2) * 14, v: .28 + i % 3 * .09, c: (i * 2 + Math.floor(e.x)) % 7, ph: i * 2 }); for (const p of ps) if (Math.abs(e.x - p.x) < 40 && Math.abs(e.y - p.y) < 46) S.hurt(p, e.x); } }
  }
  const dizzy = (e, p, y) => { e.s = 'dizzy'; e.t = 0; p.vy = -5; p.dbl = 1; p.cut = false; Snd.play('bounce'); puff(e.x, y, 10, { img: [A.starS, A.starPS] }); };
  function shuffle(e) {
    e.t++; if (e.s === 'dizzy') { if (e.t > 270) e.s = 'walk'; return; } if (script || e.s === 'cheer') return;
    const q = closest(e), see = near(e, 130, 40);
    if (see) { if (Math.abs(e.x - q.x) > 6) e.dir = q.x < e.x ? -1 : 1; e.x += e.dir * .55; } else e.x += e.dir * .28;
    if (e.x < e.seg[0] + 14 || e.x > e.seg[1] - 14 || (!see && Math.abs(e.x - e.x0) > 60)) { e.x = clamp(e.x, e.seg[0] + 14, e.seg[1] - 14); e.dir = e.x > e.x0 ? -1 : 1; }
    for (const p of ps) if (Math.abs(e.x - p.x) < 15 && p.y > e.y - 40 && p.y < e.y + 6 && e.s === 'walk') { if (p.vy > 0 && p.y < e.y - 20) dizzy(e, p, e.y - 40); else if (Math.abs(e.x - p.x) < 12 && p.y > e.y - 20) S.hurt(p, e.x); }
  }
  function floaty(e) { // ghosts drift up and down
    e.t++; e.cy = e.y - 34 + sin(e.t * .035) * 22; if (e.s === 'dizzy') { if (e.t > 260) { e.s = 'walk'; } return; } if (script) return;
    e.x += e.dir * .45; if (Math.abs(e.x - e.x0) > 46) e.dir = e.x > e.x0 ? -1 : 1;
    for (const p of ps) if (e.s === 'walk' && Math.abs(e.x - p.x) < 17 && Math.abs(p.y - 20 - e.cy) < 28) { if (p.vy > 0 && p.y < e.cy + 6) { dizzy(e, p, e.cy); puff(e.x, e.cy, 16, { cols: ['#ffffff', '#ffc4e4', '#c4e0ff'] }); } else if (Math.abs(e.x - p.x) < 13 && Math.abs(p.y - 20 - e.cy) < 22) S.hurt(p, e.x); }
  }
  S.draw = () => {
    backdrop(L.theme);
    for (const d of decor) spr(f(d[0]), d[1], d[2]);
    for (const c of checks) { spr(c.on ? A.lollies[1] : tinted1(A.lollies[1]), c.x - 13, c.y - 48); if (c.on && G.t % 20 === 0) puff(c.x, c.y - 36, 1, { v: .8, img: [A.starS], g: 0 }); }
    drawGround(L.segs, L.theme);
    L.back && L.back(S);
    for (const s of springs) spr(A.spring[s.t > 5 ? 1 : 0], s.x - 18, s.y - 24);
    for (const q of plats) spr(A.getBar(q.w, q.c), q.x - 1, q.y - 1);
    for (const i of items) if (!i.got && i.x > camX - 30 && i.x < camX + W + 30) { const b = sin(G.t * .07 + i.x * .05) * 2; if (i.k === 'pet') petSpr(i.pet, i.x, i.y - Math.max(0, sin(G.t * .12 + i.x)) * 4, lead.x < i.x, sin(G.t * .12 + i.x) > .2); else if (i.k === 'heart') spr(A.heart, i.x - 6, i.y - 6 + b); else if (i.k === 'cup') { spr(A.cup, i.x - 9, i.y - 10 + b); if (G.t % 30 === 0) puff(i.x, i.y - 8, 2, { v: .7, g: 0, img: [A.starS] }); } else if (T.dark) spr(i.n % 2 ? A.star : A.starP, i.x - 8, i.y - 8 + b); else spr(A.candies[i.n % 4], i.x - 9, i.y - 6 + b); }
    for (const b of loons) spr(A.balloons[b.c], b.x - 10, b.y);
    for (const e of foes) {
      if (e.s === 'gone' || e.x < camX - 60 || e.x > camX + W + 60) continue;
      if (e.k === 'creeper') { const fl = e.s === 'fuse' && (e.t >> (e.t > 36 ? 2 : 3)) & 1, j = e.s === 'fuse' ? Math.round(sin(e.t * 1.4)) : 0; if (e.s === 'fuse') { g.fillStyle = '#ff5d8f'; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + G.t * .03; g.fillRect(Math.round(e.x + cos(a) * 40 - camX), Math.round(e.y - 20 + sin(a) * 40 - camY + OY), 2, 2); } } spr(A.creeper[fl ? 2 : (e.t >> 4) & 1], e.x - 13 + j, e.y - 44, e.dir > 0); }
      else if (e.k === 'ghost') { if (e.s !== 'dizzy' || (e.t > 200 && G.t >> 2 & 1)) spr(A.ghosts[Math.floor(e.x0) % 2][(e.t >> 3) % 4], e.x - 15, e.cy - 15, closest(e).x < e.x); }
      else { const z = A.zombie, s = e.s === 'dizzy' ? z.dizzy[0] : e.s === 'cheer' ? z.cheer[(G.t >> 3) & 1] : z.walk[(e.t >> 4) % 4]; person(s, e.x, e.y, e.dir < 0); if (e.s === 'dizzy') for (let k = 0; k < 3; k++) { const a = G.t * .1 + k * 2.1; spr(A.starS, e.x - 5 + cos(a) * 13, e.y - 50 + sin(a) * 4); } }
    }
    const tail = (i) => trail[Math.min(trail.length - 1, 14 + i * 13)] || [lead.x - 20 - i * 16, lead.y, 1], mv = Math.abs(lead.vx) > .3;
    if (S.found) G.pets.slice(-S.found).forEach((k, i) => { const q = tail(i); petSpr(k, q[0], Math.min(q[1], 250), q[2] < 0, mv && (G.t + i * 5 >> 3) & 1); });
    if (L.pup && !S.pupHome) { const q = tail(0); spr(A.pup[mv ? G.t >> 2 & 1 : 0], q[0] - 18, Math.min(q[1], 250) - 29 - (mv && G.t >> 3 & 1 ? 2 : 0), q[2] < 0); }
    L.front && L.front(S);
    for (const p of ps.slice().reverse()) if (!p.hide && !blink(p)) { const s = p.art, k = S.pose ? s[S.pose][(G.t >> 3) % s[S.pose].length] : p.inv > 85 && p.on ? s.ouch[0] : !p.on && !p.plat ? (p.vy < 0 ? s.jump[0] : s.fall[0]) : Math.abs(p.vx) > .4 ? s.run[Math.floor(p.run) % 8] : (G.t + p.i * 70) % 200 < 8 ? s.idle[2] : s.idle[(G.t >> 5) & 1]; person(k, p.x, p.y, p.dir < 0); tag(p, p.x, p.y - 58); }
    drawP();
  };
  return S;
}
const t1 = new WeakMap(), tinted1 = s => t1.get(s) || (t1.set(s, tinted(s, '#c9a9c4', .65)), t1.get(s));
let sweetN = 0;
const row = (x, y, n, gap = 18) => Array.from({ length: n }, (_, i) => ({ k: 'candy', x: x + i * gap, y, n: sweetN++ }));
const arc = (x, y, n, w, h) => Array.from({ length: n }, (_, i) => ({ k: 'candy', x: x + i * w / (n - 1), y: y - sin(i / (n - 1) * Math.PI) * h, n: sweetN++ }));
const petAt = (pet, x, y) => ({ k: 'pet', pet, x, y });
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) * (2 - 2 * t) / 2;

// Builds a level piece by piece from left to right. Widths are multiples of 16.
// flat(width, { f: foes [kind, x], c: sweets [x, count], b: candy bars [x, height, width, colour, move], s: springs x, p: pet, cup, h: heart [x, height], k: checkpoint x })
function build(x, L = {}) {
  const B = { segs: [], plats: [], items: [], foes: [], checks: [], springs: [], ...L }; let y = 176;
  const bars = l => { for (const [o, up, w, c, mv] of l || []) { B.plats.push([x + o, y - up, w, c, mv]); const n = Math.floor(w / 20); B.items.push(...row(x + o + w / 2 - (n - 1) * 9, y - up - 14, n)); } };
  const api = {
    flat(w, o = {}) {
      const q = B.segs.at(-1); if (q && q[1] === x && q[2] === y) q[1] += w; else B.segs.push([x, x + w, y]);
      for (const [k, v] of o.f || []) B.foes.push({ k, x: x + v }); for (const [v, n] of o.c || []) B.items.push(...row(x + v, y - 18, n)); bars(o.b);
      for (const v of o.s || []) { B.springs.push(x + v); B.items.push(...[0, 1, 2].map(i => ({ k: 'candy', x: x + v, y: y - 56 - i * 20, n: sweetN++ }))); }
      if (o.p) B.items.push(petAt(o.p[0], x + o.p[1], y - (o.p[2] || 0))); if (o.cup) B.items.push({ k: 'cup', x: x + o.cup[0], y: y - o.cup[1] - 10 }); if (o.h) B.items.push({ k: 'heart', x: x + o.h[0], y: y - o.h[1] }); if (o.k) B.checks.push(x + o.k);
      x += w; return api;
    },
    gap(w) { B.items.push(...arc(x, y - 36, 4, w, 24)); x += w; return api; },
    bars(w, l) { bars(l); x += w; return api; },
    y(v) { y = v; return api; }, done(len) { B.len = len; B.end = x; return B; }
  };
  return api;
}

// Part 1
function forest() {
  Snd.music('forest'); G.pets = []; G.candy = 0; G.friends = 0; G.cups = 0; let fly = 0; const ux = 5330;
  card('Part 1', 'The pink candy forest');
  const L = build(2720, {
    theme: 'day', seed: 42, pets: 8,
    segs: [[-160, 512, 176], [560, 816, 176], [816, 976, 160], [1040, 1280, 176], [1392, 1760, 176], [1760, 1920, 144], [1984, 2320, 176], [2432, 2720, 176]],
    plats: [[290, 136, 48, 'p'], [356, 106, 40, 'b'], [420, 134, 48, 'y'], [650, 132, 48, 'v'], [716, 100, 48, 'p'], [788, 68, 48, 'b'], [1090, 132, 48, 'y'], [1160, 104, 48, 'p'], [1296, 156, 36, 'b'], [1348, 142, 32, 'v'], [1520, 130, 56, 'p'], [1800, 104, 48, 'y'], [1872, 72, 44, 'p'], [2110, 130, 48, 'b'], [2176, 100, 48, 'v'], [2352, 158, 44, 'y', [18, 0, 200]], [2540, 130, 48, 'p'], [2606, 102, 40, 'b']],
    items: [...row(150, 158, 3), ...row(300, 122, 2), ...row(366, 92, 2), ...row(430, 120, 2), ...arc(512, 140, 4, 48, 24), ...row(660, 118, 2), ...row(726, 86, 2), petAt('kitten', 814, 68), ...row(850, 142, 4), ...arc(976, 128, 4, 64, 26), petAt('bunny', 232, 176), ...row(1100, 118, 2), ...row(1170, 90, 2), { k: 'heart', x: 1184, y: 60 }, ...row(1304, 140, 2), ...row(1354, 126, 2), petAt('puppy', 1545, 130), ...arc(1580, 60, 6, 110, 26), ...row(1810, 90, 2), petAt('squirrel', 1898, 72), ...arc(1920, 112, 4, 64, 20), ...row(2120, 116, 2), petAt('hedgehog', 2205, 100), ...row(2360, 140, 2), ...row(2550, 116, 2), { k: 'heart', x: 2626, y: 86 }],
    foes: [680, 1210, 1470, 1660, 2060, 2260, 2660].map(x => ({ k: 'creeper', x })), checks: [1054, 2000],
    hints: [[62, () => G.touch ? 'Use the arrows to walk. Press the up button to jump, and again in the air to jump higher!' : 'Walk, then jump. Press jump again in the air to jump higher!'], [200, 'Say hello to the small pink animals. They will follow you!'], [590, 'Watch out, a party creeper! Run away before it bursts.'], [1080, 'You can bounce on the balloons!'], [2900, 'Jump on the big purple gumdrop. It is a trampoline!'], [5150, 'A unicorn is waiting for you!']],
    tick(S) { S.trigger(5250, ending); },
    front(S) { if (!fly) { spr(A.uni[(G.t >> 5) & 1 ? 0 : 1], ux - 31, 118, true); if (G.np > 1) spr(A.uni[(G.t >> 5) & 1 ? 1 : 0], ux + 29, 118, true); } else S.ps.forEach((p, i) => rider(p, p.x, p.y - 30 - i * 6, fly + i * 3)); }
  }).flat(160, { c: [[40, 4]], k: 80 }).gap(64).flat(320, { s: [60], b: [[100, 84, 56, 'p'], [176, 96, 48, 'b']], p: ['mouse', 205, 96], f: [['creeper', 240]] })
    .y(160).flat(160, { c: [[40, 4]] }).y(144).flat(160, { f: [['creeper', 90]] }).y(128).flat(128, { c: [[30, 4]] }).gap(64).y(176)
    .flat(256, { k: 20, b: [[60, 44, 48, 'y'], [124, 76, 48, 'v']], f: [['creeper', 200]] }).bars(176, [[18, 16, 36, 'b', [0, 20, 220]], [72, 30, 36, 'p'], [126, 18, 36, 'y', [0, 20, 260]]])
    .flat(384, { f: [['creeper', 100], ['creeper', 270]], b: [[150, 44, 56, 'p']], p: ['hamster', 178, 44], c: [[310, 3]], h: [220, 90] }).gap(48)
    .flat(240, { k: 12, s: [70], b: [[104, 92, 48, 'v'], [172, 62, 48, 'b']] }).bars(128, [[42, 18, 44, 'y', [22, 0, 200]]])
    .flat(288, { f: [['creeper', 90], ['creeper', 200]], b: [[110, 44, 48, 'p'], [172, 76, 48, 'y']], p: ['chick', 200, 76] }).flat(400, { c: [[20, 4]] }).done(5472);
  function* ending(S) {
    const [p] = S.ps; yield* S.walkTo(5284);
    yield* say(['unicorn', 'Hello {us}! Would you like to fly up to the clouds?'], [1, 'Yes please! Bye bye, little animals!'], [2, 'Wait for me! Is there a unicorn for me too?'], ['unicorn', 'Of course. Hold on tight!']);
    Snd.play('win'); confetti(ux, 130); S.ps.forEach((q, i) => { q.hide = true; q.x = ux + i * 60; }); fly = 1;
    for (let i = 0; i < 110; i++) { fly += .35; for (const q of S.ps) { q.x += .4 + i * .02; q.vy = 0; q.y = 176 - ease(Math.min(1, i / 110)) * 250; } if (i === 70) go(() => enter(2)); yield; }
    while (true) yield;
  }
  return walker(L);
}

// ---------- Flying ----------
// One set of rules for every flight. C describes the sky, the dangers and what happens at the end.
function steer(p, top, bottom, left, right) {
  const k = p.k; p.vy += k.j || k.u ? -.2 : k.d ? .2 : .088; p.vy = clamp(p.vy * .97, -2.6, 2.1); p.vx += ((k.r - k.l) * 1.9 - p.vx) * .12; p.y += p.vy;
  if (p.y < top) { p.y = top; p.vy = Math.max(0, p.vy); } if (p.y > bottom) { p.y = bottom; p.vy = Math.min(0, p.vy); } p.x = clamp(p.x + p.vx, left, right); p.wing += k.j || k.u ? .5 : .28;
}
function flight(C) {
  const S = { kind: 'fly', out: false, C }, LEN = C.len, home = S.home = LEN + 120, ps = S.ps = heroes(i => ({ x: 92 - i * 34, y: 90 + i * 46, vx: 0, vy: 0, inv: 60, wing: 0, mount: i ? 'uni' : C.mount })), lead = S.p = ps[0]; let scroll = 0, check = 0, script = null; const trail = [], friends = [], comets = [];
  S.dusk = C.dusk ? C.dusk(0) : 0; S.landed = false;
  const storms = (C.storms || []).map((x, i) => ({ x, y: 14 + i % 3 * 10, ph: i * 47 })), puffs = (C.puffs || []).map((x, i) => ({ x, y: 64 + i * 37 % 92, i })), rings = (C.rings || []).map(([x, y]) => ({ x, y })), pals = (C.pals || []).map((x, i) => ({ x, y: [70, 130, 80, 120, 60][i % 5] })), rocks = (C.comets || []).map(x => ({ x }));
  const stars = []; for (let k = 0, x0 = 260; x0 < LEN - 60; k++, x0 += 290) for (let i = 0; i < 7; i++) stars.push({ x: x0 + i * 20, y: 105 + sin(k * 2.1) * 30 + sin(i * .9 + k) * 26, pink: (i + k) % 2 });
  const spots = [1, 2, 3].map(i => Math.round(LEN * i / 4)).filter(() => LEN > 2000);
  hint(C.hint || (G.touch ? 'Hold the up button to fly up. Let go to glide down.' : 'Hold jump to fly up. Let go to glide down.'), 330);
  S.restart = () => { scroll = check; comets.length = 0; for (const r of rocks) if (r.x > check) r.done = false; ps.forEach((p, i) => { p.x = 92 - i * 34; p.y = 90 + i * 46; p.vx = p.vy = 0; p.inv = 120; }); };
  S.at = d => { scroll = d; }; S.pos = () => scroll;
  const hurt = (p, zap) => { if (p.inv || script || S.out || G.fadeTo) return; p.inv = 110; if (zap) { Snd.play('zap'); G.flash = 5; } p.vy = 1; lose(p.x + scroll, p.y); }, phase = s => (G.t + s.ph) % 165;
  S.step = () => {
    camX = scroll;
    if (script) { for (const p of ps) p.wing += .3; if (script.next().done) script = null; } else if (!S.out && !G.fadeTo) {
      scroll = Math.min(LEN, scroll + 1.5); for (const c of spots) if (check < c && scroll > c) { check = c; heal(); Snd.play('check'); hint(c === spots[1] ? 'Half way there!' : 'Checkpoint!', 110); }
      for (const p of ps) steer(p, 22, 180, 34, W - 40);
      if (scroll >= LEN) script = C.arrive(S);
    }
    trail.unshift([lead.x + scroll, lead.y]); if (trail.length > 200) trail.pop();
    for (const p of ps) {
      if (p.inv) p.inv--; const X = p.x + scroll, hit = (o, a, b) => Math.abs(o.x - X) < a && Math.abs(o.y - p.y) < b; if (p.gone) continue;
      if ((G.t & 3) === 0) P.push({ x: X - 34, y: p.y + 6, vx: -.6, vy: .1, g: 0, life: 32, c: RAINBOW[((G.t >> 2) + p.i * 3) % 7], s: 3 });
      for (const s of stars) if (!s.got && hit(s, 24, 22)) { s.got = true; G.candy++; Snd.play('candy'); puff(s.x, s.y, 5, { v: 1.2, life: 20, cols: ['#ffffff', '#ffe27a'] }); }
      for (const r of rings) if (!r.got && hit(r, 12, 34)) { r.got = true; G.candy += 5; Snd.play('win'); confetti(r.x, r.y, 40); hint('Rainbow ring! 5 extra stars', 90); }
      for (const u of pals) if (!u.got && hit(u, 46, 44)) { u.got = true; G.friends++; friends.push(u); Snd.play('pet'); hearts(u.x, u.y - 20); hint(`A unicorn friend! ${G.friends} of ${pals.length}`, 120); }
      for (const s of storms) if (s.on && Math.abs(s.x - X) < 15 && p.y > s.y) hurt(p, 1);
      for (const c of puffs) if (c.X && Math.abs(c.X - X) < C.hit && Math.abs(c.Y - p.y) < 19) hurt(p);
      for (const c of comets) if (c.t > 60 && Math.abs(c.x - p.x) < 20 && Math.abs(c.y - p.y) < 17) hurt(p);
    }
    for (const s of storms) { const q = phase(s), sx = s.x - scroll; s.on = q > 130 && q < 152; if (q === 131 && sx > -40 && sx < W + 40) Snd.play('zap'); }
    for (const c of puffs) { c.X = c.x - Math.max(0, scroll + W - c.x) * .25; c.Y = c.y + sin(G.t * .03 + c.i) * 22; }
    for (const r of rocks) if (!r.done && scroll + W > r.x) { r.done = true; const q = ps[Math.floor(R() * ps.length)]; comets.push({ x: W + 30, y: clamp(q.y, 30, 172), t: 0 }); Snd.play('fuse'); }
    for (let i = comets.length; i--;) { const c = comets[i]; if (++c.t > 60) { c.x -= 4.4; puff(c.x + scroll + 10, c.y, 2, { v: .8, g: 0, life: 24, cols: ['#ffe27a', '#ffb0dc', '#ffffff'] }); } if (c.x < -60) comets.splice(i, 1); }
    if (!script && C.dusk) S.dusk = C.dusk(scroll / LEN);
  };
  S.draw = () => {
    grad(...C.sky); const a = S.dusk; if (a) { g.globalAlpha = a; grad(...(C.sky2 || ['#2b2670', '#9a68cc'])); g.globalAlpha = 1; starfield(a); }
    const f = a > .5 ? THEMES.ghost.f : s => s, lay = (s, x, y, k, span) => { const X = ((x - scroll * k) % span + span) % span - 180; g.drawImage(f(s), Math.round(X), Math.round(y + OY)); };
    if (C.space) { for (let i = 0; i < 7; i++) { const X = ((i * 190 - scroll * .15) % 1330 + 1330) % 1330 - 60, s = A.jaws[i % 3]; g.globalAlpha = .55; const z = 24 + i * 17 % 40; g.drawImage(s, Math.round(X), Math.round(20 + i * 53 % 130 + OY), z, z); g.globalAlpha = 1; } for (let i = 0; i < 26; i++) { const X = ((i * 71 - scroll * (.3 + i % 3 * .15)) % (W + 40) + W + 40) % (W + 40) - 20; g.drawImage(i % 2 ? A.starS : A.starPS, Math.round(X), Math.round(i * 47 % (H - 10))); } }
    else { lay(A.rainbow, 300, 30, .08, 1300); for (let i = 0; i < 6; i++) lay(A.clouds[i % 4], i * 170, [120, 30, 90, 150, 60, 10][i], .2, 1020); for (let i = 0; i < 6; i++) lay(A.clouds[(i + 1) % 4], i * 200 + 50, [170, 185, 160, 190, 178, 166][i], .5, 1200); for (let x = -((scroll * .8) % 62) - 62; x < W; x += 62) g.drawImage(f(A.clouds[0]), Math.round(x), H - 24); }
    for (const s of storms) { const q = phase(s), mad = q > 84; if (s.x < scroll - 60 || s.x > scroll + W + 60) continue; if (q > 84 && q <= 130 && q >> 2 & 1) { g.fillStyle = C.bolt || '#fff3a0'; for (let y = s.y + 42; y < H; y += 12) g.fillRect(Math.round(s.x - scroll) - 1, y + OY, 2, 6); }
      if (s.on) bolt(s.x - scroll, s.y + 32, H, C.bolt && s.ph % 2 ? C.bolt : '#ffe27a', s.ph); spr(A.storm[mad ? 1 : 0], s.x - 32 + (mad && q <= 130 ? Math.round(sin(G.t)) : 0), s.y); }
    for (const r of rings) if (!r.got) spr(A.ring[0], r.x - 17, r.y - 36);
    for (const s of stars) if (!s.got) spr(s.pink ? A.starP : A.star, s.x - 8, s.y - 8 + sin(G.t * .08 + s.x) * 2);
    for (const c of puffs) if (c.X) { if (C.puff === 'jaw') spr(A.jaws[c.i % 3], c.X - 17, c.Y - 17); else if (C.puff === 'ghost') spr(A.ghosts[c.i % 2][(G.t >> 3) % 4], c.X - 15, c.Y - 16, true); else spr(A.storm[1], c.X - 32, c.Y - 20); }
    for (const c of comets) { if (c.t <= 60) { if (c.t >> 3 & 1) { g.fillStyle = '#ffe27a'; for (let x = W - 8; x > W * .3; x -= 14) g.fillRect(x, Math.round(c.y + OY), 7, 2); } } else spr(A.starB, c.x + scroll - 13, c.y - 13); }
    C.place && home - scroll < W + 260 && C.place(S, f);
    for (const u of pals) if (!u.got) spr(A.uni[(G.t >> 3) % 8], u.x - 36, u.y - 30 + sin(G.t * .05) * 5);
    friends.forEach((u, i) => { const q = trail[Math.min(trail.length - 1, 30 + i * 26 + (G.np - 1) * 24)]; u.cx = (u.cx ?? u.x) + (q[0] - 30 - i * 16 - (u.cx ?? u.x)) * .1; u.cy = (u.cy ?? u.y) + (q[1] - (u.cy ?? u.y)) * .1; if (!S.landed) spr(A.uni[((G.t >> 2) + i * 3) % 8], u.cx - 36, u.cy - 34); else spr(A.uni[((G.t >> 3) + i * 3) % 8], home - 190 + i * 62, 14 + i * 17 % 34); });
    for (const p of ps.slice().reverse()) if (!blink(p)) { if (p.gone) { spr(A.balloons[0], p.x + scroll - 2, p.y - 62); person(p.art.cheer[0], p.x + scroll, p.y + 18); tag(p, p.x + scroll, p.y - 44); } else rider(p, p.x + scroll, p.y, p.wing, p.mount); }
    for (const r of rings) if (!r.got) spr(A.ring[1], r.x - 17, r.y - 36);
    drawP();
  };
  // Glide to a resting place
  S.glide = function* (x, y) { const from = ps.map(p => [p.x, p.y]); for (let i = 0; i <= 90; i++) { const e = ease(i / 90); ps.forEach((p, n) => { const tx = x - scroll - n * 12, ty = y - n * 44; p.x = from[n][0] + (tx - from[n][0]) * e; p.y = from[n][1] + (ty - from[n][1]) * e - sin(e * 3.1) * 14; }); yield; } };
  return S;
}
function bolt(x0, y0, y1, col, seed) { let x = x0; const r = rng((G.t >> 2) + seed); for (let y = y0 + OY; y < y1; y += 10) { const n = x0 + (r() - .5) * 18; for (const [w, c] of [[9, col], [4, '#ffffff']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(Math.round(x), y); g.lineTo(Math.round(n), y + 10); g.stroke(); } x = n; } }
const forever = function* () { while (true) yield; };

// Part 2
function sky() {
  Snd.music('sky'); card('Part 2', 'The unicorn ride'); G.friends = 0;
  return flight({
    len: 7740, mount: 'uni', hit: 26, sky: ['#f48fc4', '#ffe3c9'], dusk: s => clamp((s - .87) / .13, 0, 1) * .55,
    storms: [700, 1000, 1330, 1590, 1900, 2380, 2560, 2860, 3120, 3380, 3600, 4050, 4170, 4500, 4820, 5140, 5260, 5600, 5900, 6180, 6300, 6640, 6900, 7180], puffs: [1200, 1740, 2200, 2700, 3000, 3480, 3900, 4340, 4680, 5000, 5440, 5760, 6060, 6480, 6780, 7060],
    rings: [[1480, 90], [2260, 140], [3280, 70], [4260, 120], [5060, 80], [5980, 140], [6760, 90]], pals: [820, 2100, 3700, 5350, 6560],
    place(S, f) { const h = S.home; for (const [x, y] of [[-150, 176], [-60, 168], [30, 172], [-110, 190], [0, 186], [90, 182]]) spr(f(A.clouds[3]), h + x, y); spr(A.house, h - 26, 74); spr(A.lollies[0], h - 62, 104); spr(A.cane, h + 88, 124); },
    *arrive(S) {
      yield* S.glide(S.home - 74, 122); Snd.play('win'); confetti(S.home, 60, 80); S.landed = true;
      yield* say([1, 'Wow! A little house made of candy, up in the clouds!'], [2, 'Can I eat the door?'], ['unicorn', 'You can have a tiny nap here. The bed is a marshmallow.']);
      for (let i = 0; i < 90; i++) { S.dusk = .55 + i / 90 * .45; yield; }
      yield* say([1, 'It is so dark now, and so many stars! Can we go home?'], ['unicorn', 'I will take you down. But be careful, the forest is different at night...']);
      go(() => enter(3)); yield* forever();
    }
  });
}

// Part 3: the walk
function nightWalk() {
  Snd.music('night'); card('Part 3', 'Zombie night'); let q = null;
  const Z = x => ['zombie', x];
  const L = build(2336, {
    theme: 'night', seed: 77, pets: 0,
    segs: [[-160, 640, 176], [688, 1040, 176], [1040, 1200, 160], [1264, 1600, 176], [1712, 2000, 176], [2064, 2336, 176]],
    plats: [[290, 136, 56, 'v'], [366, 106, 48, 'b'], [800, 134, 56, 'p'], [880, 104, 48, 'y'], [1380, 136, 56, 'b'], [1460, 106, 56, 'p'], [1620, 156, 36, 'y'], [1672, 142, 32, 'v'], [1830, 134, 56, 'p'], [1906, 104, 48, 'b'], [2130, 136, 56, 'y']],
    items: [...row(130, 158, 3), ...row(304, 122, 2), ...row(376, 92, 2), ...arc(640, 140, 4, 48, 24), ...row(812, 120, 2), ...row(890, 90, 2), { k: 'heart', x: 905, y: 62 }, ...row(1070, 142, 4), ...arc(1200, 126, 4, 64, 22), ...row(1394, 122, 2), ...row(1476, 92, 2), ...row(1628, 140, 2), ...row(1678, 126, 2), ...row(1844, 120, 2), ...row(1916, 90, 2), { k: 'heart', x: 1930, y: 62 }, ...arc(2000, 136, 4, 64, 24), ...row(2145, 122, 2)],
    foes: [420, 560, 800, 960, 1130, 1380, 1520, 1830, 1940, 2200].map(x => ({ k: 'zombie', x })), checks: [706, 1282, 2080],
    hints: [[62, 'The pink zombies are awake. Jump over them, or hop on their heads to make them dizzy!'], [2540, 'Oh no, there are party creepers here too!']],
    tick(S) { S.trigger(4440, caught); },
    front(S) { if (q) { const s = q.s === 'cast' ? A.queen.cast[0] : A.queen.idle[(G.t >> 4) & 1]; spr(s, q.x - 42, q.y - 85 + sin(G.t * .06) * 3, true); } }
  }).gap(64).flat(288, { f: [Z(90), Z(210)], b: [[110, 42, 56, 'p']] }).y(160).flat(160, { f: [['creeper', 80]], c: [[40, 4]] }).y(176).gap(48)
    .flat(304, { k: 12, s: [70], b: [[104, 88, 56, 'b'], [180, 94, 56, 'y']], h: [208, 120], f: [Z(180), Z(260)] }).bars(160, [[18, 16, 36, 'v'], [70, 28, 32, 'p', [0, 18, 200]], [120, 16, 34, 'b']])
    .flat(336, { f: [Z(90), ['creeper', 200], Z(290)], b: [[60, 44, 48, 'y'], [126, 76, 56, 'p']] }).gap(64).y(160).flat(224, { f: [Z(130)], c: [[40, 5]] }).y(176).flat(160, { k: 30, f: [Z(110)] }).gap(48)
    .flat(240, { f: [Z(80), Z(130), Z(180)], b: [[50, 44, 64, 'v'], [134, 74, 48, 'b']] }).flat(560).done(4752);
  function* caught(S) {
    const [p] = S.ps; yield* S.walkTo(4450); S.foes.forEach((e, i) => { const n = S.foes.length - 1 - i; if (e.k === 'zombie' && n < 4) { e.s = 'cheer'; e.y = 176; e.x = p.x + [46, 134, -74, -104][n]; e.dir = n < 2 ? -1 : 1; puff(e.x, 150, 8, { cols: ['#c4f0b8', '#ffb4dc'] }); } });
    yield* wait(20); Snd.play('call');
    yield* say(['zombies', 'Queeeen! Queeeen! Somebody is in our forest!']);
    q = { x: p.x + 90, y: -40 }; Snd.play('spell'); for (let i = 0; i <= 80; i++) { q.y = -40 + ease(i / 80) * 190; puff(q.x, q.y - 30, 1, { v: 1, img: [A.starS, A.starPS], life: 24 }); yield; }
    yield* say(['queen', 'Who is walking in my night forest?'], [1, 'I am {1}. I only want to go home.'], [2, 'And I am {2}. We are not scared! Well, a little bit.'], ['queen', 'Nobody goes home! My star wand will lock you in a place with no way out!']);
    q.s = 'cast'; Snd.play('spell'); for (let i = 0; i < 50; i++) { const t = i / 50; puff(q.x - 50 * t - 20, q.y - 60 + t * 20, 2, { v: .8, img: [A.starS, A.starPS], life: 22 }); yield; }
    G.flash = 14; S.pose = 'ouch'; yield* wait(14); go(() => start(cage())); yield* forever();
  }
  return walker(L);
}

// Part 3: locked in, wave the wand
const FLAT = [[-320, 1600, 176]], low = seed => decorate(FLAT, seed).filter(d => d[0].height < 90);
function cage() {
  Snd.music('night'); const S = { kind: 'wave', out: false }, ps = heroes(() => ({})), decor = low(9); let power = 0, open = false, gx = null, gy = 0, last = null, script = intro(), sparkT = 0; const orbit = [];
  S.restart = () => { }; S.need = 4600;
  function* intro() { yield* wait(30); yield* say([1, 'There is no door! But look, somebody left a magic wand in here...'], [2, 'There are two of them! Wave yours, I will wave mine!']); hint(G.touch ? 'Wave the wand! Draw big circles with your finger.' : 'Wave the wand! Move the mouse in big circles, or press your keys fast.', 9999); }
  S.add = n => { if (script || open) return; power += n; sparkT += n; while (sparkT > 130) { sparkT -= 130; orbit.push({ a: R() * TAU, r: 48 + R() * 40, pink: orbit.length % 2, big: R() > .7 }); Snd.play('spark'); } if (power >= S.need) { open = true; hintT = 1; bar(null, null); script = free(); } };
  S.move = (x, y, id) => { if (script || open) { last = null; return; } last = last || {}; if (last[id]) { const n = Math.min(40, hypot(x - last[id][0], y - last[id][1])); if (NET.on) NET.pad.wand += n; else S.add(n); } last[id] = [x, y]; P.push({ x: x + camX, y: y - OY + camY, vx: R() - .5, vy: R() - .5, g: .02, life: 34, img: R() > .5 ? A.starS : A.starPS }); };
  S.key = () => S.add(75);
  function* free() {
    Snd.play('win'); const cx = W / 2;
    yield* say([1, 'The stars are coming! Pink ones and yellow ones!']);
    gx = -130; for (let i = 0; i <= 110; i++) { const e = ease(i / 110); gx = -130 + e * (cx - 60 + 130 - 10); gy = -70 + e * 148; if (i % 2 === 0) P.push({ x: gx + 10, y: gy + 60, vx: -.5, vy: 0, g: 0, life: 60, c: RAINBOW[(i >> 1) % 7], s: 5 }); yield; }
    Snd.play('boom'); G.flash = 10; G.shake = 14; confetti(cx, 130, 120); S.broken = true; orbit.length = 0;
    yield* wait(40); yield* say(['giant', 'I am the biggest unicorn in the whole forest. I saw your stars, {us}!'], [1, 'You are ALL rainbow! Will you help me?'], ['giant', 'Climb on. Let us talk to that queen!'], [2, 'I will come on my own unicorn!']);
    go(() => { G.hearts = G.max; start(boss()); }); yield* forever();
  }
  S.step = () => { camX = 0; if (script && script.next().done) script = null; if (!open && !script) bar('Wand magic', power / S.need); for (const o of orbit) o.a += .03; };
  S.draw = () => {
    backdrop('night'); for (const d of decor) spr(nite(d[0]), d[1], d[2]); drawGround(FLAT, 'night'); const cx = Math.round(W / 2), y = OY;
    const post = (x, h, top) => { for (let k = 0; k < h; k += 2) { g.fillStyle = '#5a2a78'; g.fillRect(x - 1, top + k, 6, 2); g.fillStyle = (k >> 2) % 2 ? '#ffffff' : '#c77df0'; g.fillRect(x, top + k, 4, 2); } };
    if (!S.broken) { g.fillStyle = '#c77df044'; g.fillRect(cx - 38, 84 + y, 76, 92); for (const d of [-24, 0, 22]) post(cx + d, 90, 86 + y); }
    for (const p of ps) { const s = p.art, x = cx + (ps.length > 1 ? (p.i ? 17 : -17) : 0), k = open ? s.cheer[(G.t >> 3) & 1] : script ? s.idle[(G.t >> 5) & 1] : s.wand[(G.t >> 3) + p.i & 1]; person(k, x, 176, p.i > 0); tag(p, x, 118); }
    if (!S.broken) { for (const d of [-40, -14, 10, 36]) post(cx + d, 92, 84 + y); g.fillStyle = '#5a2a78'; g.fillRect(cx - 44, 76 + y, 88, 12); g.fillRect(cx - 44, 170 + y, 88, 10); g.fillStyle = '#ffd84a'; g.fillRect(cx - 42, 78 + y, 84, 8); g.fillRect(cx - 42, 172 + y, 84, 6); g.drawImage(A.starB, cx - 13, 62 + y); }
    for (const o of orbit) spr(o.big ? (o.pink ? A.starP : A.star) : o.pink ? A.starPS : A.starS, cx + cos(o.a) * o.r - 7, 128 + sin(o.a) * o.r * .7 - 7);
    if (gx != null) spr(A.giant[(G.t >> 2) % 8], gx, gy); drawP();
  };
  return S;
}

// Part 3: the queen
function boss() {
  Snd.music('boss'); const S = { kind: 'fly', out: false }, HP = G.np > 1 ? 130 : 86, decor = low(9), shots = [], bad = []; let hp = HP, t = 0, day = 0, script = intro(), hit = 0, won = false, runX = 0;
  const spot = i => i ? { x: 48, y: 62 } : { x: 74, y: 96 }, ps = S.ps = heroes(i => ({ ...spot(i), vx: 0, vy: 0, inv: 0, wing: 0 })); S.p = ps[0]; const q = { x: W - 48, y: 100, cast: 0 };
  function* intro() { yield* wait(30); yield* say(['queen', 'How did you get out?! Stars, catch them!'], ['giant', 'Fly in front of her. My rainbow stars will do the rest!']); hint('Dodge the purple stars. Fly in front of the queen to hit her!', 260); }
  S.restart = () => { bad.length = shots.length = 0; hp = Math.min(HP, hp + 6); ps.forEach((p, i) => Object.assign(p, spot(i), { vx: 0, vy: 0, inv: 120 })); t = 0; };
  const hurt = p => { if (p.inv || script || S.out || G.fadeTo) return; p.inv = 110; lose(p.x, p.y); };
  function* win() {
    won = true; bad.length = 0; bar(null, null); Snd.music(null); Snd.play('boom'); confetti(q.x, q.y, 120); G.shake = 14;
    yield* wait(30); yield* say(['queen', 'Oh no! My wand is out of magic! Zombies, run!']); Snd.play('call');
    for (let i = 0; i < 120; i++) { runX += 2.2; q.y -= 1.1; q.x += 1.2; for (const p of ps) p.y += ((p.i ? 62 : 92) - p.y) * .05; day = i / 120; if (i % 24 === 0) confetti(R() * W, 40 + R() * 40, 20); yield; }
    Snd.play('win'); day = 1; yield* say([1, 'The night is over! Look, rainbows everywhere!']); go(() => start(party(false))); yield* forever();
  }
  S.step = () => {
    camX = 0; if (script && script.next().done) script = null; if (hit) hit--; if (q.cast) q.cast--; for (const p of ps) { if (p.inv) p.inv--; p.wing += .25; }
    if (script || S.out || G.fadeTo) return; t++; bar('Zombie Queen', hp / HP);
    for (const p of ps) { steer(p, p.i ? 34 : 40, p.i ? 150 : 130, p.i ? 36 : 56, W * .55); if (t % 15 === p.i * 7) { shots.push({ x: p.x + (p.i ? 26 : 44), y: p.y - (p.i ? 20 : 24), c: t / 15 | 0 }); if (!p.i) Snd.play('shoot'); } }
    q.x = W - 48 + sin(t * .013) * 8; q.y = 84 + sin(t * .017) * 54;
    const mood = hp > HP * .66 ? 0 : hp > HP * .33 ? 1 : 2, p = ps[Math.floor(t / 125) % ps.length]; // She gets crosser as her magic runs out
    if (t % 125 === 100) { q.cast = 30; Snd.play('spell'); const a0 = atan2(p.y - 8 - q.y, p.x - q.x); for (const d of mood ? [-.5, 0, .5] : [-.3, .3]) bad.push({ x: q.x - 20, y: q.y - 10, vx: cos(a0 + d) * 1.5, vy: sin(a0 + d) * 1.5 }); }
    if (mood && t % 210 === 40) for (let i = 0; i < 3; i++) bad.push({ x: 30 + (i * .33 + R() * .1) * W * .6, y: -14 - i * 26, vx: 0, vy: 1.15 });
    if (mood > 1 && t % 170 === 150) for (let i = 0; i < 2; i++) bad.push({ x: W * (.3 + i * .2), y: 150, vx: -.5 - i * .25, vy: -3.3, g: .035, cake: 1 }); // The little zombies throw cupcakes
    for (let i = shots.length; i--;) { const s = shots[i]; s.x += 4.2; if (Math.abs(s.x - q.x) < 22 && Math.abs(s.y - q.y) < 38) { shots.splice(i, 1); hp--; hit = 8; Snd.play('hit'); puff(s.x, s.y, 8, { v: 2 }); if (hp <= 0) { shots.length = 0; script = win(); return; } } else if (s.x > W + 20) shots.splice(i, 1); }
    for (let i = bad.length; i--;) { const b = bad[i]; b.x += b.vx; b.y += b.vy; b.vy += b.g || 0; const h = ps.find(p => hypot(b.x - p.x - 4, b.y - p.y + 2) < (p.i ? 17 : 21)); if (h) { bad.splice(i, 1); hurt(h); } else if (b.x < -20 || b.y > 200 || b.y < -90) bad.splice(i, 1); }
  };
  S.draw = () => {
    const world = n => { backdrop(n); for (const d of decor) spr(THEMES[n].f(d[0]), d[1], d[2]); drawGround(FLAT, n); };
    world('night'); if (day) { g.globalAlpha = day; world('day'); g.globalAlpha = 1; }
    for (let i = 0; i < 4; i++) { const x = W * .3 + i * W * .2; person(won ? A.zombie.walk[(G.t >> 2) % 4] : A.zombie.cheer[((G.t >> 3) + i) & 1], won ? x + (i < 2 ? -runX : runX) : x, 178, won ? i < 2 : i > 1); }
    for (const b of bad) { if (b.cake) spr(A.cupcake, b.x - 13, b.y - 14); else spr(A.starQ, b.x - 8, b.y - 8); if (G.t % 6 === 0) puff(b.x, b.y, 1, { v: .3, g: 0, life: 16, cols: ['#e3b4ff', '#ffffff'] }); }
    for (const s of shots) { g.fillStyle = RAINBOW[s.c % 7]; g.fillRect(Math.round(s.x - 16), Math.round(s.y) - 1 + OY, 12, 3); spr(s.c % 2 ? A.star : A.starP, s.x - 8, s.y - 8); }
    if (!(hit && G.t & 2)) spr(won ? A.queen.ouch[0] : q.cast ? A.queen.cast[0] : A.queen.idle[(G.t >> 4) & 1], q.x - 42, q.y - 45, true);
    for (const p of ps.slice().reverse()) if (!blink(p)) { if (p.i) rider(p, p.x, p.y, p.wing); else { spr(A.giant[(G.t >> 2) % 8], p.x - 54, p.y - 52); person(p.art.ride[(G.t >> 4) & 1], p.x - 2, p.y + 10); tag(p, p.x - 2, p.y - 48); } }
    drawP();
  };
  return S;
}

// Part 4: candy land and the tea party
function candyLand() {
  Snd.music('tea'); card('Part 4', 'The tea party'); G.cups = 0; let big = 0, cheer = false; const C = x => ['creeper', x];
  const L = build(-160, {
    theme: 'land', seed: 123, pets: 0, pup: true, hints: [[62, '{dog} the rainbow puppy is with you. Find 6 teacups for the tea party!'], [860, 'Bounce up high for the next teacup!'], [2560, 'Mmm, can you smell the tea?']],
    tick(S) { S.trigger(2710, tea); },
    back() { spr(A.table, 2836, 119); ['bunny', 'kitten', 'hamster'].forEach((k, i) => petSpr(k, 2862 + i * 34, 178, i > 1, (G.t >> 4) + i & 1)); person((cheer ? A.friendCheer : A.friend)[(G.t >> (cheer ? 3 : 5)) & 1], 2818, 176, true); },
    front(S) { if (S.pupHome) { if (big > 1) spr(A.dog[(G.t >> 2) % 8], 2733, 176 - 62 - Math.abs(sin(G.t * .06)) * 12); else { const k = big > 0 && G.t >> 2 & 1 ? A.pupBig[0] : A.pup[G.t >> 4 & 1]; spr(k, 2766 - k.width / 2, 177 - k.height); } } }
  }).flat(560, { c: [[310, 3]], cup: [470, 0] }).gap(48).flat(272, { b: [[60, 44, 48, 'p'], [130, 78, 48, 'b']], cup: [154, 108], f: [C(210)] }).bars(128, [[42, 18, 44, 'y', [22, 0, 200]]])
    .flat(256, { s: [70], b: [[110, 92, 56, 'v']], cup: [138, 122] }).y(160).flat(160, { f: [C(90)] }).y(144).flat(160, { k: 20, c: [[50, 4]] }).gap(64).y(176)
    .flat(320, { f: [C(90), C(250)], b: [[130, 44, 64, 'p']], cup: [162, 74] }).bars(192, [[22, 18, 36, 'b'], [80, 32, 36, 'y', [0, 20, 210]], [138, 18, 36, 'v']])
    .flat(288, { k: 12, s: [160], b: [[60, 44, 48, 'p'], [196, 98, 56, 'b']], cup: [224, 128] }).gap(48).flat(288, { f: [C(110), C(220)], b: [[110, 44, 56, 'y'], [176, 78, 48, 'p']], cup: [200, 108] }).flat(560).done(2968);
  function* tea(S) {
    yield* S.walkTo(2724); S.pupHome = true;
    yield* say(['friend', 'Hello {us}! I am {friend}. I am a zombie, but a kind one!'], [1, 'I love your pink glasses and your long dress!'], ['friend', G.cups > 5 ? 'You found all 6 teacups! Thank you! Now everybody can have tea.' : 'Thank you for the teacups! Sit down, the tea is hot.']);
    cheer = true; Snd.play('win'); confetti(2830, 90, 90); yield* wait(70); cheer = false;
    yield* say([2, 'This cake is SO good.'], ['friend', 'And this special tea is for {dog}...']);
    Snd.play('spell'); for (let i = 0; i < 70; i++) { big = i / 70; if (i % 3 === 0) puff(2766, 156, 2, { v: 1.4, cols: ['#6fb8f5', '#b5defc', '#ffffff'] }); yield; }
    big = 2; G.flash = 10; Snd.play('win'); confetti(2766, 130, 90); yield* wait(40);
    yield* say(['dog', 'Woof? WOOF WOOF!'], [1, '{dog} has blue wings!'], ['friend', 'It is magic tea! Now {dog} can carry you to the stars. Say hello to the big one from me!']);
    go(() => start(toStars())); yield* forever();
  }
  return walker(L);
}
function toStars() {
  Snd.music('space'); let house = 0, happy = 0; const houseY = () => W >= 330 ? 186 : Math.min(276, H - OY - 52);
  return flight({
    len: 4300, mount: 'dog', hit: 23, puff: 'jaw', space: 1, sky: ['#3a2f86', '#c27fd0'], dusk: () => .35, sky2: ['#1f1a5c', '#7a4cb4'], hint: 'Fly {dog} to the stars! Watch out for giant gobstoppers and shooting stars.',
    puffs: [620, 900, 1120, 1420, 1640, 1960, 2200, 2420, 2760, 2960, 3200, 3440, 3680, 3900, 4080], comets: [820, 1300, 1820, 2120, 2600, 3080, 3400, 3820, 4160], rings: [[760, 120], [1540, 70], [2320, 140], [3020, 80], [3760, 120]],
    place(S) { const h = S.home; spr(A.bigStar[happy && G.t >> 4 & 1 ? 1 : 0], h - 30, 26 + sin(G.t * .04) * 4); if (house) { const k = Math.min(1, house), w = Math.round(A.starHouse.width * k); g.drawImage(A.starHouse, Math.round(W - 62 - w / 2), Math.round(houseY() + OY - 116 * k), w, Math.round(116 * k)); } },
    *arrive(S) {
      yield* S.glide(S.home - 90, 92); happy = 1;
      yield* say([1, 'Hi star! How are you?'], ['star', 'Hello {us}! I am very well and very shiny. Nobody ever visits me!'], ['star', 'You are so kind. I have a present for you: a house!'], [1, 'A HOUSE?']);
      Snd.play('spell'); const y0 = S.ps.map(p => p.y); for (let i = 0; i <= 70; i++) { house = i / 70; S.ps.forEach((p, n) => { p.y = y0[n] - ease(i / 70) * (n ? 4 : 32); }); if (i % 4 === 0) puff(S.pos() + W - 62, houseY() - 50, 3, { v: 2, img: [A.starS, A.starPS] }); yield; }
      Snd.play('win'); confetti(S.pos() + W - 62, houseY() - 90, 90);
      yield* say(['star', 'A star house in pink, blue, yellow and purple. You can come back any time you like.'], [2, 'Best present EVER.'], [1, 'Thank you, big star! Now let us show everybody. Down we go, {dog}!']);
      go(() => enter(5)); yield* forever();
    }
  });
}

// Part 5: the way down, the ghost queen and the rescue
function wayDown() {
  Snd.music('sky'); card('Part 5', 'The ghost queen'); let zap = 0;
  const S = flight({
    len: 2100, mount: 'dog', hit: 26, sky: ['#6a5cc0', '#ffc3dd'], dusk: s => .5 * (1 - s), bolt: '#ff8fd0', hint: 'Flying home! Careful, pink and yellow lightning!',
    storms: [560, 800, 1010, 1120, 1380, 1560, 1700, 1900, 2060], puffs: [700, 1240, 1480, 1820], rings: [[940, 120], [1640, 80]],
    *arrive(S) {
      const [p] = S.ps; yield* S.glide(S.pos() + W * .42, 104); yield* say([1, 'Almost home! Good dog, {dog}!'], ['dog', 'Woof woo...']);
      zap = 26; Snd.play('zap'); G.flash = 12; G.shake = 14; yield* wait(8); p.gone = true; Snd.play('boom');
      for (let i = 0; i < 5; i++) { puff(p.x + S.pos(), p.y, 46, { v: 3.6, up: 1.4, g: .05, life: 110, s: 2 }); yield* wait(7); }
      for (let i = 0; i < 60; i++) { for (const q of S.ps) q.y += .35; yield; }
      yield* say([1, '{dog}! Oh no! {dog} turned into sprinkles!'], [2, 'Do not cry, {1}. We will find a way!'], [1, 'Maybe somebody magic can help us...']);
      for (let i = 0; i < 80; i++) { for (const q of S.ps) q.y += 1; tears(p.x + S.pos() + 2, p.y - 12); if (i === 40) go(() => start(ghostGarden())); yield; } yield* forever();
    }
  }), draw = S.draw;
  S.draw = () => { draw(); if (zap) { zap--; const [p] = S.ps; bolt(p.x - 6, -OY, p.y + OY, '#ff8fd0', 3); bolt(p.x + 8, -OY, p.y + OY, '#ffe27a', 8); } };
  return S;
}
const castleEnd = (x, sad) => { spr(A.castle, x - 85, 30); spr(sad ? A.gqueenNo : A.gqueen[(G.t >> 3) % 4], x - 66, 102 + sin(G.t * .05) * 5, true); };
function ghostGarden() {
  Snd.music('ghost'); let sad = false; const O = x => ['ghost', x], C = x => ['creeper', x];
  const L = build(-160, {
    theme: 'ghost', seed: 211, pets: 0, hints: [[62, 'Find the ghost queen. Hop on a ghost and it goes poof!'], [1800, 'I can see a castle!']], tick(S) { if (!S.busy && lead0(S).x < 130) tears(lead0(S).x + 2, lead0(S).y - 34); S.trigger(3020, ask); }, back() { castleEnd(3180, sad); }
  }).flat(560, { f: [O(440)], c: [[330, 3]] }).gap(48).flat(304, { f: [O(110), O(240)], b: [[130, 46, 56, 'p']] }).bars(144, [[18, 18, 36, 'b'], [86, 30, 40, 'v', [0, 18, 210]]])
    .flat(256, { k: 12, s: [80], b: [[120, 92, 56, 'y']], h: [148, 122], f: [C(210)] }).y(160).flat(160, { f: [O(90)] }).y(144).flat(128, { c: [[30, 4]] }).y(176).gap(64)
    .flat(336, { k: 14, f: [O(110), O(200), O(290)], b: [[80, 46, 56, 'v'], [160, 78, 56, 'b']] }).bars(208, [[22, 18, 36, 'y'], [84, 30, 36, 'p', [0, 20, 200]], [148, 20, 40, 'b', [14, 0, 180]]])
    .flat(320, { f: [C(100), O(200), O(270)], b: [[120, 46, 56, 'p']] }).gap(64).flat(288, { k: 14, s: [90], b: [[126, 94, 64, 'v']], f: [O(160), O(240)] }).gap(48).flat(576, { f: [O(110)], c: [[170, 5]] }).done(3290);
  function* ask(S) {
    yield* S.walkTo(3052);
    yield* say(['ghost', 'Whooo is crying in my garden?'], [1, 'Hello, ghost queen. Lightning hit {dog}, and now {dog} is only sprinkles. Can you please bring my dog back?'], ['ghost', 'Hmm. You ask very nicely.']);
    sad = true; yield* say(['ghost', 'But NO. Not until you bring me a unicorn. And not just any unicorn. The coolest one in the whole world!'], [2, 'I think I know who can help!'], [1, 'Wait here. I know who to ask!']);
    go(() => start(askFriend())); yield* forever();
  }
  return walker(L);
}
const lead0 = S => S.ps[0];
function askFriend() {
  Snd.music('tea'); const S = { kind: 'scene', out: false, restart() { } }, ps = heroes(() => ({})), decor = low(31); let show = -1, script = story();
  function* story() {
    yield* wait(40); yield* say([1, '{friend}! Lightning hit {dog}! And the ghost queen wants the coolest unicorn in the world.'], ['friend', 'Oh no! Poor {dog}! Do not worry. I know her very well.']);
    Snd.play('spell'); for (let i = 0; i <= 90; i++) { show = ease(i / 90); if (i % 3 === 0) puff(W + 60 - show * 110, 120, 2, { v: 1.4, img: [A.starS, A.starPS] }); yield; }
    Snd.play('win'); confetti(W - 60, 90, 90); yield* say(['friend', 'Purple, pink, green and blue. The coolest unicorn in the whole world!'], [1, 'She is beautiful! Thank you, {friend}!'], ['friend', 'Fly fast. And come back for the party!']);
    go(() => start(rescue())); yield* forever();
  }
  S.step = () => { camX = 0; if (script.next().done) script = forever(); };
  S.draw = () => { backdrop('land'); for (const d of decor) spr(d[0], d[1], d[2]); drawGround(FLAT, 'land'); const m = Math.round(W / 2); spr(A.table, m - 150, 119); person(A.friend[(G.t >> 5) & 1], m + 42, 176, true); ps.forEach(p => { person(p.art.idle[(G.t >> 5) & 1], m - 6 - p.i * 28, 176); tag(p, m - 6 - p.i * 28, 118); }); if (show >= 0) spr(A.cool[(G.t >> 2) % 8], W + 30 - show * 104, 110 - (1 - show) * 90, true); drawP(); };
  return S;
}
function rescue() {
  Snd.music('ghost'); let pup = 0, given = false;
  const S = flight({
    len: 3000, mount: 'cool', hit: 23, puff: 'ghost', sky: ['#5a68c8', '#f2a9dc'], dusk: () => .25, hint: 'Back to the ghost queen! Her ghosts want to play, do not touch them.',
    storms: [1000, 1500, 1620, 2100, 2500, 2800], puffs: [520, 700, 880, 1160, 1320, 1760, 1900, 2040, 2280, 2420, 2640, 2900], rings: [[780, 90], [1420, 130], [2200, 70], [2720, 120]],
    place(S) { const h = S.home; for (let x = -140; x < 260; x += 60) spr(THEMES.ghost.f(A.clouds[3]), h + x - 20, 168 + (x % 40 ? 5 : 0)); castleEnd(h + 50, false); if (given) spr(A.cool[(G.t >> 3) % 8], h + 24, 116, true); if (pup) spr(A.dog[(G.t >> 2) % 8], h - 118, 150 - 54 - Math.abs(sin(G.t * .1)) * 16); },
    *arrive(S) {
      yield* S.glide(S.home - 84, 120);
      yield* say([1, 'Ghost queen! Here is the coolest unicorn in the world!'], ['ghost', 'Ooooh! Purple! Pink! Green! Blue! She is PERFECT!'], ['ghost', 'A promise is a promise. Sprinkles, sprinkles, turn around...']);
      const [p] = S.ps; given = true; p.gone = true; Snd.play('spell'); for (let i = 0; i < 90; i++) { const a = i * .25, d = 70 * (1 - i / 90); for (let k = 0; k < 3; k++) P.push({ x: S.home - 86 + cos(a + k * 2.1) * d, y: 116 + sin(a + k * 2.1) * d * .7, vx: 0, vy: 0, g: 0, life: 24, c: RAINBOW[(i + k) % 7], s: 3 }); p.y = 120 - ease(i / 90) * 46; yield; }
      pup = 1; G.flash = 12; Snd.play('win'); confetti(S.home - 86, 110, 120); yield* wait(40);
      yield* say(['dog', 'WOOF WOOF WOOF!'], [1, '{dog}! You are back! I missed you so much!'], ['ghost', 'I am sorry I was grumpy. I never get invited to parties.'], [1, 'Then come with us. Everybody is invited!'], [2, 'PARTY!']);
      go(() => start(party(true))); yield* forever();
    }
  });
  return S;
}

// Rainbows after part 3, and the big party at the very end
function party(final) {
  Snd.music('party'); const S = { kind: 'party', out: false, restart() { } }, ps = heroes(() => ({})), decor = low(9), loons = Array.from({ length: 9 }, (_, i) => ({ x: R() * 900, y: 60 + R() * 200, c: i % 7 })); let t = 0, script = final ? null : next();
  if (final) card('The end', 'The big party!'); const both = final ? [A.sophie, A.mark] : ps.map(p => p.art);
  const kinds = ['bunny', 'kitten', 'puppy', 'hedgehog', 'squirrel', 'mouse', 'hamster', 'chick'];
  function* next() {
    yield* wait(200); yield* say(['giant', 'You did it! I know a land where every day is a tea party. Would you like to see it?'], [1, 'Yes! I love tea parties!'], ['giant', 'This little rainbow puppy wants to come too. The name is {dog}.'], ['dog', 'Woof!']);
    go(() => enter(4)); yield* forever();
  }
  S.step = () => { camX = 0; t++; if (script) script.next(); if (t % 40 === 0) confetti(R() * W, 10 + R() * 50, 24); for (const b of loons) { b.y -= .4; if (b.y < -50) { b.y = 220; b.x = R() * W; } } if (final && t === 420) { $('stats').textContent = `Sweets and stars: ${G.candy}. Animal friends: ${G.pets.length} of 8. Unicorn friends: ${G.friends} of 5. Teacups: ${G.cups} of 6.`; $('end').hidden = false; } };
  const hop = (i, h = 9) => Math.abs(sin(G.t * .09 + i * 1.3)) * h;
  S.draw = () => {
    backdrop(final ? 'land' : 'day'); const rise = ease(Math.min(1, t / 90)), m = W / 2; for (const [k, d] of [[.08, 0], [.5, 20], [.92, 6]]) g.drawImage(A.rainbowS, Math.round(W * k - 75), Math.round(184 + OY - (75 + d * .3) * rise));
    if (final) spr(A.bigStar[G.t >> 4 & 1], m - 64, 4 + sin(G.t * .04) * 5);
    for (const d of decor) if (!final || d[0].height < 40) spr(d[0], d[1], d[2]); for (const b of loons) spr(A.balloons[b.c], b.x % W, b.y); drawGround(FLAT, final ? 'land' : 'day');
    for (let i = 0; i < 3; i++) { const a = G.t * .012 + i * 2.1; spr(A.uni[((G.t >> 2) + i * 3) % 8], W / 2 - 36 + cos(a) * W * .36, 34 + sin(a * 2) * 18, sin(a) > 0); }
    if (final) {
      spr(A.giant[G.t >> 4 & 1 ? 0 : 1], m - W * .5 + 2, 68); spr(A.cool[G.t >> 4 & 1 ? 1 : 0], m + W * .5 - 84, 112, true); spr(A.queen.idle[G.t >> 4 & 1], m + W * .22 - 42, 88, true); spr(A.gqueen[(G.t >> 3) % 4], m + W * .36 - 24, 74 - hop(3, 8), true);
      person(A.zombie.cheer[G.t >> 3 & 1], m - W * .44, 178 - hop(1)); person(A.zombie.cheer[G.t + 8 >> 3 & 1], m + W * .44, 178 - hop(2), true); person(A.friendCheer[G.t >> 3 & 1], m + 50, 178 - hop(4, 5), true); spr(A.dog[(G.t >> 2) % 8], m - 92, 122 - hop(5, 12));
    } else spr(A.giant[G.t >> 4 & 1 ? 0 : 1], m - 128, 176 - 99);
    both.forEach((a, i) => person(a.cheer[(G.t >> 3) + i & 1], final ? m - 14 + i * 32 : m + 30 + i * 34, 181 - hop(i, 12), i > 0));
    kinds.forEach((k, i) => { const x = m + (i - 3.5) * W / 8.4; petSpr(k, x, (final ? 196 : 184) - hop(i), x > m, hop(i) > 3); });
    if (!final && t > 200) spr(A.pup[G.t >> 3 & 1], m - 8, 155); drawP();
  };
  return S;
}

// The picture behind the title
function titleScene() {
  Snd.music('forest'); const S = { kind: 'title', out: false, restart() { }, step() { camX = 0; if (G.t % 160 === 0) confetti(R() * W, 0, 10); } };
  S.draw = () => {
    backdrop('day'); const m = Math.round(W / 2); spr(A.trees[0], m - 200, 40); spr(A.trees[1], m + 84, 40); spr(A.lollies[2], m - 82, 80); spr(A.lollies[0], m + 76, 104); drawGround(FLAT, 'day');
    spr(A.getBar(48, 'p'), m - 42, 148); spr(A.getBar(48, 'b'), m + 20, 158); person(A.sophie.jump[0], m - 18, 138 - Math.abs(sin(G.t * .05)) * 18); person(A.mark.jump[0], m + 44, 150 - Math.abs(sin(G.t * .05 + 1)) * 16); spr(A.uni[(G.t >> 3) % 8], m - 124, 84 + sin(G.t * .04) * 6);
    petSpr('bunny', m - 60, 182, false, G.t >> 4 & 1); spr(A.pup[G.t >> 4 & 1], m - 24, 155); person(A.zombie.walk[1], m + 110, 178, true); drawP();
  };
  return S;
}

// ---------- Controls ----------
const PADS = [$('t1'), $('t2')];
function pads() {
  const s = G.scene, play = s && /walk|fly/.test(s.kind) && !G.talk && G.touch && !G.paused; const duo = G.np > 1 && !NET.on; PADS.forEach((e, i) => { e.hidden = !play || (i > 0 && !duo); e.classList.toggle('duo', duo); }); PADS[0].classList.toggle('blue2', NET.on && NET.me === 1);
  if (!play && G.touch) { fingers.forEach(m => m.clear()); for (const k of [...K, NET.pad]) k.l = k.r = k.j = 0; } $('hud').hidden = !s || /title|party|scene/.test(s.kind); $('pz').hidden = !s || s.kind === 'title';
}
const fingers = [new Map(), new Map()];
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Space: 'j' };
const KEYS2 = { Numpad4: 'l', Numpad6: 'r', NumpadEnter: 'j', Numpad8: 'u', Numpad5: 'd', Numpad2: 'd', KeyJ: 'l', KeyL: 'r', KeyI: 'j', KeyK: 'd' }; // J, L and I are for laptops without a number pad
const ctl = n => NET.on ? NET.pad : K[n]; // When linked, this device steers one hero and the net sends it to both
const press = k => { k.j = 1; k.jp = 8; };
const tapTalk = () => { if (NET.on) NET.pad.next = 1; else nextLine(); };
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('pick').hidden || !$('net').hidden) home(); else if (G.scene.kind !== 'title') askPause(!G.paused); return; }
  const second = KEYS2[e.code], n = second && G.np > 1 ? 1 : 0, k = KEYS[e.code] || second, enter = e.code === 'Enter' || e.code === 'NumpadEnter'; if (document.activeElement && document.activeElement.tagName === 'BUTTON' && (e.code === 'Space' || enter)) return;
  if (k || enter) e.preventDefault(); if (e.repeat) return; Snd.wake();
  if (G.scene.kind === 'title') { if ($('net').hidden && (e.code === 'Space' || enter)) $('pick').hidden ? pick(store.get().part || 1) : begin(); return; }
  if (G.paused) return; if (G.talk) { if (k === 'j' || enter) tapTalk(); return; }
  if (!k) return; const c = ctl(n); c[k] = 1; if (k === 'j' || (k === 'u' && G.scene.kind === 'walk')) press(c); if (G.scene.key) { if (NET.on) c.key = 1; else G.scene.key(); }
});
addEventListener('keyup', e => { for (const [map, n] of [[KEYS, 0], [KEYS2, 1], [KEYS2, 0]]) { const k = map[e.code]; if (!k) continue; const c = ctl(n); c[k] = 0; if (k === 'u' && G.scene.kind === 'walk') c.j = 0; } });
// Touch: fingers can slide between the left and right arrows
PADS.forEach((box, n) => {
  const pad = box.querySelector('.pad'), jb = box.querySelector('.jb'), [L, Rb] = pad.children, F = fingers[n];
  const lr = () => { const c = ctl(n), r = pad.getBoundingClientRect(), m = r.left + r.width / 2; c.l = c.r = 0; for (const x of F.values()) x < m ? c.l = 1 : c.r = 1; if (c.l && c.r) c.l = c.r = 0; L.classList.toggle('held', !!c.l); Rb.classList.toggle('held', !!c.r); };
  const grab = (el, e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) { } };
  pad.addEventListener('pointerdown', e => { grab(pad, e); F.set(e.pointerId, e.clientX); lr(); });
  pad.addEventListener('pointermove', e => { if (F.has(e.pointerId)) { F.set(e.pointerId, e.clientX); lr(); } });
  jb.addEventListener('pointerdown', e => { grab(jb, e); press(ctl(n)); jb.classList.add('held'); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) { pad.addEventListener(t, e => { if (F.delete(e.pointerId)) lr(); }); jb.addEventListener(t, () => { ctl(n).j = 0; jb.classList.remove('held'); }); }
});
addEventListener('pointerdown', e => { Snd.wake(); if (e.pointerType === 'touch' && !G.touch) { G.touch = true; pads(); if (!$('pick').hidden) showPick(); } if (G.talk && !G.paused && !e.target.closest('button') && !(NET.on && NET.stalled())) tapTalk(); }, true);
addEventListener('pointerup', () => Snd.wake(), true); // iPad allows sound when the finger lifts
addEventListener('pointermove', e => { const s = G.scene; if (s && s.move && !G.paused) { const b = cv.getBoundingClientRect(); s.move((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H, e.pointerId); } });
for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => { if (!e.target.closest('button,input,a')) e.preventDefault(); }, { passive: false });

// ---------- Menus ----------
function pause(v) { G.paused = v; $('pause').hidden = !v; $('keys').textContent = G.np > 1 && !NET.on ? [0, 1].map(i => `${heroName(i)}: ${howTo(i)}`).join(' ') : howTo(0); calm(); pads(); if (!v && document.activeElement) document.activeElement.blur(); }
const askPause = v => NET.on ? NET.cmd(v ? 1 : 2) : pause(v);
const howTo = i => NET.on ? (G.touch ? 'Arrows to walk, up button to jump or fly.' : 'Arrow keys to walk, Space to jump or fly.') : G.touch ? (G.np > 1 ? (i ? 'Blue buttons on the right.' : 'Pink buttons on the left.') : 'Arrows to walk, up button to jump or fly.') : i ? 'Numpad 4 and 6 to walk, numpad Enter to jump or fly. No numpad? Use J, L and I.' : 'Arrow keys to walk, Space to jump or fly.';
let chosen = 1;
const saved = store.get(); if (saved.np) G.np = saved.np > 1 ? 2 : 1; if (Array.isArray(saved.who) && saved.who.length === 2 && saved.who.every(w => w === 'sophie' || w === 'mark')) G.who = saved.who;
document.querySelectorAll('.who').forEach(b => b.querySelector('img').src = A[b.dataset.who].idle[0].toDataURL());
function showPick() {
  document.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === G.np)); document.querySelectorAll('[data-pl]').forEach(s => { const i = +s.dataset.pl; s.hidden = i >= G.np; s.querySelector('.ctl').textContent = howTo(i); s.querySelectorAll('.who').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === G.who[i])); });
  store.set({ np: G.np, who: G.who });
}
function pick(n) { Snd.wake(); chosen = n; $('title').hidden = true; $('pick').hidden = false; $('start').textContent = `Start part ${n}`; if (document.activeElement) document.activeElement.blur(); showPick(); }
document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { G.np = +b.dataset.n; b.blur(); showPick(); }); document.querySelectorAll('.who').forEach(b => b.onclick = () => { G.who[+b.closest('[data-pl]').dataset.pl] = b.dataset.who; b.blur(); Snd.play('candy'); showPick(); });
function begin(n = chosen) { Snd.wake(); $('title').hidden = $('pick').hidden = $('end').hidden = true; if (document.activeElement) document.activeElement.blur(); G.candy = 0; G.pets = []; G.friends = 0; G.cups = 0; calm(); go(() => playPart(n)); }
function home() { NET.leave(); $('net').hidden = true; pause(false); G.fadeTo = null; hintT = 1; $('end').hidden = $('pick').hidden = true; $('title').hidden = false; $('card').classList.remove('on'); start(titleScene()); const n = store.get().part || 1; $('go').textContent = n > 1 ? `Continue part ${n}` : 'Play'; }
$('go').onclick = () => pick(store.get().part || 1); document.querySelectorAll('[data-part]').forEach(b => b.onclick = () => pick(+b.dataset.part)); $('start').onclick = () => begin(); $('online').hidden = !NET.can(); $('online').onclick = () => NET.menu(); $('back').onclick = () => home();
const again = () => { pause(false); $('end').hidden = true; go(() => playPart(G.part)); };
$('resume').onclick = () => askPause(false); $('again').onclick = () => NET.on ? NET.cmd(3) : again(); $('home').onclick = () => home(); $('replay').onclick = () => { if (NET.on) return NET.cmd(4); store.set({ part: 1 }); home(); }; $('pz').onclick = () => askPause(!G.paused);
const sound = v => { Snd.on = v; $('waves').style.display = v ? '' : 'none'; $('nowaves').hidden = false; $('nowaves').style.display = v ? 'none' : ''; store.set({ mute: !v }); }; $('snd').onclick = () => { Snd.wake(); sound(!Snd.on); $('snd').blur(); }; sound(!store.get().mute);
document.addEventListener('visibilitychange', () => { if (document.hidden) { Snd.sleep(); if (!NET.on && !/title|party/.test(G.scene.kind)) pause(true); } else Snd.wake(); });
addEventListener('blur', () => { if (!NET.on) calm(); NET.release(); fingers.forEach(m => m.clear()); });

// ---------- Main loop ----------
function resize() {
  const d = Math.min(devicePixelRatio || 1, 3), w = innerWidth, h = innerHeight; let k;
  if (NET.on) { W = NET.W; k = Math.min(w / W, h / 216); H = Math.ceil(h / k); } // Linked devices show the same width of the world
  else { SC = Math.max(1, Math.floor(Math.min(w * d / 270, h * d / 216))); W = Math.ceil(w * d / SC); H = Math.ceil(h * d / SC); k = SC / d; }
  OY = Math.round((H - 216) * .62); cv.width = W; cv.height = H; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; cv.style.left = NET.on ? (w - W * k) / 2 + 'px' : 0; g.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();
function tick() {
  inSim = true; G.t++; if (G.talk) G.talk.age++;
  if (G.fadeTo) { G.fade += .05; if (G.fade >= 1) { const f = G.fadeTo; G.fadeTo = null; G.fade = 1; f(); } } else if (G.fade > 0) G.fade -= .05;
  G.scene.step(); stepP(); for (const k of K) if (k.jp) k.jp--; if (G.shake) G.shake--; if (G.flash) G.flash--;
  if (hintT && !--hintT) $('hint').classList.remove('on'); if (cardT && !--cardT) $('card').classList.remove('on'); inSim = false;
}
function draw() {
  g.save(); if (G.shake) g.translate(Math.round((R() - .5) * G.shake * .6), Math.round((R() - .5) * G.shake * .6)); G.scene.draw(); g.restore();
  if (G.flash) { g.fillStyle = `rgba(255,255,255,${Math.min(.75, G.flash / 12)})`; g.fillRect(0, 0, W, H); }
  if (G.fade > 0) { g.fillStyle = '#ff8fbd'; const n = 20, r = Math.ceil(G.fade * (n + 2)); for (let y = 0; y < H; y += n) for (let x = 0; x < W; x += n) g.fillRect(x + (n - r) / 2 | 0, y + (n - r) / 2 | 0, r, r); } hud();
}
let prev = 0, acc = 0;
function frame(now) { requestAnimationFrame(frame); acc = Math.min(acc + now - prev, 90); prev = now; if (G.manual) return; if (NET.on) acc = NET.run(acc); else if (!G.paused) while (acc >= 16.6) { tick(); acc -= 16.667; } else acc = 0; draw(); }
home(); requestAnimationFrame(frame);
