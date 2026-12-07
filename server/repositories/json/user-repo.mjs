// Comptes des joueurs : un fichier JSON par compte, DATA_DIR/users/<pseudo en minuscules>.json.
// Les recherches par e-mail et par code d'ami passent par deux index en mémoire, construits à la première utilisation.

import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pseudoKey } from '../../domain/pseudo.mjs';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/** @typedef {import('../../domain/types.mjs').User} User */

/** @implements {import('../index.mjs').UserRepo} */
export class JsonUserRepo {
    /** Index « adresse e-mail → pseudo » (null tant qu'il n'a pas servi). @type {Map<string, string>|null} */
    #emailIndex = null;

    /** Index « code d'ami → pseudo » (null tant qu'il n'a pas servi). @type {Map<string, string>|null} */
    #friendCodeIndex = null;

    /**
     * @param {string} dataDir
     */
    constructor(dataDir) {
        this.directory = path.join(dataDir, 'users');
        mkdirSync(this.directory, { recursive: true });
    }

    get(pseudo) {
        return readJsonFile(this.#fileOf(pseudo));
    }

    list() {
        return readdirSync(this.directory)
            .filter((file) => file.endsWith('.json'))
            .map((file) => readJsonFile(path.join(this.directory, file)))
            .filter(Boolean);
    }

    save(user) {
        writeJsonFile(this.#fileOf(user.pseudo), user);

        if (user.email) {
            this.#byEmail().set(user.email, user.pseudo);
        }
        if (user.friendCode) {
            this.#byFriendCode().set(user.friendCode, user.pseudo);
        }
    }

    getByEmail(email) {
        const pseudo = this.#byEmail().get(email);
        const user = pseudo ? this.get(pseudo) : null;

        // l'index peut être en retard (adresse changée, compte supprimé) : on revérifie sur le compte lui-même
        return user && user.email === email ? user : null;
    }

    pseudoByFriendCode(code) {
        return this.#byFriendCode().get(code);
    }

    delete(pseudo) {
        rmSync(this.#fileOf(pseudo));
    }

    // ---------- aides internes ----------

    #fileOf(pseudo) {
        return path.join(this.directory, `${encodeURIComponent(pseudoKey(pseudo))}.json`);
    }

    #byEmail() {
        this.#emailIndex ??= this.#buildIndex('email');
        return this.#emailIndex;
    }

    #byFriendCode() {
        this.#friendCodeIndex ??= this.#buildIndex('friendCode');
        return this.#friendCodeIndex;
    }

    /** Index « valeur d'un champ → pseudo », construit en lisant tous les comptes. */
    #buildIndex(field) {
        const index = new Map();

        for (const user of this.list()) {
            if (user[field]) {
                index.set(user[field], user.pseudo);
            }
        }

        return index;
    }
}
