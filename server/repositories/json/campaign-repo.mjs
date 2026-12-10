// Campagnes réglées depuis l'espace admin (retouches des campagnes du code et campagnes créées) et leurs images.
//   DATA_DIR/campaigns/campaigns.json   { [idCampagne]: CampaignDef }  (forme : src/campaign-defs.ts)
//   DATA_DIR/cards/art/story/<clé>.webp images, servies sous art/custom/story/ (comme les illustrations de cartes)
//   DATA_DIR/cards/art/voix/<fichier>   sons des textes (mp3 ou ogg), servis sous art/custom/voix/
// Ces fichiers vivent avec les comptes : un déploiement (qui remplace dist/) ne les touche jamais.

import { mkdirSync } from 'node:fs';
import { rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/**
 * @param {string} dataDir
 * @returns {import('../index.mjs').CampaignRepo}
 */
export function createCampaignRepo(dataDir) {
    const directory = path.join(dataDir, 'campaigns');
    const file = path.join(directory, 'campaigns.json');
    const artDirectory = path.join(dataDir, 'cards', 'art', 'story');
    const artFile = (key) => path.join(artDirectory, `${key}.webp`);
    const soundDirectory = path.join(dataDir, 'cards', 'art', 'voix');

    mkdirSync(directory, { recursive: true });
    mkdirSync(artDirectory, { recursive: true });
    mkdirSync(soundDirectory, { recursive: true });

    return {
        load: async () => (await readJsonFile(file)) ?? {},

        save: (campaigns) => writeJsonFile(file, campaigns),

        saveArt: (key, image) => writeFile(artFile(key), image),

        deleteArt: (key) => rm(artFile(key), { force: true }),

        saveSound: (file, sound) => writeFile(path.join(soundDirectory, file), sound),

        deleteSound: (file) => rm(path.join(soundDirectory, file), { force: true }),
    };
}
