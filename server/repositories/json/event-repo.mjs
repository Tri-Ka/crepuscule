// Journal des événements : une ligne JSON par événement, un fichier par mois, DATA_DIR/logs/AAAA-MM.jsonl.
//   { at: ISO, type, pseudo, ...détails }
// Types : register, login, login_fail, session (reprise d'une session au lancement), logout,
//         email / email_ok (adresse changée / confirmée), mail / mail_fail (code envoyé ou non), forgot, recover,
//         recover_fail, password, secret, game (partie finie), pack, sell, quest, badge, gift, invite, admin.
// Ce repository ne fait que stocker et relire : les bilans sont calculés par services/stats-service.mjs.

import { mkdirSync } from 'node:fs';
import { appendFile, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pseudoKey } from '../../domain/pseudo.mjs';

const MONTH_FILE = /^\d{4}-\d{2}\.jsonl$/;

/**
 * @param {string} dataDir
 * @returns {import('../index.mjs').EventRepo}
 */
export function createEventRepo(dataDir) {
    const directory = path.join(dataDir, 'logs');
    mkdirSync(directory, { recursive: true });

    /** Écritures du journal, l'une après l'autre : les lignes restent dans l'ordre des événements. */
    let writing = Promise.resolve();

    function log(type, pseudo, details = {}) {
        const at = new Date().toISOString();
        const line = JSON.stringify({ at, type, pseudo, ...details });
        const file = path.join(directory, `${at.slice(0, 7)}.jsonl`);

        writing = writing
            .then(() => appendFile(file, `${line}\n`))
            .catch((error) => {
                console.error('journal :', error?.message ?? error);
            });

        return writing;
    }

    const scan = (visit, options) => scanNewestFirst(directory, visit, options);

    return {
        log,
        scan,
        query: (filters) => queryPage(scan, filters),
        listOldestFirst: (type) => listOldestFirst(directory, type),
    };
}

/**
 * Fichiers mensuels, le plus récent d'abord.
 *
 * @param {string} directory
 * @returns {Promise<string[]>}
 */
async function monthFiles(directory) {
    try {
        const files = await readdir(directory);

        return files
            .filter((file) => MONTH_FILE.test(file))
            .sort()
            .reverse();
    } catch {
        return [];
    }
}

/**
 * Événements d'un fichier mensuel, dans l'ordre d'écriture (les lignes abîmées sont ignorées).
 *
 * @param {string} file
 * @returns {Promise<object[]>}
 */
async function readMonth(file) {
    const events = [];

    for (const line of (await readFile(file, 'utf8')).split('\n')) {
        if (!line) {
            continue;
        }

        try {
            events.push(JSON.parse(line));
        } catch {
            // ligne abîmée : ignorée
        }
    }

    return events;
}

/**
 * Parcourt les événements du plus récent au plus ancien. `visit` renvoie false pour arrêter.
 *
 * @param {string} directory
 * @param {(event: object) => boolean|void} visit
 * @param {{ since?: string }} [options] since : date ISO, les événements plus anciens sont ignorés.
 */
async function scanNewestFirst(directory, visit, { since } = {}) {
    for (const file of await monthFiles(directory)) {
        if (since && file.slice(0, 7) < since.slice(0, 7)) {
            return;
        }

        const events = await readMonth(path.join(directory, file));

        for (let i = events.length - 1; i >= 0; i--) {
            if (since && events[i].at < since) {
                continue;
            }
            if (visit(events[i]) === false) {
                return;
            }
        }
    }
}

/**
 * Une page d'événements filtrés (du plus récent au plus ancien) et le nombre total qui correspondent.
 *
 * @param {Function} scan
 * @param {{ pseudo?: string, types?: string[], offset?: number, limit?: number }} filters
 * @returns {Promise<{ events: object[], total: number }>}
 */
async function queryPage(scan, { pseudo, types, offset = 0, limit = 10 } = {}) {
    const key = pseudo ? pseudoKey(pseudo) : null;
    const events = [];
    let total = 0;

    await scan((event) => {
        if (key && String(event.pseudo ?? '').toLowerCase() !== key) {
            return;
        }
        if (types && !types.includes(event.type)) {
            return;
        }

        if (total >= offset && events.length < limit) {
            events.push(event);
        }
        total++;
    });

    return { events, total };
}

/**
 * Tous les événements d'un type, du plus ancien au plus récent (utile aux migrations).
 *
 * @param {string} directory
 * @param {string} type
 * @returns {Promise<object[]>}
 */
async function listOldestFirst(directory, type) {
    const files = (await monthFiles(directory)).reverse();
    const months = await Promise.all(files.map((file) => readMonth(path.join(directory, file))));

    return months.flat().filter((event) => event.type === type);
}
