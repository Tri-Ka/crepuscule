// Mots de passe et réponses secrètes : jamais stockés en clair, seulement leur empreinte scrypt salée.

import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const PASSWORD_MIN_LENGTH = 6;
const PASSWORD_MAX_LENGTH = 200;

/**
 * Sel aléatoire (16 octets, en hexadécimal).
 *
 * @returns {string}
 */
export function newSalt() {
    return randomBytes(16).toString('hex');
}

/**
 * Empreinte scrypt d'un secret (mot de passe, réponse secrète, code reçu par e-mail).
 *
 * @param {string} secret
 * @param {string} salt Sel en hexadécimal.
 * @returns {string} Empreinte en hexadécimal.
 */
export function hashSecret(secret, salt) {
    return scryptSync(secret, Buffer.from(salt, 'hex'), 64).toString('hex');
}

/**
 * Le secret correspond-il à l'empreinte attendue ? (comparaison en temps constant)
 *
 * @param {string} secret
 * @param {string} salt
 * @param {string} expectedHash
 * @returns {boolean}
 */
export function matchesHash(secret, salt, expectedHash) {
    const actual = Buffer.from(hashSecret(secret, salt), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');

    return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Le mot de passe a-t-il une longueur acceptée (6 à 200 caractères) ?
 *
 * @param {unknown} password
 * @returns {boolean}
 */
export function isValidPassword(password) {
    const length = String(password).length;

    return length >= PASSWORD_MIN_LENGTH && length <= PASSWORD_MAX_LENGTH;
}

/**
 * Le mot de passe est-il celui du compte ?
 *
 * @param {import('./types.mjs').User} user
 * @param {unknown} password
 * @returns {boolean}
 */
export function checkPassword(user, password) {
    return matchesHash(String(password), user.salt, user.hash);
}

/**
 * Remplace le mot de passe du compte (nouveau sel, nouvelle empreinte). Les sessions ne sont pas touchées.
 *
 * @param {import('./types.mjs').User} user
 * @param {unknown} password
 */
export function setPassword(user, password) {
    user.salt = newSalt();
    user.hash = hashSecret(String(password), user.salt);
}

/**
 * Réponse secrète comparable : sans accents, sans majuscules, espaces réduits.
 *
 * @param {unknown} answer
 * @returns {string}
 */
export function normalizeAnswer(answer) {
    const withoutAccents = String(answer)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    return withoutAccents.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 100);
}
