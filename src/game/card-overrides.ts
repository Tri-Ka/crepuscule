// Cartes modifiées dans l'espace admin : demandées au serveur au lancement du jeu, avant que Phaser ne démarre,
// puis appliquées par-dessus les définitions du code (src/cards/overrides.ts). Les visuels remplacés (emblèmes, dos de
// carte : src/visuals.ts) arrivent avec elles.
// Sans serveur (version artifact, hors ligne) ou si le serveur tarde, le jeu garde les cartes du code.

import { applyCardOverrides, type CardOverrides } from '../cards/overrides.ts';
import { applyVisuals } from '../visuals.ts';

/** Au-delà, le jeu démarre avec les cartes du code plutôt que de faire attendre le joueur. */
const TIMEOUT_MS = 2500;

/**
 * Charge et applique les modifications de cartes publiées par le serveur.
 * Ne lève jamais d'erreur : en cas d'échec, les cartes restent celles du code.
 */
export async function loadCardOverrides(): Promise<void> {
    if (!/^https?:$/.test(location.protocol)) {
        return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
        const response = await fetch('api/cards', { signal: controller.signal, cache: 'no-cache' });
        if (!response.ok) {
            return;
        }

        const { overrides, visuals } = (await response.json()) as {
            overrides?: CardOverrides;
            visuals?: Record<string, string>;
        };
        if (overrides && Object.keys(overrides).length) {
            applyCardOverrides(overrides);
        }
        applyVisuals(visuals);
    } catch {
        // serveur absent ou trop lent : cartes du code
    } finally {
        clearTimeout(timer);
    }
}
