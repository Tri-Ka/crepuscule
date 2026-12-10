// Fil de calcul de l'ordinateur : reçoit une partie, renvoie le coup que jouerait l'IA du jeu (la même que hors ligne).
// Il tourne à part pour que la réflexion (≈ 250 ms par coup) ne bloque pas les autres joueurs.

import { parentPort } from 'node:worker_threads';
import { strategistAgent } from '../../src/agents.ts';
import { mulberry32 } from '../../src/engine.ts';
import { applyCardOverrides } from '../../src/cards/overrides.ts';
import { applyHeroData } from '../../src/hero-data.ts';
import { applyFactionData } from '../../src/faction-data.ts';

const rng = mulberry32((Math.random() * 2 ** 32) >>> 0);

parentPort.on('message', ({ job, g, cards, heroes, factions }) => {
    try {
        // cartes modifiées dans l'espace admin, envoyées quand elles ont changé depuis le dernier coup
        if (factions) {
            applyFactionData(factions);
        }
        if (cards) {
            applyCardOverrides(cards);
        }
        if (heroes) {
            applyHeroData(heroes);
        }

        parentPort.postMessage({ job, action: strategistAgent(g, rng) });
    } catch (error) {
        parentPort.postMessage({ job, error: String(error?.message ?? error) });
    }
});
