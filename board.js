// Player names and the top 10. Everything the game needs from a shared place goes through these four functions,
// so the storage can be replaced here without touching the rest of the game. This version keeps it all on this device.
const Board = (() => {
  const key = 'rainbowForestBoard', read = () => { try { return JSON.parse(localStorage[key] || '[]'); } catch (e) { return []; } };
  const tidy = l => l.filter(e => e && Array.isArray(e.names) && Number.isFinite(e.score)).sort((a, b) => b.score - a.score).slice(0, 10);
  return {
    shared: false,
    claim: async () => 'ok',   // 'ok', 'taken' by somebody on another device, or 'offline'
    release: async () => { },
    top: async () => tidy(read()),
    // One line per player or pair, with their best score
    async submit(names, score) { const id = n => [...n].map(s => s.toLowerCase()).sort().join('+'), l = read(), old = l.find(e => id(e.names) === id(names)); if (old) { if (old.score < score) old.score = score; } else l.push({ names, score }); try { localStorage[key] = JSON.stringify(tidy(l)); } catch (e) { } return tidy(l); }
  };
})();
