// Historique des sauvegardes : une copie avant chaque remplacement, DATA_DIR/saves/<pseudo>/<date>.json.
// Au plus une copie toutes les 10 minutes, les 60 dernières : une sauvegarde écrasée par erreur se retrouve ici.

import { mkdirSync } from 'node:fs';
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const MIN_INTERVAL_MS = 10 * 60_000;
const MAX_COPIES = 60;

/**
 * @param {string} dataDir
 * @returns {import('../index.mjs').SaveHistoryRepo}
 */
export function createSaveHistoryRepo(dataDir) {
    const root = path.join(dataDir, 'saves');
    mkdirSync(root, { recursive: true });

    async function keep(user) {
        if (!user.save || !Object.keys(user.save).length) {
            return;
        }

        // copie figée TOUT DE SUITE : l'appelant remplace la sauvegarde juste après cet appel
        const copy = JSON.stringify({ ver: user.saveVer ?? 0, savedAt: user.savedAt ?? null, save: user.save });

        try {
            await keepCopy(folderOf(root, user.pseudo), copy);
        } catch {
            // l'historique ne doit jamais bloquer une sauvegarde
        }
    }

    return { keep };
}

/**
 * Dossier des copies d'un joueur (nom de dossier sans caractères spéciaux).
 *
 * @param {string} root
 * @param {string} pseudo
 * @returns {string}
 */
function folderOf(root, pseudo) {
    const safeName = String(pseudo)
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '_');

    return path.join(root, safeName);
}

/**
 * Écrit une copie si la précédente a plus de 10 minutes, puis retire les plus anciennes.
 *
 * @param {string} folder
 * @param {string} copy  Contenu JSON de la copie.
 */
async function keepCopy(folder, copy) {
    await mkdir(folder, { recursive: true });

    const copies = (await readdir(folder)).filter((file) => file.endsWith('.json')).sort();
    const latest = copies.at(-1);

    if (latest && (await isRecent(path.join(folder, latest)))) {
        return;
    }

    const name = `${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    await writeFile(path.join(folder, name), copy);

    const surplus = copies.length + 1 - MAX_COPIES;

    for (const file of copies.slice(0, Math.max(0, surplus))) {
        await rm(path.join(folder, file), { force: true });
    }
}

/**
 * La copie a-t-elle moins de 10 minutes ?
 *
 * @param {string} file
 * @returns {Promise<boolean>}
 */
async function isRecent(file) {
    const { mtimeMs } = await stat(file);

    return Date.now() - mtimeMs < MIN_INTERVAL_MS;
}
