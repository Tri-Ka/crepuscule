// Compteurs des hauts faits tenus par le serveur (user.stats) : ceux que voient les autres joueurs sur le profil.
// Ils partent des compteurs de la sauvegarde la première fois (personne ne perd ses hauts faits), puis seul le
// serveur les fait avancer : parties qu'il arbitre, packs ouverts, quêtes payées, cartes revendues.

import { emptyStats, readStats } from '../../src/game/stats-core.ts';
import { readSaveJson, SAVE_KEYS } from './save.mjs';

/**
 * Compteurs du joueur (créés depuis sa sauvegarde au premier appel).
 *
 * @param {import('./types.mjs').User} user
 * @returns {import('../../src/game/stats-core.ts').Stats}
 */
export function statsOf(user) {
    if (!user.stats) {
        const saved = readStats(readSaveJson(user.save, SAVE_KEYS.stats, null)) ?? emptyStats();

        // les paliers déjà vus ne concernent que l'affichage du jeu
        saved.seen = {};
        user.stats = saved;
    }

    return user.stats;
}

/**
 * Ajoute `n` à un compteur.
 *
 * @param {import('./types.mjs').User} user
 * @param {import('../../src/game/stats-core.ts').StatKey} key
 * @param {number} [n]
 */
export function bumpServerStat(user, key, n = 1) {
    statsOf(user)[key] += n;
}
