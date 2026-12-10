// L'ordinateur, côté serveur : quelques fils de calcul (workers/bot-worker.mjs) partagés par toutes les parties.
// Chaque coup demandé va au premier fil libre ; s'ils sont tous occupés, il attend son tour dans une file. Plusieurs
// joueurs voient donc l'ordinateur réfléchir en même temps, chacun dans sa partie.
// Nombre de fils : BOT_THREADS (2 par défaut : chaque fil occupe ≈ 50 Mo de mémoire).
// En test, BOT_AI=pass le fait finir son tour aussitôt (pour gagner une partie entière par l'API).

import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';
import { cardOverridesState } from '../../src/cards/overrides.ts';
import { heroDataState } from '../../src/hero-data.ts';
import { factionDataState, factionDataVersion } from '../../src/faction-data.ts';

/** Au-delà, le coup est abandonné et l'ordinateur finit son tour. */
const THINK_MS = 10_000;

/** Nombre de fils de calcul : réglage BOT_THREADS, sinon 2 (jamais plus que de cœurs moins un). */
const THREADS = Math.max(1, Math.min(Number(process.env.BOT_THREADS) || 2, Math.max(1, availableParallelism() - 1)));

/**
 * @typedef {object} Job  Coup demandé.
 * @property {number} id
 * @property {object} g          État de la partie.
 * @property {Function} resolve  Rend le coup.
 * @property {NodeJS.Timeout} timer
 */

/**
 * @typedef {object} Slot  Un fil de calcul et le coup qu'il calcule.
 * @property {Worker|null} worker
 * @property {Job|null} job
 */

export class BotBrain {
    /** @type {Slot[]} */
    #slots = Array.from({ length: THREADS }, () => ({ worker: null, job: null, cardsVersion: -1 }));

    /** Coups en attente d'un fil libre. @type {Job[]} */
    #queue = [];

    #nextId = 1;

    /**
     * Le coup que joue l'ordinateur dans cette partie (c'est à lui de jouer).
     *
     * @param {object} g  État de la partie (copié vers le fil de calcul, l'original n'est pas touché).
     * @returns {Promise<object>} Le coup ; « fin du tour » si le calcul échoue ou traîne.
     */
    nextMove(g) {
        if (process.env.BOT_AI === 'pass') {
            return Promise.resolve({ type: 'endTurn' });
        }

        return new Promise((resolve) => {
            const job = { id: this.#nextId++, g, resolve, timer: null };

            // délai compté dès la demande : un coup qui attend trop longtemps un fil libre finit le tour
            job.timer = setTimeout(() => this.#finish(job, null), THINK_MS);
            this.#queue.push(job);
            this.#dispatch();
        });
    }

    /** Donne les coups en attente aux fils libres. */
    #dispatch() {
        for (const slot of this.#slots) {
            if (slot.job || !this.#queue.length) {
                continue;
            }

            slot.job = this.#queue.shift();
            this.#workerOf(slot).postMessage(this.#messageFor(slot));
        }
    }

    /**
     * Coup à calculer, avec les cartes modifiées dans l'admin si ce fil ne les a pas encore reçues
     * (le fil les applique avant de réfléchir : il joue avec les mêmes cartes que le serveur).
     */
    #messageFor(slot) {
        const message = { job: slot.job.id, g: slot.job.g };
        // peuples créés dans l'admin d'abord : les cartes et les héros créés en dépendent
        if (slot.factionsVersion !== factionDataVersion()) {
            message.factions = factionDataState();
            slot.factionsVersion = factionDataVersion();
            slot.cardsVersion = -1;
            slot.heroesVersion = -1;
            slot.factionsVersion = -1;
        }
        const cards = cardOverridesState();

        if (slot.cardsVersion !== cards.version) {
            message.cards = cards.overrides;
            slot.cardsVersion = cards.version;
        }
        // héros modifiés dans l'admin (pouvoirs) : même principe
        const heroes = heroDataState();
        if (slot.heroesVersion !== heroes.version) {
            message.heroes = heroes.heroes;
            slot.heroesVersion = heroes.version;
        }

        return message;
    }

    /** Fil de calcul de cette place, démarré à la première demande et relancé s'il s'arrête. */
    #workerOf(slot) {
        if (slot.worker) {
            return slot.worker;
        }

        const worker = new Worker(new URL('../workers/bot-worker.mjs', import.meta.url));
        slot.cardsVersion = -1; // fil neuf : il n'a encore reçu aucune modification de carte
        slot.heroesVersion = -1;

        worker.on('message', ({ job, action, error }) => {
            if (slot.job?.id === job) {
                this.#finish(slot.job, error ? null : action);
            }
        });
        worker.on('error', () => this.#stop(slot, worker));
        worker.on('exit', () => this.#stop(slot, worker));
        worker.unref();

        slot.worker = worker;

        return worker;
    }

    /**
     * Rend le coup (ou « fin du tour » si `action` est vide), libère son fil et passe au coup suivant.
     *
     * @param {Job} job
     * @param {object|null} action
     */
    #finish(job, action) {
        if (job.done) {
            return;
        }
        job.done = true;
        clearTimeout(job.timer);

        this.#queue = this.#queue.filter((waiting) => waiting !== job);
        for (const slot of this.#slots) {
            if (slot.job === job) {
                slot.job = null;
            }
        }

        job.resolve(action ?? { type: 'endTurn' });
        this.#dispatch();
    }

    /** Fil arrêté : son coup en cours finit le tour, et la place démarrera un nouveau fil au prochain coup. */
    #stop(slot, worker) {
        if (slot.worker !== worker) {
            return;
        }

        slot.worker = null;
        if (slot.job) {
            this.#finish(slot.job, null);
        }
    }
}
