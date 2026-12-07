// Porte-monnaie d'un joueur : gemmes, cartes possédées, packs en attente, dernier cadeau du jour.
//
// Il vit DANS la sauvegarde du jeu (clé « crepuscule.collection », même format qu'avant : aucune donnée à
// migrer). Le serveur est seul à le modifier : quand le jeu envoie sa sauvegarde, ces champs-là sont remplacés
// par ceux du serveur (keepServerWallet). Les quêtes en font partie : le serveur compte lui-même les parties qu'il
// arbitre. Les autres champs de la collection (cartes vues) restent ceux du jeu.

import { starterOwned, STARTER_GEMS } from '../../src/economy.ts';
import { readSaveJson, SAVE_KEYS } from './save.mjs';

/**
 * @typedef {object} Wallet
 * @property {number} gems
 * @property {Record<string, number>} owned
 * @property {string[]} pending  Packs gagnés pas encore ouverts.
 * @property {string} [daily]    Jour du dernier cadeau journalier (« AAAA-MM-JJ », heure du joueur).
 * @property {import('../../src/game/quest-book.ts').QuestDay} [quests]   Quêtes du jour et leur progression.
 * @property {import('../../src/game/quest-book.ts').QuestWeek} [weekly]  Quêtes de la semaine.
 */

/** Champs de la collection qui appartiennent au serveur. */
const WALLET_FIELDS = ['gems', 'owned', 'pending', 'daily', 'quests', 'weekly'];

/**
 * Porte-monnaie de départ : les cartes de base en 2 exemplaires et de quoi ouvrir un pack.
 *
 * @returns {Wallet}
 */
export function starterWallet() {
    return { gems: STARTER_GEMS, owned: starterOwned(), pending: [] };
}

/**
 * Lit le porte-monnaie dans une sauvegarde.
 *
 * @param {Record<string, string>|null|undefined} save
 * @returns {Wallet|null} null si la sauvegarde n'a pas encore de collection.
 */
export function readWallet(save) {
    const collection = readSaveJson(save, SAVE_KEYS.collection, null);

    if (!collection || typeof collection.gems !== 'number' || !collection.owned) {
        return null;
    }

    return {
        gems: collection.gems,
        owned: collection.owned,
        pending: Array.isArray(collection.pending) ? collection.pending : [],
        ...(collection.daily ? { daily: collection.daily } : {}),
        ...(collection.quests ? { quests: collection.quests } : {}),
        ...(collection.weekly ? { weekly: collection.weekly } : {}),
    };
}

/**
 * Porte-monnaie d'un compte : celui de sa sauvegarde, ou celui de départ s'il n'en a pas encore.
 *
 * @param {import('./types.mjs').User} user
 * @returns {Wallet}
 */
export function walletOf(user) {
    return readWallet(user.save) ?? starterWallet();
}

/**
 * Écrit le porte-monnaie dans la sauvegarde du compte (les autres champs de la collection sont gardés).
 *
 * @param {import('./types.mjs').User} user
 * @param {Wallet} wallet
 */
export function writeWallet(user, wallet) {
    user.save ??= {};

    const collection = readSaveJson(user.save, SAVE_KEYS.collection, null) ?? { seen: {} };
    user.save[SAVE_KEYS.collection] = JSON.stringify(withWallet(collection, wallet));
}

/**
 * Sauvegarde envoyée par le jeu : ses champs de porte-monnaie sont remplacés par ceux du serveur.
 * Un jeu (ou un joueur qui bricole sa sauvegarde) ne peut donc ni se donner des gemmes ni des cartes.
 *
 * @param {Record<string, string>} incoming  Sauvegarde reçue (modifiée sur place).
 * @param {Record<string, string>|null|undefined} current  Sauvegarde actuelle du compte.
 */
export function keepServerWallet(incoming, current) {
    const wallet = readWallet(current) ?? starterWallet();
    const collection = readSaveJson(incoming, SAVE_KEYS.collection, null);

    // pas de collection dans l'envoi : on garde celle du serveur telle quelle
    if (!collection || typeof collection !== 'object') {
        if (current?.[SAVE_KEYS.collection]) {
            incoming[SAVE_KEYS.collection] = current[SAVE_KEYS.collection];
        }
        return;
    }

    incoming[SAVE_KEYS.collection] = JSON.stringify(withWallet(collection, wallet));
}

/**
 * Copie de la collection avec les champs du porte-monnaie remplacés.
 *
 * @param {object} collection
 * @param {Wallet} wallet
 * @returns {object}
 */
function withWallet(collection, wallet) {
    const merged = { ...collection };

    for (const field of WALLET_FIELDS) {
        if (wallet[field] === undefined) {
            delete merged[field];
        } else {
            merged[field] = wallet[field];
        }
    }

    return merged;
}
