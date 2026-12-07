// Contrôleur des amis et invitations.
import { tr, send, readBody } from '../http/respond.mjs';

/** Traduit les erreurs du service des amis en réponse HTTP. */
function sendFriendResult(req, res, result) {
  if (!result.error) {
    return send(res, 200, result.data ?? result);
  }
  const pseudo = result.pseudo;
  const errors = {
    tries: [429, 'Trop d’essais, réessaie dans quelques minutes.', 'Too many tries, try again in a few minutes.'],
    code: [404, 'Aucun joueur avec ce code.', 'No player with that code.'],
    own_code: [400, 'C’est ton propre code.', 'That’s your own code.'],
    pseudo: [404, 'Aucun joueur avec ce pseudo.', 'No player with that username.'],
    no_request: [400, 'Pas de demande de ce joueur.', 'No request from this player.'],
    too_many_requests: [400, 'Ce joueur a trop de demandes en attente.', 'This player has too many pending requests.'],
    action: [400, 'Action inconnue.', 'Unknown action.'],
    not_friend: [403, 'Ce joueur n’est pas dans tes amis.', 'This player isn’t one of your friends.'],
    offline: [409, `${pseudo} n’est pas en ligne.`, `${pseudo} isn’t online.`],
    in_game: [409, `${pseudo} est en pleine partie.`, `${pseudo} is in the middle of a game.`],
    deck: [400, 'Deck invalide.', 'Invalid deck.'],
    hero: [400, 'Héros invalide.', 'Invalid hero.'],
  };
  const [status, fr, en] = errors[result.error];
  return send(res, status, { error: tr(req, fr, en) });
}


/** Crée le contrôleur des amis. @param {object} services Services. @returns {Function} Gestionnaire. */
export function createFriendsController(services) {
  return async (req, res, { route, auth }) => {
    const result = await services.friend[route](auth.u, await readBody(req));
    return sendFriendResult(req, res, result);
  };
}
