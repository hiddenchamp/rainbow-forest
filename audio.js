// Sound effects and little chiptune loops, all made with the Web Audio API.
const Snd = (() => {
  let ac, master, on = true, tune = null, step = 0, next = 0, noiseBuf;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => 440 * 2 ** ((N[n[0]] + (n[1] === '#' ? 1 : 0) + (+n.at(-1) + 1) * 12 - 69) / 12);
  const P = s => s.replace(/\|/g, ' ').trim().split(/\s+/);
  const TUNES = {
    forest: { ms: 205, lead: P('E5 G5 C6 G5 A5 G5 E5 - | F5 A5 C6 A5 G5 - - - | E5 G5 C6 D6 C6 A5 G5 - | A5 G5 F5 D5 C5 - - - | A5 C6 A5 F5 G5 C6 G5 E5 | F5 E5 D5 F5 E5 - G5 - | A5 C6 A5 F5 G5 C6 G5 E5 | D5 E5 F5 B4 C5 - - -'), bass: P('C3 - G3 - C3 - G3 - | F3 - C3 - C3 - G3 - | C3 - G3 - A2 - E3 - | F3 - G3 - C3 - G2 - | F2 - C3 - C3 - G3 - | D3 - G2 - C3 - E3 - | F2 - C3 - C3 - G3 - | G2 - G2 - C3 - C3 -') },
    sky: { ms: 240, soft: 1, lead: P('A5 - C6 - F6 - E6 C6 | D6 - A5 - G5 - - - | A5 - C6 - D6 C6 A5 - | G5 - F5 - G5 - - - | A5 - C6 - F6 - E6 C6 | D6 - F6 - C6 - - - | A#5 - D6 - C6 A5 F5 - | G5 - E5 - F5 - - -'), bass: P('F3 C4 A3 C4 F3 C4 A3 C4 | D3 A3 F3 A3 C3 G3 E3 G3 | F3 C4 A3 C4 D3 A3 F3 A3 | A#2 F3 D3 F3 C3 G3 E3 G3 | F3 C4 A3 C4 F3 C4 A3 C4 | A#2 F3 D3 F3 F3 C4 A3 C4 | A#2 F3 D3 F3 F3 C4 A3 C4 | C3 G3 E3 G3 F3 C4 F3 -') },
    night: { ms: 250, soft: 1, lead: P('A4 - C5 - E5 - - - | D#5 - E5 - C5 - - - | A4 - C5 - D5 - C5 - | B4 - G#4 - A4 - - - | E5 - F5 - E5 - C5 - | D5 - E5 - D5 - B4 - | C5 - D5 - C5 - A4 - | G#4 - B4 - A4 - - -'), bass: P('A2 - - E3 A2 - E3 - | A2 - - E3 A2 - E3 - | F2 - - C3 D3 - A2 - | E3 - B2 - A2 - - - | A2 - - E3 F2 - C3 - | G2 - D3 - E3 - B2 - | F2 - C3 - D3 - A2 - | E3 - E3 - A2 - - -') },
    boss: { ms: 155, lead: P('A4 A4 C5 A4 D5 A4 E5 D5 | C5 C5 E5 C5 D5 B4 G4 B4 | A4 A4 C5 A4 D5 A4 E5 G5 | F5 E5 D5 B4 A4 - A4 - | F5 - E5 - D5 - C5 D5 | E5 - D5 - C5 - B4 C5 | F5 - E5 - D5 - C5 D5 | E5 E5 G#5 E5 A5 - - -'), bass: P('A2 A3 A2 A3 A2 A3 A2 A3 | C3 C4 C3 C4 G2 G3 G2 G3 | A2 A3 A2 A3 A2 A3 A2 A3 | D3 D4 E3 E4 A2 A3 A2 A3 | F2 F3 F2 F3 D3 D4 D3 D4 | C3 C4 C3 C4 G2 G3 G2 G3 | F2 F3 F2 F3 D3 D4 D3 D4 | E3 E4 E3 E4 A2 A3 A2 -') }
  };
  TUNES.tea = { ms: 190, soft: 1, lead: P('C5 E5 G5 E5 C6 - G5 - | A5 - G5 E5 F5 - D5 - | C5 E5 G5 E5 C6 - E6 - | D6 C6 B5 A5 G5 - - - | A5 C6 A5 F5 G5 - E5 - | F5 A5 F5 D5 E5 - C5 - | A5 C6 A5 F5 G5 C6 E6 C6 | D6 - B5 - C6 - - -'), bass: P('C3 G3 E3 G3 C3 G3 E3 G3 | F3 C4 A3 C4 G3 D4 B3 D4 | C3 G3 E3 G3 A2 E3 C3 E3 | D3 A3 F3 A3 G2 D3 B2 D3 | F3 C4 A3 C4 C3 G3 E3 G3 | D3 A3 F3 A3 C3 G3 E3 G3 | F3 C4 A3 C4 E3 C4 A2 E3 | G2 D3 G3 D3 C3 G3 C3 -') };
  TUNES.space = { ms: 215, soft: 1, lead: P('D5 - A5 - F#5 - E5 - | D5 - B5 - A5 - - - | G5 - B5 - D6 - B5 - | A5 - F#5 - E5 - - - | D5 - A5 - D6 - C#6 - | B5 - F#5 - A5 - - - | G5 - F#5 - E5 - G5 - | F#5 - E5 - D5 - - -'), bass: P('D3 A3 F#3 A3 D3 A3 F#3 A3 | B2 F#3 D3 F#3 D3 A3 F#3 A3 | G2 D3 B2 D3 G2 D3 B2 D3 | D3 A3 F#3 A3 A2 E3 C#3 E3 | D3 A3 F#3 A3 B2 F#3 D3 F#3 | B2 F#3 D3 F#3 D3 A3 F#3 A3 | G2 D3 B2 D3 A2 E3 C#3 E3 | D3 A3 A2 E3 D3 A3 D3 -') };
  TUNES.ghost = { ms: 225, soft: 1, lead: P('E5 - G5 - B5 - A#5 - | B5 - G5 - E5 - - - | F#5 - A5 - C6 - B5 - | A5 - F#5 - D#5 - - - | E5 G5 B5 G5 E6 - D6 - | C6 - B5 - A5 - G5 - | F#5 - G5 - A5 - F#5 - | E5 - D#5 - E5 - - -'), bass: P('E3 - B3 - E3 - B3 - | E3 - B3 - G3 - B3 - | D3 - A3 - D3 - A3 - | B2 - F#3 - B2 - F#3 - | E3 - B3 - G3 - B3 - | A2 - E3 - C3 - G3 - | B2 - F#3 - B2 - F#3 - | E3 - B2 - E3 - - -') };
  TUNES.party = { ...TUNES.forest, ms: 160 };
  const tone = (f, t, d, type = 'square', v = .06, to) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .02);
  };
  const noise = (t, d, v, f) => { const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; b.type = 'lowpass'; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b).connect(g).connect(master); s.start(t); s.stop(t + d); };
  const arp = (ns, gap, d, type, v) => ns.forEach((n, i) => tone(hz(n), ac.currentTime + i * gap, d, type, v));
  const FX = {
    jump: t => tone(300, t, .16, 'square', .05, 620), dbl: t => tone(480, t, .2, 'triangle', .12, 1000), candy: t => { tone(988, t, .07, 'square', .045); tone(1319, t + .06, .16, 'square', .045); },
    pet: () => arp(['G5', 'C6', 'E6'], .06, .15, 'triangle', .13), hurt: t => tone(420, t, .3, 'sawtooth', .06, 110), fuse: t => noise(t, .5, .08, 6000), pop: t => { tone(700, t, .08, 'triangle', .15, 1400); noise(t, .06, .12, 5000); },
    boom: t => { noise(t, .35, .25, 1800); arp(['C5', 'E5', 'G5', 'C6', 'E6'], .05, .18, 'square', .04); }, zap: t => { noise(t, .25, .22, 4000); tone(1400, t, .2, 'sawtooth', .05, 90); }, bounce: t => tone(200, t, .22, 'triangle', .17, 800),
    check: () => arp(['C5', 'G5', 'C6'], .08, .2, 'triangle', .13), spell: () => arp(['B5', 'G#5', 'F5', 'D5', 'B4'], .08, .25, 'triangle', .13), shoot: t => tone(1200, t, .09, 'triangle', .05, 1800), hit: t => tone(260, t, .12, 'square', .06, 520),
    win: () => arp(['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], .1, .3, 'square', .05), spark: t => tone(900 + Math.random() * 1200, t, .1, 'triangle', .06), talk: t => tone(620, t, .05, 'triangle', .07), call: () => arp(['E4', 'D#4', 'E4', 'G4'], .14, .2, 'sawtooth', .035)
  };
  setInterval(() => {
    if (!ac || !tune || !on || ac.state !== 'running') return;
    const T = TUNES[tune]; if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const i = step % T.lead.length, d = T.ms / 1000, l = T.lead[i], b = T.bass[i];
      if (l !== '-') tone(hz(l), next, d * (T.lead[(i + 1) % T.lead.length] === '-' ? 1.8 : .9), T.soft ? 'triangle' : 'square', T.soft ? .065 : .024);
      if (b !== '-') tone(hz(b), next, d * .95, 'triangle', .07);
      if (!T.soft && i % 2) noise(next, .04, .018, 8000);
      next += d; step++;
    }
  }, 60);
  return {
    wake() { try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = on ? 1 : 0; master.connect(ac.destination); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state !== 'running') ac.resume(); } catch (e) { } },
    sleep() { if (ac && ac.state === 'running') ac.suspend(); },
    play(n) { if (ac && on && ac.state === 'running') FX[n](ac.currentTime); },
    music(n) { if (n !== tune) { tune = n; step = 0; } },
    set on(v) { on = v; if (master) master.gain.value = v ? 1 : 0; }, get on() { return on; }
  };
})();
