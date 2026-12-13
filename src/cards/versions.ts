// FICHIER GÉNÉRÉ par outils/versions-cartes.ts : version du code de chaque carte (le « x » de « x.y »).
// Une carte absente est en version 1.

/** id → version des règles de la carte dans le code (au-delà de 1). */
const VERSIONS: Record<string, number> = {

};

/**
 * Version des règles d'une carte dans le code.
 *
 * @param {string} id
 * @returns {number}
 */
export function codeVersion(id: string): number {
    return VERSIONS[id] ?? 1;
}
