// Contrôleur des événements déclarés par le jeu.
import { tr, send, readBody } from '../http/respond.mjs';

/** Crée le contrôleur des événements. @param {object} services Services. @returns {Function} Gestionnaire. */
export function createEventsController(services) {
    return async (req, res, { auth }) => {
        const result = await services.event.clientEvent(auth.u, await readBody(req));
        if (result.error === 'unknown_card') {
            return send(res, 400, { error: tr(req, 'Carte inconnue.', 'Unknown card.') });
        }
        if (result.error === 'unknown_event') {
            return send(res, 400, { error: tr(req, 'Événement inconnu.', 'Unknown event.') });
        }
        return send(res, 200, result);
    };
}
