import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function createFlags(dataDir) {
    return {
        has: (name) => existsSync(path.join(dataDir, name)),
        set: (name) => writeFileSync(path.join(dataDir, name), new Date().toISOString()),
    };
}
