// Fuseau horaire du joueur, envoyé par le jeu à chaque requête (en-tête X-Tz : Date.getTimezoneOffset, en minutes).
// Il sert à savoir quel jour c'est pour lui : ses quêtes du jour changent à SON minuit.

/** Décalages possibles sur Terre : de UTC−12 h à UTC+14 h. */
const MIN_OFFSET = -14 * 60;
const MAX_OFFSET = 12 * 60;

/**
 * Lit le décalage envoyé par le jeu.
 *
 * @param {unknown} header
 * @returns {number|null}  Minutes (comme Date.getTimezoneOffset), ou null s'il est absent ou impossible.
 */
export function readTimezone(header) {
    const offset = Number(header);

    return header !== undefined &&
        header !== '' &&
        Number.isInteger(offset) &&
        offset >= MIN_OFFSET &&
        offset <= MAX_OFFSET
        ? offset
        : null;
}

/**
 * Note le fuseau du joueur sur son compte (enregistré avec le compte à sa prochaine écriture).
 *
 * @param {import('./types.mjs').User} user
 * @param {unknown} header
 */
export function noteTimezone(user, header) {
    const offset = readTimezone(header);

    if (offset !== null) {
        user.tz = offset;
    }
}
