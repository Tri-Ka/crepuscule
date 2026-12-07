// Nettoyage des valeurs reçues du navigateur : on ne fait jamais confiance à leur type ni à leur taille.

/**
 * Texte tronqué (toute valeur absente devient une chaîne vide).
 *
 * @param {unknown} value
 * @param {number} [max=40] Longueur maximale gardée.
 * @returns {string}
 */
export function clip(value, max = 40) {
    return String(value ?? '').slice(0, max);
}

/**
 * Nombre entier arrondi, ou null si la valeur n'est pas un nombre.
 *
 * @param {unknown} value
 * @returns {number|null}
 */
export function toInteger(value) {
    const number = Number(value);

    return Number.isFinite(number) ? Math.round(number) : null;
}

/**
 * Lit un texte JSON sans jamais échouer.
 *
 * @param {string|undefined} text
 * @param {*} fallback Valeur renvoyée si le texte est absent ou abîmé.
 * @returns {*}
 */
export function parseJson(text, fallback) {
    try {
        return JSON.parse(text) ?? fallback;
    } catch {
        return fallback;
    }
}

/**
 * Borne une valeur entre un minimum et un maximum.
 *
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
