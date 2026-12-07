// Contrôleur de l'administration.
import { send, readBody } from '../http/respond.mjs';

/** Traduit les résultats du service d'administration en réponses HTTP. */
function sendAdminResult(res, result) {
  const errors = {
    account_missing: [404, 'Compte introuvable.'],
    self_role: [409, 'Tu ne peux pas te retirer le rôle admin.'],
    self_ban: [409, 'Tu ne peux pas te suspendre toi-même.'],
    self_delete: [409, 'Tu ne peux pas supprimer ton propre compte ici.'],
    password_invalid: [400, 'Mot de passe : au moins 6 caractères.'],
    gems_invalid: [400, 'Nombre de gemmes invalide (de 0 à 99 999 999, chiffres seulement).'],
    no_save: [409, 'Ce compte n’a pas encore de sauvegarde.'],
    unknown: [404, 'Inconnu.'],
  };
  if (result.error) {
    const [status, message] = errors[result.error];
    return send(res, status, { error: message });
  }
  return send(res, 200, result.data);
}


/** Crée le contrôleur d'administration. @param {object} services Services. @returns {Function} Gestionnaire. */
export function createAdminController(services) {
  return async (req, res, { route, auth, url }) => {
    if (req.method === 'GET') {
      const readers = {
        users: () => services.admin.users(),
        user: () => services.admin.user(url.searchParams.get('pseudo')),
        events: () => services.admin.events({
          type: url.searchParams.get('type'),
          pseudo: url.searchParams.get('pseudo'),
          offset: url.searchParams.get('offset'),
          limit: url.searchParams.get('limit'),
        }),
        stats: () => services.admin.stats(),
        campaign: () => services.admin.campaign(),
        challenges: () => services.admin.challenges(),
      };
      const reader = Object.hasOwn(readers, route) ? readers[route] : null;
      return sendAdminResult(res, reader ? await reader() : { error: 'unknown' });
    }
    if (req.method !== 'POST') {
      return send(res, 405, { error: 'Méthode.' });
    }
    const body = await readBody(req);
    return sendAdminResult(res, await services.admin.action(route, auth.u, body, req.headers.authorization));
  };
}
