// Routes de l'espace admin (/api/admin/…, rôle « admin » requis). Messages en français seulement.
//   GET  users | user?pseudo= | events?type=&pseudo=&offset=&limit= | stats | campaign | stories | challenges
//   POST role {pseudo, role} | ban {pseudo, banned, reason?} | kick {pseudo} | password {pseudo, mdp}
//        | gems {pseudo, gems} | delete {pseudo}

import { readBody, send, sendResult } from '../http/respond.mjs';

const MESSAGES = {
    account_missing: { status: 404, fr: 'Compte introuvable.' },
    self_role: { status: 409, fr: 'Tu ne peux pas te retirer le rôle admin.' },
    self_ban: { status: 409, fr: 'Tu ne peux pas te suspendre toi-même.' },
    self_delete: { status: 409, fr: 'Tu ne peux pas supprimer ton propre compte ici.' },
    password_invalid: { status: 400, fr: 'Mot de passe : au moins 6 caractères.' },
    gems_invalid: { status: 400, fr: 'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).' },
    no_save: { status: 409, fr: 'Ce compte n’a pas encore de sauvegarde.' },
    unknown: { status: 404, fr: 'Inconnu.' },
};

const EVENT_FILTERS = ['type', 'pseudo', 'offset', 'limit'];

export class AdminController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ admin }) {
        this.admin = admin;
    }

    // ---------- consultation ----------

    users = async (req, res) => {
        sendResult(req, res, await this.admin.listUsers(), MESSAGES);
    };

    user = async (req, res, { url }) => {
        sendResult(req, res, await this.admin.userDetail(String(url.searchParams.get('pseudo') ?? '')), MESSAGES);
    };

    events = async (req, res, { url }) => {
        const filters = Object.fromEntries(EVENT_FILTERS.map((name) => [name, url.searchParams.get(name)]));
        sendResult(req, res, await this.admin.listEvents(filters), MESSAGES);
    };

    stats = async (req, res) => {
        sendResult(req, res, await this.admin.dashboard(), MESSAGES);
    };

    campaign = async (req, res) => {
        sendResult(req, res, await this.admin.campaign(), MESSAGES);
    };

    stories = async (req, res) => {
        sendResult(req, res, await this.admin.stories(), MESSAGES);
    };

    challenges = async (req, res) => {
        sendResult(req, res, await this.admin.challenges(), MESSAGES);
    };

    // ---------- actions sur un compte ----------

    setRole = this.#onAccount((admin, user, body) => this.admin.setRole(admin, user, body));

    ban = this.#onAccount((admin, user, body) => this.admin.setBanned(admin, user, body));

    kick = this.#onAccount((admin, user) => this.admin.kick(admin, user));

    resetPassword = this.#onAccount((admin, user, body) => this.admin.resetPassword(admin, user, body));

    setGems = this.#onAccount((admin, user, body) => this.admin.setGems(admin, user, body));

    deleteAccount = this.#onAccount((admin, user) => this.admin.deleteAccount(admin, user));

    /** Action inconnue : le compte visé est d'abord vérifié, comme pour les autres actions. */
    unknownAction = this.#onAccount(async () => ({ error: 'unknown' }));

    /** Route GET inconnue. */
    unknownRead = async (req, res) => {
        send(res, 404, { error: 'Inconnu.' });
    };

    /** Ni GET ni POST. */
    wrongMethod = async (req, res) => {
        send(res, 405, { error: 'Méthode.' });
    };

    /**
     * Enveloppe une action qui vise le compte {pseudo} du corps de la requête (404 s'il n'existe pas).
     *
     * @param {(admin: object, user: object, body: object) => Promise<object>} action
     */
    #onAccount(action) {
        return async (req, res, { session }) => {
            const body = await readBody(req);
            const user = await this.admin.target(body.pseudo);
            const result = user ? await action(session, user, body) : { error: 'account_missing' };

            sendResult(req, res, result, MESSAGES);
        };
    }
}
