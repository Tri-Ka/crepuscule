// Pseudos : format accepté et clé de comparaison.

const PSEUDO_PATTERN = /^[\p{L}\p{N}_-]{3,20}$/u;

/**
 * Le pseudo a-t-il un format accepté (3 à 20 lettres, chiffres, « - » ou « _ ») ?
 *
 * @param {string} pseudo
 * @returns {boolean}
 */
export function isValidPseudo(pseudo) {
    return PSEUDO_PATTERN.test(pseudo);
}

/**
 * Clé d'un pseudo, insensible à la casse : « Alice » et « alice » désignent le même compte.
 *
 * @param {string} pseudo
 * @returns {string}
 */
export function pseudoKey(pseudo) {
    return pseudo.normalize('NFC').toLowerCase();
}

/**
 * Deux pseudos désignent-ils le même compte ?
 *
 * @param {string} first
 * @param {string} second
 * @returns {boolean}
 */
export function samePseudo(first, second) {
    return pseudoKey(first) === pseudoKey(second);
}
