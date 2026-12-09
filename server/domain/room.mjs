// Parties en ligne : règles d'un salon (indépendantes du stockage et du temps réel).
// Le serveur applique chaque coup avec le moteur du jeu ; les navigateurs rejouent les coups reçus
// (le moteur est déterministe).

import { randomInt } from 'node:crypto';
import { isValidDeck } from '../../src/sim.ts';
import { CARD_BY_ID } from '../../src/cards/index.ts';
import { maxCopies } from '../../src/cards/rarity.ts';
import { heroUnlockedBy } from '../../src/game/faction-stories.ts';
import { HERO_BY_ID, PLAYABLE_HEROES_OF } from '../../src/heroes.ts';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Durée d'un tour (ms) ; au-delà, plus 4 s de marge pour le réseau, le serveur finit le tour. */
export const TURN_MS = 60_000;
export const TURN_GRACE_MS = 4_000;

/** Durée laissée pour choisir sa main de départ (ms). */
export const MULLIGAN_MS = 90_000;

/** Un invité qui prépare son armée donne signe de vie toutes les 15 s ; sans nouvelles depuis 45 s, il est parti. */
export const PREPARING_MS = 45_000;

/** Émotes autorisées, et délai minimal entre deux émotes d'un même joueur (ms). */
export const EMOTES = ['salut', 'bravo', 'merci', 'oups', 'rire', 'grr', 'attends', 'hein'];
export const EMOTE_INTERVAL_MS = 2500;

/**
 * Code de salon tiré au hasard (5 caractères).
 *
 * @returns {string}
 */
export function randomRoomCode() {
    let code = '';

    for (let i = 0; i < 5; i++) {
        code += ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)];
    }

    return code;
}

/**
 * Vérifie le deck et le héros proposés par un joueur.
 *
 * @param {unknown} deck
 * @param {unknown} hero
 * @returns {'deck'|'hero'|null} Code d'erreur, ou null si tout est valide.
 */
export function deckProblem(deck, hero) {
    if (!Array.isArray(deck) || !deck.length || !CARD_BY_ID[deck[0]]) {
        return 'deck';
    }

    const faction = CARD_BY_ID[deck[0]].faction;

    if (!isValidDeck({ faction, cards: deck })) {
        return 'deck';
    }

    if (!HERO_BY_ID[hero] || HERO_BY_ID[hero].faction !== faction) {
        return 'hero';
    }

    return null;
}

/**
 * Le joueur a-t-il le droit de jouer cette armée (deck déjà validé par deckProblem) ? Héros jouable de son peuple
 * (pas un boss) et débloqué ; chaque carte possédée en assez d'exemplaires (dans la limite de sa rareté).
 *
 * @param {string[]} deck
 * @param {string} hero
 * @param {Record<string, number>} owned   Cartes possédées (porte-monnaie du compte).
 * @param {Record<string, string>} claims  Récompenses notées par le serveur (chapitres d'histoire gagnés).
 * @returns {'hero_locked'|'cards_missing'|null}
 */
export function armyProblem(deck, hero, owned, claims) {
    const heroDef = HERO_BY_ID[hero];
    const playable = PLAYABLE_HEROES_OF(heroDef.faction).includes(heroDef);

    if (!playable || !heroUnlockedBy(heroDef, (chapter) => Boolean(claims[`story:${chapter}`]))) {
        return 'hero_locked';
    }

    const copies = {};
    for (const id of deck) {
        copies[id] = (copies[id] ?? 0) + 1;
    }

    const missing = Object.entries(copies).some(([id, n]) => n > Math.min(owned[id] ?? 0, maxCopies(id)));

    return missing ? 'cards_missing' : null;
}

/**
 * Faction d'un deck déjà validé (celle de sa première carte).
 *
 * @param {string[]} deck
 * @returns {string}
 */
export function factionOf(deck) {
    return CARD_BY_ID[deck[0]].faction;
}

/**
 * Place d'un joueur dans le salon, ou null s'il n'y est pas encore assis.
 *
 * @param {import('./types.mjs').Room} room
 * @param {string} pseudo
 * @returns {number|null}
 */
export function seatOf(room, pseudo) {
    const index = room.players.findIndex((player) => player.pseudo === pseudo);

    return index >= 0 && room.seats ? room.seats[index] : null;
}

/**
 * Pseudo de l'invité qui prépare son armée, s'il a donné signe de vie récemment.
 *
 * @param {import('./types.mjs').Room} room
 * @param {number} now
 * @returns {string|null}
 */
function preparingGuest(room, now) {
    const recent = room.preparing && now - room.preparing.at < PREPARING_MS;

    return room.status === 'waiting' && recent ? room.preparing.pseudo : null;
}

/**
 * Temps restant du tour en cours (ms), pour le sablier.
 *
 * @param {import('./types.mjs').Room} room
 * @param {number} now
 * @returns {number|null}
 */
function turnTimeLeft(room, now) {
    if (room.status !== 'playing' || !room.turnAt) {
        return null;
    }

    return Math.max(0, TURN_MS - (now - room.turnAt));
}

/**
 * Le salon tel qu'un joueur le voit (sans les decks ni l'état complet de la partie).
 *
 * @param {import('./types.mjs').Room} room
 * @param {string} pseudo Joueur qui regarde.
 * @param {number} [now]
 * @returns {object}
 */
export function roomView(room, pseudo, now = Date.now()) {
    const players = room.players.map((player, index) => ({
        pseudo: player.pseudo,
        faction: player.faction,
        hero: player.hero,
        seat: room.seats ? room.seats[index] : null,
    }));

    return {
        code: room.code,
        status: room.status,
        version: room.version,
        seat: seatOf(room, pseudo),
        players,
        winner: room.g?.winner ?? null,
        preparing: preparingGuest(room, now),
        trophies: room.trophies?.[pseudo] ?? null,
        turnLeft: turnTimeLeft(room, now),
    };
}
