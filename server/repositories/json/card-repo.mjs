// Cartes modifiées dans l'espace admin : un fichier JSON pour toutes les modifications et un dossier d'images.
//   DATA_DIR/cards/overrides.json   { [idCarte]: modification }   (forme : CardOverride, src/cards/overrides.ts)
//   DATA_DIR/cards/art/<id>.webp    illustration envoyée (grande)
//   DATA_DIR/cards/art/m/<id>.webp  la même, réduite pour téléphone
//   DATA_DIR/cards/labels.json      { [idCarte]: étiquettes }  (repères de l'admin, sans effet sur le jeu)
// Ces fichiers vivent avec les comptes : un déploiement (qui remplace dist/) ne les touche jamais.

import { mkdirSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/**
 * @param {string} dataDir
 * @returns {import('../index.mjs').CardRepo}
 */
export function createCardRepo(dataDir) {
    const directory = path.join(dataDir, 'cards');
    const artDirectory = path.join(directory, 'art');
    const overridesFile = path.join(directory, 'overrides.json');
    const labelsFile = path.join(directory, 'labels.json');

    mkdirSync(path.join(artDirectory, 'm'), { recursive: true });

    /** Chemin d'une illustration (grande ou réduite). */
    const artFile = (id, small) => path.join(artDirectory, small ? 'm' : '', `${id}.webp`);

    return {
        loadOverrides: async () => (await readJsonFile(overridesFile)) ?? {},

        saveOverrides: (overrides) => writeJsonFile(overridesFile, overrides),

        loadLabels: async () => (await readJsonFile(labelsFile)) ?? {},

        saveLabels: (labels) => writeJsonFile(labelsFile, labels),

        saveArt: async (id, { large, small }) => {
            await writeFile(artFile(id, false), large);
            await writeFile(artFile(id, true), small);
        },

        deleteArt: async (id) => {
            await rm(artFile(id, false), { force: true });
            await rm(artFile(id, true), { force: true });
        },
    };
}
