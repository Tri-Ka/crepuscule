// Salons des parties en ligne : un fichier JSON par salon, DATA_DIR/rooms/<code>.json, gardés aussi en mémoire.
// Les salons sont lus très souvent (attente longue des deux joueurs) : la mémoire évite de relire le disque,
// et tous les appelants partagent le même objet pour un même salon.

import { mkdirSync } from 'node:fs';
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/** @implements {import('../index.mjs').RoomRepo} */
export class JsonRoomRepo {
    /** Salons déjà lus ou écrits, par code ; null = en cours de suppression. @type {Map<string, object|null>} */
    #inMemory = new Map();

    /**
     * @param {string} dataDir
     */
    constructor(dataDir) {
        this.directory = path.join(dataDir, 'rooms');
        mkdirSync(this.directory, { recursive: true });
    }

    async get(code) {
        if (this.#inMemory.has(code)) {
            return this.#inMemory.get(code);
        }

        const room = await readJsonFile(this.#fileOf(code));

        if (!room) {
            return null;
        }

        // un autre appel a pu charger ou créer ce salon pendant la lecture : on garde le sien
        if (!this.#inMemory.has(code)) {
            this.#inMemory.set(code, room);
        }

        return this.#inMemory.get(code);
    }

    async save(room) {
        this.#inMemory.set(room.code, room);
        await writeJsonFile(this.#fileOf(room.code), room);
    }

    async delete(code) {
        // marqueur pendant l'effacement : une lecture simultanée ne doit pas recharger le fichier qui disparaît
        this.#inMemory.set(code, null);
        await rm(this.#fileOf(code), { force: true });

        if (this.#inMemory.get(code) === null) {
            this.#inMemory.delete(code);
        }
    }

    async codes() {
        const files = await readdir(this.directory).catch(() => []);

        return files.filter((file) => file.endsWith('.json')).map((file) => file.slice(0, -'.json'.length));
    }

    #fileOf(code) {
        return path.join(this.directory, `${code}.json`);
    }
}
