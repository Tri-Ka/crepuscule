// Lecture et écriture de fichiers JSON, partagées par les repositories « json ».

import { readFileSync, renameSync, writeFileSync } from 'node:fs';

/**
 * Lit un fichier JSON.
 *
 * @param {string} file
 * @returns {*} Le contenu, ou null si le fichier est absent ou abîmé.
 */
export function readJsonFile(file) {
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch {
        return null;
    }
}

/**
 * Écrit un fichier JSON de façon atomique : on écrit à côté, puis on renomme.
 * Un arrêt brutal pendant l'écriture laisse donc l'ancien fichier intact.
 *
 * @param {string} file
 * @param {*} value
 */
export function writeJsonFile(file, value) {
    const temporary = `${file}.tmp`;

    writeFileSync(temporary, JSON.stringify(value));
    renameSync(temporary, file);
}
