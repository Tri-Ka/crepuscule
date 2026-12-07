// Decks de test d'un compte neuf : le serveur refuse un deck avec des cartes que le joueur ne possède pas.

import { maxCopies } from '../../src/cards/rarity.ts';
import { starterOwned } from '../../src/economy.ts';
import { mulberry32 } from '../../src/engine.ts';
import { randomDeck } from '../../src/sim.ts';

/** Cartes de départ d'un compte neuf, sans dépasser le nombre d'exemplaires permis par deck. */
const STARTER_POOL = Object.fromEntries(
    Object.entries(starterOwned()).map(([id, n]) => [id, Math.min(n, maxCopies(id))]),
);

/**
 * Deck tiré parmi les cartes de départ, comme le fait le jeu pour un compte neuf.
 *
 * @param {string} faction
 * @param {number} seed  Même graine, même deck.
 * @returns {string[]}
 */
export function starterDeck(faction, seed) {
    return randomDeck(faction, mulberry32(seed), STARTER_POOL).cards;
}
