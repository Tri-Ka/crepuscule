// Textes du jeu corrigés depuis l'espace admin.
//   DATA_DIR/texts/patches.json   { [idTexte]: correction }  (forme : TextPatch, services/text-service.mjs)
//   DATA_DIR/texts/versions.json  { [idTexte]: { key, x } }  version du code de chaque texte (x augmente quand
//                                 le texte change dans le code)
// Le catalogue des textes du code (dist/textes.json) est écrit à chaque construction du site.
// Ces fichiers vivent avec les comptes : un déploiement (qui remplace dist/) ne les touche jamais.

import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/**
 * @param {string} dataDir
 * @param {string} distDir
 * @returns {import('../index.mjs').TextRepo}
 */
export function createTextRepo(dataDir, distDir) {
    const directory = path.join(dataDir, 'texts');
    const patchesFile = path.join(directory, 'patches.json');
    const versionsFile = path.join(directory, 'versions.json');

    mkdirSync(directory, { recursive: true });

    return {
        loadCatalog: async () => (await readJsonFile(path.join(distDir, 'textes.json'))) ?? [],

        loadPatches: async () => (await readJsonFile(patchesFile)) ?? {},

        savePatches: (patches) => writeJsonFile(patchesFile, patches),

        loadVersions: async () => (await readJsonFile(versionsFile)) ?? {},

        saveVersions: (versions) => writeJsonFile(versionsFile, versions),
    };
}
