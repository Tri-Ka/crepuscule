// Validation et journalisation des événements déclarés par le jeu.
import { CARD_BY_ID } from '../../src/cards/index.ts';

const str = (value, length = 40) => String(value ?? '').slice(0, length);
const int = (value) => (Number.isFinite(Number(value)) ? Math.round(Number(value)) : null);

function gameEvent(body) {
    return {
        mode: 'bot',
        result: str(body.result, 12),
        faction: str(body.faction, 20),
        hero: str(body.hero, 30),
        oppFaction: str(body.oppFaction, 20),
        oppHero: str(body.oppHero, 30),
        turns: int(body.turns),
        reason: str(body.reason, 40),
        gems: int(body.gems),
    };
}

function packEvent(body) {
    const cards = (Array.isArray(body.cards) ? body.cards : [])
        .slice(0, 10)
        .filter((card) => CARD_BY_ID[card?.id])
        .map((card) => ({ id: card.id, rarity: str(card.rarity, 12), isNew: !!card.isNew }));
    return {
        kind: str(body.kind, 20),
        price: int(body.price),
        ...(body.daily ? { daily: true } : {}),
        cards,
        gemsAfter: int(body.gemsAfter),
    };
}

function buildEvent(body) {
    if (body.type === 'game') {
        return gameEvent(body);
    }
    if (body.type === 'pack') {
        return packEvent(body);
    }
    if (body.type === 'quest') {
        return { kind: str(body.kind, 20), gems: int(body.gems), gemsAfter: int(body.gemsAfter) };
    }
    if (body.type === 'sell') {
        return { card: body.card, price: int(body.price), gemsAfter: int(body.gemsAfter) };
    }
    if (body.type === 'badge') {
        return {
            id: str(body.id, 30),
            name: str(body.name, 60),
            tier: int(body.tier),
            ...(body.single ? { single: true } : {}),
        };
    }
    if (body.type === 'gift') {
        return { card: body.card, reason: str(body.reason, 20) };
    }
    return null;
}

/**
 * Crée le service des événements du jeu.
 * @param {object} deps Dépôts et service de classement.
 * @returns {object} Méthode asynchrone de déclaration d'événement.
 */
export function createEventService({ repos, ranking }) {
    async function clientEvent(user, body) {
        if ((body.type === 'sell' || body.type === 'gift') && !CARD_BY_ID[body.card]) {
            return { error: 'unknown_card' };
        }
        const event = buildEvent(body);
        if (!event) {
            return { error: 'unknown_event' };
        }
        if (body.type === 'game' && body.campaign) {
            event.campaign = true;
        }
        if (body.type === 'game' && typeof body.challenge === 'string') {
            event.challenge = body.challenge.slice(0, 40);
        }
        let trophies = null;
        if (body.type === 'game' && !body.campaign && !body.challenge) {
            trophies = await ranking.botTrophies(user, event);
        }
        if (trophies) {
            event.trophies = trophies.delta;
        }
        await repos.events.log(body.type, user.pseudo, event);
        return { ok: true, trophies };
    }
    return { clientEvent };
}
