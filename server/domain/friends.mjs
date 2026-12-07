// Amis : codes d'ami et listes d'amis / de demandes, tenues des deux côtés.
// Un code d'ami fait 5 caractères (« K7QM2 »), sans caractères ambigus (0/O, 1/I/L).

import { randomInt } from 'node:crypto';

const FRIEND_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const FRIEND_CODE_LENGTH = 5;

/** Nombre maximal de demandes d'ami en attente chez un joueur. */
export const MAX_PENDING_REQUESTS = 50;

/**
 * Code d'ami tiré au hasard.
 *
 * @returns {string}
 */
export function randomFriendCode() {
    let code = '';

    for (let i = 0; i < FRIEND_CODE_LENGTH; i++) {
        code += FRIEND_CODE_ALPHABET[randomInt(FRIEND_CODE_ALPHABET.length)];
    }

    return code;
}

/**
 * Code d'ami tapé par un joueur, nettoyé (majuscules, sans tirets ni espaces), ou chaîne vide s'il est invalide.
 *
 * @param {unknown} typed
 * @returns {string}
 */
export function normalizeFriendCode(typed) {
    const code = String(typed)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');

    return code.length === FRIEND_CODE_LENGTH ? code : '';
}

/**
 * Liste avec l'élément ajouté une seule fois.
 *
 * @param {string[]|undefined} list
 * @param {string} item
 * @returns {string[]}
 */
function withItem(list, item) {
    return [...new Set([...(list ?? []), item])];
}

/**
 * Liste sans l'élément.
 *
 * @param {string[]|undefined} list
 * @param {string} item
 * @returns {string[]}
 */
function withoutItem(list, item) {
    return (list ?? []).filter((other) => other !== item);
}

/**
 * Retire les demandes en attente entre deux joueurs, dans les deux sens.
 *
 * @param {import('./types.mjs').User} user
 * @param {import('./types.mjs').User} target
 */
function clearRequestsBetween(user, target) {
    user.friendIn = withoutItem(user.friendIn, target.pseudo);
    target.friendOut = withoutItem(target.friendOut, user.pseudo);

    user.friendOut = withoutItem(user.friendOut, target.pseudo);
    target.friendIn = withoutItem(target.friendIn, user.pseudo);
}

/**
 * Les deux joueurs deviennent amis (et leurs demandes en attente disparaissent).
 *
 * @param {import('./types.mjs').User} user
 * @param {import('./types.mjs').User} target
 */
export function makeFriends(user, target) {
    user.friends = withItem(user.friends, target.pseudo);
    target.friends = withItem(target.friends, user.pseudo);

    clearRequestsBetween(user, target);
}

/**
 * Les deux joueurs ne sont plus amis, et aucune demande ne reste entre eux.
 *
 * @param {import('./types.mjs').User} user
 * @param {import('./types.mjs').User} target
 */
export function separate(user, target) {
    user.friends = withoutItem(user.friends, target.pseudo);
    target.friends = withoutItem(target.friends, user.pseudo);

    clearRequestsBetween(user, target);
}

/**
 * `user` demande `target` en ami.
 *
 * @param {import('./types.mjs').User} user
 * @param {import('./types.mjs').User} target
 */
export function requestFriendship(user, target) {
    target.friendIn = withItem(target.friendIn, user.pseudo);
    user.friendOut = withItem(user.friendOut, target.pseudo);
}

/**
 * Efface un pseudo de toutes les listes d'un joueur (compte supprimé entre-temps).
 *
 * @param {import('./types.mjs').User} user
 * @param {string} pseudo
 */
export function forgetPseudo(user, pseudo) {
    user.friends = withoutItem(user.friends, pseudo);
    user.friendIn = withoutItem(user.friendIn, pseudo);
    user.friendOut = withoutItem(user.friendOut, pseudo);
}

/**
 * Les deux joueurs sont-ils déjà amis ?
 *
 * @param {import('./types.mjs').User} user
 * @param {string} pseudo
 * @returns {boolean}
 */
export function isFriend(user, pseudo) {
    return (user.friends ?? []).includes(pseudo);
}

/**
 * `user` a-t-il reçu une demande de ce joueur ?
 *
 * @param {import('./types.mjs').User} user
 * @param {string} pseudo
 * @returns {boolean}
 */
export function hasRequestFrom(user, pseudo) {
    return (user.friendIn ?? []).includes(pseudo);
}
