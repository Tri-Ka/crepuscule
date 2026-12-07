// Comptes des joueurs : un fichier JSON par compte, DATA_DIR/users/<pseudo en minuscules>.json.
//
// UN SEUL OBJET PAR COMPTE : un compte lu reste en mémoire et chaque get() du même pseudo renvoie le même objet.
// Deux requêtes qui modifient le même compte en même temps (deux amis qui s'acceptent, une partie qui finit
// pendant une sauvegarde…) changent donc le même objet : aucune ne peut effacer le travail de l'autre.
// Les comptes inutilisés depuis 30 minutes sont oubliés pour que la mémoire ne grossisse pas sans fin.
//
// MODIFICATION DE L'EXTÉRIEUR : un outil peut changer un fichier pendant que le serveur tourne (ex. role.mjs).
// À chaque get(), la date du fichier est comparée à celle que l'on connaît ; si elle a changé, le contenu
// du fichier est recopié DANS l'objet en mémoire (le même objet reste partagé par toutes les requêtes).
//
// Les recherches par e-mail et par code d'ami passent par deux index en mémoire, construits à la première utilisation.

import { mkdir, readdir, rm, stat } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pseudoKey } from '../../domain/pseudo.mjs';
import { readJsonFile, writeJsonFile } from './json-file.mjs';

/** @typedef {import('../../domain/types.mjs').User} User */

/** Un compte inutilisé depuis ce délai quitte la mémoire. */
const FORGET_AFTER_MS = 30 * 60_000;

const SWEEP_EVERY_MS = 5 * 60_000;

/** @implements {import('../index.mjs').UserRepo} */
export class JsonUserRepo {
    /**
     * Comptes en mémoire, par clé (pseudo en minuscules).
     * mtimeMs : date du fichier quand on l'a lu ou écrit ; writes : écritures en cours (date pas encore connue).
     *
     * @type {Map<string, { user: User, usedAt: number, mtimeMs: number|null, writes: number }>}
     */
    #loaded = new Map();

    /** Lectures en cours, par clé : deux get() simultanés du même compte attendent la même lecture. */
    #reading = new Map();

    /** Comptes en cours de suppression : une lecture simultanée ne doit pas recharger le fichier qui disparaît. */
    #deleting = new Set();

    /** Index « adresse e-mail → pseudo » (null tant qu'il n'a pas servi). @type {Promise<Map<string, string>>|null} */
    #emailIndex = null;

    /** Index « code d'ami → pseudo » (null tant qu'il n'a pas servi). @type {Promise<Map<string, string>>|null} */
    #friendCodeIndex = null;

    /**
     * @param {string} dataDir
     */
    constructor(dataDir) {
        this.directory = path.join(dataDir, 'users');
        mkdirSync(this.directory, { recursive: true });

        setInterval(() => this.#forgetUnused(), SWEEP_EVERY_MS).unref();
    }

    async get(pseudo) {
        const key = pseudoKey(pseudo);
        if (this.#deleting.has(key)) {
            return null;
        }

        const entry = this.#loaded.get(key);

        if (entry) {
            entry.usedAt = Date.now();
            await this.#catchUpWithFile(key, entry);
            return entry.user;
        }

        if (!this.#reading.has(key)) {
            this.#reading.set(key, this.#load(key));
        }

        return this.#reading.get(key);
    }

    /**
     * Tous les comptes. Ceux déjà en mémoire sont rendus tels quels (même objet que get()),
     * les autres sont lus sans être gardés : la liste sert surtout à lire (classement, admin).
     */
    async list() {
        await mkdir(this.directory, { recursive: true });

        const files = (await readdir(this.directory)).filter((file) => file.endsWith('.json'));
        const users = await Promise.all(files.map((file) => this.#listed(file)));

        return users.filter(Boolean);
    }

    async save(user) {
        const key = pseudoKey(user.pseudo);
        const entry = this.#remember(key, user);

        if (user.email) {
            (await this.#byEmail()).set(user.email, user.pseudo);
        }
        if (user.friendCode) {
            (await this.#byFriendCode()).set(user.friendCode, user.pseudo);
        }

        entry.writes++;

        try {
            await writeJsonFile(this.#fileOfKey(key), user);
            entry.mtimeMs = await this.#mtimeOf(key);
        } finally {
            entry.writes--;
        }
    }

    async getByEmail(email) {
        const pseudo = (await this.#byEmail()).get(email);
        const user = pseudo ? await this.get(pseudo) : null;

        // l'index peut être en retard (adresse changée, compte supprimé) : on revérifie sur le compte lui-même
        return user && user.email === email ? user : null;
    }

    async pseudoByFriendCode(code) {
        return (await this.#byFriendCode()).get(code);
    }

    async delete(pseudo) {
        const key = pseudoKey(pseudo);

        this.#deleting.add(key);
        this.#loaded.delete(key);

        try {
            await rm(this.#fileOf(pseudo));
        } finally {
            this.#deleting.delete(key);
        }
    }

    // ---------- mémoire ----------

    /** Le compte s'il est en mémoire (et note qu'il vient de servir), sinon null. */
    #remembered(key) {
        const entry = this.#loaded.get(key);

        if (!entry) {
            return null;
        }

        entry.usedAt = Date.now();
        return entry.user;
    }

    /** Garde le compte en mémoire (ou met à jour son entrée) et rend l'entrée. */
    #remember(key, user, mtimeMs = null) {
        const entry = this.#loaded.get(key);

        if (entry && entry.user === user) {
            entry.usedAt = Date.now();
            return entry;
        }

        const fresh = { user, usedAt: Date.now(), mtimeMs, writes: 0 };
        this.#loaded.set(key, fresh);

        return fresh;
    }

    /**
     * Si le fichier a été modifié par un autre programme depuis notre dernière lecture ou écriture,
     * recopie son contenu dans l'objet en mémoire.
     */
    async #catchUpWithFile(key, entry) {
        if (entry.writes > 0) {
            return; // notre propre écriture est en cours : le fichier va changer, c'est normal
        }

        const mtimeMs = await this.#mtimeOf(key);
        if (mtimeMs === null || mtimeMs === entry.mtimeMs || entry.writes > 0) {
            return;
        }

        const onDisk = await readJsonFile(this.#fileOfKey(key));
        if (onDisk && entry.writes === 0) {
            replaceContent(entry.user, onDisk);
            entry.mtimeMs = mtimeMs;
        }
    }

    /** Date de dernière modification du fichier du compte, ou null s'il n'existe pas. */
    async #mtimeOf(key) {
        try {
            return (await stat(this.#fileOfKey(key))).mtimeMs;
        } catch {
            return null;
        }
    }

    /** Lit un compte sur le disque et le garde en mémoire. */
    async #load(key) {
        try {
            // date prise AVANT la lecture : si le fichier change pendant, le prochain get() le verra
            const mtimeMs = await this.#mtimeOf(key);
            const user = await readJsonFile(this.#fileOfKey(key));

            // un save() a pu passer pendant la lecture (c'est lui qui a raison), ou une suppression
            const already = this.#remembered(key);
            if (already) {
                return already;
            }
            if (this.#deleting.has(key)) {
                return null;
            }

            if (user) {
                this.#remember(key, user, mtimeMs);
            }

            return user;
        } finally {
            this.#reading.delete(key);
        }
    }

    /** Un compte pour list() : l'objet en mémoire s'il existe, sinon une lecture du fichier. */
    async #listed(file) {
        const key = decodeURIComponent(file.slice(0, -'.json'.length));
        const loaded = this.#loaded.get(key);

        return loaded ? loaded.user : readJsonFile(path.join(this.directory, file));
    }

    #forgetUnused() {
        const limit = Date.now() - FORGET_AFTER_MS;

        for (const [key, entry] of this.#loaded) {
            if (entry.usedAt < limit) {
                this.#loaded.delete(key);
            }
        }
    }

    // ---------- fichiers et index ----------

    #fileOf(pseudo) {
        return this.#fileOfKey(pseudoKey(pseudo));
    }

    #fileOfKey(key) {
        return path.join(this.directory, `${encodeURIComponent(key)}.json`);
    }

    // on garde la promesse (et non le résultat) : deux appels simultanés attendent la même construction

    #byEmail() {
        this.#emailIndex ??= this.#buildIndex('email');
        return this.#emailIndex;
    }

    #byFriendCode() {
        this.#friendCodeIndex ??= this.#buildIndex('friendCode');
        return this.#friendCodeIndex;
    }

    /** Index « valeur d'un champ → pseudo », construit en lisant tous les comptes. */
    async #buildIndex(field) {
        const index = new Map();

        for (const user of await this.list()) {
            if (user[field]) {
                index.set(user[field], user.pseudo);
            }
        }

        return index;
    }
}

/**
 * Remplace tout le contenu d'un objet par celui d'un autre, en gardant l'objet lui-même
 * (les requêtes en cours qui le tiennent voient le nouveau contenu).
 *
 * @param {object} target
 * @param {object} source
 */
function replaceContent(target, source) {
    for (const field of Object.keys(target)) {
        if (!(field in source)) {
            delete target[field];
        }
    }

    Object.assign(target, source);
}
