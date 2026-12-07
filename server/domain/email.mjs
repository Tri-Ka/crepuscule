// Adresses e-mail et codes de confirmation à 6 chiffres envoyés par e-mail.
// Un code n'est jamais stocké en clair : seulement son empreinte, valable 30 minutes, 5 essais au plus.

import { randomInt } from 'node:crypto';
import { hashSecret, matchesHash, newSalt } from './password.mjs';

const EMAIL_PATTERN = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
const EMAIL_MAX_LENGTH = 120;

const CODE_LIFETIME_MS = 30 * 60_000;
const CODE_MAX_TRIES = 5;
const RESEND_DELAY_MS = 60_000;

/**
 * Adresse e-mail nettoyée (minuscules, sans espaces), ou chaîne vide si elle n'est pas valide.
 *
 * @param {unknown} email
 * @returns {string}
 */
export function normalizeEmail(email) {
    const address = String(email ?? '')
        .trim()
        .toLowerCase();

    if (address.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(address)) {
        return '';
    }

    return address;
}

/**
 * Crée un nouveau code pour cet usage ('verify' ou 'reset') et le range (empreinte seule) dans le compte.
 *
 * @param {import('./types.mjs').User} user
 * @param {'verify'|'reset'} kind
 * @returns {string} Le code en clair, à envoyer par e-mail.
 */
export function issueMailCode(user, kind) {
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const salt = newSalt();
    const now = Date.now();

    user.codes = {
        ...(user.codes ?? {}),
        [kind]: { salt, h: hashSecret(code, salt), exp: now + CODE_LIFETIME_MS, tries: 0, sent: now },
    };

    return code;
}

/**
 * Vérifie un code reçu. Un bon code est consommé ; un code faux compte un essai.
 *
 * @param {import('./types.mjs').User} user
 * @param {'verify'|'reset'} kind
 * @param {unknown} typedCode Ce que le joueur a tapé.
 * @returns {{ status: 'ok'|'bad'|'expired', changed: boolean }}
 *          `expired` : périmé ou trop d'essais (il faut redemander un code).
 *          `changed` : le compte a été modifié et doit être enregistré.
 */
export function checkMailCode(user, kind, typedCode) {
    const stored = user.codes?.[kind];

    if (!stored || Date.now() > stored.exp || stored.tries >= CODE_MAX_TRIES) {
        return { status: 'expired', changed: false };
    }

    const digits = String(typedCode ?? '')
        .replace(/\D/g, '')
        .slice(0, 6);

    if (matchesHash(digits, stored.salt, stored.h)) {
        delete user.codes[kind];
        return { status: 'ok', changed: true };
    }

    stored.tries++;

    return { status: stored.tries >= CODE_MAX_TRIES ? 'expired' : 'bad', changed: true };
}

/**
 * Un code de cet usage a-t-il été envoyé il y a moins d'une minute ? (limite les renvois)
 *
 * @param {import('./types.mjs').User} user
 * @param {'verify'|'reset'} kind
 * @returns {boolean}
 */
export function codeRecentlySent(user, kind) {
    const sentAt = user.codes?.[kind]?.sent ?? 0;

    return Date.now() - sentAt < RESEND_DELAY_MS;
}
