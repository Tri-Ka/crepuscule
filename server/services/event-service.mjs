// Validation et journalisation des événements déclarés par le jeu.
import { CARD_BY_ID } from '../../src/cards/index.ts';

/**
 * Limite la représentation textuelle d'une valeur.
 * @param {*} value Valeur à convertir.
 * @param {number} length Longueur maximale.
 * @returns {string} Texte limité.
 */
function truncateString(value, length = 40) {
    return String(value ?? '').slice(0, length);
}

/**
 * Arrondit une valeur numérique finie.
 * @param {*} value Valeur à convertir.
 * @returns {number|null} Entier arrondi ou null.
 */
function roundInteger(value) {
    return Number.isFinite(Number(value)) ? Math.round(Number(value)) : null;
}

/**
 * Construit les données d'une partie.
 * @param {object} body Données transmises par le client.
 * @returns {object} Événement de partie normalisé.
 */
function gameEvent(body) {
    return {
        mode: 'bot',
        result: truncateString(body.result, 12),
        faction: truncateString(body.faction, 20),
        hero: truncateString(body.hero, 30),
        oppFaction: truncateString(body.oppFaction, 20),
        oppHero: truncateString(body.oppHero, 30),
        turns: roundInteger(body.turns),
        reason: truncateString(body.reason, 40),
        gems: roundInteger(body.gems),
    };
}

/**
 * Vérifie qu'une carte de paquet est connue.
 * @param {*} card Carte transmise par le client.
 * @returns {*} Entrée du catalogue ou valeur absente.
 */
function isKnownPackCard(card) {
    return CARD_BY_ID[card?.id];
}

/**
 * Normalise une carte de paquet connue.
 * @param {object} card Carte transmise par le client.
 * @returns {object} Carte normalisée.
 */
function normalizePackCard(card) {
    return { id: card.id, rarity: truncateString(card.rarity, 12), isNew: !!card.isNew };
}

/**
 * Construit les données d'une ouverture de paquet.
 * @param {object} body Données transmises par le client.
 * @returns {object} Événement de paquet normalisé.
 */
function packEvent(body) {
    const cards = (Array.isArray(body.cards) ? body.cards : [])
        .slice(0, 10)
        .filter(isKnownPackCard)
        .map(normalizePackCard);

    return {
        kind: truncateString(body.kind, 20),
        price: roundInteger(body.price),
        ...(body.daily ? { daily: true } : {}),
        cards,
        gemsAfter: roundInteger(body.gemsAfter),
    };
}

/**
 * Construit les données d'un badge.
 * @param {object} body Données transmises par le client.
 * @returns {object} Événement de badge normalisé.
 */
function badgeEvent(body) {
    return {
        id: truncateString(body.id, 30),
        name: truncateString(body.name, 60),
        tier: roundInteger(body.tier),
        ...(body.single ? { single: true } : {}),
    };
}

/**
 * Construit les données des événements autres que les parties et les paquets.
 * @param {object} body Données transmises par le client.
 * @returns {object|null} Événement normalisé ou null si le type est inconnu.
 */
function buildOtherEvent(body) {
    if (body.type === 'quest') {
        return {
            kind: truncateString(body.kind, 20),
            gems: roundInteger(body.gems),
            gemsAfter: roundInteger(body.gemsAfter),
        };
    }
    if (body.type === 'sell') {
        return { card: body.card, price: roundInteger(body.price), gemsAfter: roundInteger(body.gemsAfter) };
    }
    if (body.type === 'badge') {
        return badgeEvent(body);
    }
    if (body.type === 'gift') {
        return { card: body.card, reason: truncateString(body.reason, 20) };
    }

    return null;
}

/**
 * Construit les données correspondant au type d'événement.
 * @param {object} body Données transmises par le client.
 * @returns {object|null} Événement normalisé ou null si le type est inconnu.
 */
function buildEvent(body) {
    if (body.type === 'game') {
        return gameEvent(body);
    }
    if (body.type === 'pack') {
        return packEvent(body);
    }

    return buildOtherEvent(body);
}

/**
 * Ajoute les informations de campagne et de défi à une partie.
 * @param {object} body Données transmises par le client.
 * @param {object} event Événement à compléter.
 * @returns {void} Ne renvoie rien.
 */
function addGameDetails(body, event) {
    if (body.type === 'game' && body.campaign) {
        event.campaign = true;
    }
    if (body.type === 'game' && typeof body.challenge === 'string') {
        event.challenge = body.challenge.slice(0, 40);
    }
}

/**
 * Valide, enrichit et journalise un événement déclaré par le client.
 * @param {object} repos Dépôts de données.
 * @param {object} ranking Service de classement.
 * @param {object} user Utilisateur déclarant l'événement.
 * @param {object} body Données transmises par le client.
 * @returns {Promise<object>} Résultat de la déclaration.
 */
async function clientEvent(repos, ranking, user, body) {
    if ((body.type === 'sell' || body.type === 'gift') && !CARD_BY_ID[body.card]) {
        return { error: 'unknown_card' };
    }
    const event = buildEvent(body);
    if (!event) {
        return { error: 'unknown_event' };
    }

    addGameDetails(body, event);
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

/**
 * Crée le service des événements du jeu.
 * @param {object} deps Dépôts et service de classement.
 * @returns {object} Méthode asynchrone de déclaration d'événement.
 */
export function createEventService({ repos, ranking }) {
    return { clientEvent: clientEvent.bind(null, repos, ranking) };
}
