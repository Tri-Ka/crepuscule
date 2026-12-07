// Historique des sauvegardes : une copie avant chaque remplacement, DATA_DIR/saves/<pseudo>/<date>.json.
// Au plus une copie toutes les 10 minutes, les 60 dernières : une sauvegarde écrasée par erreur se retrouve ici.

import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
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

    function keep(user) {
        if (!user.save || !Object.keys(user.save).length) {
            return;
        }

        try {
            keepCopy(folderOf(root, user.pseudo), user);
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
 * @param {import('../../domain/types.mjs').User} user
 */
function keepCopy(folder, user) {
    mkdirSync(folder, { recursive: true });

    const copies = readdirSync(folder)
        .filter((file) => file.endsWith('.json'))
        .sort();
    const latest = copies.at(-1);

    if (latest && Date.now() - statSync(path.join(folder, latest)).mtimeMs < MIN_INTERVAL_MS) {
        return;
    }

    const name = `${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const copy = { ver: user.saveVer ?? 0, savedAt: user.savedAt ?? null, save: user.save };
    writeFileSync(path.join(folder, name), JSON.stringify(copy));

    const surplus = copies.length + 1 - MAX_COPIES;

    for (const file of copies.slice(0, Math.max(0, surplus))) {
        rmSync(path.join(folder, file), { force: true });
    }
}
