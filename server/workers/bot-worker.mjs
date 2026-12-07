// Fil de calcul de l'ordinateur : reçoit une partie, renvoie le coup que jouerait l'IA du jeu (la même que hors ligne).
// Il tourne à part pour que la réflexion (≈ 250 ms par coup) ne bloque pas les autres joueurs.

import { parentPort } from 'node:worker_threads';
import { strategistAgent } from '../../src/agents.ts';
import { mulberry32 } from '../../src/engine.ts';

const rng = mulberry32((Math.random() * 2 ** 32) >>> 0);

parentPort.on('message', ({ job, g }) => {
    try {
        parentPort.postMessage({ job, action: strategistAgent(g, rng) });
    } catch (error) {
        parentPort.postMessage({ job, error: String(error?.message ?? error) });
    }
});
