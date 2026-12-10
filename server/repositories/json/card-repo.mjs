// Cartes modifiées dans l'espace admin : un fichier JSON pour toutes les modifications et un dossier d'images.
//   DATA_DIR/cards/overrides.json   { [idCarte]: modification }   (forme : CardOverride, src/cards/overrides.ts)
//   DATA_DIR/cards/art/<id>.webp    illustration envoyée (grande)
//   DATA_DIR/cards/art/m/<id>.webp  la même, réduite pour téléphone
//   DATA_DIR/cards/labels.json      { [idCarte]: étiquettes }  (repères de l'admin, sans effet sur le jeu)
//   DATA_DIR/cards/visuals.json     { [clé]: version }  visuels du jeu remplacés (emblèmes, dos ; src/visuals.ts)
//   DATA_DIR/cards/art/ui/<clé>.webp  image envoyée pour ce visuel (portraits de héros compris : heros_<id>, avatar_<id>)
//   DATA_DIR/cards/factions.json    { [peuple]: fiche }  peuples modifiés (forme : FactionData, src/faction-data.ts)
//   DATA_DIR/cards/art/fonts/<peuple>.<format>  police envoyée pour un peuple
//   DATA_DIR/cards/heroes.json      { [idHéros]: fiche }  héros modifiés ou créés (forme : HeroData, src/hero-data.ts)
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
    const visualsFile = path.join(directory, 'visuals.json');
    const heroesFile = path.join(directory, 'heroes.json');
    const factionsFile = path.join(directory, 'factions.json');
    const framesFile = path.join(directory, 'frames.json');
    const challengesFile = path.join(directory, 'challenges.json');
    const fontDirectory = path.join(artDirectory, 'fonts');

    mkdirSync(path.join(artDirectory, 'm'), { recursive: true });
    mkdirSync(path.join(artDirectory, 'ui'), { recursive: true });
    mkdirSync(path.join(artDirectory, 'site'), { recursive: true });
    mkdirSync(path.join(artDirectory, 'fonts'), { recursive: true });

    /** Chemin de l'image d'un visuel remplacé. */
    const visualFile = (key) => path.join(artDirectory, 'ui', `${key}.webp`);

    /** Chemin d'une illustration (grande ou réduite). */
    const artFile = (id, small) => path.join(artDirectory, small ? 'm' : '', `${id}.webp`);

    return {
        loadOverrides: async () => (await readJsonFile(overridesFile)) ?? {},

        saveOverrides: (overrides) => writeJsonFile(overridesFile, overrides),

        loadLabels: async () => (await readJsonFile(labelsFile)) ?? {},

        saveLabels: (labels) => writeJsonFile(labelsFile, labels),

        loadFactions: async () => (await readJsonFile(factionsFile)) ?? {},

        loadFrames: async () => (await readJsonFile(framesFile)) ?? {},

        saveFrames: (frames) => writeJsonFile(framesFile, frames),
        loadChallenges: async () => (await readJsonFile(challengesFile)) ?? {},
        saveChallenges: (challenges) => writeJsonFile(challengesFile, challenges),

        saveFactions: (factions) => writeJsonFile(factionsFile, factions),

        /** Police d'un peuple : remplace les autres formats déjà envoyés pour lui. */
        saveFont: async (id, ext, buffer) => {
            for (const other of ['woff2', 'ttf', 'otf'])
                await rm(path.join(fontDirectory, `${id}.${other}`), { force: true });
            await writeFile(path.join(fontDirectory, `${id}.${ext}`), buffer);
        },

        deleteFont: async (id) => {
            for (const ext of ['woff2', 'ttf', 'otf'])
                await rm(path.join(fontDirectory, `${id}.${ext}`), { force: true });
        },

        loadHeroes: async () => (await readJsonFile(heroesFile)) ?? {},

        saveHeroes: (heroes) => writeJsonFile(heroesFile, heroes),

        loadVisuals: async () => (await readJsonFile(visualsFile)) ?? {},

        saveVisuals: (visuals) => writeJsonFile(visualsFile, visuals),

        saveVisual: (key, image) => writeFile(visualFile(key), image),

        deleteVisual: (key) => rm(visualFile(key), { force: true }),

        /** Icône du site (PNG) qui remplace art/<nom>.png du jeu. */
        saveSiteIcon: (name, image) => writeFile(path.join(artDirectory, 'site', `${name}.png`), image),

        deleteSiteIcon: (name) => rm(path.join(artDirectory, 'site', `${name}.png`), { force: true }),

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
