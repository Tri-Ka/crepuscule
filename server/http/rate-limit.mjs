// Limite d'essais sur une fenêtre glissante (ex. 10 connexions par minute et par adresse).

/**
 * Crée un compteur d'essais. Les clés sans essai récent sont purgées régulièrement.
 *
 * @param {{ windowMs?: number, max?: number }} [options]
 * @returns {(key: string) => boolean} Compte un essai pour cette clé ; true si la limite est dépassée.
 */
export function createRateLimit({ windowMs = 60_000, max = 10 } = {}) {
    const attempts = new Map();

    const recent = (key, now) => (attempts.get(key) ?? []).filter((at) => now - at < windowMs);

    setInterval(() => {
        const now = Date.now();

        for (const key of attempts.keys()) {
            const kept = recent(key, now);

            if (kept.length) {
                attempts.set(key, kept);
            } else {
                attempts.delete(key);
            }
        }
    }, windowMs).unref();

    return (key) => {
        const now = Date.now();
        const list = [...recent(key, now), now];

        attempts.set(key, list);

        return list.length > max;
    };
}
