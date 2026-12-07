// Limite par clé sur une fenêtre glissante.
/**
 * Crée un contrôle du nombre de tentatives par clé.
 * @param {object} options Durée de la fenêtre et nombre maximal.
 * @returns {Function} Fonction indiquant si la limite est dépassée.
 */
export function createRateLimit({ windowMs = 60_000, max = 10 } = {}) {
    const tries = new Map();
    setInterval(() => {
        const now = Date.now();
        for (const [key, list] of tries) {
            const recent = list.filter((time) => now - time < windowMs);
            if (recent.length) {
                tries.set(key, recent);
            } else {
                tries.delete(key);
            }
        }
    }, windowMs).unref();
    return (key) => {
        const now = Date.now();
        const list = (tries.get(key) ?? []).filter((time) => now - time < windowMs);
        list.push(now);
        tries.set(key, list);
        return list.length > max;
    };
}
