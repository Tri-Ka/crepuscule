// Normalisation commune des pseudos.
/**
 * Normalise un pseudo pour les comparaisons.
 * @param {string} pseudo Pseudo à normaliser.
 * @returns {string} Pseudo normalisé.
 */
export const keyOf = (pseudo) => pseudo.normalize('NFC').toLowerCase();
