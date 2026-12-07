// Sauvegarde du jeu : un objet { clé du localStorage → texte } envoyé par le navigateur.
// Toutes les clés lues par le serveur sont nommées ici, nulle part ailleurs.
//
// LE MODÈLE (SAVE_SCHEMA) : chaque section connue a une forme attendue (objet, liste, texte). À la réception, une
// section abîmée ne remplace pas la bonne version du serveur : elle est gardée telle qu'elle était (cleanSave).
// Le format reste celui du localStorage, pour que les sauvegardes existantes et un jeu encore en cache marchent.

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

/** Forme attendue de chaque section connue : 'object' et 'array' sont du JSON, 'text' du texte libre. */
const SAVE_SCHEMA = {
    [SAVE_KEYS.collection]: 'object',
    [SAVE_KEYS.history]: 'array',
    [SAVE_KEYS.stamp]: 'text',
    [SAVE_KEYS.stats]: 'object',
    [SAVE_KEYS.campaign]: 'object',
    [SAVE_KEYS.campaign2]: 'object',
    [SAVE_KEYS.showcase]: 'text',
    [SAVE_KEYS.title]: 'text',
    [SAVE_KEYS.challenges]: 'object',
    [SAVE_KEYS.stories]: 'object',
};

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

/**
 * Clé que le jeu range dans sa sauvegarde (« crepuscule.… » ou « duel-… ») ?
 *
 * @param {string} key
 */
function isGameKey(key) {
    return key.startsWith('crepuscule.') || key.startsWith('duel-');
}

/**
 * Forme attendue d'une clé : celle du schéma, une liste pour un deck, sinon aucune contrainte.
 *
 * @param {string} key
 * @returns {'object'|'array'|'text'|null}
 */
function expectedShape(key) {
    return SAVE_SCHEMA[key] ?? (key.startsWith(DECK_PREFIX) ? 'array' : null);
}

/**
 * La valeur reçue pour cette clé a-t-elle la forme attendue ?
 *
 * @param {string} key
 * @param {unknown} value
 */
function hasExpectedShape(key, value) {
    if (typeof value !== 'string') {
        return false;
    }

    const shape = expectedShape(key);
    if (shape === null || shape === 'text') {
        return true;
    }

    const parsed = parseJson(value, undefined);

    return shape === 'array'
        ? Array.isArray(parsed)
        : Boolean(parsed) && typeof parsed === 'object' && !Array.isArray(parsed);
}

/**
 * Sauvegarde reçue, passée au modèle : seules les clés du jeu sont gardées, et une section abîmée reprend la
 * version actuelle du serveur (ou disparaît s'il n'en a pas). Rien de bon n'est jamais écrasé par du mauvais.
 *
 * @param {Record<string, unknown>} incoming  Sauvegarde reçue (déjà acceptée par isAcceptableSave).
 * @param {Record<string, string>|null|undefined} current  Sauvegarde actuelle du compte.
 * @returns {{ save: Record<string, string>, repaired: string[] }} repaired : sections reprises du serveur.
 */
export function cleanSave(incoming, current) {
    const save = {};
    const repaired = [];

    for (const [key, value] of Object.entries(incoming)) {
        if (!isGameKey(key)) {
            continue;
        }

        if (hasExpectedShape(key, value)) {
            save[key] = value;
            continue;
        }

        repaired.push(key);
        if (typeof current?.[key] === 'string') {
            save[key] = current[key];
        }
    }

    return { save, repaired };
}
