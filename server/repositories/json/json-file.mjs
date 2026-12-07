// Lecture et écriture de fichiers JSON, partagées par les repositories « json ».
// Tout est asynchrone : le serveur continue de répondre aux autres joueurs pendant qu'un fichier est lu ou écrit.

import { readFile, rename, writeFile } from 'node:fs/promises';

/**
 * Écritures en cours, par fichier : deux écritures du même fichier passent l'une après l'autre
 * (sinon elles se disputeraient le même fichier temporaire).
 *
 * @type {Map<string, Promise<void>>}
 */
const pendingWrites = new Map();

/**
 * Lit un fichier JSON.
 *
 * @param {string} file
 * @returns {Promise<*>} Le contenu, ou null si le fichier est absent ou abîmé.
 */
export async function readJsonFile(file) {
    try {
        return JSON.parse(await readFile(file, 'utf8'));
    } catch {
        return null;
    }
}

/**
 * Écrit un fichier JSON de façon atomique : on écrit à côté, puis on renomme.
 * Un arrêt brutal pendant l'écriture laisse donc l'ancien fichier intact.
 *
 * Le contenu est figé tout de suite (au moment de l'appel), même si l'écriture attend la précédente.
 *
 * @param {string} file
 * @param {*} value
 * @returns {Promise<void>}
 */
export function writeJsonFile(file, value) {
    const content = JSON.stringify(value);
    const previous = pendingWrites.get(file) ?? Promise.resolve();

    const current = previous.catch(() => {}).then(() => writeAtomically(file, content));

    pendingWrites.set(file, current);
    current.finally(() => forgetIfLast(file, current)).catch(() => {});

    return current;
}

/**
 * Écrit le texte dans un fichier temporaire puis le renomme à la place du vrai fichier.
 *
 * @param {string} file
 * @param {string} content
 */
async function writeAtomically(file, content) {
    const temporary = `${file}.tmp`;

    await writeFile(temporary, content);
    await rename(temporary, file);
}

/**
 * Oublie l'écriture terminée, sauf si une autre a été demandée entre-temps.
 *
 * @param {string} file
 * @param {Promise<void>} finished
 */
function forgetIfLast(file, finished) {
    if (pendingWrites.get(file) === finished) {
        pendingWrites.delete(file);
    }
}
