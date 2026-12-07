// Contrôleur des salons de jeu.
import { sendResult, readBody } from '../http/respond.mjs';

const ROOM_ERRORS = {
    unavailable: [404, null, 'Cette partie n’est plus disponible.', 'This game is no longer available.'],
    invitation: [403, null, 'Invitation introuvable.', 'Invitation not found.'],
    deck: [400, null, 'Deck invalide.', 'Invalid deck.'],
    hero: [400, null, 'Héros invalide.', 'Invalid hero.'],
    code_missing: [404, null, 'Aucune partie avec ce code.', 'No game with that code.'],
    already_started: [409, null, 'Cette partie a déjà commencé.', 'This game has already started.'],
    missing: [404, null, 'Partie introuvable.', 'Game not found.'],
    mulligan_started: [409, null, 'La partie a déjà commencé.', 'The game has already started.'],
    emote: [400, null, 'Émote refusée.', 'Emote refused.'],
    emote_rate: [429, null, 'Doucement !', 'Easy there!'],
    cancel: [409, null, 'Impossible d’annuler.', 'Can’t cancel.'],
    game_over: [409, null, 'Partie terminée.', 'Game over.'],
    not_turn: [409, null, 'Ce n’est pas ton tour.', 'It’s not your turn.'],
    timeout: [409, null, 'Temps écoulé : ton tour est fini.', 'Time’s up: your turn is over.'],
    out_of_sync: [409, null, 'Désynchronisé.', 'Out of sync.'],
    move: [400, null, 'Coup refusé.', 'Move refused.'],
    unknown: [404, null, 'Inconnu.', 'Unknown.'],
};

/**
 * Crée les gestionnaires des salons.
 * @param {object} services Services du serveur.
 * @returns {object} Gestionnaires HTTP.
 */
export function createRoomsController(services) {
    const room = services.room;

    async function bodyAction(req, res, { auth, url }, action) {
        const code = url.searchParams.get('code') ?? '';
        const found = await room.findRoom(auth.u, code);
        if (!found) {
            return sendResult(req, res, { error: 'missing' }, ROOM_ERRORS);
        }
        const input = await readBody(req);
        return sendResult(req, res, await action(auth.u, code, input), ROOM_ERRORS);
    }

    async function prepare(req, res, { auth }) {
        return sendResult(req, res, await room.prepare(auth.u, await readBody(req)), ROOM_ERRORS);
    }

    async function create(req, res, { auth }) {
        return sendResult(req, res, await room.create(auth.u, await readBody(req)), ROOM_ERRORS);
    }

    async function join(req, res, { auth }) {
        return sendResult(req, res, await room.join(auth.u, await readBody(req)), ROOM_ERRORS);
    }

    async function state(req, res, { auth, url }) {
        const code = url.searchParams.get('code') ?? '';
        const input = { v: url.searchParams.get('v') ?? -1, e: url.searchParams.get('e') ?? -1 };
        return sendResult(req, res, await room.state(auth.u, code, input), ROOM_ERRORS);
    }

    async function cancel(req, res, { auth, url }) {
        const code = url.searchParams.get('code') ?? '';
        return sendResult(req, res, await room.cancel(auth.u, code), ROOM_ERRORS);
    }

    async function unknown(req, res, { auth, url }) {
        const code = url.searchParams.get('code') ?? '';
        return sendResult(req, res, await room.unknown(auth.u, code), ROOM_ERRORS);
    }

    return {
        prepare,
        create,
        join,
        state,
        cancel,
        unknown,
        mulligan: (req, res, context) => bodyAction(req, res, context, room.mulligan),
        act: (req, res, context) => bodyAction(req, res, context, room.act),
        emote: (req, res, context) => bodyAction(req, res, context, room.emote),
    };
}
