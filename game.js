// Rainbow Forest: game rules, levels and scenes.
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
const NAMES = { dog: 'Sprinkle', friend: 'Rosie' };
const G = { scene: null, t: 0, hearts: 5, max: 5, np: 1, who: ['girl', 'boy'], names: ['Player 1', 'Player 2'], wear: [wearable(), wearable()], round: {}, base: 0, snap: null, candy: 0, cups: 0, pets: [], friends: 0, part: 1, paused: false, shake: 0, flash: 0, fade: 0, fadeTo: null, parts: [], talk: null, touch: matchMedia('(pointer:coarse)').matches };
const K = [0, 1].map(() => ({ l: 0, r: 0, u: 0, d: 0, j: 0, jp: 0 }));  // One set of controls per player. jp: jump was pressed a moment ago
const store = { get() { try { return JSON.parse(localStorage.rainbowForest3 || '{}'); } catch (e) { return {}; } }, set(o) { try { localStorage.rainbowForest3 = JSON.stringify({ ...this.get(), ...o }); } catch (e) { } } };

// ---------- Drawing helpers ----------
const shade = col => { const M = new WeakMap(); return s => M.get(s) || (M.set(s, paint(s.width, s.height, q => { q.drawImage(s, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = col; q.fillRect(0, 0, s.width, s.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(s, 0, 0); })), M.get(s)); };
// Times of day. f recolours the scenery.
const THEMES = {
  day: { sky: ['#f79cc8', '#ffe6ef'], f: s => s, mist: '#f9b3d0' }, land: { sky: ['#8fd0f7', '#ffe3f0'], f: s => s, mist: '#ffc9df', bows: 1 },
  night: { sky: ['#2f2a78', '#a46bc9'], f: shade('#7d6ad2'), mist: '#5a3f9e', dark: 1 }, ghost: { sky: ['#5a68c8', '#f2a9dc'], f: shade('#b4b2f8'), mist: '#a78fdc', dark: 1 },
  ice: { sky: ['#6fb4f2', '#e6f6ff'], f: shade('#a9d4ff'), mist: '#a8d8fa' }, gum: { sky: ['#8fe3c4', '#fff3bd'], f: shade('#ffe6a8'), mist: '#c9efb4', bows: 1 }, water: { sky: ['#6fc0f0', '#ffe0ec'], f: s => s, mist: '#8fd0f2' },
  castle: { sky: ['#f7b3d2', '#f9dc98'], f: s => s, mist: '#e6a6cf', wall: 1 }
};
const nite = THEMES.night.f;
let camX = 0, camY = 0;
function spr(s, x, y, flip) { // world position of the top left corner
  x = Math.round(x - camX); y = Math.round(y - camY) + OY;
  if (x > W || x + s.width < 0) return;
  if (flip) { g.save(); g.translate(x + s.width, y); g.scale(-1, 1); g.drawImage(s, 0, 0); g.restore(); } else g.drawImage(s, x, y);
}
const person = (s, x, y, flip) => spr(s, x - (flip ? s.width - 23 : 23), y + 3 - s.height, flip);   // standing at x,y
const petSpr = (k, x, y, flip, hop) => spr(A.pets[k][hop ? 1 : 0], x - 14, y - 26, flip);
function grad(a, b) { const n = 12; for (let i = 0; i < n; i++) { g.fillStyle = mix(a, b, i / (n - 1)); const y = Math.floor(i * H / n); g.fillRect(0, y, W, Math.floor((i + 1) * H / n) - y); } }
const starsBg = Array.from({ length: 70 }, (_, i) => { const r = rng(i * 91 + 5); r(); return [r() * 900, r() * 130 - 10, r()]; });
function backdrop(theme) {
  const T = THEMES[theme], f = T.f; if (T.wall) { const o = -(((camX * .6) % 512) + 512) % 512; for (let x = o; x < W; x += 512) for (let y = OY - 64 - Math.round(camY * .6); y < H; y += 240) g.drawImage(A.bricks, Math.round(x), y); return; } grad(...T.sky);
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
    if (THEMES[theme].wall) { for (let v = y; v < bot + 16; v += 16) { g.fillStyle = ((x >> 4) + (v >> 4)) & 1 ? '#b78be6' : '#d6b8f5'; g.fillRect(Math.round(x - camX), Math.round(v - camY) + OY, 16, 16); } g.fillStyle = '#ffe27a'; g.fillRect(Math.round(x - camX), Math.round(y - camY) + OY, 16, 3); continue; }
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
const heroName = i => G.names[i], hero = i => A.hero(G.who[i], G.wear[i]);
// Who can speak: name, picture, and where the face is in the picture
const VOICES = {
  1: () => [heroName(0), hero(0).idle[0], 11, 15], 2: () => [heroName(1), hero(1).idle[0], 11, 15], zombies: () => ['Zombies', A.zombie.walk[0], 11, 4], queen: () => ['Zombie Queen', A.queen.idle[0], 29, 18],
  unicorn: () => ['Unicorn', A.uni[0], 38, 2], giant: () => ['Rainbow Unicorn', A.giant[0], 78, 14], friend: () => [NAMES.friend, A.friend[0], 11, 4], dog: () => [NAMES.dog, A.pupBig[0], 34, 6], star: () => ['Big Star', A.starFace, 0, 0], ghost: () => ['Ghost Queen', A.gqueen[0], 10, 18], big: () => ['Biggest Ghost', A.bigGhost[0], 32, 24], ice: () => ['Ice Princess', A.ice.idle[0], 20, 12], tiger: () => ['Tiger', A.tiger[0], 50, 6], tiny: () => ['Tiny Ghost Queen', A.tinyQueen[0], -5, -3]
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
function* say(...lines) { calm(); lines = lines.filter(l => l && (l[0] !== 2 || G.np > 1)); if (!lines.length) return; G.talk = { lines, i: 0, age: 0 }; showLine(); while (G.talk) yield; }
function* wait(n) { while (n-- > 0) yield; }
const bar = (name, v) => { $('bar').hidden = v == null; if (v != null) { $('barname').textContent = name; $('fill').style.width = clamp(v, 0, 1) * 100 + '%'; } };
let hudKey = '';
function hud() {
  const pts = total() - (G.part && G.round[partId()] || 0) + points() - G.base, k = [G.hearts, G.max, G.candy, pts].join(); if (k === hudKey) return; hudKey = k; const box = $('hearts'); while (box.children.length < G.max) { const e = new Image(); e.alt = ''; box.append(e); } while (box.children.length > G.max) box.lastChild.remove();
  [...box.children].forEach((e, i) => e.src = i < G.hearts ? IMG.full : IMG.empty); $('num').textContent = G.candy; $('pts').textContent = `${pts} points`;
}
const IMG = { full: A.heart.toDataURL(), empty: A.heartOff.toDataURL() }; $('cicon').src = A.candies[0].toDataURL();

// ---------- Scene changes ----------
function go(fn) { if (!G.fadeTo) G.fadeTo = fn; }
function start(scene) { P.length = 0; camX = camY = 0; bar(null, null); G.talk = null; $('talk').hidden = true; G.scene = scene; G.shake = G.flash = 0; pads(); }
// All parts in the order they are played. To add one, write its scene and put it in this list. It ends with onward().
const PARTS = [['forest', 'Candy forest', () => forest()], ['sky', 'Unicorn ride', () => sky()], ['night', 'Zombie night', () => nightWalk()], ['tea', 'Tea party', () => candyLand()], ['ghost', 'Ghost queen', () => wayDown()],
  ['grey', 'Grey magic', () => greyMagic()], ['ring', 'Magic ring', () => magicRing()], ['ice', 'Ice princess', () => iceLand()], ['gummy', 'Gummy bears', () => gummyBox()], ['tiger', 'Rainbow tiger', () => tigerRun()], ['giant', 'Giant tiger', () => trample()], ['bridge', 'Fish bridge', () => fishBridge()], ['tiny', 'Star blaster', () => blasterHunt()], ['two', 'Two tigers', () => twoTigers()], ['castle', 'The last castle', () => balloonTrip()]].map(([id, name, make]) => ({ id, name, make }));
const partId = () => PARTS[G.part - 1].id;
function enter(n) { G.part = n; store.set({ part: n }); start(PARTS[n - 1].make()); mark(); }
function playPart(n) { G.max = G.np > 1 ? 8 : 5; G.hearts = G.max; enter(n); }
// Points: every part has its own, and a round is done when all parts have been played, in any order and on any number of days
const points = () => G.candy * 10 + (G.cups + G.friends + G.pets.length) * 50;
const mark = () => { G.base = points(); G.snap = { candy: G.candy, cups: G.cups, friends: G.friends, pets: [...G.pets] }; };
const partDone = () => { const id = partId(); G.round[id] = Math.max(G.round[id] || 0, points() - G.base + G.hearts * 20); saveRound(); };
const total = () => Object.values(G.round).reduce((a, b) => a + b, 0);
const teamKey = () => G.names.slice(0, G.np).map(n => n.toLowerCase()).sort().join('+');
const saveRound = () => { const r = store.get().rounds || {}; r[teamKey()] = G.round; store.set({ rounds: r }); };
const cleanRound = r => Object.fromEntries(PARTS.filter(p => r && Number.isFinite(r[p.id])).map(p => [p.id, clamp(Math.floor(r[p.id]), 0, 99999)]));
const loadRound = () => { G.round = cleanRound((store.get().rounds || {})[teamKey()]); };
const onward = () => { partDone(); enter(G.part + 1); };
const heal = () => { G.hearts = Math.min(G.max, G.hearts + 1); };
function lose(x, y) { if (G.fadeTo) return; G.hearts--; G.shake = 10; Snd.play('hurt'); puff(x, y, 12, { cols: ['#ff4d7e', '#ffb5d6', '#ffffff'] }); if (G.hearts <= 0) { const s = G.scene; s.out = true; go(() => { G.hearts = G.max; s.out = false; s.restart(); hint('All your hearts are back. Try again!', 160); }); return true; } }

// ---------- The heroes ----------
const heroes = o => Array.from({ length: G.np }, (_, i) => ({ i, k: K[i], art: hero(i), ...o(i) }));
const tag = (p, x, y) => { if (G.np < 2) return; if (G.wear[p.i].h) y -= 11; x = Math.round(x - camX); y = Math.round(y - camY + OY); for (const [c, d] of [['#ffffff', 1], [p.i ? '#3d8bff' : '#ff3f86', 0]]) { g.fillStyle = c; for (let j = 0; j < 4 + d; j++) g.fillRect(x - 3 - d + j, y + j - d, 7 + 2 * d - 2 * j, 1 + d); } };
const blink = p => p.inv && G.t >> 2 & 1;
const MOUNTS = { uni: () => [A.uni, 31, 34, 6], cool: () => [A.cool, 31, 34, 6], dog: () => [A.dog, 29, 31, 6], giant: () => [A.giant, 54, 52, 10], giant2: () => [A.giant2, 39, 41, 7] }; // pictures, and where the middle and the saddle are
const rider = (p, x, y, t, m = 'uni') => { if (m === 'balloon') { person(p.art.idle[G.t >> 5 & 1], x, y + 20); spr(A.air[p.i], x - 36, y - 88); tag(p, x, y - 42); return; } const [s, dx, dy, sit] = MOUNTS[m](); spr(s[Math.floor(t) % 8], x - dx, y - dy); person(p.art.ride[(G.t >> 4) & 1], x - 1, y + sit); tag(p, x - 1, y - 58 + sit); };
const tears = (x, y) => { if (G.t % 3 === 0) for (const d of [0, 6]) P.push({ x: x + d, y, vx: (R() - .3) * 1.1, vy: -.6, g: .08, life: 46, c: RAINBOW[Math.floor(R() * 7)], s: 2 }); };

// ---------- Walking and jumping ----------
function walker(L) {
  const S = { kind: 'walk', L, out: false }, T = THEMES[L.theme], f = T.f, ps = S.ps = heroes(i => ({ x: (L.start || 60) - i * 26, y: 176, vx: 0, vy: 0, dir: 1, on: true, coyote: 0, dbl: 1, inv: 0, run: 0, plat: null, auto: 0, push: 0, safe: null })), lead = S.p = ps[0];
  const decor = L.plain ? [] : decorate(L.segs, L.seed), shots = S.shots = []; S.grey = L.grey || 0; S.fast = L.mount ? 1.3 : 1; S.mount = L.mount || null; S.gun = S.sword = false; S.chase = L.chase ? -400 : null;
  let check = { x: lead.x, y: lead.y }, script = null; const trail = [];
  const gy = x => { let y = 1e4; for (const s of L.segs) if (x >= s[0] && x < s[1]) y = Math.min(y, s[2]); return y; };
  const plats = L.plats.map(a => ({ x: a[0], y: a[1], w: a[2], c: a[3], mv: a[4], bx: a[0], by: a[1], crumb: a[3] === 'w', ct: 0 })), springs = (L.springs || []).map(x => ({ x, y: gy(x), t: 0 }));
  const items = L.items.map(a => ({ ...a })), foes = L.foes.map(a => ({ ...a, x0: a.x, y: a.k === 'fish' ? 260 : gy(a.x), cy: a.k === 'fish' ? 280 : 0, dir: -1, s: 'walk', t: Math.floor(a.x) % 90, seg: L.segs.find(s => a.x >= s[0] && a.x < s[1]) })), loons = [];
  const checks = L.checks.map(x => ({ x, y: gy(x), on: false })), hints = L.hints.map(h => ({ at: h[0], text: h[1] }));
  for (const p of ps) p.safe = { x: p.x, y: p.y };
  Object.assign(S, { foes, items, plats, gy, springs, play(gen) { script = gen; }, setCheck(x) { check = { x, y: gy(x) }; }, spawn(k, x) { const e = { k, x, x0: x, y: gy(x), cy: 0, dir: x < L.len / 2 ? 1 : -1, s: 'walk', t: 0, seg: L.segs[0], free: true }; foes.push(e); return e; } });
  Object.defineProperty(S, 'busy', { get: () => !!script });
  const place = (p, s, d = 0) => { p.x = s.x - d; p.y = s.y; p.vx = p.vy = 0; p.inv = 100; p.plat = null; p.fell = false; p.ice = 0; if (S.chase !== null) { S.chase = Math.min(S.chase, p.x - 190); S.rest = 60; } };
  const aim = () => camX = clamp(lead.x - W * .4, 0, Math.max(0, L.len - W));
  S.restart = () => { ps.forEach((p, i) => place(p, check, i * 16)); aim(); for (const e of foes) if (e.s !== 'gone') { e.x = e.x0; e.s = 'walk'; } };
  S.hurt = (p, from, how) => { if (p.inv || S.out || script || G.fadeTo) return; p.inv = 110; p.vx = (p.x < from ? -1 : 1) * 2.6; p.vy = -3; if (how === 'heart') { p.turn = 50; puff(p.x, p.y - 24, 14, { v: 2.4, up: 1, img: [heartSmall] }); } if (how === 'ice') { p.ice = 70; p.vx = p.vy = 0; puff(p.x, p.y - 24, 14, { cols: ['#ffffff', '#9fd8ff'] }); } lose(p.x, p.y - 20); };
  S.beat = (e, n = 1) => { e.s = 'gone'; G.candy += n; Snd.play('pop'); puff(e.x, (e.cy || e.y) - 20, 18, { v: 2.4, up: .8, img: [A.starS, A.starPS, heartSmall] }); };
  // Two players: pop back beside your partner
  S.bring = (p, o) => { const t = o && o.on && !o.fell ? o : (o || p).safe; puff(p.x, Math.min(p.y, 200) - 20, 10, { img: [A.starS, A.starPS] }); place(p, t); p.x = clamp(p.x, 12, L.len - 12); p.vy = -3.4; p.on = false; p.push = 0; puff(p.x, p.y - 24, 12, { img: [A.starS, A.starPS] }); Snd.play('dbl'); };
  // Story scenes: everyone walks to their mark
  S.walkTo = function* (x) { for (let n = 0; n < 220; n++) { let ok = true; ps.forEach((p, i) => { const d = x - i * 28 - p.x; p.auto = Math.abs(d) < 3 ? 0 : Math.sign(d) * Math.min(1, Math.abs(d) / 12 + .2); if (p.auto) ok = false; }); if (ok) break; yield; } for (const p of ps) { p.auto = 0; p.dir = 1; } };
  S.trigger = (x, story) => { if (script || S.out || G.fadeTo) return; const q = ps.find(p => p.x > x && p.on); if (q) { for (const p of ps) if (p !== q && (Math.abs(p.x - q.x) > 50 || !p.on)) S.bring(p, q); script = story(S); } };
  S.step = () => {
    for (const q of plats) if (q.crumb) { if (q.ct) q.ct++; else if (ps.some(p => p.plat === q)) { q.ct = 1; } if (q.ct > 34) q.y += 3.4; if (q.ct > 200) { q.ct = 0; q.y = q.by; } }
    for (const q of plats) if (q.mv) { const ox = q.x, a = G.t / q.mv[2] * TAU; q.x = q.bx + sin(a) * q.mv[0]; q.y = q.by + sin(a) * q.mv[1]; for (const p of ps) if (p.plat === q) { p.x += q.x - ox; p.y = q.y; } }
    for (const s of springs) if (s.t) s.t--;
    if (script && script.next().done) script = null;
    for (const p of ps) move(p);
    if (lead.vx || !lead.on) { trail.unshift([lead.x, lead.y, lead.dir]); if (trail.length > 200) trail.pop(); }
    for (const c of checks) if (!c.on && ps.some(p => p.x > c.x && p.y < 200)) { c.on = true; check = { x: c.x, y: c.y }; heal(); Snd.play('check'); puff(c.x, c.y - 44, 18, { v: 2, img: [A.starS, A.starPS] }); }
    for (const h of hints) if (!h.done && lead.x > h.at) { h.done = true; hint(typeof h.text === 'function' ? h.text() : h.text, 300); }
    for (const e of foes) if (e.s !== 'gone') (e.k === 'creeper' ? creep : e.k === 'ghost' ? floaty : e.k === 'fish' ? leap : shuffle)(e);
    if (S.chase !== null && !script && !S.out && !G.fadeTo) runAfter(); fight();
    for (let i = loons.length; i--;) { const b = loons[i]; b.y -= b.v; b.x += sin(G.t * .05 + b.ph) * .2; if (b.pop || b.y < -60) loons.splice(i, 1); }
    L.tick && L.tick(S);
    const mx = ps.reduce((a, p) => a + p.x, 0) / ps.length, my = ps.reduce((a, p) => a + Math.min(p.y, 190), 0) / ps.length;
    camX += (clamp(mx - W * (ps.length > 1 ? .47 : .42) + (ps.length > 1 ? 0 : lead.dir * 18), 0, Math.max(0, L.len - W)) - camX) * .09;
    camY += (Math.min(0, my - 104) - camY) * .1;
    if (ps.length > 1 && !script && !S.out) for (const p of ps) { const o = ps[1 - p.i]; if (p.x < camX - 12 && o.x > p.x) S.bring(p, o); else if (p.push > 35) { p.push = 0; S.bring(o, p); } }
  };
  function move(p) {
    if (p.turn) p.turn--; if (p.ice) p.ice--; const k = p.k, free = !script && !S.out && !G.fadeTo && !p.ice, ax = free ? k.r - k.l : p.auto;
    p.vx += (ax * 1.9 * S.fast - p.vx) * (p.on ? .22 : .12); if (Math.abs(p.vx) < .05) p.vx = 0; if (ax) p.dir = Math.sign(ax);
    // Jump, with a little forgiveness, and a second jump in the air
    if (p.on) { p.coyote = 7; p.dbl = 1; } else if (p.coyote) p.coyote--; if (p.grab) { p.grab--; p.dbl = 0; p.vx = 0; p.vy = 3; }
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
      else if (i.k === 'fish') { S.fishes = (S.fishes || 0) + 1; G.candy += 3; Snd.play('candy'); puff(i.x, i.y, 8, { cols: ['#ffffff', '#9fd8ff'] }); hint(`A fish! You have ${S.fishes}.`, 110); }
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
  const KIND = { zombie: { see: 130, run: .55, walk: .28, reach: 12, far: 60 }, sword: { see: 170, run: .8, walk: .35, reach: 21, far: 70, how: 'heart', nap: 200 }, gummy: { see: 200, run: .85, walk: .5, reach: 17, far: 90, how: 'heart', nap: 160 }, sleepy: { see: 0, run: 0, walk: 0, reach: 12, far: 60 } };
  function shuffle(e) {
    const Q = KIND[e.k]; e.t++; if (e.s === 'dizzy') { if (e.t > (Q.nap || 270)) e.s = 'walk'; return; } if (script && !S.brawl || e.s === 'cheer') return;
    const q = closest(e), see = near(e, Q.see, 40);
    if (see) { if (Math.abs(e.x - q.x) > 6) e.dir = q.x < e.x ? -1 : 1; e.x += e.dir * Q.run; } else e.x += e.dir * Q.walk;
    if (!e.free && (e.x < e.seg[0] + 14 || e.x > e.seg[1] - 14 || (!see && Math.abs(e.x - e.x0) > Q.far))) { e.x = clamp(e.x, e.seg[0] + 14, e.seg[1] - 14); e.dir = e.x > e.x0 ? -1 : 1; }
    for (const p of ps) if (Math.abs(e.x - p.x) < Math.max(15, Q.reach) && p.y > e.y - 40 && p.y < e.y + 6 && e.s === 'walk') { if (S.mount && !script) { S.beat(e); continue; } const front = (p.x - e.x) * e.dir >= 0; if (p.vy > 0 && p.y < e.y - 20 && Math.abs(e.x - p.x) < 15) dizzy(e, p, e.y - 40); else if (Math.abs(e.x - p.x) < (front ? Q.reach : 12) && p.y > e.y - 20) S.hurt(p, e.x, Q.how); }
  }
  // Fish jump out of the water and pull you in
  function leap(e) { e.t++; const q = e.t % 150; e.cy = q < 70 ? 190 - sin(q / 70 * PI) * 92 : 290; if (q === 1 && near({ x: e.x, y: 176 }, W, 400)) Snd.play('dbl'); if (q === 1 || q === 69) puff(e.x, 196, 8, { v: 1.6, up: 1.4, cols: ['#ffffff', '#9fd8ff'] }); if (script) return; for (const p of ps) if (q > 3 && q < 67 && Math.abs(e.x - p.x) < 15 && Math.abs(p.y - 20 - e.cy) < 26 && !p.inv && !p.grab) { p.grab = 40; p.on = false; Snd.play('hurt'); hint('A fish pulled you in!', 90); } }
  // Something big is running behind you
  function runAfter() { const C = L.chase, a = ps.reduce((m, p) => Math.min(m, p.x), 1e9), b = ps.reduce((m, p) => Math.max(m, p.x), 0); if (C.to && b > C.to) return; if (S.rest) { S.rest--; return; } S.chase = Math.max(S.chase + C.v, Math.min(a - 110, b - Math.max(125, W * .36))); for (const p of ps) if (p.x < S.chase + 16) { const was = p.inv; S.hurt(p, S.chase); if (!was) { p.vx = 4.4; p.vy = -4; } S.chase = Math.min(S.chase, p.x - 180); S.rest = 70; } }
  // Swords and blasters work by themselves, so the buttons stay the same
  function fight() {
    if (S.sword && !script) for (const p of ps) for (const e of foes) if (e.s !== 'gone' && e.k !== 'creeper' && Math.abs(e.x - p.x) < 38 && Math.abs((e.k === 'ghost' ? e.cy + 20 : e.y) - p.y) < 44) { p.swing = 12; p.dir = e.x < p.x ? -1 : 1; S.beat(e, 2); puff(e.x, e.y - 24, 10, { cols: RAINBOW }); }
    for (const p of ps) { if (p.swing) p.swing--; if (S.gun && !script && !S.out && !G.fadeTo && (G.t + p.i * 9) % 18 === 0) { shots.push({ x: p.x + p.dir * 22, y: p.y - 21, d: p.dir, n: 0, c: G.t / 18 | 0 }); if (!p.i) Snd.play('shoot'); } }
    for (let i = shots.length; i--;) { const s = shots[i]; s.x += s.d * 4.6; s.n++; const e = foes.find(e => e.s !== 'gone' && e.k !== 'creeper' && e.k !== 'fish' && Math.abs(e.x - s.x) < 16 && Math.abs((e.k === 'ghost' ? e.cy : e.y - 22) - s.y) < 24); if (e) S.beat(e); if (e || s.n > 60 || (S.target && S.target(s))) shots.splice(i, 1); }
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
    if (L.water) { const y = Math.round(196 - camY + OY); g.fillStyle = '#3f9fe0'; g.fillRect(0, y, W, H); for (let x = -((camX + G.t * .4) % 16); x < W; x += 16) { g.fillStyle = '#9fd8ff'; g.fillRect(Math.round(x), y - 2, 9, 4); g.fillStyle = '#6fbcf0'; g.fillRect(Math.round(x + 5), y + 12, 10, 2); } }
    for (const e of foes) if (e.k === 'fish' && e.s !== 'gone' && e.cy < 230) { const up = e.t % 150 < 35; if (up) spr(A.fishUp[Math.floor(e.x0) % 3], e.x - 10, e.cy - 16); else spr(vflip(A.fishUp[Math.floor(e.x0) % 3]), e.x - 10, e.cy - 16); }
    drawGround(L.segs, L.theme);
    L.back && L.back(S);
    for (const s of springs) spr(A.spring[s.t > 5 ? 1 : 0], s.x - 18, s.y - 24);
    for (const q of plats) spr(q.crumb ? A.getPlank(q.w) : A.getBar(q.w, q.c), q.x - 1 + (q.ct && q.ct < 34 ? G.t >> 1 & 1 : 0), q.y - 1);
    for (const [k, x] of L.sad || []) if (x > camX - 30 && x < camX + W + 30) { petSpr(k, x, gy(x), x % 2 > 0, false); if (S.grey > .5 && (G.t + x) % 26 < 1) P.push({ x: x + 5, y: gy(x) - 12, vx: .3, vy: -.3, g: .05, life: 26, c: '#9fd8ff', s: 2 }); }
    for (const i of items) if (!i.got && i.x > camX - 30 && i.x < camX + W + 30) { const b = sin(G.t * .07 + i.x * .05) * 2; if (i.k === 'pet') petSpr(i.pet, i.x, i.y - Math.max(0, sin(G.t * .12 + i.x)) * 4, lead.x < i.x, sin(G.t * .12 + i.x) > .2); else if (i.k === 'fish') spr(A.fish[Math.floor(i.x) % 3], i.x - 16, i.y - 10 + b, G.t >> 6 & 1); else if (i.k === 'heart') spr(A.heart, i.x - 6, i.y - 6 + b); else if (i.k === 'cup') { spr(A.cup, i.x - 9, i.y - 10 + b); if (G.t % 30 === 0) puff(i.x, i.y - 8, 2, { v: .7, g: 0, img: [A.starS] }); } else if (T.dark) spr(i.n % 2 ? A.star : A.starP, i.x - 8, i.y - 8 + b); else spr(A.candies[i.n % 4], i.x - 9, i.y - 6 + b); }
    for (const b of loons) spr(A.balloons[b.c], b.x - 10, b.y);
    for (const e of foes) {
      if (e.s === 'gone' || e.k === 'fish' || e.x < camX - 60 || e.x > camX + W + 60) continue;
      if (e.k === 'creeper') { const fl = e.s === 'fuse' && (e.t >> (e.t > 36 ? 2 : 3)) & 1, j = e.s === 'fuse' ? Math.round(sin(e.t * 1.4)) : 0; if (e.s === 'fuse') { g.fillStyle = '#ff5d8f'; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU + G.t * .03; g.fillRect(Math.round(e.x + cos(a) * 40 - camX), Math.round(e.y - 20 + sin(a) * 40 - camY + OY), 2, 2); } } spr(A.creeper[fl ? 2 : (e.t >> 4) & 1], e.x - 13 + j, e.y - 44, e.dir > 0); }
      else if (e.k === 'ghost') { if (e.s !== 'dizzy' || (e.t > 200 && G.t >> 2 & 1)) spr(A.ghosts[Math.floor(e.x0) % 2][(e.t >> 3) % 4], e.x - 15, e.cy - 15, closest(e).x < e.x); }
      else if (e.k === 'gummy') { const j = e.s === 'dizzy' ? 0 : Math.abs(sin(e.t * .16)) * 5; spr(A.gummies[Math.floor(e.x0) % 6][e.s === 'dizzy' ? 0 : e.t >> 3 & 1], e.x - 16, e.y - 36 - j, e.dir < 0); if (e.s !== 'dizzy') blade(e, 0, e.y - 16 - j); else for (let k = 0; k < 3; k++) { const a = G.t * .1 + k * 2.1; spr(A.starS, e.x - 5 + cos(a) * 13, e.y - 44 + sin(a) * 4); } }
      else { const z = A.zombie, s = e.s === 'dizzy' ? z.dizzy[0] : e.s === 'cheer' ? z.cheer[(G.t >> 3) & 1] : e.k === 'sleepy' ? z.walk[0] : z.walk[(e.t >> 4) % 4]; person(s, e.x, e.y, e.dir < 0); if (e.k === 'sword' && e.s === 'walk') blade(e, 0, e.y - 25); if (e.k === 'sleepy' && e.s === 'walk') { g.fillStyle = '#5a2150'; const z = (G.t >> 4) % 3; for (let i = 0; i <= z; i++) { const X = Math.round(e.x + 8 + i * 7 - camX), Y = Math.round(e.y - 52 - i * 7 - camY + OY); g.fillRect(X, Y, 5, 1); g.fillRect(X + 2, Y + 2, 2, 1); g.fillRect(X + 1, Y + 3, 1, 1); g.fillRect(X, Y + 5, 5, 1); } } if (e.s === 'dizzy') for (let k = 0; k < 3; k++) { const a = G.t * .1 + k * 2.1; spr(A.starS, e.x - 5 + cos(a) * 13, e.y - 50 + sin(a) * 4); } }
    }
    L.mid && L.mid(S); if (L.tint) { g.globalCompositeOperation = 'color'; g.globalAlpha = .72; g.fillStyle = L.tint; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (S.grey) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = S.grey; g.fillStyle = '#808080'; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    if (S.chase !== null && L.chase.draw) L.chase.draw(S, S.chase);
    const tail = (i) => trail[Math.min(trail.length - 1, 14 + i * 13)] || [lead.x - 20 - i * 16, lead.y, 1], mv = Math.abs(lead.vx) > .3;
    if (S.found) G.pets.slice(-S.found).forEach((k, i) => { const q = tail(i); petSpr(k, q[0], Math.min(q[1], 250), q[2] < 0, mv && (G.t + i * 5 >> 3) & 1); });
    if (L.pup && !S.pupHome) { const q = tail(0); spr(A.pup[mv ? G.t >> 2 & 1 : 0], q[0] - 18, Math.min(q[1], 250) - 29 - (mv && G.t >> 3 & 1 ? 2 : 0), q[2] < 0); }
    L.front && L.front(S);
    for (const s of shots) spr(s.c % 2 ? A.star : A.starP, s.x - 8, s.y - 8);
    for (const p of ps.slice().reverse()) if (!p.hide && p.turn > 12) { spr(A.heart, p.x - 6, p.y - 24 + sin(G.t * .3) * 3); } else if (!p.hide && S.mount && !(blink(p))) { const s = A[S.mount][Math.abs(p.vx) > .4 || !p.on ? Math.floor(p.run * .8) % 8 : 0]; spr(s, p.x - (p.dir < 0 ? 44 : 36), p.y - 53, p.dir < 0); person(p.art.ride[G.t >> 4 & 1], p.x - p.dir * 3, p.y - 19, p.dir < 0); tag(p, p.x, p.y - 84); } else if (!p.hide && (p.ice || !blink(p))) { const s = p.art, k = S.pose ? s[S.pose][(G.t >> 3) % s[S.pose].length] : p.inv > 85 && p.on ? s.ouch[0] : !p.on && !p.plat ? (p.vy < 0 ? s.jump[0] : s.fall[0]) : Math.abs(p.vx) > .4 ? s.run[Math.floor(p.run) % 8] : (G.t + p.i * 70) % 200 < 8 ? s.idle[2] : s.idle[(G.t >> 5) & 1]; person(k, p.x, p.y, p.dir < 0); if (S.sword && !S.pose) { if (p.swing) spr(A.swordFlat[1], p.x + (p.dir > 0 ? 8 : -40), p.y - 30, p.dir < 0); else spr(A.rainSword, p.x + (p.dir > 0 ? 6 : -18), p.y - 44); } if (S.gun) spr(A.gun, p.x + (p.dir > 0 ? 6 : -32), p.y - 29, p.dir < 0); if (p.ice) spr(A.iceBlock, p.x - 20, p.y - 57); tag(p, p.x, p.y - 58); }
    L.top && L.top(S); drawP();
  };
  return S;
}
const vf = new WeakMap(), vflip = s => vf.get(s) || (vf.set(s, paint(s.width, s.height, q => { q.translate(0, s.height); q.scale(1, -1); q.drawImage(s, 0, 0); })), vf.get(s));
const blade = (e, c, y) => spr(A.swordFlat[c], e.dir > 0 ? e.x + 6 : e.x - 38, y - 6 + sin(e.t * .2) * 2, e.dir < 0);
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
      if (o.p && o.p.length) B.items.push(petAt(o.p[0], x + o.p[1], y - (o.p[2] || 0))); if (o.cup) B.items.push({ k: 'cup', x: x + o.cup[0], y: y - o.cup[1] - 10 }); if (o.h) B.items.push({ k: 'heart', x: x + o.h[0], y: y - o.h[1] }); if (o.k) B.checks.push(x + o.k);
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
  card(`Part ${G.part}`, 'The pink candy forest');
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
    for (let i = 0; i < 110; i++) { fly += .35; for (const q of S.ps) { q.x += .4 + i * .02; q.vy = 0; q.y = 176 - ease(Math.min(1, i / 110)) * 250; } if (i === 70) go(onward); yield; }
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
  const S = { kind: 'fly', out: false, C }, LEN = C.len, home = S.home = LEN + 120, ps = S.ps = heroes(i => ({ x: 92 - i * 34, y: 90 + i * 46, vx: 0, vy: 0, inv: 60, wing: 0, mount: C.mount })), lead = S.p = ps[0]; let scroll = 0, check = 0, script = null; const trail = [], friends = [], comets = [];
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
      scroll = Math.min(LEN, scroll + (C.v || 1.5)); for (const c of spots) if (check < c && scroll > c) { check = c; heal(); Snd.play('check'); hint(c === spots[1] ? 'Half way there!' : 'Checkpoint!', 110); }
      for (const p of ps) steer(p, C.top || 22, C.low || 180, 34, W - 40);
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
      for (const c of puffs) if (c.X && Math.abs(c.X - X) < (C.hit || 24) && Math.abs(c.Y - p.y) < 19) hurt(p);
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
    if (C.grey) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = C.grey; g.fillStyle = '#808080'; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    for (const p of ps.slice().reverse()) if (!p.hide && !blink(p)) { if (p.gone) { spr(A.balloons[0], p.x + scroll - 2, p.y - 62); person(p.art.cheer[0], p.x + scroll, p.y + 18); tag(p, p.x + scroll, p.y - 44); } else rider(p, p.x + scroll, p.y, p.wing, p.mount); }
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
  Snd.music('sky'); card(`Part ${G.part}`, 'The unicorn ride'); G.friends = 0;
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
      go(onward); yield* forever();
    }
  });
}

// Part 3: the walk
function nightWalk() {
  Snd.music('night'); card(`Part ${G.part}`, 'Zombie night'); let q = null;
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
    yield* wait(40); yield* say(['giant', 'I am the biggest unicorn in the whole forest. I saw your stars, {us}!'], [1, 'You are ALL rainbow! Will you help me?'], ['giant', 'Climb on. Let us talk to that queen!'], G.np > 1 && ['giant', 'Watch this! Rainbow magic makes two of me, so you can both ride!']);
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
  const spot = i => i ? { x: 52, y: 62 } : { x: 74, y: 104 }, steed = G.np > 1 ? 'giant2' : 'giant', ps = S.ps = heroes(i => ({ ...spot(i), vx: 0, vy: 0, inv: 0, wing: 0 })); S.p = ps[0]; const q = { x: W - 48, y: 100, cast: 0 };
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
    for (const p of ps) { steer(p, G.np > 1 ? 36 : 40, G.np > 1 ? 144 : 130, G.np > 1 ? 42 : 56, W * .55); if (t % 15 === p.i * 7) { shots.push({ x: p.x + (G.np > 1 ? 33 : 44), y: p.y - (G.np > 1 ? 22 : 24), c: t / 15 | 0 }); if (!p.i) Snd.play('shoot'); } }
    q.x = W - 48 + sin(t * .013) * 8; q.y = 84 + sin(t * .017) * 54;
    const mood = hp > HP * .66 ? 0 : hp > HP * .33 ? 1 : 2, p = ps[Math.floor(t / 125) % ps.length]; // She gets crosser as her magic runs out
    if (t % 125 === 100) { q.cast = 30; Snd.play('spell'); const a0 = atan2(p.y - 8 - q.y, p.x - q.x); for (const d of mood ? [-.5, 0, .5] : [-.3, .3]) bad.push({ x: q.x - 20, y: q.y - 10, vx: cos(a0 + d) * 1.5, vy: sin(a0 + d) * 1.5 }); }
    if (mood && t % 210 === 40) for (let i = 0; i < 3; i++) bad.push({ x: 30 + (i * .33 + R() * .1) * W * .6, y: -14 - i * 26, vx: 0, vy: 1.15 });
    if (mood > 1 && t % 170 === 150) for (let i = 0; i < 2; i++) bad.push({ x: W * (.3 + i * .2), y: 150, vx: -.5 - i * .25, vy: -3.3, g: .035, cake: 1 }); // The little zombies throw cupcakes
    for (let i = shots.length; i--;) { const s = shots[i]; s.x += 4.2; if (Math.abs(s.x - q.x) < 22 && Math.abs(s.y - q.y) < 38) { shots.splice(i, 1); hp--; hit = 8; Snd.play('hit'); puff(s.x, s.y, 8, { v: 2 }); if (hp <= 0) { shots.length = 0; script = win(); return; } } else if (s.x > W + 20) shots.splice(i, 1); }
    for (let i = bad.length; i--;) { const b = bad[i]; b.x += b.vx; b.y += b.vy; b.vy += b.g || 0; const h = ps.find(p => hypot(b.x - p.x - 4, b.y - p.y + 2) < (G.np > 1 ? 18 : 21)); if (h) { bad.splice(i, 1); hurt(h); } else if (b.x < -20 || b.y > 200 || b.y < -90) bad.splice(i, 1); }
  };
  S.draw = () => {
    const world = n => { backdrop(n); for (const d of decor) spr(THEMES[n].f(d[0]), d[1], d[2]); drawGround(FLAT, n); };
    world('night'); if (day) { g.globalAlpha = day; world('day'); g.globalAlpha = 1; }
    for (let i = 0; i < 4; i++) { const x = W * .3 + i * W * .2; person(won ? A.zombie.walk[(G.t >> 2) % 4] : A.zombie.cheer[((G.t >> 3) + i) & 1], won ? x + (i < 2 ? -runX : runX) : x, 178, won ? i < 2 : i > 1); }
    for (const b of bad) { if (b.cake) spr(A.cupcake, b.x - 13, b.y - 14); else spr(A.starQ, b.x - 8, b.y - 8); if (G.t % 6 === 0) puff(b.x, b.y, 1, { v: .3, g: 0, life: 16, cols: ['#e3b4ff', '#ffffff'] }); }
    for (const s of shots) { g.fillStyle = RAINBOW[s.c % 7]; g.fillRect(Math.round(s.x - 16), Math.round(s.y) - 1 + OY, 12, 3); spr(s.c % 2 ? A.star : A.starP, s.x - 8, s.y - 8); }
    if (!(hit && G.t & 2)) spr(won ? A.queen.ouch[0] : q.cast ? A.queen.cast[0] : A.queen.idle[(G.t >> 4) & 1], q.x - 42, q.y - 45, true);
    for (const p of ps.slice().reverse()) if (!blink(p)) rider(p, p.x, p.y, G.t >> 2, steed);
    drawP();
  };
  return S;
}

// Part 4: candy land and the tea party
function candyLand() {
  Snd.music('tea'); card(`Part ${G.part}`, 'The tea party'); G.cups = 0; let big = 0, cheer = false; const C = x => ['creeper', x];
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
    yield* say(['dog', 'Woof? WOOF WOOF!'], [1, '{dog} has blue wings!'], ['friend', 'It is magic tea! Now {dog} can carry you to the stars. Say hello to the big one from me!'], G.np > 1 && ['friend', 'Oh, look! The magic made two of {dog}, so nobody has to stay behind!']);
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
      go(onward); yield* forever();
    }
  });
}

// Part 5: the way down, the ghost queen and the rescue
function wayDown() {
  Snd.music('sky'); card(`Part ${G.part}`, 'The ghost queen'); let zap = 0;
  const S = flight({
    len: 2100, mount: 'dog', hit: 26, sky: ['#6a5cc0', '#ffc3dd'], dusk: s => .5 * (1 - s), bolt: '#ff8fd0', hint: 'Flying home! Careful, pink and yellow lightning!',
    storms: [560, 800, 1010, 1120, 1380, 1560, 1700, 1900, 2060], puffs: [700, 1240, 1480, 1820], rings: [[940, 120], [1640, 80]],
    *arrive(S) {
      const [p] = S.ps; yield* S.glide(S.pos() + W * .42, 104); yield* say([1, 'Almost home! Good dog, {dog}!'], ['dog', 'Woof woo...']);
      zap = 26; Snd.play('zap'); G.flash = 12; G.shake = 14; yield* wait(8); for (const q of S.ps) q.gone = true; Snd.play('boom');
      for (let i = 0; i < 5; i++) { for (const q of S.ps) puff(q.x + S.pos(), q.y, S.ps.length > 1 ? 28 : 46, { v: 3.6, up: 1.4, g: .05, life: 110, s: 2 }); yield* wait(7); }
      for (let i = 0; i < 60; i++) { for (const q of S.ps) q.y += .35; yield; }
      yield* say([1, '{dog}! Oh no! {dog} turned into sprinkles!'], [2, 'Do not cry, {1}. We will find a way!'], [1, 'Maybe somebody magic can help us...']);
      for (let i = 0; i < 80; i++) { for (const q of S.ps) q.y += 1; tears(p.x + S.pos() + 2, p.y - 12); if (i === 40) go(() => start(ghostGarden())); yield; } yield* forever();
    }
  }), draw = S.draw;
  S.draw = () => { draw(); if (zap) { zap--; for (const p of S.ps) { bolt(p.x - 6, -OY, p.y + OY, '#ff8fd0', 3); bolt(p.x + 8, -OY, p.y + OY, '#ffe27a', 8); } } };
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
    Snd.play('win'); confetti(W - 60, 90, 90); yield* say(['friend', 'Purple, pink, green and blue. The coolest unicorn in the whole world!'], G.np > 1 && ['friend', 'And this is her twin sister. One for each of you!'], [1, G.np > 1 ? 'They are beautiful! Thank you, {friend}!' : 'She is beautiful! Thank you, {friend}!'], ['friend', 'Fly fast. And come back for the party!']);
    go(() => start(rescue())); yield* forever();
  }
  S.step = () => { camX = 0; if (script.next().done) script = forever(); };
  S.draw = () => { backdrop('land'); for (const d of decor) spr(d[0], d[1], d[2]); drawGround(FLAT, 'land'); const m = Math.round(W / 2); spr(A.table, m - 150, 119); person(A.friend[(G.t >> 5) & 1], m + 42, 176, true); ps.forEach(p => { person(p.art.idle[(G.t >> 5) & 1], m - 6 - p.i * 28, 176); tag(p, m - 6 - p.i * 28, 118); }); if (show >= 0) for (let i = G.np; i--;) spr(A.cool[((G.t >> 2) + i * 3) % 8], W + 30 - show * (104 + i * 6), 110 - i * 58 - (1 - show) * 90, true); drawP(); };
  return S;
}
function rescue() {
  Snd.music('ghost'); let pup = 0, given = false;
  const S = flight({
    len: 3000, mount: 'cool', hit: 23, puff: 'ghost', sky: ['#5a68c8', '#f2a9dc'], dusk: () => .25, hint: 'Back to the ghost queen! Her ghosts want to play, do not touch them.',
    storms: [1000, 1500, 1620, 2100, 2500, 2800], puffs: [520, 700, 880, 1160, 1320, 1760, 1900, 2040, 2280, 2420, 2640, 2900], rings: [[780, 90], [1420, 130], [2200, 70], [2720, 120]],
    place(S) { const h = S.home; for (let x = -140; x < 260; x += 60) spr(THEMES.ghost.f(A.clouds[3]), h + x - 20, 168 + (x % 40 ? 5 : 0)); castleEnd(h + 50, false); if (given) for (let i = G.np; i--;) spr(A.cool[((G.t >> 3) + i * 3) % 8], h + 24 + i * 58, 116 - i * 12, true); if (pup) for (let i = 0; i < G.np; i++) spr(A.dog[((G.t >> 2) + i * 3) % 8], h - 118 + i * 48, 96 + i * 34 - Math.abs(sin(G.t * .1 + i)) * 16); },
    *arrive(S) {
      yield* S.glide(S.home - 84, 120);
      yield* say([1, 'Ghost queen! Here is the coolest unicorn in the world!'], ['ghost', 'Ooooh! Purple! Pink! Green! Blue! She is PERFECT!'], ['ghost', 'A promise is a promise. Sprinkles, sprinkles, turn around...']);
      const [p] = S.ps; given = true; for (const q of S.ps) q.gone = true; Snd.play('spell'); for (let i = 0; i < 90; i++) { const a = i * .25, d = 70 * (1 - i / 90); for (let k = 0; k < 3; k++) P.push({ x: S.home - 86 + cos(a + k * 2.1) * d, y: 116 + sin(a + k * 2.1) * d * .7, vx: 0, vy: 0, g: 0, life: 24, c: RAINBOW[(i + k) % 7], s: 3 }); p.y = 120 - ease(i / 90) * 46; yield; }
      pup = 1; G.flash = 12; Snd.play('win'); confetti(S.home - 86, 110, 120); yield* wait(40);
      yield* say(['dog', 'WOOF WOOF WOOF!'], [1, '{dog}! You are back! I missed you so much!'], ['ghost', 'I am sorry I was grumpy. I never get invited to parties.'], [1, 'Then come to our next party. Bye bye!'], [2, 'And be nice to the unicorn!'], ['ghost', 'Oh, I will. Hee hee hee...']);
      go(onward); yield* forever();
    }
  });
  return S;
}

// ---------- Parts 6 to 15: the grey magic ----------
// Story moments of a walking part, one after another: [x, scene]
const stories = (...l) => { let i = 0; return S => { if (i < l.length && !S.busy) { S.trigger(l[i][0], l[i][1]); if (S.busy) i++; } }; };
const glow = (x, y, r = 30) => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + G.t * .03, d = r + sin(G.t * .1 + k) * 5; g.fillStyle = RAINBOW[k % 7]; g.fillRect(Math.round(x + cos(a) * d - camX) - 1, Math.round(y + sin(a) * d - camY) + OY - 1, 4, 4); } };
const hover = (k = 0, h = 4) => sin(G.t * .05 + k) * h;
const queenAt = (x, y) => spr(A.gqueen[(G.t >> 3) % 4], x - 24, y - 60 + hover(), true), bigAt = (x, y) => spr(A.bigGhost[(G.t >> 4) % 4], x - 45, y - 96 + hover(1), true), tinyAt = (x, y) => spr(A.tinyQueen[(G.t >> 3) % 4], x - 9, y - 11 + hover(0, 2), true);
const tigerAt = (x, y, o = {}) => { const s = o.b ? A.tigerB : o.s ? A.tigerS : A.tiger, im = s[o.still ? 0 : (G.t >> 2) % 8]; spr(im, x - im.width / 2, y - im.height + 2, o.left); };
const fishing = (x, y) => ({ k: 'fish', x, y });
const SW = x => ['sword', x], GU = x => ['gummy', x], FI = x => ['fish', x], CR = x => ['creeper', x], GH = x => ['ghost', x], SL = x => ['sleepy', x], ZO = x => ['zombie', x];

function greyMagic() {
  Snd.music('ghost'); card(`Part ${G.part}`, 'The grey magic'); let act = 0, wy = 60, wx = 0, done = false; const cx = 590, tw = cx + 115;
  const L = build(-160, {
    theme: 'ghost', seed: 301, pets: 0, hints: [[62, 'The ghost queen went to the biggest castle. What is she doing there?'], [880, 'The zombies have heart swords now! Jump over them, or hop on their heads from above.']],
    sad: [['bunny', 940], ['kitten', 1236], ['puppy', 1270], ['hamster', 1790], ['chick', 1815], ['bunny', 2420], ['mouse', 2900], ['squirrel', 2930]],
    tick: stories([500, magic], [3300, leave]),
    back() { spr(A.castle2, cx, -27); if (act && act < 9) { bigAt(cx + 205, 168); queenAt(cx + 62, 172); } },
    top(S) { if (!act) return; spr(A.wand, (act > 1 ? wx : cx + 20), act > 1 ? wy : 100 + hover()); if (act > 2) { glow(tw, 26, 26); if (S.grey < 1) for (let i = 0; i < 3; i++) { const a = R() * TAU; P.push({ x: tw + cos(a) * 200, y: 60 + sin(a) * 120, vx: -cos(a) * 6, vy: -sin(a) * 3.2, g: 0, life: 32, c: RAINBOW[i * 2 + (G.t & 1)], s: 4 }); } } }
  }).flat(1040, { c: [[330, 3]], p: null }).gap(48).flat(320, { k: 16, f: [SW(200)], b: [[90, 44, 56, 'v']] }).bars(144, [[18, 18, 36, 'b'], [86, 30, 40, 'p', [0, 18, 210]]])
    .flat(336, { f: [SW(110), SW(260)], b: [[120, 44, 56, 'y'], [190, 76, 48, 'p']], h: [212, 104] }).gap(48).y(160).flat(192, { k: 16, c: [[60, 4]] }).y(144).flat(160, { f: [SW(90)] }).y(176).gap(64)
    .flat(304, { s: [80], f: [SW(200)], b: [[120, 92, 56, 'b']] }).bars(176, [[18, 16, 36, 'v', [0, 20, 220]], [72, 30, 36, 'p'], [126, 18, 36, 'y']]).flat(320, { k: 14, f: [SW(120), ZO(200), SW(270)], b: [[130, 44, 56, 'p']] }).gap(48).flat(480, { c: [[40, 4]] }).done(3470);
  function* magic(S) {
    yield* S.walkTo(520); act = 1; Snd.play('spell');
    yield* say(['ghost', 'Hee hee hee! My new unicorn is so magical. Look what I made with her magic: the strongest wand in the world!'], ['ghost', 'Hello, biggest ghost in the world! Can you please put it on the tower for me?'], ['big', 'Yeeees, my queen.']);
    act = 2; wx = cx + 20; for (let i = 0; i <= 70; i++) { const e = ease(i / 70); wx = cx + 20 + e * (tw - 13 - cx - 20); wy = 100 - e * 98; yield; }
    act = 3; Snd.play('zap'); G.flash = 8; G.shake = 30; Snd.music('night'); for (let i = 0; i <= 150; i++) { S.grey = i / 150; if (i % 30 === 0) Snd.play('spell'); yield; } S.grey = 1;
    yield* say(['ghost', 'All the colours are MINE! Now I am the strongest ghost ever!'], [1, 'Oh no! Everything is grey!'], [2, 'And look, all the animals are crying!'], [1, 'Do not be sad, little animals. We will bring the colours back!']);
    act = 9;
  }
  function* leave(S) { yield* S.walkTo(3330); yield* say([1, 'Phew! These zombies are much too strong.'], [2, 'Did you see that? A sword turned me into a heart!'], [1, 'We need a place to hide. Come on!']); go(onward); yield* forever(); }
  return walker(L);
}

function magicRing() {
  Snd.music('night'); card(`Part ${G.part}`, 'The magic ring'); let big = null, ring = 0, pup = null;
  const L = build(-160, {
    theme: 'night', seed: 402, pets: 0, grey: 1, hints: [[62, 'Everything is black and grey here. Stay close!'], [1500, 'Ghosts! Hop on them and they go poof.']], sad: [['puppy', 300], ['kitten', 1330], ['bunny', 1360], ['hedgehog', 2250]],
    tick: stories([2960, trap]),
    top(S) { if (big) bigAt(big.x, big.y); if (ring) { const q = S.ps[0], m = q.x + (S.ps.length > 1 ? -14 : 0); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + G.t * .04; g.fillStyle = i % 2 ? '#d9b8ff' : '#ffffff'; g.fillRect(Math.round(m + cos(a) * 52 * ring - camX), Math.round(146 + sin(a) * 42 * ring - camY + OY), 4, 4); } } if (pup) spr(A.dog[(G.t >> 1) % 8], pup.x - 30, pup.y - 50, pup.left); }
  }).flat(480, { f: [ZO(400)], c: [[300, 3]] }).gap(64).flat(256, { f: [SW(160)], b: [[70, 46, 56, 'b']] }).bars(208, [[20, 20, 36, 'v'], [84, 44, 36, 'p', [0, 16, 200]], [148, 22, 40, 'b', [14, 0, 180]]]).flat(224, { k: 14, s: [90], h: [90, 130] }).y(144).flat(128, { f: [SW(70)] }).gap(64).y(176)
    .flat(288, { f: [GH(90), GH(200)], b: [[110, 46, 56, 'y'], [180, 80, 56, 'v']] }).gap(48).flat(160, { c: [[30, 5]] }).bars(224, [[20, 18, 40, 'w'], [90, 30, 40, 'w'], [160, 18, 44, 'w']]).flat(320, { k: 14, f: [SW(120), GH(200), SW(270)], b: [[130, 44, 64, 'p']] }).gap(64).y(160).flat(240, { f: [ZO(140)], c: [[60, 4]] }).y(176).flat(640, { f: [SW(110)] }).done(3300);
  function* trap(S) {
    const [p] = S.ps; yield* S.walkTo(2980); yield* say([1, 'Somebody is coming! Oh no, it is the biggest ghost!']);
    big = { x: p.x + 190, y: 172 }; for (let i = 0; i < 60; i++) { big.x -= 1.2; yield; }
    yield* say(['big', 'Do not be afraid. Step into my magic ring, and nobody can see you...'], [1, 'Really? Then the zombies can never find us!']);
    Snd.play('spell'); for (let i = 0; i <= 50; i++) { ring = i / 50; yield; } S.pose = 'ouch'; G.shake = 10; Snd.play('zap');
    yield* say(['big', 'HA HA HA! It was a trick! Now you are stuck in the ring!'], [2, 'I cannot move my feet!'], [1, '{dog}! Help us!']);
    pup = { x: p.x - 240, y: 60, left: false }; Snd.play('call'); for (let i = 0; i <= 80; i++) { const e = ease(i / 80); pup.x = p.x - 240 + e * 290; pup.y = 60 + e * 90; puff(pup.x - 20, pup.y - 20, 1, { v: .6, g: 0, cols: RAINBOW }); yield; }
    Snd.play('boom'); confetti(p.x, 140, 80); G.shake = 12; ring = 0; S.pose = null; for (let i = 0; i < 40; i++) { big.x += 4; big.y -= 1.6; yield; }
    yield* say(['dog', 'WOOF! WOOF WOOF!'], [1, 'Good dog, {dog}! You saved us!'], G.np > 1 && ['dog', 'Woof! (I brought my twin. Hop on!)'], [1, 'They are too strong here. Fly us far away!']);
    go(() => start(ringFlight())); yield* forever();
  }
  return walker(L);
}
function ringFlight() {
  Snd.music('boss');
  return flight({
    len: 2300, mount: 'dog', hit: 23, v: 1.8, puff: 'ghost', grey: 1, sky: ['#6a5cc0', '#d9c3ec'], dusk: () => .5, hint: 'Hold on to {dog}! The ghosts are after you!',
    puffs: [560, 700, 860, 1000, 1160, 1290, 1420, 1580, 1700, 1850, 1960, 2100, 2230], comets: [900, 1350, 1800, 2200], storms: [1100, 1650, 2050], rings: [[780, 90], [1500, 130], [2000, 80]],
    *arrive(S) { yield* S.glide(W * .45, 110); yield* say([1, 'Brrr! Why is it so cold here?'], ['dog', 'Woof... woof!'], [2, 'Everything down there is blue. It looks like ice!']); go(onward); yield* forever(); }
  });
}

function iceLand() {
  Snd.music('space'); card(`Part ${G.part}`, 'The ice princess'); const A0 = 1560, B0 = A0 + Math.ceil(Math.max(W, 440) / 16) * 16; let b = null, pup = null, wait0 = 0, over = false, twist = false; const ice = [], HP = G.np > 1 ? 9 : 6;
  const L = build(-160, {
    theme: 'ice', seed: 503, pets: 0, tint: '#4f9fe8', hints: [[62, 'An ice land! Blue zombies live here.']],
    tick(S) { if (!b) S.trigger(A0 + 150, meet); else if (!over) battle(S); },
    top(S) { for (const i of ice) { spr(tinted1(A.starB), i.x - 13, i.y - 13); g.fillStyle = '#ffffff'; g.fillRect(Math.round(i.x - camX) - 3, Math.round(i.y - camY + OY) - 3, 6, 6); } if (pup) { spr(A.dog[(G.t >> 1) % 8], pup.x - 30, pup.y - 50, pup.left); if (pup.sword) spr(A.swordFlat[1], pup.x + (pup.left ? -44 : 14), pup.y - 30, pup.left); } },
    front() { if (b && !b.gone && !(b.inv && G.t & 2)) { const s = b.hit ? A.ice.ouch : b.cast ? A.ice.cast : A.ice.idle[G.t >> 4 & 1]; spr(s, b.x - 33, 176 - 67 - (b.hop || 0), b.dir < 0); } if (b && b.gone && !twist) spr(A.chest[0], b.x - 22, 140); else if (twist) { spr(A.chest[1], b.x - 22, 140); glow(b.x, 150, 34); } }
  }).flat(440, { f: [ZO(390)], c: [[300, 3]] }).gap(48).flat(256, { f: [SW(170)], b: [[80, 46, 56, 'b'], [150, 78, 48, 'v']] }).bars(208, [[20, 18, 36, 'b', [0, 16, 200]], [84, 32, 36, 'b'], [150, 18, 36, 'v', [14, 0, 190]]]).flat(272, { k: 14, f: [ZO(120), SW(220)], b: [[110, 46, 64, 'b']], h: [142, 76] }).gap(64).flat(B0 - 1128, { k: 200, c: [[40, 4]] }).done(B0);
  const mid = S => S.ps.reduce((a, p) => a + p.x, 0) / S.ps.length;
  function* meet(S) {
    yield* S.walkTo(A0 + 160); b = { x: A0 + 300, t: 0, dir: -1, hp: HP, inv: 0, cast: 0 }; Snd.play('spell'); confetti(b.x, 120, 30);
    yield* say(['ice', 'Who dares to walk on my ice? I am the Ice Princess!'], [1, 'Your land is very pretty. We only want to find the colours.'], ['ice', 'Nobody leaves! My wand will turn you into ICE!'], [1, '{dog}! Fly to {friend} and ask for help, quick!'], ['dog', 'Woof!']);
    pup = { x: S.ps[0].x - 20, y: 150, left: true }; for (let i = 0; i < 70; i++) { pup.x -= 4; pup.y -= 2; yield; } pup = null; S.setCheck(A0 + 120); Snd.music('boss'); hint('Jump over the ice until {dog} comes back!', 260);
  }
  const restart = S => { ice.length = 0; if (b) b.x = A0 + 320; };
  function battle(S) {
    if (S.busy || G.fadeTo) return; const q = S.ps.reduce((a, p) => Math.abs(p.x - b.x) < Math.abs(a.x - b.x) ? p : a), far = S.ps[(b.t / 110 | 0) % S.ps.length], armed = S.sword; if (S.out) return restart(S);
    b.t++; S.bossX = b.x; if (b.inv) b.inv--; if (b.cast) b.cast--; if (b.hit) b.hit--; b.dir = q.x < b.x ? -1 : 1;
    if (b.leap) { b.leap--; b.x += b.to; b.hop = sin(b.leap / 34 * PI) * 46; } else { b.hop = 0; if (Math.abs(q.x - b.x) > 70) b.x += b.dir * .4; } b.x = clamp(b.x, A0 + 30, B0 - 30);
    if (!armed) { wait0++; bar('{dog} is on the way'.replace('{dog}', NAMES.dog), wait0 / 1000); } else bar('Ice Princess', b.hp / HP);
    const gap = armed && b.hp < HP / 2 ? 84 : 110; if (b.t % gap === 70 && !b.leap) { b.cast = 26; Snd.play('spell'); const d = far.x < b.x ? -1 : 1; ice.push({ x: b.x + d * 24, y: 160, vx: d * 2.1, vy: 0 }); if ((b.t / gap | 0) % 3 === 2) ice.push({ x: b.x, y: 120, vx: (far.x - b.x) / 80, vy: -2, g: .07 }); }
    for (let i = ice.length; i--;) { const c = ice[i]; c.x += c.vx; c.y += c.vy; c.vy += c.g || 0; if (G.t % 4 === 0) puff(c.x, c.y, 1, { v: .4, g: 0, life: 18, cols: ['#ffffff', '#9fd8ff'] }); const h = S.ps.find(p => Math.abs(p.x - c.x) < 15 && c.y > p.y - 46 && c.y < p.y + 4); if (h && !h.inv) { S.hurt(h, c.x, 'ice'); ice.splice(i, 1); } else if (c.x < A0 - 200 || c.x > B0 + 20 || c.y > 182) ice.splice(i, 1); }
    for (const p of S.ps) { const near1 = Math.abs(p.x - b.x), up = p.y < 150;
      if (armed && near1 < 44 && !b.inv && !b.leap && !p.ice) { p.swing = 14; p.dir = b.x < p.x ? -1 : 1; b.hp--; b.inv = 70; b.hit = 30; b.leap = 34; const d = b.x > (A0 + B0) / 2 ? -1 : 1; b.to = d * 4.4; Snd.play('hit'); G.shake = 6; puff(b.x, 140, 18, { v: 2.6, cols: RAINBOW }); if (b.hp <= 0) { over = true; ice.length = 0; bar(null, null); S.play(win(S)); return; } }
      else if (!armed && near1 < 18 && !b.leap) { if (up && p.vy > 0) { p.vy = -5; p.dbl = 1; Snd.play('bounce'); } else S.hurt(p, b.x, 'ice'); } }
    if (!armed && wait0 >= 1000) S.play(sword(S));
  }
  function* sword(S) {
    ice.length = 0; bar(null, null); calm(); const [p] = S.ps; pup = { x: p.x - 300, y: 20, left: false, sword: true }; for (let i = 0; i <= 70; i++) { const e = ease(i / 70); pup.x = p.x - 300 + e * 260; pup.y = 20 + e * 120; yield; }
    Snd.play('win'); confetti(p.x, 130, 60); pup.sword = false; S.sword = true; yield* say(['dog', 'Woof! Woof!'], [1, G.np > 1 ? 'Two rainbow swords from {friend}! Thank you, {dog}!' : 'A rainbow sword from {friend}! Thank you, {dog}!'], [1, 'Now we can stop her. She cannot even fly!']);
    for (let i = 0; i < 50; i++) { pup.y -= 4; pup.x -= 3; yield; } pup = null; hint('Run to the Ice Princess! Your sword swings by itself.', 260);
  }
  function* win(S) {
    Snd.music(null); Snd.play('boom'); confetti(b.x, 120, 100); yield* wait(30); yield* say(['ice', 'My ice! It is melting! I am going home to my freezer!']); b.hit = 99; for (let i = 0; i < 40; i++) { b.hop = i * 5; if (i % 4 === 0) puff(b.x, 140 - b.hop, 6, { cols: ['#ffffff', '#9fd8ff'] }); yield; }
    b.gone = true; b.x = clamp(b.x, A0 + 120, B0 - 60); Snd.play('check'); puff(b.x, 150, 20, { img: [A.starS, A.starPS] }); S.sword = false; yield* S.walkTo(b.x - 46);
    yield* say([1, 'Look, she left a little box behind. What is inside?'], [2, 'Open it! Open it!']); twist = true; Snd.play('spell'); G.flash = 8; yield* wait(40); yield* say([1, 'There is a whole world in there! Aaaah, it is pulling us in!']);
    Snd.play('win'); for (let i = 0; i < 40; i++) { for (const q of S.ps) { q.x += (b.x - q.x) * .1; q.y -= 1; q.vy = 0; } yield; } go(onward); yield* forever();
  }
  return walker(L);
}

// Being chased: the scary thing is always just behind you
const gummyMob = (S, x) => { for (let i = 0; i < 7; i++) { const X = x - 12 - i * 19, j = Math.abs(sin(G.t * .2 + i)) * 7; spr(A.gummies[i % 6][(G.t >> 2) + i & 1], X - 16, 140 - j - (i % 2) * 5, false); spr(A.swordFlat[0], X + 8, 150 - j - (i % 2) * 5); } };
function gummyBox() {
  Snd.music('boss'); card(`Part ${G.part}`, 'The gummy bear box');
  const L = build(-160, {
    theme: 'gum', seed: 604, pets: 0, start: 90, chase: { v: 1.25, to: 3330, draw: gummyMob }, hints: [[40, 'The gummy bears are bad! RUN! Run as fast as you can!'], [1300, 'Faster! Jump over the ones in front of you!']],
    tick: stories([3400, out])
  }).flat(640, { c: [[300, 5]], f: [GU(520)] }).gap(48).flat(304, { f: [GU(180)], c: [[40, 4]] }).gap(64).flat(240, { k: 30, c: [[60, 4]] }).y(160).flat(128).y(144).flat(128, { f: [GU(90)] }).gap(64).y(176).flat(320, { f: [GU(150), GU(270)], h: [60, 20] }).bars(128, [[40, 16, 48, 'y']])
    .flat(272, { k: 30, c: [[80, 6]], f: [CR(230)] }).gap(48).flat(288, { f: [GU(120), GU(220)] }).y(160).flat(160, { c: [[30, 5]] }).y(176).gap(64).flat(336, { k: 24, f: [GU(160), GU(290)], c: [[60, 3]] }).gap(48).flat(560).done(3690);
  function* out(S) { S.chase = -400; yield* S.walkTo(3430); Snd.play('win'); confetti(3430, 120, 60); yield* say([1, 'Ha! The gummy bears are stuck together. They are too sticky to run!'], [2, 'Phew! Wait... what was that noise?'], ['tiger', 'GRRRRRRR!']); go(onward); yield* forever(); }
  return walker(L);
}

const tigerChase = (S, x) => tigerAt(x - 30, 177);
function tigerRun() {
  Snd.music('boss'); card(`Part ${G.part}`, 'The rainbow tiger'); let n = 0, show = 0, tame = false;
  const L = build(-160, {
    theme: 'gum', seed: 705, pets: 0, start: 90, water: 1, chase: { v: 1.32, to: 3200, draw: tigerChase }, hints: [[40, 'A rainbow tiger! Run! And pick up fish, maybe the tiger is hungry.']],
    tick(S) { tale(S); }, mid() { if (show && !tame) { const k = Math.min(1, show); spr(A.fish[0], 3560 - k * 60, 196 - sin(k * PI) * 90); } },
    top() { if (show) tigerAt(tame ? 3372 : 3330 + Math.min(0, -200 + show * 200), 177, { still: tame || show >= 1 }); }
  }).flat(480, { c: [[280, 3]], f: [CR(440)] }).gap(64).flat(272, { f: [GU(170)], b: [[60, 46, 48, 'p']] }).bars(160, [[18, 18, 40, 'b'], [96, 20, 40, 'y']]).flat(288, { k: 24, f: [CR(200)], c: [[60, 4]] }).gap(64).y(160).flat(192, { c: [[40, 5]] }).y(176).flat(192, { f: [GU(120)] }).gap(48)
    .flat(256, { k: 24, b: [[90, 46, 56, 'v']], h: [118, 76] }).bars(192, [[20, 18, 40, 'p'], [84, 34, 40, 'b'], [146, 18, 36, 'y']]).flat(288, { f: [GU(120), CR(230)], c: [[40, 3]] }).gap(64).flat(240, { k: 20, f: [GU(150)] }).gap(64).flat(752, { c: [[40, 5]] }).done(3600);
  L.segs.at(-1)[1] = 3520; for (const [x, y] of [[420, 110], [820, 96], [1180, 120], [1560, 100], [1900, 92], [2260, 96], [2700, 110], [3010, 120]]) L.items.push(fishing(x, y));
  const tale = stories([3390, feed]);
  function* feed(S) {
    S.chase = -400; yield* S.walkTo(3460); for (let i = 0; i <= 60; i++) { show = i / 60 * .98 + .02; yield; } show = 1; Snd.play('candy'); n = S.fishes || 0;
    yield* say([1, 'Water! We cannot run any further!'], [2, 'The tiger looks hungry. Quick, give him the fish!'], [1, n ? `Here, tiger. We have ${n + 1} yummy fish for you!` : 'Look, we caught a fish for you, tiger. Yummy!']);
    for (let i = 0; i < 40; i++) { if (i % 8 === 0) hearts(3350, 130); yield; } tame = true; Snd.play('pet'); confetti(3372, 120, 50); yield* say(['tiger', 'Grrr... mmmmm! Purrrrrr!'], [1, 'Aww, he is purring! You are not bad at all. You were just hungry.'], ['tiger', 'Purr! (Friends?)'], [1, 'Friends!']);
    go(onward); yield* forever();
  }
  return walker(L);
}

// The giant tiger: nothing can stop you
function trample() {
  Snd.music('tea'); card(`Part ${G.part}`, 'The giant tiger'); const LEN = 4300, ps = heroes(i => ({ x: 0, y: 176 })), S = { kind: 'walk', ride: true, out: false, ps, p: ps[0], L: { len: LEN }, foes: [], gy: () => 176, restart() { } }, tg = { x: 150, y: 176, vy: 0, run: 0, size: 0, vx: 0 }; let script = intro(), fish = 0, mode = 0;
  const things = [], sweets = [], KT = ['tree', 'zombie', 'gummy', 'lolly', 'sword', 'creeper', 'cupcake', 'cane']; for (let i = 0; i < 44; i++) things.push({ x: 620 + i * 80, k: KT[i * 5 % 8], i, v: 0, a: 0 }); for (let i = 0; i < 12; i++) sweets.push(...arc(720 + i * 290, 92 - i % 3 * 8, 6, 130, 34));
  const seat = () => ps.forEach((p, i) => { p.x = tg.x - 4 - i * 30; p.y = tg.y - 64; });
  Object.defineProperty(S, 'busy', { get: () => !!script });
  function* intro() {
    ps.forEach((p, i) => { p.x = 110 - i * 28; }); tg.x = 40 - (G.np > 1 ? 14 : 0); yield* wait(30);
    yield* say(['friend', 'Hello {us}! Be careful! There is a TIGER right behind you!'], [1, 'Haha, do not worry, {friend}. He is our friend!'], ['friend', 'Oh! Hello, tiger. Then I have a very, very special fish for him.']);
    Snd.play('spell'); for (let i = 0; i <= 50; i++) { fish = i / 50; yield; } fish = 0; Snd.play('win');
    for (let i = 0; i <= 80; i++) { tg.size = i / 80; if (i % 10 === 0) { puff(tg.x, 130, 10, { cols: RAINBOW }); G.shake = 5; } yield; } mode = 1; yield* say([1, 'WOW! He is bigger than us! He is GIANT!'], [2, 'Can we ride him?'], ['friend', 'Climb on and go! Nothing can stop you now!']);
    G.flash = 6; mode = 2; seat(); hint('Trample everything! Jump for the sweets.', 260);
  }
  function* fall() {
    for (let i = 0; i < 40; i++) { ps.forEach((p, n) => { p.x -= 2.4 + n * .5; p.y = 176 - 64 * (1 - i / 40) - sin(i / 40 * PI) * 30; }); tg.x += 1.5; yield; } Snd.play('bounce'); G.shake = 10; ps.forEach(p => { p.y = 176; }); mode = 3;
    yield* say([1, 'Ouch! We fell off!'], [2, 'Wait for us, tiger!']); for (let i = 0; i <= 50; i++) { tg.size = 1 - i / 50; if (i % 10 === 0) puff(tg.x, 130, 8, { cols: RAINBOW }); yield; } mode = 4;
    yield* say([1, 'He is getting small again. Tiger? It is us!'], ['tiger', 'GRRRR?'], [1, 'Oh no. He does not remember us! RUN!']); go(() => start(trampleRun())); yield* forever();
  }
  S.step = () => {
    if (script && script.next().done) script = null;
    if (!script && mode === 2) {
      const r = ps.some(p => p.k.r) ? .5 : 0, l = ps.some(p => p.k.l) ? .9 : 0; tg.x += 2.5 + r - l; tg.run += .3; for (const p of ps) if (p.k.jp > 0) { p.k.jp = 0; if (tg.y >= 176 || tg.dbl) { tg.dbl = tg.y >= 176; tg.vy = -5.6; Snd.play('jump'); } } tg.vy += .26; tg.y = Math.min(176, tg.y + tg.vy); if (tg.y >= 176) { if (tg.vy > 3) { G.shake = 7; puff(tg.x, 176, 10, { v: 2, cols: ['#ffffff', '#ffd6e8'] }); Snd.play('hit'); } tg.vy = 0; } seat();
      for (const o of things) if (!o.hit && Math.abs(o.x - tg.x - 30) < 46 && tg.y > 120) { o.hit = true; o.vx = 3.5 + o.i % 3; o.vy = -4 - o.i % 2; o.y = 0; G.candy++; Snd.play(o.i % 2 ? 'pop' : 'boom'); G.shake = 5; puff(o.x, 140, 16, { v: 3, up: 1, img: [A.starS, A.starPS, heartSmall] }); }
      for (const s of sweets) if (!s.got && Math.abs(s.x - tg.x) < 50 && s.y > tg.y - 130 && s.y < tg.y) { s.got = true; G.candy++; Snd.play('candy'); puff(s.x, s.y, 4, { v: 1.2, life: 20 }); }
      if (tg.x > LEN) script = fall();
    }
    for (const o of things) if (o.hit && o.y < 300) { o.x += o.vx; o.y += o.vy; o.vy += .22; }
    camX += (Math.max(0, tg.x - W * (mode > 2 ? .6 : .34)) - camX) * .12;
  };
  const PIC = { tree: () => A.trees[0], lolly: () => A.lollies[2], cupcake: () => A.cupcake, cane: () => A.cane, creeper: () => A.creeper[G.t >> 4 & 1], gummy: i => A.gummies[i % 6][G.t >> 3 & 1], zombie: () => A.zombie.walk[(G.t >> 4) % 4], sword: () => A.zombie.cheer[G.t >> 3 & 1] }, GR = [[-320, LEN + 1600, 176]];
  S.draw = () => {
    backdrop('gum'); const f = THEMES.gum.f; for (const o of things) if (o.x > camX - 120 && o.x < camX + W + 120 && (!o.hit || o.y < 280)) { const s = PIC[o.k](o.i), fl = /zombie|sword|gummy/.test(o.k); if (o.hit && o.y > 30) spr(vflip(s), o.x - s.width / 2, 176 - s.height + o.y, fl); else spr(s, o.x - s.width / 2, 177 - s.height + (o.y || 0), fl); }
    drawGround(GR, 'gum'); for (const s of sweets) if (!s.got && s.x > camX - 20 && s.x < camX + W + 20) spr(A.candies[s.n % 4], s.x - 9, s.y - 6);
    if (mode < 2) { person(A.friend[G.t >> 5 & 1], 190, 176, true); if (fish) spr(A.superFish, 180 - fish * (110 + (G.np > 1 ? 20 : 0)), 130 - sin(fish * PI) * 40, true); }
    const grow = tg.size; if (grow > .02 && grow < .98) { const s = A.tigerB[0], k = .5 + grow * .5; g.drawImage(s, Math.round(tg.x - camX - s.width * k / 2), Math.round(178 - camY + OY - s.height * k), Math.round(s.width * k), Math.round(s.height * k)); } else spr((grow ? A.tigerB : A.tiger)[mode === 2 && tg.y >= 176 ? Math.floor(tg.run) % 8 : 0], tg.x - (grow ? 80 : 40), tg.y + 2 - (grow ? 108 : 54), mode === 4);
    for (const p of ps.slice().reverse()) { person(mode === 2 ? p.art.ride[G.t >> 4 & 1] : script && mode === 3 ? p.art.ouch[0] : p.art.idle[G.t >> 5 & 1], p.x, p.y + (mode === 2 ? 12 : 0)); tag(p, p.x, p.y - 58 + (mode === 2 ? 12 : 0)); } drawP();
  };
  return S;
}
function trampleRun() {
  Snd.music('boss');
  const L = build(-160, {
    theme: 'gum', seed: 808, pets: 0, start: 90, chase: { v: 1.35, to: 1900, draw: tigerChase }, hints: [[40, 'Run away from the tiger!']], tick: stories([1960, out])
  }).flat(560, { f: [CR(480)], c: [[300, 4]] }).gap(64).flat(256, { f: [GU(160)] }).y(160).flat(128, { c: [[30, 4]] }).y(176).gap(48).flat(304, { k: 24, f: [GU(130), CR(240)], b: [[90, 46, 56, 'p']] }).gap(64).flat(240, { c: [[60, 5]], f: [GU(180)] }).gap(48).flat(608, { c: [[40, 4]] }).done(2160);
  function* out(S) { yield* S.walkTo(1980); yield* say([1, 'I can see water! Tigers do not like water, right?'], [2, 'I hope so! He is still coming!']); go(onward); yield* forever(); }
  return walker(L);
}

function fishBridge() {
  Snd.music('boss'); card(`Part ${G.part}`, 'The fish bridge'); const W0 = (o, w, up = 6) => [o, up, w, 'w'];
  const L = build(-160, {
    theme: 'water', seed: 909, pets: 0, start: 90, water: 1, grey: .55, chase: { v: 1.1, to: 3330, draw: tigerChase }, hints: [[40, 'The old bridge breaks when you stand on it. Keep moving!'], [420, 'Careful, the fish jump up and pull you in!']], tick: stories([3390, safe])
  }).flat(512, { c: [[300, 4]] }).bars(256, [W0(6, 44), W0(68, 44), W0(136, 44), W0(204, 44)]).flat(176, { f: [CR(110)] }).gap(64).flat(112, { k: 24 }).bars(304, [W0(8, 40), W0(74, 40, 14), W0(140, 40, 22), W0(206, 40, 14), W0(264, 36)]).flat(208, { f: [GU(130)], h: [60, 40] }).gap(64).flat(96, { c: [[20, 3]] }).bars(288, [W0(8, 40), W0(72, 36, 18), [132, 30, 44, 'b', [0, 16, 200]], W0(196, 36, 18), W0(246, 38)])
    .flat(240, { k: 24, f: [CR(170)], c: [[40, 4]] }).bars(368, [W0(6, 40), W0(66, 40), W0(126, 40), W0(186, 40), W0(246, 40), W0(306, 54)]).flat(192, { k: 20, f: [GU(140)] }).gap(64).flat(624, { c: [[40, 5]] }).done(3560);
  for (const x of [468, 536, 604, 776, 950, 1018, 1084, 1146, 1420, 1538, 1664, 1730, 2062, 2124, 2184, 2246, 2530]) L.foes.push({ k: 'fish', x });
  function* safe(S) { S.chase = -400; yield* S.walkTo(3410); yield* say([1, 'We made it over the bridge!'], [2, 'But so did the tiger. Listen...'], ['tiny', 'Psst! Looking for help?'], [1, 'Who said that? Ghost queen, is that YOU? Why are you so small?'], ['tiny', 'Too much magic makes me shrink sometimes. Do not laugh!']); go(onward); yield* forever(); }
  return walker(L);
}

function blasterHunt() {
  Snd.music('night'); card(`Part ${G.part}`, 'The star blaster'); let q = { x: 300, y: 130, mode: 0 }, tg = null, pot = null, box = 0, hp = 40; const bad = [], E = 3000;
  const L = build(-160, {
    theme: 'ghost', seed: 1010, pets: 0, grey: 1, hints: [], sad: [['hamster', 1120], ['bunny', 1700], ['chick', 2380]],
    tick(S) { tale(S); if (S.gun && !S.busy && !S.out) hunt(S); },
    back() { if (box) { spr(A.chest[box > 1 ? 1 : 0], 730, 140); person(A.friend[G.t >> 5 & 1], 812, 176, true); } },
    top() { if (q) { if (q.mode) queenAt(q.x, q.y + 30); else tinyAt(q.x, q.y); } if (tg) { if (tg.tiny) spr(A.ant, tg.x - 4, tg.y - 5); else tigerAt(tg.x, 177); } if (pot) spr(A.potions[0], pot.x - 9, pot.y - 12); for (const b of bad) spr(A.starQ, b.x - 8, b.y - 8); }
  }).flat(1120, { c: [[500, 4], [1000, 3]] }).gap(48).flat(272, { k: 16, f: [GH(120), GH(220)], b: [[90, 46, 56, 'p']] }).bars(144, [[18, 18, 36, 'b'], [86, 28, 40, 'v']]).flat(304, { f: [SW(110), SW(240)], b: [[120, 46, 56, 'y'], [190, 78, 48, 'b']], h: [212, 106] }).gap(64).y(160).flat(192, { k: 16, f: [GH(110)], c: [[40, 4]] }).y(176)
    .flat(256, { f: [SW(140)], s: [60] }).gap(48).flat(320, { k: 16, f: [GH(90), SW(190), GH(270)], b: [[130, 46, 56, 'p']] }).gap(48).flat(640, { f: [SW(200)], c: [[260, 5]] }).done(3290);
  const tale = stories([170, meet], [640, arm], [E, away]);
  function* meet(S) {
    const [p] = S.ps; yield* S.walkTo(190); yield* say(['tiny', 'Here, a magic potion. Throw it on the tiger!'], [1, 'Here he comes! Ready... THROW!']); tg = { x: p.x - 260, y: 170 }; for (let i = 0; i < 50; i++) { tg.x += 2.6; yield; }
    const x0 = p.x, x1 = tg.x; for (let i = 0; i <= 30; i++) { pot = { x: x0 + (x1 - x0) * i / 30, y: 130 - sin(i / 30 * PI) * 50 + i }; tg.x += .4; yield; } pot = null; Snd.play('boom'); G.flash = 6; puff(tg.x, 150, 40, { v: 3, cols: ['#c77df0', '#ffffff', '#ff9fcb'] }); tg.tiny = true;
    yield* say([1, 'He is as tiny as an ant!'], ['tiny', 'Hee hee hee! And now he is MINE!'], [2, 'Hey! It was a trick!']);
    for (let i = 0; i <= 50; i++) { const e = ease(i / 50); q.x = 300 + (tg.x - 300) * e; q.y = 130 + e * 34; yield; } for (let i = 0; i < 70; i++) { q.x += 7; q.y -= 1.4; tg.x = q.x; tg.y = q.y + 14; yield; } q = null; tg = null; box = 1; hint('Run after her! She has the tiny tiger!', 200);
  }
  function* arm(S) {
    yield* S.walkTo(690); yield* say(['friend', 'I saw the ghost with your tiger! Take this. Open the chest!']); box = 2; Snd.play('win'); confetti(752, 130, 60); S.gun = true;
    yield* say([1, G.np > 1 ? 'Star blasters! One for each of us!' : 'A star blaster!'], ['friend', 'They shoot stars all by themselves. Just look at the ghosts!']); q = { x: 900, y: 90, mode: 1 }; Snd.music('boss'); hint('Your blaster shoots by itself. Jump to hit the queen up high!', 280);
  }
  const shotAt = s => { if (q && q.mode && hp > 0 && Math.abs(s.x - q.x) < 24 && Math.abs(s.y - q.y) < 32) { hp--; q.hit = 8; G.candy++; Snd.play('hit'); puff(s.x, s.y, 6, { v: 2 }); return true; } };
  function hunt(S) {
    S.target = shotAt; const f = Math.max(...S.ps.map(p => p.x)); q.x += (Math.min(E + 90, f + 150 + sin(G.t * .02) * 30) - q.x) * .05; q.y = 112 + sin(G.t * .025) * 36; bar('Ghost Queen', hp / 40);
    if (G.t % 130 === 0) { const p = S.ps[(G.t / 130 | 0) % S.ps.length], a = atan2(p.y - 24 - q.y, p.x - q.x); Snd.play('spell'); bad.push({ x: q.x, y: q.y, vx: cos(a) * 1.5, vy: sin(a) * 1.5, n: 0 }); }
    for (let i = bad.length; i--;) { const b = bad[i]; b.x += b.vx; b.y += b.vy; const h = S.ps.find(p => Math.abs(p.x - b.x) < 13 && b.y > p.y - 44 && b.y < p.y); if (h) { S.hurt(h, b.x); bad.splice(i, 1); } else if (++b.n > 260) bad.splice(i, 1); }
  }
  function* away(S) {
    bad.length = 0; bar(null, null); yield* S.walkTo(E + 20); yield* say(['ghost', hp > 0 ? 'Hee hee! You missed me! I am too fast for you!' : 'Ouch, ouch! So many stars! But you cannot catch me!']); for (let i = 0; i < 60; i++) { q.x += 4; q.y -= 2.4; yield; } q = null;
    yield* say([1, 'She got away! And she still has our tiger.'], [2, 'She has to come down some time. Let us wait for her!']); go(onward); yield* forever();
  }
  return walker(L);
}

function twoTigers() {
  Snd.music('tea'); card(`Part ${G.part}`, 'Two tigers'); let q = { x: 420, y: -40 }, ant = null, big = 0, air = 0; const E = 4150;
  const L = build(-160, {
    theme: 'day', seed: 1111, pets: 0, grey: .85, mount: 'tiger', hints: [], tick(S) { if (!ant && !S.busy) S.mount = null; tale(S); }, sad: [['bunny', 700], ['squirrel', 1580], ['puppy', 2700]],
    top() { if (q) queenAt(q.x, q.y); if (ant && !big) spr(A.ant, ant - 4, 171); else if (big && big < 2) for (let i = 0; i < (big > 1.4 ? 2 : 1); i++) tigerAt(ant + i * 74, 177, { still: 1, s: big < 1 }); if (air) for (let i = 0; i < G.np; i++) spr(A.air[i], E + 60 + i * 76, 68 + hover(i, 2)); }
  }).flat(720).gap(96).flat(352, { k: 20, f: [ZO(120), SW(200), GU(280)] }).gap(112).flat(256, { f: [SW(100), GU(180)], c: [[30, 8]] }).bars(224, [[70, 26, 84, 'p']]).flat(384, { k: 20, f: [GU(100), GU(150), GU(200), SW(290)], b: [[120, 60, 80, 'y'], [230, 92, 80, 'b']] }).gap(112).y(160).flat(192, { c: [[20, 8]] }).y(144).flat(192, { f: [SW(90), ZO(140)] }).y(176).gap(128)
    .flat(400, { k: 20, f: [ZO(110), ZO(150), ZO(190), SW(270), GU(330)], h: [200, 70] }).gap(112).flat(160, { c: [[10, 7]] }).bars(240, [[30, 20, 64, 'v'], [140, 34, 64, 'p']]).flat(784, { k: 20, f: [GU(120), SW(180), GU(240), SW(300)], c: [[340, 8]] }).done(4460);
  const tale = stories([250, grab], [E - 40, lift]);
  function* grab(S) {
    yield* S.walkTo(270); yield* say([1, 'Shhh! Here she comes!']); for (let i = 0; i <= 70; i++) { q.y = -40 + ease(i / 70) * 212; yield; } G.shake = 8; Snd.play('boom'); confetti(420, 130, 50);
    yield* say([1, 'GOT YOU!'], ['ghost', 'Aaah! Let me go! Fine, take your silly tiger!']); ant = 350; for (let i = 0; i < 60; i++) { q.y -= 4; q.x += 2; yield; } q = null;
    yield* say([1, 'Our tiny, tiny tiger! Let us zap him with the star blaster.']); Snd.play('shoot'); for (let i = 0; i < 40; i++) { puff(290 + i * 1.5, 160, 1, { v: .5, img: [A.starS, A.starPS] }); yield; } big = .5; Snd.play('spell'); confetti(350, 150, 30); yield* wait(40); big = 1; Snd.play('win'); confetti(350, 140, 50);
    yield* say(['tiger', 'Purrr! (It is YOU! I remember!)'], [1, 'You are back! Can you carry us?']); if (G.np > 1) { yield* say([2, 'We do not both fit on him!'], ['tiger', 'Purr! (I will call my brother.)']); big = 1.5; Snd.play('call'); confetti(424, 140, 50); yield* say([2, 'Two tigers! One for you and one for me!']); }
    big = 2; G.flash = 6; S.mount = 'tiger'; S.ps.forEach((p, i) => { p.x = 350 + (1 - i) * 60; }); hint('Tigers are fast and strong! Run right through the zombies.', 260);
  }
  function* lift(S) { air = 1; yield* S.walkTo(E - 30); yield* say([1, 'The castle is up there, high above the clouds.'], ['tiger', 'Purr? (Tigers cannot fly.)'], ['friend', 'But balloons can! Hop in, {us}. And be careful of the lightning!'], [1, 'Thank you, tiger! See you at the party!']); Snd.play('win'); confetti(E + 80, 100, 70); go(onward); yield* forever(); }
  return walker(L);
}

// The last castle: fly there, sneak in, mix the potion, fight the zombies and break the wand
function balloonTrip() {
  Snd.music('sky'); card(`Part ${G.part}`, 'The last castle'); let hide = 1;
  return flight({
    len: 3000, mount: 'balloon', v: 1.35, top: 62, low: 164, hit: 24, grey: .8, sky: ['#7f8fd8', '#f5c6e4'], dusk: () => .25, bolt: '#ff8fd0', hint: 'Lightning everywhere! Steer the balloon between the clouds.',
    storms: [560, 760, 930, 1160, 1300, 1500, 1690, 1840, 2060, 2200, 2400, 2560, 2760, 2900], puffs: [700, 1060, 1400, 1760, 1980, 2300, 2660], rings: [[860, 110], [1600, 140], [2480, 100]],
    place(S) { const h = S.home; for (let x = -160; x < 320; x += 60) spr(A.clouds[3], h + x - 20, 170 + (x % 40 ? 5 : 0)); spr(A.castle2, h + 30, -22); },
    *arrive(S) {
      yield* S.glide(S.home - 80 - S.pos() + 0, 150); yield* say([1, 'The biggest castle! All the colours are inside.'], [2, 'Shhh! Something is hiding behind that cloud...']); go(() => start(breakIn())); yield* forever();
    }
  });
}
function breakIn() {
  const S = { kind: 'scene', out: false, restart() { } }, ps = heroes(() => ({})), N = G.np; let un = 1, fly = -1, script = story(), hole = false;
  function* story() {
    yield* wait(30); yield* say([1, 'Hello? Do not be scared. We are nice!'], ['unicorn', 'Is the ghost queen gone? We are hiding. She took our colours for her wand!']); for (let i = 0; i <= 50; i++) { un = 1 - i / 50; yield; } Snd.play('pet'); hearts(W / 2, 110);
    yield* say([1, N > 1 ? 'Two giant unicorns! You are so beautiful!' : 'A giant unicorn! You are so beautiful!'], [1, 'Help us, and we bring all the colours back.'], ['giant', 'Hop on! I know a window at the top. Hold on tight!']); Snd.play('call');
    fly = 0; for (let i = 0; i <= 90; i++) { fly = i / 90; yield; } hole = true; Snd.play('boom'); G.shake = 16; G.flash = 8; confetti(W - 90, 60, 90); yield* wait(40); yield* say([1, 'CRASH! We are in!'], [2, 'Now be very, very quiet...']); go(() => start(sneak())); yield* forever();
  }
  S.step = () => { camX = 0; if (script.next().done) script = forever(); };
  S.draw = () => { backdrop('ghost'); spr(A.castle2, W - 200, -27); g.globalCompositeOperation = 'saturation'; g.globalAlpha = .8; g.fillStyle = '#808080'; g.fillRect(-20, -20, W + 40, H + 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; drawGround(FLAT, 'ghost'); const e = fly < 0 ? 0 : ease(fly), big = N > 1 ? A.giant2 : A.giant;
    for (let i = N; i--;) { const x = W * .42 + i * 62 + un * 70 + e * (W - 90 - W * .42), y = 176 - big[0].height - e * 90 + un * 46; if (!hole) { spr(big[fly < 0 ? 0 : (G.t >> 1) % 8], x, y); if (fly >= 0) { person(ps[i].art.ride[0], x + big[0].width * .42, y + (N > 1 ? 50 : 62)); } } } if (un > 0) { spr(A.clouds[3], W * .42 + 50, 130); spr(A.clouds[1], W * .42 + 120, 140); }
    if (fly < 0) ps.forEach((p, i) => { person(p.art.idle[G.t >> 5 & 1], W * .3 - i * 30, 176); tag(p, W * .3 - i * 30, 118); }); drawP(); };
  return S;
}
function sneak() {
  Snd.music('ghost'); hint('The guards are asleep. Jump over them and find the two boxes of magic flour!', 320); let got = 0; const boxes = [[900, 98, 0], [1610, 82, 1]];
  const L = build(-160, {
    theme: 'castle', seed: 1, plain: 1, pets: 0, hints: [[1000, 'Shhh...']],
    tick(S) { for (const b of boxes) if (!b[3] && S.ps.some(p => Math.abs(p.x - b[0]) < 22 && Math.abs(p.y - 20 - b[1]) < 40)) { b[3] = 1; got++; G.candy += 10; Snd.play('win'); confetti(b[0], b[1], 40); hint(b[2] ? 'The box of grey flour!' : 'The box of rainbow flour!', 140); } S.trigger(2240, mix); },
    back() { for (const b of boxes) if (!b[3]) { glow(b[0], b[1], 24); spr(A.flours[b[2]], b[0] - 14, b[1] - 15 + hover(b[2], 2)); } spr(A.bowl, 2290, 144); }
  }).flat(480, { f: [SL(390)], c: [[300, 3]] }).gap(48).flat(256, { f: [SL(90), SL(200)], b: [[100, 46, 56, 'p']] }).bars(144, [[18, 18, 36, 'y'], [86, 30, 40, 'b', [0, 18, 210]]]).flat(304, { k: 20, b: [[70, 40, 56, 'v'], [140, 60, 72, 'y']], f: [SL(120), SL(230)] }).gap(64).y(160).flat(160, { f: [SL(100)], c: [[30, 3]] }).y(176).flat(192, { f: [GH(100)] }).gap(48)
    .flat(320, { k: 16, b: [[80, 46, 56, 'p'], [150, 76, 80, 'b']], f: [SL(110), SL(210), SL(280)], h: [110, 64] }).gap(64).flat(560, { f: [SL(160)], c: [[40, 4]] }).done(2440);
  function* mix(S) { yield* S.walkTo(2260); for (const b of boxes) if (!b[3]) { b[3] = 1; } yield* say([1, 'Here is a big bowl. Rainbow flour and grey flour, both in!'], [2, 'And now we stir!']); go(() => start(stir())); yield* forever(); }
  return walker(L);
}
// Scenes where you draw circles or tap fast
function effort({ need, name, how, tap, intro, win, draw, theme }) {
  const S = { kind: 'wave', out: false, tap, restart() { } }, ps = heroes(() => ({})); let power = 0, done = false, script = (function* () { yield* wait(20); yield* intro(S); hint(how, 9999); })(), last = null;
  S.need = need; S.level = () => Math.min(1, power / need); S.beat = 0; S.add = n => { if (script || done) return; power += n; S.beat = 8; if (power >= need) { done = true; hintT = 1; bar(null, null); script = win(S); } };
  S.move = (x, y, id) => { if (tap || script || done) { last = null; return; } last = last || {}; if (last[id]) { const n = Math.min(40, hypot(x - last[id][0], y - last[id][1])); if (NET.on) NET.pad.wand += n; else S.add(n); } last[id] = [x, y]; P.push({ x: x + camX, y: y - OY + camY, vx: R() - .5, vy: R() - .5, g: .02, life: 30, img: R() > .5 ? A.starS : A.starPS }); };
  S.key = () => { S.add(tap ? 100 : 75); if (tap && !script) Snd.play('hit'); };
  S.step = () => { camX = 0; if (S.beat) S.beat--; if (script && script.next().done) script = null; if (!done && !script) bar(name, power / need); };
  S.draw = () => { backdrop(theme); drawGround(FLAT, theme); draw(S, ps); drawP(); };
  return S;
}
function stir() {
  let col = 0; return effort({
    need: 4200, name: 'Magic potion', theme: 'castle', how: G.touch ? 'Stir! Draw big circles with your finger.' : 'Stir! Move the mouse in big circles, or press your keys fast.',
    *intro() { yield* say([1, 'Stir, stir, stir!']); },
    *win() { col = 1; Snd.play('win'); confetti(W / 2, 130, 60); yield* say([1, 'It is grey with rainbow swirls!'], [2, 'Keep looking. It is turning black!']); col = 2; Snd.play('spell'); puff(W / 2, 120, 40, { v: 2.4, cols: ['#2a2438', '#6a5a8a', '#ffffff'] }); yield* wait(50); yield* say([1, 'The potion is ready. Now let us find the ghost queen!']); go(() => start(lastFight())); yield* forever(); },
    draw(S, ps) { const m = Math.round(W / 2), a = G.t * .03 + S.level() * 30; ps.forEach((p, i) => { const x = m + (ps.length > 1 ? (i ? 52 : -52) : -52); person(p.art.wand[G.t >> 3 & 1], x, 176, i > 0); tag(p, x, 118); }); spr(A.bowl, m - 30, 144); for (let i = 0; i < 16; i++) { const k = a + i * .8, r = i / 16 * 22; g.fillStyle = i % 2 ? RAINBOW[i % 7] : '#8a8a98'; g.fillRect(Math.round(m + cos(k) * r), Math.round(153 + sin(k) * r * .22) + OY, 4, 2); } if (col) spr(A.potions[col], m - 9, 112 + hover()); }
  });
}
function lastFight() {
  Snd.music('boss'); const LEN = Math.ceil(Math.max(W + 60, 560) / 16) * 16, N = G.np > 1 ? 18 : 12; let q = { x: Math.min(430, W - 46), s: 1 }, pot = null, sent = 0, t = 0, stage = 0, uni = null, glass = null; const falling = [];
  const L = build(0, {
    theme: 'castle', seed: 2, plain: 1, pets: 0, start: 90, hints: [], tick(S) { if (stage === 0 && !S.busy) { stage = 1; S.play(duel(S)); } else if (stage === 2 && !S.busy && !S.out) waves(S); },
    back() { spr(A.wand, LEN / 2 - 13, 60 + hover()); glow(LEN / 2, 74, 30); },
    top() { if (q) { if (q.s > .4) { const s = A.gqueen[(G.t >> 3) % 4], w = s.width * q.s, h = s.height * q.s; g.drawImage(s, Math.round(q.x - w / 2 - camX), Math.round(172 - h + hover() - camY + OY), Math.round(w), Math.round(h)); } else tinyAt(q.x, 164); } if (pot) spr(A.potions[2], pot.x - 9, pot.y - 12); if (uni) spr(A.giant2[(G.t >> 2) % 8], uni.x - 45, uni.y - 78); for (const f of falling) spr(A.swordFlat[0], f.x - 16, f.y); if (glass) { spr(A.bottle, glass.x - 15, glass.y - 42); tinyAt(glass.x, glass.y - 9); } }
  }).flat(LEN).done(LEN);
  function* duel(S) {
    const [p] = S.ps; yield* wait(30); yield* say(['ghost', 'YOU again! How did you get in here?'], [1, 'Give the colours back, ghost queen!'], ['ghost', 'Never, never, NEVER!'], [1, 'Then catch this!']);
    for (let i = 0; i <= 36; i++) { pot = { x: p.x + (q.x - p.x) * i / 36, y: 130 - sin(i / 36 * PI) * 60 }; yield; } pot = null; Snd.play('boom'); G.flash = 8; puff(q.x, 140, 50, { v: 3, cols: ['#2a2438', '#c77df0', '#ffffff'] }); for (let i = 0; i <= 40; i++) { q.s = 1 - i / 40 * .64; yield; }
    yield* say([1, 'She is teeny tiny!'], ['tiny', 'Eeek! Zombies! Take your swords and GET THEM!']); S.brawl = true; for (let i = 0; i < 4; i++) { const e = S.spawn('sword', i < 2 ? LEN - 30 - i * 40 : 20 + i * 8); e.s = 'cheer'; }
    Snd.play('call'); yield* wait(40); uni = { x: -60, y: 90 }; for (let i = 0; i < 90; i++) { uni.x += (LEN + 160) / 90; uni.y = 90 + sin(i * .1) * 12; if (i % 22 === 10) { Snd.play('hit'); falling.push({ x: uni.x, y: 90, v: -2 }); } for (const f of falling) if (f.y < 166) { f.y = Math.min(166, f.y + f.v); f.v += .2; } yield; } uni = null; for (const e of S.foes) e.k = 'zombie';
    yield* say(['giant', 'I knocked their swords down! Pick them up, {us}!']); falling.length = 0; S.sword = true; Snd.play('win'); G.flash = 10; for (const r of S.ps) confetti(r.x, 130, 40); yield* say([1, 'They turn into RAINBOW swords! Lightning everywhere!']); for (const e of S.foes) e.s = 'walk'; S.brawl = false; stage = 2; hint('Your sword swings by itself. Chase all the zombies away!', 260);
  }
  function waves(S) { t++; if (q) q.x = LEN / 2 + sin(t * .01) * LEN * .3; if (t % 62 === 1 && sent < N) { S.spawn(sent % 4 === 3 ? 'sword' : 'zombie', sent % 2 ? 16 : LEN - 16); sent++; } const left = S.foes.filter(e => e.s !== 'gone').length + N - sent; bar('Zombies', left / (N + 4)); if (G.t % 90 === 0) { G.flash = 2; } if (!left) { stage = 3; bar(null, null); S.play(finish(S)); } }
  function* finish(S) {
    S.sword = false; Snd.music(null); Snd.play('win'); confetti(LEN / 2, 100, 100); yield* wait(30); yield* S.walkTo(LEN / 2 - 10); const x = S.ps[0].x + 50; for (let i = 0; i < 30; i++) { q.x += (x - q.x) * .15; yield; }
    yield* say(['tiny', 'Oh no. Everybody ran away. I am all alone!'], [1, 'Into the bottle with you, little queen. Time to think about what you did!']); glass = { x, y: 177 }; q = null; Snd.play('check'); yield* wait(40); yield* say([1, 'And off you go, into the water!']); for (let i = 0; i < 70; i++) { glass.x += 4; glass.y = 177 - sin(Math.min(1, i / 60) * PI) * 90 + Math.max(0, i - 50) * 3; yield; } glass = null; Snd.play('dbl');
    yield* say(['tiny', '(Blub blub! It is quite nice in here!)'], [1, 'And now the wand!']); go(() => start(breakWand())); yield* forever();
  }
  return walker(L);
}
function breakWand() {
  let gone = false; Snd.music('space'); return effort({
    need: G.np > 1 ? 2800 : 1800, tap: true, name: 'Break the wand', theme: 'castle', how: G.touch ? 'Tap, tap, tap! Hit the wand with the hammer.' : 'Press Space as fast as you can to hit the wand!',
    *intro() { yield* say(['giant', 'Here, a magic hammer. Only this can break the wand.'], [1, 'One, two, three... GO!']); },
    *win() {
      gone = true; Snd.play('boom'); G.flash = 14; G.shake = 30; for (let i = 0; i < 90; i++) { if (i % 6 === 0) { puff(W / 2, 110, 34, { v: 6, up: 1, g: .03, life: 110, s: 4 }); if (i % 18 === 0) Snd.play('boom'); } yield; } Snd.play('win');
      yield* say([1, 'All the colours are flying out!'], [2, 'RAINBOWS! Rainbows everywhere!'], ['giant', 'You did it, {us}! The whole world has its colours back!'], [1, 'Now it is time for the biggest tea party ever!']); go(() => { partDone(); start(party(true)); }); yield* forever();
    },
    draw(S, ps) { const m = Math.round(W / 2); if (!gone) { const k = S.beat && G.t & 1 ? 1 : 0; g.globalAlpha = 1; spr(A.wand, m - 13 + k * 2, 124); glow(m, 138, 22 + S.level() * 30); for (let i = 0; i < S.level() * 9; i++) { g.fillStyle = '#ffffff'; g.fillRect(m - 9 + i * 7 % 18, 128 + i * 5 % 18 + OY, 3, 2); } } spr(A.giant[0], m + 60, 76, true); ps.forEach((p, i) => { const x = m + (i ? 42 : -42); person(gone ? p.art.cheer[G.t >> 3 & 1] : S.beat > 3 ? p.art.run[0] : p.art.wand[0], x, 176, i > 0); if (!gone) spr(A.hammer, x + (i ? -36 : 2), S.beat > 3 ? 132 : 108, i > 0); tag(p, x, 118); }); }
  });
}

// Rainbows after part 3, and the big party at the very end
function party(final) {
  Snd.music('party'); const S = { kind: 'party', out: false, restart() { } }, ps = heroes(() => ({})), decor = low(9), loons = Array.from({ length: 9 }, (_, i) => ({ x: R() * 900, y: 60 + R() * 200, c: i % 7 })); let t = 0, script = final ? null : next();
  if (final) card('The end', 'The big party!'); const both = ps.map(p => p.art);
  const kinds = ['bunny', 'kitten', 'puppy', 'hedgehog', 'squirrel', 'mouse', 'hamster', 'chick'];
  function* next() {
    yield* wait(200); yield* say(['giant', 'You did it! I know a land where every day is a tea party. Would you like to see it?'], [1, 'Yes! I love tea parties!'], ['giant', 'This little rainbow puppy wants to come too. The name is {dog}.'], ['dog', 'Woof!']);
    go(onward); yield* forever();
  }
  S.step = () => { camX = 0; t++; if (script) script.next(); if (t % 40 === 0) confetti(R() * W, 10 + R() * 50, 24); for (const b of loons) { b.y -= .4; if (b.y < -50) { b.y = 220; b.x = R() * W; } } if (final && t === 420) gameOver(); };
  const hop = (i, h = 9) => Math.abs(sin(G.t * .09 + i * 1.3)) * h;
  S.draw = () => {
    backdrop(final ? 'land' : 'day'); const rise = ease(Math.min(1, t / 90)), m = W / 2; for (const [k, d] of [[.08, 0], [.5, 20], [.92, 6]]) g.drawImage(A.rainbowS, Math.round(W * k - 75), Math.round(184 + OY - (75 + d * .3) * rise));
    if (final) spr(A.bigStar[G.t >> 4 & 1], m - 64, 4 + sin(G.t * .04) * 5);
    for (const d of decor) if (!final || d[0].height < 40) spr(d[0], d[1], d[2]); for (const b of loons) spr(A.balloons[b.c], b.x % W, b.y); drawGround(FLAT, final ? 'land' : 'day');
    for (let i = 0; i < 3; i++) { const a = G.t * .012 + i * 2.1; spr(A.uni[((G.t >> 2) + i * 3) % 8], W / 2 - 36 + cos(a) * W * .36, 34 + sin(a * 2) * 18, sin(a) > 0); }
    if (final) {
      spr(A.giant[G.t >> 4 & 1 ? 0 : 1], m - W * .5 + 2, 68); spr(A.cool[G.t >> 4 & 1 ? 1 : 0], m + W * .5 - 84, 112, true); spr(A.queen.idle[G.t >> 4 & 1], m + W * .22 - 42, 88, true); spr(A.tiger[G.t >> 4 & 1 ? 0 : 4], m + W * .2 - 40, 126, true); spr(A.bottle, m + W * .42 - 15, 92 - hop(3, 8)); spr(A.tinyQueen[(G.t >> 3) % 4], m + W * .42 - 8, 111 - hop(3, 8), true); spr(A.table, m - 65, 130);
      person(A.zombie.cheer[G.t >> 3 & 1], m - W * .44, 178 - hop(1)); person(A.zombie.cheer[G.t + 8 >> 3 & 1], m + W * .44, 178 - hop(2), true); person(A.friendCheer[G.t >> 3 & 1], m + 50, 178 - hop(4, 5), true); spr(A.dog[(G.t >> 2) % 8], m - 92, 122 - hop(5, 12));
    } else spr(A.giant[G.t >> 4 & 1 ? 0 : 1], m - 128, 176 - 99);
    both.forEach((a, i) => person(a.cheer[(G.t >> 3) + i & 1], final ? m - (ps.length > 1 ? 14 : 0) + i * 32 : m + 30 + i * 34, 181 - hop(i, 12), i > 0));
    kinds.forEach((k, i) => { const x = m + (i - 3.5) * W / 8.4; petSpr(k, x, (final ? 198 : 184) - hop(i), x > m, hop(i) > 3); });
    if (!final && t > 200) spr(A.pup[G.t >> 3 & 1], m - 8, 155); drawP();
  };
  return S;
}

// The picture behind the title
function titleScene() {
  Snd.music('forest'); const S = { kind: 'title', out: false, restart() { }, step() { camX = 0; if (G.t % 160 === 0) confetti(R() * W, 0, 10); } };
  S.draw = () => {
    backdrop('day'); const m = Math.round(W / 2); spr(A.trees[0], m - 200, 40); spr(A.trees[1], m + 84, 40); spr(A.lollies[2], m - 82, 80); spr(A.lollies[0], m + 76, 104); drawGround(FLAT, 'day');
    spr(A.getBar(48, 'p'), m - 42, 148); spr(A.getBar(48, 'b'), m + 20, 158); person(hero(0).jump[0], m - 18, 138 - Math.abs(sin(G.t * .05)) * 18); person(hero(1).jump[0], m + 44, 150 - Math.abs(sin(G.t * .05 + 1)) * 16); spr(A.uni[(G.t >> 3) % 8], m - 124, 84 + sin(G.t * .04) * 6);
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
  if (e.target.tagName === 'INPUT') return; if (e.metaKey || e.ctrlKey || e.altKey) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('names').hidden) $('nclose').click(); else if (['pick', 'net', 'parts', 'best'].some(i => !$(i).hidden)) home(); else if (G.scene.kind !== 'title') askPause(!G.paused); return; }
  const second = KEYS2[e.code], n = second && G.np > 1 ? 1 : 0, k = KEYS[e.code] || second, enter = e.code === 'Enter' || e.code === 'NumpadEnter'; if (document.activeElement && document.activeElement.tagName === 'BUTTON' && (e.code === 'Space' || enter)) return;
  if (k || enter) e.preventDefault(); if (e.repeat) return; Snd.wake();
  if (G.scene.kind === 'title') { if (['net', 'parts', 'best', 'names'].every(i => $(i).hidden) && (e.code === 'Space' || enter)) $('pick').hidden ? pick(upTo()) : begin(); return; }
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
addEventListener('pointerdown', e => { Snd.wake(); if (e.pointerType === 'touch' && !G.touch) { G.touch = true; pads(); if (!$('pick').hidden) showPick(); } if (!G.talk && !G.paused && G.scene.tap && !e.target.closest('button')) { if (NET.on) NET.pad.key = 1; else G.scene.key(); } if (G.talk && !G.paused && !e.target.closest('button') && !(NET.on && NET.stalled())) tapTalk(); }, true);
addEventListener('pointerup', () => Snd.wake(), true); // iPad allows sound when the finger lifts
addEventListener('pointermove', e => { const s = G.scene; if (s && s.move && !G.paused) { const b = cv.getBoundingClientRect(); s.move((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H, e.pointerId); } });
for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => { if (!e.target.closest('button,input,a,.scroll')) e.preventDefault(); }, { passive: false });

// ---------- Menus ----------
function pause(v) { G.paused = v; $('pause').hidden = !v; $('keys').textContent = G.np > 1 && !NET.on ? [0, 1].map(i => `${heroName(i)}: ${howTo(i)}`).join(' ') : howTo(0); calm(); pads(); if (!v && document.activeElement) document.activeElement.blur(); }
const askPause = v => NET.on ? NET.cmd(v ? 1 : 2) : pause(v);
const howTo = i => NET.on ? (G.touch ? 'Arrows to walk, up button to jump or fly.' : 'Arrow keys to walk, Space to jump or fly.') : G.touch ? (G.np > 1 ? (i ? 'Blue buttons on the right.' : 'Pink buttons on the left.') : 'Arrows to walk, up button to jump or fly.') : i ? 'Numpad 4 and 6 to walk, numpad Enter to jump or fly. No numpad? Use J, L and I.' : 'Arrow keys to walk, Space to jump or fly.';
let chosen = 1;
// ---------- Players ----------
// Every player has a name, a hero, the clothes they wear and the pieces they have unlocked. All of it stays on this device.
const keyOf = n => n.toLowerCase(), tidyName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
const players = () => { const o = store.get().players; return o && typeof o === 'object' ? o : {}; }, now = () => [0, 1].map(i => { const k = (store.get().now || [])[i]; return players()[k] ? k : null; });
const savePlayer = (k, o) => { const all = players(); all[k] = { ...all[k], ...o }; store.set({ players: all }); };
const setNow = (i, k) => { const n = now(); n[i] = k; store.set({ now: n }); dressUp(); };
const owned = (p, k) => Object.keys(WEAR[k]).filter(id => WEAR[k][id].start || (p.un || []).includes(k + ':' + id)), count = p => (p.un || []).length;
const profile = i => { const p = players()[now()[i]]; return p ? { name: p.name, who: p.who === 'boy' ? 'boy' : 'girl', wear: wearable(p.wear) } : null; };
function dressUp() { if (NET.on) return; for (const i of [0, 1]) { const p = profile(i); G.names[i] = p ? p.name : `Player ${i + 1}`; G.who[i] = p ? p.who : i ? 'boy' : 'girl'; G.wear[i] = p ? p.wear : wearable(); } hudKey = ''; }
const faces = {}, face = (who, w) => { const k = [who, w.c, w.g, w.h].join(); return faces[k] || (faces[k] = A.portrait(who, w).toDataURL()); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const saved = store.get(); if (saved.np) G.np = saved.np > 1 ? 2 : 1; dressUp();
const SLOTS = { c: 'Clothes', g: 'Glasses', h: 'Hat' };
document.querySelectorAll('[data-pl]').forEach(s => {
  const i = +s.dataset.pl; s.querySelector('.name').onclick = () => askName(i);
  s.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { if (!now()[i]) return askName(i); savePlayer(now()[i], { who: b.dataset.who }); Snd.play('candy'); b.blur(); showPick(); });
  for (const k in SLOTS) { const r = el('div', 'slot'), a = el('button', 'candy soft ar', '‹'), m = el('span'), z = el('button', 'candy soft ar', '›'); a.setAttribute('aria-label', `${SLOTS[k]}: previous`); z.setAttribute('aria-label', `${SLOTS[k]}: next`); r.dataset.k = k; r.append(a, m, z); s.querySelector('.slots').append(r);
    const step = d => { const key = now()[i]; if (!key) return askName(i); const p = players()[key], l = k === 'c' ? owned(p, k) : ['', ...owned(p, k)], w = wearable(p.wear); w[k] = l[(l.indexOf(w[k]) + d + l.length) % l.length]; savePlayer(key, { wear: w }); Snd.play('candy'); showPick(); }; a.onclick = () => { step(-1); a.blur(); }; z.onclick = () => { step(1); z.blur(); }; }
});
function showPick() {
  dressUp(); document.querySelectorAll('[data-n]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === G.np)); store.set({ np: G.np }); const ks = now();
  document.querySelectorAll('[data-pl]').forEach(s => {
    const i = +s.dataset.pl, p = players()[ks[i]] || {}, w = G.wear[i]; s.hidden = i >= G.np; s.querySelector('.ctl').textContent = howTo(i); s.querySelector('.me').src = face(G.who[i], w); s.querySelector('.name').textContent = ks[i] ? G.names[i] : 'Choose a name';
    s.querySelectorAll('[data-who]').forEach(b => b.setAttribute('aria-pressed', b.dataset.who === G.who[i])); s.querySelectorAll('.slot').forEach(r => { const k = r.dataset.k, one = owned(p, k).length < (k === 'c' ? 2 : 1); r.children[1].textContent = w[k] ? WEAR[k][w[k]].name : k === 'g' ? 'No glasses' : 'No hat'; r.children[0].disabled = r.children[2].disabled = one; });
    s.querySelector('.own').textContent = `${count(p)} of ${LOCKED.length} pieces unlocked`;
  });
}
function pick(n) { Snd.wake(); chosen = n; for (const id of ['title', 'parts', 'best', 'names']) $(id).hidden = true; $('pick').hidden = false; $('start').textContent = `Start part ${n}`; if (document.activeElement) document.activeElement.blur(); showPick(); if (!now()[0]) askName(0); }
document.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { G.np = +b.dataset.n; b.blur(); showPick(); });
// Choosing a name. A name belongs to one player only.
let asking = 0, erase = false, askDone = null;
function askName(i, then) { asking = i; askDone = then || null; erase = false; $('nname').value = ''; $('nsay').textContent = ''; $('names').hidden = false; showNames(); }
function showNames(sure) {
  const all = players(), ks = Object.keys(all), box = $('nlist'); box.textContent = ''; $('nh').textContent = G.np > 1 && !askDone ? `Player ${asking + 1}, who are you?` : 'Who are you?'; $('nerase').hidden = !ks.length; $('nerase').textContent = erase ? 'Done' : 'Delete a name';
  for (const k of ks) { const p = all[k], other = !askDone && G.np > 1 && now()[1 - asking] === k, b = el('button', 'candy soft opt who'), im = el('img'); im.alt = ''; im.src = face(p.who === 'boy' ? 'boy' : 'girl', wearable(p.wear)); b.append(im, sure === k ? `Delete ${p.name}?` : p.name); b.disabled = other && !erase; if (erase) b.classList.add('del');
    b.onclick = () => { if (!erase) return choose(k); if (sure !== k) { $('nsay').textContent = `This also deletes ${p.name}'s clothes. Tap again to delete.`; return showNames(k); } delete all[k]; store.set({ players: all }); Board.release(p.name); $('nsay').textContent = ''; dressUp(); showNames(); }; box.append(b); }
}
function choose(k) { const n = now(); if (n[1 - asking] === k) setNow(1 - asking, null); setNow(asking, k); Snd.play('pet'); $('names').hidden = true; if ($('nname') === document.activeElement) $('nname').blur(); if (askDone) { const f = askDone; askDone = null; f(); } else { showPick(); if (!$('pick').hidden && G.np > 1 && !now()[1] && asking === 0) askName(1); } }
$('nform').onsubmit = async e => {
  e.preventDefault(); const name = tidyName($('nname').value), k = keyOf(name), i = asking; if (!name) return $('nsay').textContent = 'Type a name first.';
  if (Object.hasOwn(players(), k) || /^(__proto__|constructor|prototype)$/.test(k)) return $('nsay').textContent = `${name} is already taken. If that is you, tap the picture above.`;
  $('nsay').textContent = 'Checking the name...'; $('nok').disabled = true; const r = await Board.claim(name).catch(() => 'offline'); $('nok').disabled = false; if ($('names').hidden || asking !== i) return;
  if (r === 'taken') return $('nsay').textContent = `${name} is already taken by another player. Try a different name.`;
  if (r === 'offline') return $('nsay').textContent = 'Cannot check the name right now. Check the Wi-Fi and try again.';
  savePlayer(k, { name, who: i ? 'boy' : 'girl', wear: wearable(), un: [] }); choose(k);
};
$('nerase').onclick = () => { erase = !erase; $('nsay').textContent = ''; showNames(); }; $('nclose').onclick = () => { $('names').hidden = true; askDone = null; if (!$('pick').hidden) showPick(); };
function begin(n = chosen) { Snd.wake(); for (let i = 0; i < G.np; i++) if (!now()[i]) return askName(i); dressUp(); loadRound(); for (const id of SHEETS) $(id).hidden = true; if (document.activeElement) document.activeElement.blur(); G.candy = 0; G.pets = []; G.friends = 0; G.cups = 0; calm(); go(() => playPart(n)); }
const SHEETS = ['title', 'parts', 'best', 'names', 'pick', 'net', 'end'];
const upTo = () => clamp(Math.floor(store.get().part) || 1, 1, PARTS.length);
function home() { NET.leave(); pause(false); G.fadeTo = null; hintT = 1; for (const id of SHEETS) $(id).hidden = id !== 'title'; $('card').classList.remove('on'); dressUp(); start(titleScene()); const n = upTo(); $('go').textContent = n > 1 ? `Continue part ${n}` : 'Play'; }
// The list of parts. Parts of this round that are finished get a star
PARTS.forEach((p, i) => { const b = el('button', 'candy soft', `${i + 1} ${p.name}`); b.dataset.part = i + 1; b.onclick = () => pick(i + 1); $('plist').append(b); });
$('goparts').onclick = () => { loadRound(); document.querySelectorAll('[data-part]').forEach((b, i) => b.classList.toggle('did', PARTS[i].id in G.round)); $('psay').textContent = now()[0] ? `${G.np > 1 && now()[1] ? G.names.join(' and ') : G.names[0]}: ${Object.keys(G.round).length} of ${PARTS.length} parts done in this round` : 'Pick where to start'; $('parts').hidden = false; $('title').hidden = true; };

// ---------- Points and the top 10 ----------
function showTop(box, list, mine) { // mine: { names, score } of the game that just ended
  box.textContent = ''; const id = n => n.map(keyOf).sort().join('+'); let found = false;
  const line = (n, e, me) => { const r = el('li', me ? 'mine' : ''); r.append(el('b', '', n), el('span', '', e.names.join(' and ')), el('i', '', e.score)); box.append(r); };
  list.forEach((e, i) => { const me = !!mine && !found && id(e.names) === id(mine.names) && e.score === mine.score; if (me) found = true; line(i + 1 + '.', e, me); });
  if (!list.length && !mine) box.append(el('li', 'none', 'No scores yet. Finish all parts to be the first!')); if (mine && !found) line('Now', mine, true); return found;
}
$('gobest').onclick = async () => { $('title').hidden = true; $('best').hidden = false; $('bsay').textContent = 'Loading...'; $('blist').textContent = ''; try { showTop($('blist'), await Board.top()); $('bsay').textContent = ''; } catch (e) { $('bsay').textContent = 'The top 10 needs the internet. Try again later.'; } };
for (const id of ['pback', 'bback']) $(id).onclick = () => home();
// The story is over: show the points, unlock one new piece for each player on this device, and compare with the top 10
async function gameOver() {
  const names = G.names.slice(0, G.np), score = total(), missing = PARTS.map((p, i) => p.id in G.round ? 0 : i + 1).filter(Boolean), mine = { names, score }, first = !NET.on || NET.me === 0;
  $('stats').textContent = `${names.join(' and ')}: ${score} points!`; $('gifts').textContent = ''; $('etop').textContent = ''; $('esay').textContent = ''; $('end').hidden = false;
  if (missing.length) { $('esay').textContent = `Also play part${missing.length > 1 ? 's' : ''} ${missing.join(', ').replace(/, (\d+)$/, ' and $1')} to finish the round. Then you get a new piece of clothing, and your points count for the top 10!`; try { showTop($('etop'), await Board.top(), mine); } catch (e) { } return; }
  G.round = {}; saveRound(); const n = now(); for (const i of NET.on ? [0] : names.map((_, i) => i)) if (n[i]) gift(n[i]);
  try {
    const before = await Board.top(), id = l => l.map(keyOf).sort().join('+'), old = before.find(e => id(e.names) === id(names)), list = first || !Board.shared ? await Board.submit(names, score) : await new Promise(r => setTimeout(r, 2500)).then(() => Board.top());
    const inList = showTop($('etop'), list, mine), last = list[9]; $('esay').textContent = inList ? (old ? 'A new best score for you!' : 'You are in the top 10!') : old && old.score >= score ? `Your best score is still ${old.score}.` : last ? `${last.score - score + 1} more points and you are in the top 10!` : '';
  } catch (e) { showTop($('etop'), [], mine); $('esay').textContent = 'The top 10 needs the internet. Your clothes are saved.'; }
}
function gift(key) {
  const p = players()[key], left = LOCKED.filter(x => !(p.un || []).includes(x)), box = el('div', 'gift'), im = el('img'), d = el('div'); im.alt = ''; const who = p.who === 'boy' ? 'boy' : 'girl';
  if (!left.length) { im.src = face(who, wearable(p.wear)); d.append(el('b', '', `${p.name} has all ${LOCKED.length} pieces!`)); box.append(im, d); $('gifts').append(box); return; }
  const x = left[Math.floor(Math.random() * left.length)], [k, id] = x.split(':'), w = { ...wearable(p.wear), [k]: id }; savePlayer(key, { un: [...(p.un || []), x] });
  im.src = face(who, w); const b = el('button', 'candy', 'Put it on'); b.onclick = () => { savePlayer(key, { wear: w }); dressUp(); NET.dress(); b.textContent = 'Looking good!'; b.disabled = true; Snd.play('win'); };
  d.append(el('small', '', `New for ${p.name}!`), el('b', '', WEAR[k][id].name), b); box.append(im, d); $('gifts').append(box);
}
$('go').onclick = () => pick(upTo()); $('start').onclick = () => begin(); $('online').hidden = !NET.can(); $('online').onclick = () => now()[0] ? NET.menu() : askName(0, () => NET.menu()); $('back').onclick = () => home();
const again = () => { pause(false); $('end').hidden = true; go(redo); };
const redo = () => { const s = G.snap; if (s) { G.candy = s.candy; G.cups = s.cups; G.friends = s.friends; G.pets = [...s.pets]; } playPart(G.part); };
$('resume').onclick = () => askPause(false); $('again').onclick = () => NET.on ? NET.cmd(3) : again(); $('home').onclick = () => home(); $('replay').onclick = () => { if (NET.on) return NET.cmd(4); store.set({ part: 1 }); begin(1); }; $('ehome').onclick = () => { store.set({ part: 1 }); home(); }; $('pz').onclick = () => askPause(!G.paused);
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
