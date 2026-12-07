// Contrôleur des salons de jeu.
import { tr, send, readBody } from '../http/respond.mjs';

/** Traduit les résultats du service des salons en réponses HTTP. */
function sendRoomResult(req, res, result) {
  if (!result.error) {
    return send(res, 200, result.data);
  }
  const errors = {
    unavailable: [404, 'Cette partie n’est plus disponible.', 'This game is no longer available.'],
    invitation: [403, 'Invitation introuvable.', 'Invitation not found.'],
    deck: [400, 'Deck invalide.', 'Invalid deck.'],
    hero: [400, 'Héros invalide.', 'Invalid hero.'],
    code_missing: [404, 'Aucune partie avec ce code.', 'No game with that code.'],
    already_started: [409, 'Cette partie a déjà commencé.', 'This game has already started.'],
    missing: [404, 'Partie introuvable.', 'Game not found.'],
    mulligan_started: [409, 'La partie a déjà commencé.', 'The game has already started.'],
    emote: [400, 'Émote refusée.', 'Emote refused.'],
    emote_rate: [429, 'Doucement !', 'Easy there!'],
    cancel: [409, 'Impossible d’annuler.', 'Can’t cancel.'],
    game_over: [409, 'Partie terminée.', 'Game over.'],
    not_turn: [409, 'Ce n’est pas ton tour.', 'It’s not your turn.'],
    timeout: [409, 'Temps écoulé : ton tour est fini.', 'Time’s up: your turn is over.'],
    out_of_sync: [409, 'Désynchronisé.', 'Out of sync.'],
    move: [400, 'Coup refusé.', 'Move refused.'],
    unknown: [404, 'Inconnu.', 'Unknown.'],
  };
  const [status, fr, en] = errors[result.error];
  const body = { error: tr(req, fr, en) };
  if (result.version !== undefined) {
    body.version = result.version;
  }
  return send(res, status, body);
}


/** Crée le contrôleur des salons. @param {object} services Services. @returns {Function} Gestionnaire. */
export function createRoomsController(services) {
  return async (req, res, { route, auth, url, matched }) => {
    const room = services.room;
    if (matched && ['prepare', 'create', 'join'].includes(route)) {
      return sendRoomResult(req, res, await room[route](auth.u, await readBody(req)));
    }
    const code = url.searchParams.get('code') ?? '';
    let input = {};
    if (matched && route === 'state') {
      input = { v: url.searchParams.get('v') ?? -1, e: url.searchParams.get('e') ?? -1 };
    } else if (matched && route !== 'cancel') {
      const found = await room.findRoom(auth.u, code);
      if (!found) {
        return sendRoomResult(req, res, { error: 'missing' });
      }
      input = await readBody(req);
    }
    return sendRoomResult(req, res, await room.operate(matched ? route : '', auth.u, code, input));
  };
}
