// Marqueurs : petits fichiers qui retiennent qu'une opération unique a déjà eu lieu (ex. une migration).

import { access, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * @param {string} dataDir
 * @returns {import('../index.mjs').FlagRepo}
 */
export function createFlagRepo(dataDir) {
    const fileOf = (name) => path.join(dataDir, name);

    return {
        has: async (name) => {
            try {
                await access(fileOf(name));
                return true;
            } catch {
                return false;
            }
        },
        set: (name) => writeFile(fileOf(name), new Date().toISOString()),
    };
}
