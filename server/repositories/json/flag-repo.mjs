// Marqueurs : petits fichiers qui retiennent qu'une opération unique a déjà eu lieu (ex. une migration).

import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * @param {string} dataDir
 * @returns {import('../index.mjs').FlagRepo}
 */
export function createFlagRepo(dataDir) {
    const fileOf = (name) => path.join(dataDir, name);

    return {
        has: (name) => existsSync(fileOf(name)),
        set: (name) => writeFileSync(fileOf(name), new Date().toISOString()),
    };
}
