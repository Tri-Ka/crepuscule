// Ce que le navigateur reçoit d'un compte : jamais l'empreinte du mot de passe, les sessions ou les codes.

import { formatToken } from './session.mjs';

/**
 * Le compte connecté, vu par le jeu.
 *
 * @param {import('./types.mjs').User} user
 * @param {boolean} mailEnabled Le serveur sait-il envoyer des e-mails ?
 * @returns {object}
 */
export function accountView(user, mailEnabled) {
    return {
        pseudo: user.pseudo,
        role: user.role ?? 'joueur',
        secret: Boolean(user.secretQ),
        email: user.email ?? null,
        emailOk: Boolean(user.emailOk),
        guest: Boolean(user.guest),
        mail: mailEnabled,
    };
}

/**
 * Réponse d'une connexion réussie : jeton, compte et sauvegarde à charger.
 *
 * @param {import('./types.mjs').User} user
 * @param {string} secret Secret de la session ouverte.
 * @param {boolean} mailEnabled
 * @returns {object}
 */
export function sessionView(user, secret, mailEnabled) {
    return {
        token: formatToken(user.pseudo, secret),
        ...accountView(user, mailEnabled),
        trophies: user.trophies ?? 0,
        save: user.save,
        ver: user.saveVer ?? 0,
    };
}

/**
 * Note la visite (date, adresse). L'appelant enregistre le compte.
 *
 * @param {import('./types.mjs').User} user
 * @param {string} ip
 */
export function markSeen(user, ip) {
    user.lastSeen = new Date().toISOString();
    user.lastIp = ip;
}
