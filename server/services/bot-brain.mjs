// L'ordinateur, côté serveur : un fil de calcul (workers/bot-worker.mjs) partagé par toutes les parties.
// En test, BOT_AI=pass le fait finir son tour aussitôt (pour gagner une partie entière par l'API).

import { Worker } from 'node:worker_threads';

/** Au-delà, le coup est abandonné et l'ordinateur finit son tour. */
const THINK_MS = 10_000;

export class BotBrain {
    /** @type {Worker|null} */
    #worker = null;

    /** Coups demandés et pas encore reçus, par numéro. @type {Map<number, Function>} */
    #pending = new Map();

    #nextJob = 1;

    /**
     * Le coup que joue l'ordinateur dans cette partie (c'est à lui de jouer).
     *
     * @param {object} g  État de la partie (copié vers le fil de calcul, l'original n'est pas touché).
     * @returns {Promise<object>} Le coup ; « fin du tour » si le calcul échoue ou traîne.
     */
    async nextMove(g) {
        if (process.env.BOT_AI === 'pass') {
            return { type: 'endTurn' };
        }

        const job = this.#nextJob++;

        return new Promise((resolve) => {
            const timer = setTimeout(() => this.#answer({ job, error: 'trop long' }), THINK_MS);

            this.#pending.set(job, (action) => {
                clearTimeout(timer);
                resolve(action);
            });
            this.#ensureWorker().postMessage({ job, g });
        });
    }

    /** Fil de calcul démarré à la première demande, relancé s'il s'arrête. */
    #ensureWorker() {
        if (this.#worker) {
            return this.#worker;
        }

        const worker = new Worker(new URL('../workers/bot-worker.mjs', import.meta.url));

        worker.on('message', (message) => this.#answer(message));
        worker.on('error', () => this.#stop(worker));
        worker.on('exit', () => this.#stop(worker));
        worker.unref();

        this.#worker = worker;

        return worker;
    }

    /** Réponse du fil de calcul (ou échec) : le coup, ou « fin du tour ». */
    #answer({ job, action, error }) {
        const resolve = this.#pending.get(job);
        if (!resolve) {
            return;
        }

        this.#pending.delete(job);
        resolve(error || !action ? { type: 'endTurn' } : action);
    }

    /** Fil arrêté : les coups en attente finissent le tour, le prochain appel en relance un. */
    #stop(worker) {
        if (this.#worker !== worker) {
            return;
        }

        this.#worker = null;
        for (const job of [...this.#pending.keys()]) {
            this.#answer({ job, error: 'fil arrêté' });
        }
    }
}
