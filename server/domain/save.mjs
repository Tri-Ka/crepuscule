// Sauvegarde du jeu : un objet { clé du localStorage → texte } envoyé tel quel par le navigateur.
// Toutes les clés lues par le serveur sont nommées ici, nulle part ailleurs.

import { parseJson } from './text.mjs';

export const SAVE_KEYS = {
    collection: 'crepuscule.collection',
    history: 'crepuscule.historique',
    stamp: 'crepuscule.maj',
    stats: 'crepuscule.stats',
    campaign: 'crepuscule.campagne',
    campaign2: 'crepuscule.campagne2',
    showcase: 'crepuscule.vitrine',
    title: 'crepuscule.titre',
    challenges: 'crepuscule.defis',
    stories: 'crepuscule.histoires',
};

/** Les decks sont rangés sous « duel-deck-<faction> ». */
const DECK_PREFIX = 'duel-deck-';

/** Taille maximale d'une sauvegarde (octets). */
export const MAX_SAVE_BYTES = 256 * 1024;

/**
 * Lit une clé JSON de la sauvegarde.
 *
 * @param {Record<string, string>|null|undefined} save
 * @param {string} key
 * @param {*} fallback Valeur renvoyée si la clé est absente ou abîmée.
 * @returns {*}
 */
export function readSaveJson(save, key, fallback) {
    return parseJson(save?.[key], fallback);
}

/**
 * Lit une clé texte de la sauvegarde, tronquée.
 *
 * @param {Record<string, string>} save
 * @param {string} key
 * @param {number} maxLength
 * @returns {string|null} null si la clé n'est pas un texte.
 */
export function readSaveText(save, key, maxLength) {
    const value = save[key];

    return typeof value === 'string' ? value.slice(0, maxLength) : null;
}

/**
 * Cartes possédées (identifiant → nombre d'exemplaires).
 *
 * @param {Record<string, string>|null|undefined} save
 * @returns {Record<string, number>}
 */
export function ownedCards(save) {
    return readSaveJson(save, SAVE_KEYS.collection, null)?.owned ?? {};
}

/**
 * Historique des parties enregistré par le jeu.
 *
 * @param {Record<string, string>|null|undefined} save
 * @returns {object[]}
 */
export function gameHistory(save) {
    return readSaveJson(save, SAVE_KEYS.history, []);
}

/**
 * Decks du joueur, par faction.
 *
 * @param {Record<string, string>|null|undefined} save
 * @returns {Record<string, string[]>}
 */
export function savedDecks(save) {
    const decks = {};

    for (const [key, value] of Object.entries(save ?? {})) {
        if (key.startsWith(DECK_PREFIX)) {
            decks[key.slice(DECK_PREFIX.length)] = parseJson(value, []);
        }
    }

    return decks;
}

/**
 * La sauvegarde reçue a-t-elle une forme et une taille acceptables ?
 *
 * @param {unknown} save
 * @returns {boolean}
 */
export function isAcceptableSave(save) {
    return Boolean(save) && typeof save === 'object' && JSON.stringify(save).length <= MAX_SAVE_BYTES;
}
