// Limite par clé sur une fenêtre glissante.
export function createRateLimit({ windowMs = 60_000, max = 10 } = {}) {
  const tries = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [key, list] of tries) {
      const recent = list.filter((t) => now - t < windowMs);
      if (recent.length) tries.set(key, recent); else tries.delete(key);
    }
  }, windowMs).unref();
  return (key) => {
    const now = Date.now(), list = (tries.get(key) ?? []).filter((t) => now - t < windowMs);
    list.push(now);
    tries.set(key, list);
    return list.length > max;
  };
}
