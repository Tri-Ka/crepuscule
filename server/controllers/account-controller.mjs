// Routes du joueur connecté : sauvegarde, événements du jeu, compte (e-mail, mot de passe, question secrète),
// profil public et classement.

import { contextOf, readBody, send, sendResult } from '../http/respond.mjs';

const MESSAGES = {
    save_invalid: { status: 400, fr: 'Sauvegarde invalide.', en: 'Invalid save.' },
    save_outdated: {
        status: 409,
        fr: 'Ta progression a changé ailleurs (autre onglet ou appareil).',
        en: 'Your progress changed elsewhere (another tab or device).',
    },
    card_unknown: { status: 400, fr: 'Carte inconnue.', en: 'Unknown card.' },
    event_unknown: { status: 400, fr: 'Événement inconnu.', en: 'Unknown event.' },
    code_bad: { status: 401, fr: 'Code incorrect.', en: 'Wrong code.' },
    code_expired: { status: 410, fr: 'Code périmé : demandes-en un nouveau.', en: 'Code expired: ask for a new one.' },
    resend_too_soon: {
        status: 429,
        fr: 'Code déjà envoyé : attends une minute avant d’en redemander un.',
        en: 'Code already sent: wait a minute before asking again.',
    },
    password_wrong: { status: 401, field: 'mdp', fr: 'Mot de passe incorrect.', en: 'Wrong password.' },
    password_wrong_plain: { status: 401, fr: 'Mot de passe incorrect.', en: 'Wrong password.' },
    email_invalid: {
        status: 400,
        field: 'email',
        fr: 'Cette adresse e-mail n’est pas valide.',
        en: 'That email address isn’t valid.',
    },
    email_used: {
        status: 409,
        field: 'email',
        fr: 'Cette adresse est déjà utilisée par un autre compte.',
        en: 'That address is already used by another account.',
    },
    old_password_wrong: { status: 401, fr: 'Mot de passe actuel incorrect.', en: 'Current password is wrong.' },
    new_password_invalid: {
        status: 400,
        fr: 'Nouveau mot de passe : au moins 6 caractères.',
        en: 'New password: at least 6 characters.',
    },
    upgrade_password_invalid: {
        status: 400,
        field: 'mdp',
        fr: 'Mot de passe : au moins 6 caractères.',
        en: 'Password: at least 6 characters.',
    },
    not_guest: { status: 400, fr: 'Ce compte est déjà complet.', en: 'This account is already complete.' },
    delete_pseudo_wrong: {
        status: 400,
        field: 'pseudo',
        fr: 'Retape ton pseudo exactement pour confirmer.',
        en: 'Type your username exactly to confirm.',
    },
    question_short: { status: 400, fr: 'Choisis une question.', en: 'Pick a question.' },
    answer_short: { status: 400, fr: 'Réponse trop courte.', en: 'Answer too short.' },
    player_missing: { status: 404, fr: 'Joueur introuvable.', en: 'Player not found.' },
};

/**
 * Gestionnaire d'une route connectée : reçoit la session en plus de la requête.
 *
 * @typedef {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse,
 *            route: { session: import('../domain/types.mjs').Session, url: URL }) => Promise<void>} UserHandler
 */

export class AccountController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ saves, gameEvents, account, profiles }) {
        this.saves = saves;
        this.gameEvents = gameEvents;
        this.account = account;
        this.profiles = profiles;
    }

    // ---------- sauvegarde ----------

    /** GET /api/save → {…compte, trophies, save, ver} (au lancement du jeu) @type {UserHandler} */
    loadSave = async (req, res, { session }) => {
        send(res, 200, await this.saves.load(session.user, contextOf(req)));
    };

    /** PUT /api/save {save, ver} → {ok, ver} ; 409 si la sauvegarde a changé ailleurs @type {UserHandler} */
    replaceSave = async (req, res, { session }) => {
        const result = await this.saves.replace(session.user, await readBody(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** /api/ver → {ver} (pouls du jeu, toutes les 20 s) @type {UserHandler} */
    saveVersion = async (req, res, { session }) => {
        send(res, 200, this.saves.version(session.user));
    };

    /** POST /api/event {type: game|pack|sell|quest|badge|gift, …} → {ok, trophies} @type {UserHandler} */
    recordEvent = async (req, res, { session }) => {
        const result = await this.gameEvents.record(session.user, await readBody(req));
        sendResult(req, res, result, MESSAGES);
    };

    // ---------- compte ----------

    /** GET /api/account → {…compte, question, trophies} @type {UserHandler} */
    info = async (req, res, { session }) => {
        send(res, 200, this.account.info(session.user));
    };

    /** POST /api/verify {code} → compte (adresse confirmée) @type {UserHandler} */
    verifyEmail = async (req, res, { session }) => {
        const result = await this.account.verifyEmail(session.user, await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/resend → compte (code de confirmation renvoyé) @type {UserHandler} */
    resendCode = async (req, res, { session }) => {
        sendResult(req, res, await this.account.resendCode(session.user, contextOf(req)), MESSAGES);
    };

    /** POST /api/email {email, mdp?} → compte (nouvelle adresse, à confirmer) @type {UserHandler} */
    changeEmail = async (req, res, { session }) => {
        const result = await this.account.changeEmail(session.user, await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/upgrade {email, mdp} → compte (l'invité devient un compte complet, adresse à confirmer) @type {UserHandler} */
    upgradeGuest = async (req, res, { session }) => {
        const result = await this.account.upgradeGuest(session.user, await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/password {old, mdp} → {ok} @type {UserHandler} */
    changePassword = async (req, res, { session }) => {
        const result = await this.account.changePassword(session, await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/secret {mdp, question, answer} → {ok} @type {UserHandler} */
    setSecretQuestion = async (req, res, { session }) => {
        const result = await this.account.setSecretQuestion(session.user, await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/unregister {mdp} (ou {pseudo} pour un invité) → {ok} ; le compte est supprimé @type {UserHandler} */
    deleteOwnAccount = async (req, res, { session }) => {
        const result = await this.account.deleteOwnAccount(session.user, await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/logout → {ok} @type {UserHandler} */
    logout = async (req, res, { session }) => {
        sendResult(req, res, await this.account.logout(session, contextOf(req)), MESSAGES);
    };

    // ---------- profils ----------

    /** GET /api/profile?pseudo= → profil public @type {UserHandler} */
    profile = async (req, res, { url }) => {
        const result = await this.profiles.publicProfile(url.searchParams.get('pseudo') ?? '');
        sendResult(req, res, result, MESSAGES);
    };

    /** GET /api/ranking → {top, total, me} @type {UserHandler} */
    ranking = async (req, res, { session }) => {
        send(res, 200, await this.profiles.rankingFor(session.user));
    };
}
