// Règles de normalisation et opérations sur les identifiants et sessions.
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { MAX_TOKENS } from '../config.mjs';

/** Pseudos acceptés pour l’inscription et la recherche de compte. */
export const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;

const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
const CODE_MS = 30 * 60_000;
const RESEND_MS = 60_000;

/**
 * Calcule le hash scrypt salé d’une valeur.
 * @param {string} mdp Mot de passe fourni.
 * @param {string} salt Sel encodé en hexadécimal.
 * @returns {string} Hash hexadécimal.
 */
export function hashOf(mdp, salt) {
    return scryptSync(mdp, Buffer.from(salt, 'hex'), 64).toString('hex');
}

/**
 * Compare le mot de passe au hash enregistré.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} mdp Mot de passe fourni.
 * @returns {boolean} Indique si le mot de passe correspond.
 */
export function checkPassword(user, mdp) {
    const answerValue = Buffer.from(hashOf(mdp, user.salt), 'hex');
    const storedValue = Buffer.from(user.hash, 'hex');

    return answerValue.length === storedValue.length && timingSafeEqual(answerValue, storedValue);
}

/**
 * Attribue un nouveau sel et le hash du mot de passe au compte.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} mdp Mot de passe fourni.
 * @returns {void} Fin de la mise à jour.
 */
export function setPassword(user, mdp) {
    user.salt = randomBytes(16).toString('hex');
    user.hash = hashOf(String(mdp), user.salt);
}

/**
 * Vérifie les limites de longueur du mot de passe.
 * @param {string} mdp Mot de passe fourni.
 * @returns {boolean} Indique si la longueur est acceptée.
 */
export function validPassword(mdp) {
    return String(mdp).length >= 6 && String(mdp).length <= 200;
}

/**
 * Crée un secret de session et limite les sessions conservées.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @returns {string} Secret de la nouvelle session.
 */
export function newToken(user) {
    const token = randomBytes(32).toString('hex');
    user.tokens = [{ t: token, at: Date.now() }, ...(user.tokens ?? [])].slice(0, MAX_TOKENS);
    return token;
}

/**
 * Forme le jeton public à partir du pseudo et du secret.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} secret Secret de session.
 * @returns {string} Jeton public encodé.
 */
export function tokenFor(user, secret) {
    return `${encodeURIComponent(user.pseudo)}.${secret}`;
}

/**
 * Normalise et valide une adresse de courriel.
 * @param {string} normalizedEmail Adresse de courriel à normaliser.
 * @returns {string} Adresse normalisée ou chaîne vide si invalide.
 */
export function normEmail(normalizedEmail) {
    const entry = String(normalizedEmail ?? '')
        .trim()
        .toLowerCase();
    return entry.length <= 120 && EMAIL_RE.test(entry) ? entry : '';
}

/**
 * Normalise une réponse secrète pour sa comparaison.
 * @param {string} answerValue Réponse secrète.
 * @returns {string} Réponse normalisée.
 */
export function normAnswer(answerValue) {
    return String(answerValue)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 100);
}

/**
 * Crée et mémorise un code de vérification ou de récupération.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} kind Type de code.
 * @returns {string} Code à six chiffres en clair pour l’envoi.
 */
export function newMailCode(user, kind) {
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const salt = randomBytes(16).toString('hex');
    user.codes = {
        ...(user.codes ?? {}),
        [kind]: { salt, h: hashOf(code, salt), exp: Date.now() + CODE_MS, tries: 0, sent: Date.now() },
    };
    return code;
}

/**
 * Vérifie le délai depuis le dernier envoi du code.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} kind Type de code.
 * @returns {boolean} Indique si le délai minimal entre deux envois court encore.
 */
export function recentlySent(user, kind) {
    return Date.now() - (user.codes?.[kind]?.sent ?? 0) < RESEND_MS;
}

/**
 * Actualise la date et l’adresse de dernière activité.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} ip Adresse IP de la demande.
 * @returns {void} Fin de la mise à jour.
 */
export function touch(user, ip) {
    user.lastSeen = new Date().toISOString();
    user.lastIp = ip;
}
