// Constructeurs des résultats renvoyés par les services (voir ServiceResult dans types.mjs).

/**
 * Succès : `data` devient le corps de la réponse.
 *
 * @param {object} data
 * @returns {import('./types.mjs').ServiceResult}
 */
export function ok(data) {
    return { data };
}

/**
 * Échec : le contrôleur traduit `code` en statut HTTP et en message.
 *
 * @param {string} code    Clé de la table d'erreurs du contrôleur.
 * @param {object} [extra] Champs ajoutés tels quels à la réponse (ex. la version actuelle).
 * @param {object} [params] Valeurs insérées dans le message (ex. un pseudo).
 * @returns {import('./types.mjs').ServiceResult}
 */
export function fail(code, extra, params) {
    return { error: code, extra, params };
}
