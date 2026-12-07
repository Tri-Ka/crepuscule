// Routes des amis : liste et présence, ajout / acceptation / refus / retrait, invitations en duel.

import { readBody, send, sendResult } from '../http/respond.mjs';
import { DECK_MESSAGES } from './messages.mjs';

const MESSAGES = {
    ...DECK_MESSAGES,
    too_many_codes: {
        status: 429,
        fr: 'Trop d’essais, réessaie dans quelques minutes.',
        en: 'Too many tries, try again in a few minutes.',
    },
    code_unknown: { status: 404, fr: 'Aucun joueur avec ce code.', en: 'No player with that code.' },
    own_code: { status: 400, fr: 'C’est ton propre code.', en: 'That’s your own code.' },
    player_unknown: { status: 404, fr: 'Aucun joueur avec ce pseudo.', en: 'No player with that username.' },
    no_request: { status: 400, fr: 'Pas de demande de ce joueur.', en: 'No request from this player.' },
    too_many_requests: {
        status: 400,
        fr: 'Ce joueur a trop de demandes en attente.',
        en: 'This player has too many pending requests.',
    },
    action_unknown: { status: 400, fr: 'Action inconnue.', en: 'Unknown action.' },
    not_friend: { status: 403, fr: 'Ce joueur n’est pas dans tes amis.', en: 'This player isn’t one of your friends.' },
    offline: {
        status: 409,
        fr: ({ pseudo }) => `${pseudo} n’est pas en ligne.`,
        en: ({ pseudo }) => `${pseudo} isn’t online.`,
    },
    in_game: {
        status: 409,
        fr: ({ pseudo }) => `${pseudo} est en pleine partie.`,
        en: ({ pseudo }) => `${pseudo} is in the middle of a game.`,
    },
};

export class FriendsController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ friends }) {
        this.friends = friends;
    }

    /** POST /api/friends {where} → {code, friends, incoming, outgoing, invites} (signe de vie compris) */
    overview = async (req, res, { session }) => {
        send(res, 200, await this.friends.overview(session.user, await readBody(req)));
    };

    /**
     * POST /api/friend {action: add|accept|refuse|remove, code?, pseudo?}
     * Ajouter se fait uniquement par code d'ami ; le pseudo sert ensuite à accepter, refuser, retirer.
     */
    change = async (req, res, { session }) => {
        const { action = '', code = '', pseudo = '' } = await readBody(req);
        const result = await this.#applyAction(session.user, action, code, pseudo);

        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/invite {pseudo, deck, hero} → salon créé (l'ami reçoit l'invitation) */
    invite = async (req, res, { session }) => {
        sendResult(req, res, await this.friends.invite(session.user, await readBody(req)), MESSAGES);
    };

    /** POST /api/decline {code} → {ok} */
    decline = async (req, res, { session }) => {
        const { code = '' } = await readBody(req);
        sendResult(req, res, await this.friends.decline(session.user, code), MESSAGES);
    };

    #applyAction(user, action, code, pseudo) {
        switch (action) {
            case 'add':
                return this.friends.addByCode(user, code);
            case 'accept':
                return this.friends.accept(user, pseudo);
            case 'refuse':
            case 'remove':
                return this.friends.unfriend(user, pseudo);
            default:
                return { error: 'action_unknown' };
        }
    }
}
