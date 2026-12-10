// Routes de l'espace admin (/api/admin/…, rôle « admin » requis). Messages en français seulement.
//   GET  users | user?pseudo= | events?type=&pseudo=&offset=&limit= | stats | campaign | stories | challenges
//        | overview?days= | balance?days= | economy?days= | cards | card-stats
//   POST role {pseudo, role} | ban {pseudo, banned, reason?} | kick {pseudo} | password {pseudo, mdp}
//        | gems {pseudo, gems} | give {pseudo, card, count} | delete {pseudo}
//        | card {id, override} | card-art {id, large, small} | card-art-reset {id} | card-labels {id, labels}

import { readBody, send, sendResult } from '../http/respond.mjs';

const MESSAGES = {
    account_missing: { status: 404, fr: 'Compte introuvable.' },
    self_role: { status: 409, fr: 'Tu ne peux pas te retirer le rôle admin.' },
    self_ban: { status: 409, fr: 'Tu ne peux pas te suspendre toi-même.' },
    self_delete: { status: 409, fr: 'Tu ne peux pas supprimer ton propre compte ici.' },
    password_invalid: { status: 400, fr: 'Mot de passe : au moins 6 caractères.' },
    gems_invalid: { status: 400, fr: 'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).' },
    no_save: { status: 409, fr: 'Ce compte n’a pas encore de sauvegarde.' },
    card_missing: { status: 404, fr: 'Carte inconnue.' },
    card_invalid: { status: 400, fr: ({ reason }) => reason },
    hero_missing: { status: 404, fr: 'Héros inconnu.' },
    hero_invalid: { status: 400, fr: ({ reason }) => reason },
    faction_invalid: { status: 400, fr: ({ reason }) => reason },
    card_refused: { status: 400, fr: ({ reason }) => reason },
    count_invalid: { status: 400, fr: 'Nombre d’exemplaires invalide (de −99 à 99, sans zéro).' },
    art_invalid: { status: 400, fr: 'Image invalide : WebP de 3 Mo au plus attendu.' },
    visual_missing: { status: 404, fr: 'Visuel inconnu.' },
    text_missing: { status: 404, fr: 'Texte inconnu (le code a peut-être changé : recharge la page).' },
    campaign_missing: { status: 404, fr: 'Campagne inconnue.' },
    campaign_invalid: { status: 400, fr: ({ reason }) => reason },
    text_invalid: { status: 400, fr: 'Texte invalide : français et anglais obligatoires, 4000 caractères au plus.' },
    unknown: { status: 404, fr: 'Inconnu.' },
};

const EVENT_FILTERS = ['type', 'pseudo', 'offset', 'limit'];

/** Illustration envoyée : deux WebP en base64 (grande et réduite). */
const ART_BODY_BYTES = 8 * 1024 * 1024;

export class AdminController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ admin, cards, texts, campaigns }) {
        this.admin = admin;
        this.cards = cards;
        this.textService = texts;
        this.campaignService = campaigns;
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

    overview = async (req, res, { url }) => {
        sendResult(req, res, await this.admin.overview(url.searchParams.get('days')), MESSAGES);
    };

    balance = async (req, res, { url }) => {
        sendResult(req, res, await this.admin.balance(url.searchParams.get('days')), MESSAGES);
    };

    economy = async (req, res, { url }) => {
        sendResult(req, res, await this.admin.economy(url.searchParams.get('days')), MESSAGES);
    };

    // ---------- cartes ----------

    cardOverrides = async (req, res) => {
        sendResult(req, res, this.cards.adminOverrides(), MESSAGES);
    };

    cardStats = async (req, res) => {
        sendResult(req, res, await this.cards.stats(), MESSAGES);
    };

    updateCard = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.update(session, await readBody(req)), MESSAGES);
    };

    updateHero = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.updateHero(session, await readBody(req)), MESSAGES);
    };

    updateChallenge = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.updateChallenge(session, await readBody(req)), MESSAGES);
    };

    updateFrame = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.updateFrame(session, await readBody(req)), MESSAGES);
    };

    createCard = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.createCard(session, await readBody(req)), MESSAGES);
    };

    deleteCard = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.deleteCard(session, await readBody(req)), MESSAGES);
    };

    updateFaction = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.updateFaction(session, await readBody(req)), MESSAGES);
    };

    uploadFont = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.uploadFont(session, await readBody(req, ART_BODY_BYTES)), MESSAGES);
    };

    uploadCardArt = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.uploadArt(session, await readBody(req, ART_BODY_BYTES)), MESSAGES);
    };

    resetCardArt = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.resetArt(session, await readBody(req)), MESSAGES);
    };

    uploadVisual = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.uploadVisual(session, await readBody(req, ART_BODY_BYTES)), MESSAGES);
    };

    resetVisual = async (req, res, { session }) => {
        sendResult(req, res, await this.cards.resetVisual(session, await readBody(req)), MESSAGES);
    };

    listCampaigns = async (req, res) => {
        sendResult(req, res, this.campaignService.adminList(), MESSAGES);
    };

    saveCampaign = async (req, res, { session }) => {
        sendResult(req, res, await this.campaignService.save(session, await readBody(req, ART_BODY_BYTES)), MESSAGES);
    };

    removeCampaign = async (req, res, { session }) => {
        sendResult(req, res, await this.campaignService.remove(session, await readBody(req)), MESSAGES);
    };

    uploadCampaignArt = async (req, res, { session }) => {
        sendResult(
            req,
            res,
            await this.campaignService.uploadArt(session, await readBody(req, ART_BODY_BYTES)),
            MESSAGES,
        );
    };

    uploadCampaignSound = async (req, res, { session }) => {
        sendResult(
            req,
            res,
            await this.campaignService.uploadSound(session, await readBody(req, ART_BODY_BYTES)),
            MESSAGES,
        );
    };

    listTexts = async (req, res) => {
        sendResult(req, res, this.textService.adminList(), MESSAGES);
    };

    saveText = async (req, res, { session }) => {
        sendResult(req, res, await this.textService.save(session, await readBody(req)), MESSAGES);
    };

    resetText = async (req, res, { session }) => {
        sendResult(req, res, await this.textService.reset(session, await readBody(req)), MESSAGES);
    };

    cardLabels = async (req, res) => {
        sendResult(req, res, await this.cards.labels(), MESSAGES);
    };

    setCardLabels = async (req, res) => {
        sendResult(req, res, await this.cards.setLabels(await readBody(req)), MESSAGES);
    };

    // ---------- actions sur un compte ----------

    setRole = this.#onAccount((admin, user, body) => this.admin.setRole(admin, user, body));

    ban = this.#onAccount((admin, user, body) => this.admin.setBanned(admin, user, body));

    kick = this.#onAccount((admin, user) => this.admin.kick(admin, user));

    resetPassword = this.#onAccount((admin, user, body) => this.admin.resetPassword(admin, user, body));

    setGems = this.#onAccount((admin, user, body) => this.admin.setGems(admin, user, body));

    giveCards = this.#onAccount((admin, user, body) => this.admin.changeCards(admin, user, body));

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
