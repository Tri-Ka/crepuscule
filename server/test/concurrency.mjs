// Test des requêtes simultanées : lance le serveur sur un dossier vide (temporaire) et vérifie que deux requêtes
// qui modifient le même compte au même moment ne s'écrasent pas.
//   node server/test/concurrency.mjs   → code de sortie 1 si une vérification échoue
//
// Ce que l'on vérifie :
//   1. 20 sauvegardes envoyées en même temps depuis la même version : une seule passe, les autres sont refusées.
//   2. 10 joueurs demandent le même ami en même temps : ses 10 demandes reçues sont toutes là.
//   3. 20 achats de pack en même temps avec 100 gemmes (le prix d'un pack) : un seul passe.

import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const DATA = mkdtempSync(path.join(tmpdir(), 'crepuscule-concurrence-'));
const PORT = 20000 + Math.floor(Math.random() * 20000);
const BASE = `http://127.0.0.1:${PORT}`;

const PARALLEL_SAVES = 20;
const PARALLEL_FRIENDS = 10;

let failures = 0;
let ipCounter = 0;

// ---------- outils ----------

/**
 * Appelle l'API (une adresse IP différente par appel : la limite d'essais ne gêne pas le test).
 *
 * @param {string} method
 * @param {string} route
 * @param {object} [body]
 * @param {string} [token]
 * @returns {Promise<{ status: number, data: any }>}
 */
async function call(method, route, body, token) {
    ipCounter++;

    const response = await fetch(`${BASE}/api/${route}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': `10.1.${(ipCounter >> 8) & 255}.${ipCounter & 255}`,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    return { status: response.status, data: await response.json().catch(() => null) };
}

/**
 * Affiche le résultat d'une vérification et compte les échecs.
 *
 * @param {string} label
 * @param {boolean} passed
 * @param {string} detail
 */
function check(label, passed, detail) {
    console.log(`${passed ? 'OK  ' : 'ÉCHEC'} ${label} — ${detail}`);

    if (!passed) {
        failures++;
    }
}

/** Attend que le serveur réponde. */
async function waitForServer() {
    for (let attempt = 0; attempt < 100; attempt++) {
        try {
            if ((await fetch(`${BASE}/api/ping`)).ok) {
                return;
            }
        } catch {
            // pas encore prêt
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
    }

    throw new Error('le serveur ne répond pas');
}

/**
 * Crée un compte et renvoie son jeton.
 *
 * @param {string} pseudo
 * @returns {Promise<string>}
 */
async function register(pseudo) {
    const { data } = await call('POST', 'register', {
        pseudo,
        email: `${pseudo.toLowerCase()}@test.fr`,
        mdp: 'secret123',
    });

    return data.token;
}

// ---------- les vérifications ----------

/** 1. Sauvegardes simultanées depuis la même version : une seule doit passer. */
async function parallelSaves() {
    const token = await register('Sauveur');
    const save = { 'crepuscule.collection': JSON.stringify({ gems: 100, owned: {}, seen: {} }) };

    const answers = await Promise.all(
        Array.from({ length: PARALLEL_SAVES }, () => call('PUT', 'save', { save, ver: 0 }, token)),
    );

    const accepted = answers.filter((answer) => answer.status === 200).length;
    const refused = answers.filter((answer) => answer.status === 409).length;
    const { data } = await call('GET', 'ver', undefined, token);

    check(
        'sauvegardes simultanées',
        accepted === 1 && refused === PARALLEL_SAVES - 1 && data.ver === 1,
        `${accepted} acceptée(s), ${refused} refusée(s), version finale ${data.ver}`,
    );
}

/** 2. Demandes d'ami simultanées vers le même joueur : aucune ne doit se perdre. */
async function parallelFriendRequests() {
    const hostToken = await register('Populaire');
    const { data: host } = await call('POST', 'friends', {}, hostToken);

    const fans = await Promise.all(Array.from({ length: PARALLEL_FRIENDS }, (_, i) => register(`Fan${i}`)));
    await Promise.all(fans.map((token) => call('POST', 'friend', { action: 'add', code: host.code }, token)));

    const { data } = await call('POST', 'friends', {}, hostToken);
    const received = data.incoming?.length ?? 0;

    check(
        'demandes d’ami simultanées',
        received === PARALLEL_FRIENDS,
        `${received} demande(s) reçue(s) sur ${PARALLEL_FRIENDS}`,
    );
}

/** 3. Achats simultanés : les mêmes gemmes ne se dépensent pas deux fois. */
async function parallelPackPurchases() {
    const token = await register('Acheteur');

    const answers = await Promise.all(
        Array.from({ length: PARALLEL_SAVES }, () => call('POST', 'shop/pack', { kind: 'humains' }, token)),
    );

    const bought = answers.filter((answer) => answer.status === 200).length;
    const gemsLeft = Math.min(
        ...answers.filter((answer) => answer.data?.wallet).map((answer) => answer.data.wallet.gems),
    );

    check(
        'achats simultanés',
        bought === 1 && gemsLeft === 0,
        `${bought} pack(s) acheté(s), ${gemsLeft} gemme(s) restante(s)`,
    );
}

// ---------- lancement ----------

const server = spawn(process.execPath, [path.join(ROOT, 'server/index.mjs')], {
    env: { ...process.env, DATA_DIR: DATA, PORT: String(PORT), IP: '127.0.0.1', SMTP_USER: '', SMTP_PASSWORD: '' },
    stdio: 'ignore',
});

try {
    await waitForServer();
    await parallelSaves();
    await parallelFriendRequests();
    await parallelPackPurchases();
} catch (error) {
    console.error(error);
    failures++;
} finally {
    server.kill();
    rmSync(DATA, { recursive: true, force: true });
}

process.exit(failures ? 1 : 0);
