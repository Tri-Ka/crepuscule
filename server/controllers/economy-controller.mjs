// Routes de l'économie : boutique (packs, cadeau du jour, packs gagnés, revente) et récompenses.
// Toutes renvoient le nouveau porte-monnaie, que le jeu recopie tel quel.

import { readBody, sendResult } from '../http/respond.mjs';

const MESSAGES = {
    pack_unknown: { status: 400, fr: 'Ce pack n’existe pas.', en: 'This pack doesn’t exist.' },
    gems_missing: { status: 409, fr: 'Pas assez de gemmes.', en: 'Not enough gems.' },
    day_invalid: { status: 400, fr: 'Date du cadeau invalide.', en: 'Invalid gift date.' },
    daily_taken: { status: 409, fr: 'Cadeau du jour déjà ouvert.', en: 'Daily gift already opened.' },
    pending_missing: { status: 404, fr: 'Ce pack n’est plus là.', en: 'This pack is gone.' },
    card_unsellable: { status: 409, fr: 'Cette carte ne peut pas être revendue.', en: 'This card can’t be sold.' },
    reward_invalid: { status: 400, fr: 'Récompense inconnue.', en: 'Unknown reward.' },
    reward_taken: { status: 409, fr: 'Récompense déjà reçue.', en: 'Reward already received.' },
};

export class EconomyController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ economy }) {
        this.economy = economy;
    }

    /** POST /api/shop/pack {kind} → {wallet, cards} */
    buyPack = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.buyPack(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/shop/daily {day} → {wallet, cards} */
    openDailyGift = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.openDailyGift(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/shop/pending {index} → {wallet, cards} */
    openPendingPack = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.openPendingPack(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/shop/sell {id} → {wallet} */
    sell = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.sell(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/reward {kind, …} → {wallet, gems, card} */
    claim = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.claim(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/quests → {wallet} (carnet de quêtes tenu par le serveur, mis au jour du joueur) */
    quests = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.quests(session.user), MESSAGES);
    };

    /** POST /api/quest/reroll {day, index} → {ok, wallet} (change une quête du jour pas encore commencée) */
    rerollQuest = async (req, res, { session }) => {
        sendResult(req, res, await this.economy.rerollQuest(session.user, await readBody(req)), MESSAGES);
    };
}
