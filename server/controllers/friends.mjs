// Contrôleur des amis et invitations.
import { sendResult, readBody } from '../http/respond.mjs';

const FRIEND_ERRORS = {
    tries: [429, null, 'Trop d’essais, réessaie dans quelques minutes.', 'Too many tries, try again in a few minutes.'],
    code: [404, null, 'Aucun joueur avec ce code.', 'No player with that code.'],
    own_code: [400, null, 'C’est ton propre code.', 'That’s your own code.'],
    pseudo: [404, null, 'Aucun joueur avec ce pseudo.', 'No player with that username.'],
    no_request: [400, null, 'Pas de demande de ce joueur.', 'No request from this player.'],
    too_many_requests: [
        400,
        null,
        'Ce joueur a trop de demandes en attente.',
        'This player has too many pending requests.',
    ],
    action: [400, null, 'Action inconnue.', 'Unknown action.'],
    not_friend: [403, null, 'Ce joueur n’est pas dans tes amis.', 'This player isn’t one of your friends.'],
    offline: ({ pseudo }) => [409, null, `${pseudo} n’est pas en ligne.`, `${pseudo} isn’t online.`],
    in_game: ({ pseudo }) => [409, null, `${pseudo} est en pleine partie.`, `${pseudo} is in the middle of a game.`],
    deck: [400, null, 'Deck invalide.', 'Invalid deck.'],
    hero: [400, null, 'Héros invalide.', 'Invalid hero.'],
};

/**
 * Crée les gestionnaires des amis.
 * @param {object} services Services du serveur.
 * @returns {object} Gestionnaires HTTP.
 */
export function createFriendsController(services) {
    async function handle(req, res, { auth }, action) {
        const result = await action(auth.u, await readBody(req));
        return sendResult(req, res, result.error ? result : { data: result.data ?? result }, FRIEND_ERRORS);
    }

    return {
        friends: (req, res, context) => handle(req, res, context, services.friend.friends),
        friend: (req, res, context) => handle(req, res, context, services.friend.friend),
        invite: (req, res, context) => handle(req, res, context, services.friend.invite),
        decline: (req, res, context) => handle(req, res, context, services.friend.decline),
    };
}
