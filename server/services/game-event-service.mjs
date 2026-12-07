// Événements déclarés par le jeu : la boutique et les parties contre l'ordinateur se passent dans le navigateur,
// le jeu les déclare ici pour l'historique. C'est déclaratif : ça trace l'activité, ça ne la vérifie pas.
// (Les parties en ligne, elles, sont notées par le serveur lui-même : voir room-service.)

import { CARD_BY_ID } from '../../src/cards/index.ts';
import { fail, ok } from '../domain/result.mjs';
import { clip, toInteger } from '../domain/text.mjs';

/** @typedef {import('../domain/types.mjs').User} User */

/** Pour chaque type d'événement : comment nettoyer ce que le navigateur envoie. */
const EVENT_READERS = {
    game: readGame,
    pack: readPack,
    quest: (body) => ({ kind: clip(body.kind, 20), gems: toInteger(body.gems), gemsAfter: toInteger(body.gemsAfter) }),
    sell: (body) => ({ card: body.card, price: toInteger(body.price), gemsAfter: toInteger(body.gemsAfter) }),
    badge: readBadge,
    gift: (body) => ({ card: body.card, reason: clip(body.reason, 20) }),
};

/** Types d'événements qui portent une carte (refusés si la carte n'existe pas). */
const CARD_EVENTS = ['sell', 'gift'];

export class GameEventService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {import('./ranking-service.mjs').RankingService} deps.ranking
     */
    constructor({ repos, ranking }) {
        this.events = repos.events;
        this.ranking = ranking;
    }

    /**
     * Note un événement venu du jeu. Une partie classée contre l'ordinateur rapporte des trophées
     * (pas les parties de campagne ni les défis).
     *
     * @param {User} user
     * @param {object} body
     * @returns {Promise<import('../domain/types.mjs').ServiceResult>}
     */
    async record(user, body) {
        if (CARD_EVENTS.includes(body.type) && !CARD_BY_ID[body.card]) {
            return fail('card_unknown');
        }

        const read = Object.hasOwn(EVENT_READERS, body.type) ? EVENT_READERS[body.type] : null;
        if (!read) {
            return fail('event_unknown');
        }

        const event = read(body);
        const trophies = isRankedBotGame(body) ? await this.ranking.applyBotGame(user, event) : null;

        if (trophies) {
            event.trophies = trophies.delta;
        }
        this.events.log(body.type, user.pseudo, event);

        return ok({ ok: true, trophies });
    }
}

/**
 * Partie contre l'ordinateur (mode libre, campagne ou défi).
 *
 * @param {object} body
 */
function readGame(body) {
    const game = {
        mode: 'bot',
        result: clip(body.result, 12),
        faction: clip(body.faction, 20),
        hero: clip(body.hero, 30),
        oppFaction: clip(body.oppFaction, 20),
        oppHero: clip(body.oppHero, 30),
        turns: toInteger(body.turns),
        reason: clip(body.reason, 40),
        gems: toInteger(body.gems),
    };

    if (body.campaign) {
        game.campaign = true;
    }
    if (typeof body.challenge === 'string') {
        game.challenge = body.challenge.slice(0, 40);
    }

    return game;
}

/**
 * Pack ouvert : seules les cartes qui existent sont gardées (10 au plus).
 *
 * @param {object} body
 */
function readPack(body) {
    const cards = (Array.isArray(body.cards) ? body.cards : [])
        .slice(0, 10)
        .filter((card) => CARD_BY_ID[card?.id])
        .map((card) => ({ id: card.id, rarity: clip(card.rarity, 12), isNew: Boolean(card.isNew) }));

    const pack = { kind: clip(body.kind, 20), price: toInteger(body.price) };

    if (body.daily) {
        pack.daily = true;
    }

    return { ...pack, cards, gemsAfter: toInteger(body.gemsAfter) };
}

/**
 * Haut fait obtenu.
 *
 * @param {object} body
 */
function readBadge(body) {
    const badge = { id: clip(body.id, 30), name: clip(body.name, 60), tier: toInteger(body.tier) };

    if (body.single) {
        badge.single = true;
    }

    return badge;
}

/**
 * Partie classée contre l'ordinateur : ni campagne, ni défi.
 *
 * @param {object} body
 */
function isRankedBotGame(body) {
    return body.type === 'game' && !body.campaign && !body.challenge;
}
