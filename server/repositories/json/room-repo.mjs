// Salons des parties en ligne : un fichier JSON par salon, DATA_DIR/rooms/<code>.json, gardés aussi en mémoire.
// Les salons sont lus très souvent (attente longue des deux joueurs) : la mémoire évite de relire le disque,
// et tous les appelants partagent le même objet pour un même salon.

import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/** @implements {import('../index.mjs').RoomRepo} */
export class JsonRoomRepo {
    /** Salons déjà lus ou écrits, par code. @type {Map<string, object>} */
    #inMemory = new Map();

    /**
     * @param {string} dataDir
     */
    constructor(dataDir) {
        this.directory = path.join(dataDir, 'rooms');
        mkdirSync(this.directory, { recursive: true });
    }

    get(code) {
        if (!this.#inMemory.has(code)) {
            const room = readJsonFile(this.#fileOf(code));

            if (!room) {
                return null;
            }
            this.#inMemory.set(code, room);
        }

        return this.#inMemory.get(code);
    }

    save(room) {
        this.#inMemory.set(room.code, room);
        writeJsonFile(this.#fileOf(room.code), room);
    }

    delete(code) {
        this.#inMemory.delete(code);
        rmSync(this.#fileOf(code), { force: true });
    }

    #fileOf(code) {
        return path.join(this.directory, `${code}.json`);
    }
}
