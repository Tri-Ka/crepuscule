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

/** Une session sans visite depuis ce délai est fermée : il faudra se reconnecter. */
export const SESSION_IDLE_MS = 60 * 86_400_000;

/** La date de dernière visite d'une session n'est réécrite qu'une fois par jour (pas d'écriture à chaque requête). */
const SEEN_REFRESH_MS = 86_400_000;

/**
 * Session ouverte de ce compte avec ce secret, ou null (comparaison en temps constant). Une session restée sans visite
 * plus de SESSION_IDLE_MS ne compte plus.
 *
 * @param {import('./types.mjs').User} user
 * @param {string} secret
 * @param {number} [now]
 * @returns {{ t: string, at: number, seen?: number }|null}
 */
export function findSession(user, secret, now = Date.now()) {
    const session = (user.tokens ?? []).find(
        (candidate) =>
            candidate.t.length === secret.length && timingSafeEqual(Buffer.from(candidate.t), Buffer.from(secret)),
    );

    return session && now - lastVisit(session, user) <= SESSION_IDLE_MS ? session : null;
}

/**
 * Le compte a-t-il une session ouverte (et encore active) avec ce secret ?
 *
 * @param {import('./types.mjs').User} user
 * @param {string} secret
 * @returns {boolean}
 */
export function hasSession(user, secret) {
    return findSession(user, secret) !== null;
}

/**
 * Note la visite d'une session, au plus une fois par jour, et ferme au passage les sessions trop anciennes.
 *
 * @param {import('./types.mjs').User} user
 * @param {{ t: string, at: number, seen?: number }} session
 * @param {number} [now]
 * @returns {boolean} true si le compte a changé (à enregistrer).
 */
export function noteVisit(user, session, now = Date.now()) {
    if (session.seen !== undefined && now - session.seen < SEEN_REFRESH_MS) {
        return false;
    }

    session.seen = now;
    user.tokens = (user.tokens ?? []).filter((candidate) => now - lastVisit(candidate, user) <= SESSION_IDLE_MS);

    return true;
}

/**
 * Dernière visite d'une session. Une session ouverte avant cette règle n'a pas encore de date de visite : on prend
 * la dernière visite du compte (pour ne déconnecter personne d'actif à la mise à jour).
 */
function lastVisit(session, user) {
    return session.seen ?? Math.max(session.at ?? 0, Date.parse(user.lastSeen ?? '') || 0);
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
