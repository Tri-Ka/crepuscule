// Routes des parties en ligne (/api/room/…). Sauf pour créer, rejoindre ou préparer, le salon est désigné
// par ?code= et le joueur doit y être assis.

import { readBody, sendResult } from '../http/respond.mjs';
import { DECK_MESSAGES, UNKNOWN } from './messages.mjs';

const MESSAGES = {
    ...DECK_MESSAGES,
    unknown: UNKNOWN,
    unavailable: { status: 404, fr: 'Cette partie n’est plus disponible.', en: 'This game is no longer available.' },
    invitation_missing: { status: 403, fr: 'Invitation introuvable.', en: 'Invitation not found.' },
    code_missing: { status: 404, fr: 'Aucune partie avec ce code.', en: 'No game with that code.' },
    already_started: { status: 409, fr: 'Cette partie a déjà commencé.', en: 'This game has already started.' },
    missing: { status: 404, fr: 'Partie introuvable.', en: 'Game not found.' },
    mulligan_over: { status: 409, fr: 'La partie a déjà commencé.', en: 'The game has already started.' },
    emote_refused: { status: 400, fr: 'Émote refusée.', en: 'Emote refused.' },
    emote_too_fast: { status: 429, fr: 'Doucement !', en: 'Easy there!' },
    cancel_refused: { status: 409, fr: 'Impossible d’annuler.', en: 'Can’t cancel.' },
    game_over: { status: 409, fr: 'Partie terminée.', en: 'Game over.' },
    not_turn: { status: 409, fr: 'Ce n’est pas ton tour.', en: 'It’s not your turn.' },
    timeout: { status: 409, fr: 'Temps écoulé : ton tour est fini.', en: 'Time’s up: your turn is over.' },
    out_of_sync: { status: 409, fr: 'Désynchronisé.', en: 'Out of sync.' },
    move_refused: { status: 400, fr: 'Coup refusé.', en: 'Move refused.' },
    locked: {
        status: 403,
        fr: 'Cet adversaire n’est pas encore accessible.',
        en: 'This opponent is not available yet.',
    },
};

export class RoomsController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ rooms }) {
        this.rooms = rooms;
    }

    /** POST /api/room/create {deck, hero} → salon */
    create = async (req, res, { session }) => {
        sendResult(req, res, await this.rooms.create(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/room/bot {deck, hero, campaign?, challenge?, opp?} → partie contre l'ordinateur (état de départ) */
    bot = async (req, res, { session }) => {
        sendResult(req, res, await this.rooms.createBot(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/room/join {code, deck, hero} → salon */
    join = async (req, res, { session }) => {
        sendResult(req, res, await this.rooms.join(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/room/prepare {code} → {ok} (l'invité choisit son armée ; signe de vie toutes les 15 s) */
    prepare = async (req, res, { session }) => {
        sendResult(req, res, await this.rooms.prepare(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/room/mulligan?code= {idx} → {ok} */
    mulligan = this.#inRoom(async (room, user, req) => this.rooms.mulligan(room, user, await readBody(req)));

    /** GET /api/room/state?code=&v=&e= → salon, coups depuis la version v (attente longue) */
    state = this.#inRoom(async (room, user, req, url) => {
        const seen = { v: Number(url.searchParams.get('v') ?? -1), e: Number(url.searchParams.get('e') ?? -1) };
        return this.rooms.state(room, user, seen);
    });

    /** POST /api/room/act?code= {action, v} → {ok, version} */
    act = this.#inRoom(async (room, user, req) => this.rooms.act(room, user, await readBody(req)));

    /** POST /api/room/emote?code= {id} → {ok} */
    emote = this.#inRoom(async (room, user, req) => this.rooms.emote(room, user, await readBody(req)));

    /** POST /api/room/cancel?code= → {ok} (l'hôte renonce avant l'arrivée d'un adversaire) */
    cancel = this.#inRoom(async (room, user) => this.rooms.cancel(room, user));

    /** Route inconnue sous /api/room/ : le salon est d'abord cherché, comme pour les autres routes. */
    unknown = this.#inRoom(async () => ({ error: 'unknown' }));

    /**
     * Enveloppe un gestionnaire qui a besoin du salon désigné par ?code= (404 si le joueur n'y est pas).
     *
     * @param {(room: object, user: object, req: object, url: URL) => Promise<object>} action
     */
    #inRoom(action) {
        return async (req, res, { session, url }) => {
            const room = await this.rooms.findForPlayer(session.user, url.searchParams.get('code') ?? '');
            const result = room ? await action(room, session.user, req, url) : { error: 'missing' };

            sendResult(req, res, result, MESSAGES);
        };
    }
}
