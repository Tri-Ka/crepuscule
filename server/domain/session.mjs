// Sessions : jeton « pseudo.secret ». Le pseudo dit quel compte lire, le secret est comparé aux sessions du compte.

import { randomBytes, timingSafeEqual } from 'node:crypto';

const AUTHORIZATION_PATTERN = /^Bearer (.+)\.([0-9a-f]{64})$/;

/**
 * Ouvre une session sur le compte et renvoie son secret.
 * Seules les `maxSessions` sessions les plus récentes sont gardées (une par appareil).
 *
 * @param {import('./types.mjs').User} user
 * @param {number} maxSessions
 * @returns {string} Secret de la nouvelle session.
 */
export function openSession(user, maxSessions) {
    const secret = randomBytes(32).toString('hex');
    const session = { t: secret, at: Date.now() };

    user.tokens = [session, ...(user.tokens ?? [])].slice(0, maxSessions);

    return secret;
}

/**
 * Ferme toutes les sessions, sauf éventuellement celle dont le secret est donné.
 *
 * @param {import('./types.mjs').User} user
 * @param {string} [keptSecret]
 */
export function closeSessions(user, keptSecret) {
    user.tokens = (user.tokens ?? []).filter((session) => session.t === keptSecret);
}

/**
 * Ferme une seule session.
 *
 * @param {import('./types.mjs').User} user
 * @param {string} secret
 */
export function closeSession(user, secret) {
    user.tokens = (user.tokens ?? []).filter((session) => session.t !== secret);
}

/**
 * Le compte a-t-il une session ouverte avec ce secret ? (comparaison en temps constant)
 *
 * @param {import('./types.mjs').User} user
 * @param {string} secret
 * @returns {boolean}
 */
export function hasSession(user, secret) {
    return (user.tokens ?? []).some(
        (session) => session.t.length === secret.length && timingSafeEqual(Buffer.from(session.t), Buffer.from(secret)),
    );
}

/**
 * Jeton envoyé au navigateur.
 *
 * @param {string} pseudo
 * @param {string} secret
 * @returns {string}
 */
export function formatToken(pseudo, secret) {
    return `${encodeURIComponent(pseudo)}.${secret}`;
}

/**
 * Lit l'en-tête Authorization (« Bearer pseudo.secret »).
 *
 * @param {string|undefined} header
 * @returns {{ pseudo: string, secret: string }|null} null si l'en-tête est absent ou mal formé.
 */
export function parseAuthorization(header) {
    const match = AUTHORIZATION_PATTERN.exec(header ?? '');

    if (!match) {
        return null;
    }

    return { pseudo: decodeURIComponent(match[1]), secret: match[2] };
}
