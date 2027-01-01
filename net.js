// Two devices, one game. Both run the whole game and only send each other the buttons that are pressed.
// A moment of the game is played once both devices know both players' buttons for it, so they always match.

// How two devices find each other. Each link calls on.open(), on.data(message) and on.shut(reason), and has send() and close().
// To use another connection service, replace peerLink.
const peerLink = (code, host, on) => {
  const id = 'rainbow-forest-game-' + code, opts = window.PEER_OPTS || {}; let peer, conn, dead = false, timer;
  const use = c => { c.on('open', () => { if (dead) return; if (conn && conn !== c) conn.close(); conn = c; on.open(); }); c.on('data', m => { if (c === conn && !dead) on.data(m); }); c.on('close', () => { if (c === conn) { conn = null; if (!dead) { on.shut('lost'); retry(); } } }); c.on('error', () => c.close()); };
  const retry = () => { if (host || dead) return; clearTimeout(timer); timer = setTimeout(() => { if (conn || dead) return; if (peer.destroyed) return make(); if (peer.disconnected) peer.reconnect(); else use(peer.connect(id, { serialization: 'json' })); retry(); }, 2500); };
  const make = () => {
    peer = host ? new Peer(id, opts) : new Peer(opts);
    peer.on('open', () => { if (dead) return; if (host) on.ready && on.ready(); else if (!conn) { use(peer.connect(id, { serialization: 'json' })); retry(); } });
    peer.on('connection', c => { if (!host) return c.close(); if (conn && conn.open && on.busy()) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }); return; } use(c); });
    peer.on('disconnected', () => { if (!dead) setTimeout(() => { if (!dead && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 1500); });
    peer.on('error', e => { if (dead) return; if (e.type === 'unavailable-id') on.shut('taken'); else if (e.type === 'peer-unavailable') on.shut('nogame'); else if (e.type === 'browser-incompatible') on.shut('old'); else if (!conn) on.shut('offline'); });
  };
  make();
  return { send(m) { if (conn && conn.open) try { conn.send(m); } catch (e) { } }, close() { dead = true; clearTimeout(timer); if (peer) peer.destroy(); } };
};

const NET = (() => {
  const FRAME = 1000 / 60, VERSION = 5;
  const pad = { l: 0, r: 0, u: 0, d: 0, j: 0, jp: 0, next: 0, key: 0, wand: 0, cmd: 0 };
  const my = Math.random().toString(36).slice(2); // Lets a dropped player back in
  let link = null, host = false, up = false, code = '', team = [null, null], friend = null, rtt = 120, pings = [], beat = 0;
  let sid = 0, n = 0, mine = [], theirs = [], acked = 0, theirBuf = 0, lastIn = 0, lastOut = 0, waitSince = 0, hashes = {}, lastFix = 0, keep = null, otherW = 336;
  const N = { on: false, me: 0, W: 336, pad, leave, release, run, dress: () => { if (!N.on) return; const p = profile(0); if (p) { team[N.me] = p; send({ t: 'me', p }); } }, cmd: c => { pad.cmd = c; }, stalled: () => waitSince && performance.now() - waitSince > 900, debug: () => ({ n, sid, rtt, buf: theirs.length - n, hashes }) };
  const send = m => link && link.send(m), int = (v, a, b, d = a) => Number.isFinite(v) ? Math.max(a, Math.min(b, Math.floor(v))) : d;
  // What the other device says about its player is checked before use
  const person1 = p => { p = p && typeof p === 'object' ? p : {}; return { name: tidyName(typeof p.name === 'string' ? p.name.slice(0, 40) : '') || 'Friend', who: p.who === 'boy' ? 'boy' : 'girl', wear: wearable(p.wear) }; };
  function release() { for (const k of ['l', 'r', 'u', 'd', 'j']) pad[k] = 0; }
  const clear = () => { release(); pad.jp = pad.next = pad.key = pad.wand = pad.cmd = 0; };
  const natural = () => { const d = Math.min(devicePixelRatio || 1, 3), k = Math.max(1, Math.floor(Math.min(innerWidth * d / 270, innerHeight * d / 216))); return Math.ceil(innerWidth * d / k); };

  // ---------- Finding each other ----------
  function open(c, h) {
    shut(); host = h; code = c; up = false; friend = null;
    link = peerOrTest(c, h, {
      busy: () => up && performance.now() - lastIn < 6000,
      ready: () => { say('Waiting for the other player...'); $('n2').hidden = false; $('nbig').textContent = code; },
      open: () => { up = true; lastIn = performance.now(); send({ t: 'hi', v: VERSION, id: my, p: team[h ? 0 : 1], w: natural() }); },
      data: got, shut: why => { up = false; if (N.on) return; $('ngo').hidden = true; friend = host ? null : friend;
        if (why === 'lost') say(host ? 'The other player left. Waiting for them to come back...' : 'Lost the connection. Trying again...'); else { say({ taken: `Somebody is already using the code ${code}. Choose 3 other letters.`, nogame: 'No game with that code. Check the letters and try again.', old: 'This browser cannot play online.', offline: 'Cannot reach the internet. Check the Wi-Fi and try again.' }[why] || 'Something went wrong. Try again.'); shut(); steps(true); } }
    });
    clearInterval(beat); beat = setInterval(() => { if (up) send({ t: 'ping', s: performance.now() }); }, 700);
  }
  const peerOrTest = (c, h, on) => (window.TEST_LINK || peerLink)(c, h, on);
  function shut() { clearInterval(beat); if (link) { const l = link; link = null; l.send({ t: 'bye' }); setTimeout(() => l.close(), 150); } up = false; }
  const say = t => { $('nmsg').textContent = t; }, steps = first => { $('nstart').hidden = !first; $('n2').hidden = true; $('ngo').hidden = true; };
  function lobby() {
    team[host ? 1 : 0] = friend; const f = friend.name;
    if (keyOf(f) === keyOf(team[host ? 0 : 1].name)) { $('n2').hidden = true; $('ngo').hidden = true; return say(`Both players are called ${f}. One of you has to go back and choose another name.`); }
    say(host ? `${f} is here! Press Start when you are both ready.` : `You are in! ${f} will press Start.`);
    $('n2').hidden = true; $('ngo').hidden = !host; $('ngo').textContent = `Start part ${chosen}`;
  }

  // ---------- Messages ----------
  function got(m) { // Everything that arrives is checked before use
    if (!m || typeof m !== 'object') return; lastIn = performance.now();
    if (m.t === 'ping') return send({ t: 'pong', s: m.s }); if (m.t === 'pong') { const d = performance.now() - m.s; if (d >= 0 && d < 5000) { pings = [...pings.slice(-7), d]; rtt = [...pings].sort((a, b) => a - b)[pings.length >> 1]; } return; }
    if (m.t === 'full') { say('That game already has two players.'); shut(); return steps(true); }
    if (m.t === 'hi') {
      if (m.v !== VERSION) { say('The two iPads have different versions of the game. Reload the page on both.'); return; }
      friend = person1(m.p); otherW = int(m.w, 270, 520, 336); const back = m.id === peerId; peerId = m.id;
      if (!N.on) return lobby(); if (host && !back) { team[1] = friend; launch(G.part); } return;
    }
    if (m.t === 'me') { if (N.on) team[host ? 1 : 0] = person1(m.p); return; }
    if (m.t === 'bye') { if (N.on) { gone = true; } else if (host) { friend = null; say('The other player left. Waiting for somebody to join...'); $('n2').hidden = false; $('ngo').hidden = true; } else { say('The other player closed the game.'); shut(); steps(true); } return; }
    if (m.t === 'start' && !host) { if (m.sid !== sid) begin2(m); return; }
    if (m.t === 'i' && N.on && m.sid === sid && Array.isArray(m.d)) {
      const f = int(m.f, 0, 1e9); m.d.slice(0, 400).forEach((v, i) => { if (f + i === theirs.length) theirs.push(int(v, 0, 2 ** 20)); }); acked = Math.max(acked, int(m.a, 0, mine.length)); theirBuf = int(m.b, 0, 400);
      if (Array.isArray(m.h)) check(m.h);
    }
  }
  let peerId = '', gone = false, lastStart = null;

  // ---------- Starting ----------
  function launch(part, anew) {
    const fresh = !N.on || anew, s = G.snap || {}, rounds = store.get().rounds || {}, k = team.map(p => keyOf(p.name)).sort().join('+');
    lastStart = { t: 'start', sid: Math.floor(Math.random() * 1e9) + 1, seed: Math.floor(Math.random() * 1e9), part, team, w: Math.round((natural() + otherW) / 2), round: fresh ? cleanRound(rounds[k]) : G.round, c: fresh ? {} : { candy: s.candy, cups: s.cups, friends: s.friends, pets: s.pets } };
    send(lastStart); begin2(lastStart);
  }
  function begin2(m) {
    if (!N.on) keep = { np: G.np }; const c = m.c || {};
    sid = m.sid; n = 0; acked = 0; theirs = []; hashes = {}; waitSince = 0; gone = false; team = [0, 1].map(i => person1(m.team && m.team[i])); N.on = true; N.me = host ? 0 : 1; N.W = int(m.w, 270, 520, 336);
    mine = Array(window.TEST_DELAY || Math.max(5, Math.min(18, Math.round(rtt / 2 / FRAME) + 4))).fill(0); clear();
    for (const id of [...SHEETS, 'wait']) $(id).hidden = true; if (document.activeElement) document.activeElement.blur(); Snd.wake();
    resize(); pause(false); calm(); G.np = 2; G.names = team.map(p => p.name); G.who = team.map(p => p.who); G.wear = team.map(p => p.wear); G.round = cleanRound(m.round); G.t = 0; G.fade = 1; G.fadeTo = null; sweetN = 0; simRng = rng(int(m.seed, 0, 1e9)); fix(c);
    G.pets = Array.isArray(c.pets) ? c.pets.filter(p => typeof p === 'string' && Object.hasOwn(A.pets, p)).slice(0, 8) : []; inSim = true; const all = { pets: G.pets }; playPart(int(m.part, 1, PARTS.length)); carry({ ...c, pets: all.pets }); inSim = false;
    hint(`You are ${heroName(N.me)}, with the ${N.me ? 'blue' : 'pink'} arrow.`, 200);
  }
  const carry = c => { if (G.part > 1) { fix(c); G.pets = c.pets || []; if (partId() === 'sky') G.friends = 0; if (partId() === 'tea') G.cups = 0; } mark(); }; // What was collected in the parts before
  const fix = c => { G.candy = int(c.candy, 0, 99999, 0); G.cups = int(c.cups, 0, 6, 0); G.friends = int(c.friends, 0, 5, 0); };

  // ---------- Playing in step ----------
  const pack = () => { const w = Math.min(255, Math.round(pad.wand)), v = pad.l | pad.r << 1 | pad.u << 2 | pad.d << 3 | pad.j << 4 | (pad.jp ? 32 : 0) | pad.next << 6 | pad.key << 7 | w << 8 | pad.cmd << 16; pad.jp = pad.next = pad.key = pad.cmd = pad.wand = 0; return v; };
  function apply(v, i) {
    const k = K[i]; k.l = v & 1; k.r = v >> 1 & 1; k.u = v >> 2 & 1; k.d = v >> 3 & 1; k.j = v >> 4 & 1; if (v & 32) k.jp = 8; const c = v >> 16 & 15;
    if (c === 1) pause(true); else if (c === 2) pause(false); else if (c === 3) { pause(false); go(redo); } else if (c === 4 && !$('end').hidden) { $('end').hidden = true; if (host) setTimeout(() => launch(1, true), 0); }
    if (G.paused) return; if (v & 64) nextLine(); if (v & 128 && G.scene.key) G.scene.key(); if (v >> 8 & 255 && G.scene.add) G.scene.add(v >> 8 & 255);
  }
  function run(acc) {
    const now = performance.now(), buf = theirs.length - n, slow = theirBuf - buf > 3 ? 1.06 : 1; // The device that is ahead goes a touch slower
    while (acc >= FRAME * slow - .1) {
      if (theirs.length <= n) { if (!waitSince) waitSince = now; acc = 0; break; }
      waitSince = 0; acc -= FRAME * slow; const a = mine[n], b = theirs[n]; inSim = true; apply(host ? a : b, 0); apply(host ? b : a, 1); if (!G.paused) tick(); inSim = false; n++; mine.push(pack());
      if (n % 60 === 0) { hashes[n] = sum(); delete hashes[n - 1200]; }
    }
    if (now - lastOut > (waitSince ? 90 : 15)) { lastOut = now; const last = n - n % 60; if (host && !theirs.length) send(lastStart); send({ t: 'i', sid, f: acked, d: mine.slice(acked, acked + 300), a: theirs.length, b: Math.max(0, theirs.length - n), h: last ? [last, hashes[last]] : 0 }); }
    const stuck = waitSince ? now - waitSince : 0, show = stuck > 900 || gone; $('wait').hidden = !show; if (show) { $('wtext').textContent = gone ? `${heroName(1 - N.me)} left the game.` : `Waiting for ${heroName(1 - N.me)}...`; $('wbtn').hidden = !(gone || stuck > 6000); }
    return acc;
  }
  const sum = () => { let h = G.hearts * 31 + G.candy * 7 + G.scene.kind.length; for (const p of G.scene.ps || []) if (p.x !== undefined) h = (h * 33 + Math.round(p.x * 64) * 5 + Math.round(p.y * 64)) % 1e9; return h; };
  function check([f, h]) { // If the games ever differ, start the part again together
    if (!(f in hashes) || hashes[f] === h) return; N.slips = (N.slips || 0) + 1; if (host && performance.now() - lastFix > 8000) { lastFix = performance.now(); launch(G.part); hint('The two iPads got mixed up. Starting this part again!', 200); }
  }

  // ---------- Leaving ----------
  function leave() { shut(); $('wait').hidden = true; if (!N.on) return; N.on = false; sid = 0; clear(); if (keep) G.np = keep.np; dressUp(); resize(); }
  N.alone = () => { const part = G.part, s = G.snap || {}, c = { candy: s.candy, cups: s.cups, friends: s.friends, pets: [...(s.pets || [])] }; leave(); G.np = 1; loadRound(); pause(false); calm(); go(() => { playPart(part); carry(c); }); };

  // ---------- The menu ----------
  N.can = () => !!window.RTCPeerConnection && typeof Peer !== 'undefined' && !/claude/.test(location.hostname);
  N.menu = () => {
    $('pick').hidden = true; $('net').hidden = false; friend = null; host = false; steps(true); say(''); const draw = () => { const p = profile(0); team = [p, p]; $('nme').src = face(p.who, p.wear); $('nmy').textContent = p.name; }; draw();
    $('nwho').onclick = () => { if (!link) askName(0, draw); };
    // Both buttons use the code that is typed in
    const withCode = f => () => { const c = $('ncode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 3) { say('First type a code with 3 letters.'); return $('ncode').focus(); } $('ncode').blur(); steps(false); f(c); };
    $('ncode').oninput = () => { const v = $('ncode').value, c = v.toUpperCase().replace(/[^A-Z]/g, ''); if (c !== v) $('ncode').value = c; }; $('nstart').onsubmit = e => { e.preventDefault(); $('ncode').blur(); say('Now tap Create a game or Join.'); };
    $('ncreate').onclick = withCode(c => { say('Making a game...'); open(c, true); }); $('njoinb').onclick = withCode(c => { say('Looking for the game...'); open(c, false); });
    say('Choose 3 letters. Use the same ones on both iPads.');
    $('ngo').onclick = () => launch(chosen); $('nback').onclick = () => { if (link) { shut(); steps(true); say('Choose 3 letters. Use the same ones on both iPads.'); friend = null; } else home(); };
    $('walone').onclick = N.alone; $('whome').onclick = () => home();
  };
  return N;
})();
const $ = id => document.getElementById(id);
