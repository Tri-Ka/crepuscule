// Présence des joueurs et invitations en duel : en mémoire seulement (perdues au redémarrage, c'est voulu).
// Les entrées périmées sont purgées régulièrement pour que la mémoire ne grossisse pas sans fin.

/** Sans signe de vie depuis 40 s, un joueur n'est plus en ligne (le jeu en envoie un toutes les 20 s). */
const ONLINE_MS = 40_000;

/** Une invitation non acceptée expire au bout de 2 minutes. */
const INVITE_MS = 120_000;

const PURGE_EVERY_MS = 60_000;

/**
 * Lance une purge périodique qui n'empêche pas le serveur de s'arrêter.
 *
 * @param {() => void} purge
 */
function purgeRegularly(purge) {
    setInterval(purge, PURGE_EVERY_MS).unref();
}

export class Presence {
    constructor() {
        /** @type {Map<string, { at: number, where: 'menu'|'game' }>} */
        this.lastSeen = new Map();

        purgeRegularly(() => this.#purge());
    }

    /**
     * Note un signe de vie du joueur.
     *
     * @param {string} pseudo
     * @param {unknown} where  'game' pendant une partie, sinon à l'accueil.
     */
    ping(pseudo, where) {
        this.lastSeen.set(pseudo, { at: Date.now(), where: where === 'game' ? 'game' : 'menu' });
    }

    /**
     * État d'un joueur : en ligne ? en pleine partie ?
     *
     * @param {string} pseudo
     * @returns {{ online: boolean, inGame: boolean }}
     */
    statusOf(pseudo) {
        const seen = this.lastSeen.get(pseudo);
        const online = Boolean(seen) && Date.now() - seen.at < ONLINE_MS;

        return { online, inGame: online && seen.where === 'game' };
    }

    #purge() {
        const now = Date.now();

        for (const [pseudo, seen] of this.lastSeen) {
            if (now - seen.at >= ONLINE_MS) {
                this.lastSeen.delete(pseudo);
            }
        }
    }
}

export class Invitations {
    constructor() {
        /**
         * Invitations reçues, par pseudo de l'invité.
         * @type {Map<string, { from: string, code: string, at: number }[]>}
         */
        this.received = new Map();

        purgeRegularly(() => this.#purge());
    }

    /**
     * Invite un joueur dans un salon (remplace une invitation précédente du même hôte).
     *
     * @param {string} guest
     * @param {string} host
     * @param {string} code  Code du salon.
     */
    add(guest, host, code) {
        const others = this.of(guest).filter((invite) => invite.from !== host);

        this.received.set(guest, [...others, { from: host, code, at: Date.now() }]);
    }

    /**
     * Invitations reçues par un joueur, encore valables.
     *
     * @param {string} guest
     */
    of(guest) {
        return (this.received.get(guest) ?? []).filter((invite) => Date.now() - invite.at < INVITE_MS);
    }

    /**
     * Garde seulement les invitations qui remplissent la condition.
     *
     * @param {string} guest
     * @param {(invite: object) => boolean} keep
     * @returns {object[]} Les invitations gardées.
     */
    keepOnly(guest, keep) {
        const kept = this.of(guest).filter(keep);

        this.received.set(guest, kept);

        return kept;
    }

    /**
     * Invitation reçue pour ce salon, ou undefined.
     *
     * @param {string} guest
     * @param {string} code
     */
    find(guest, code) {
        return (this.received.get(guest) ?? []).find((invite) => invite.code === code);
    }

    /**
     * L'invité prépare son armée : l'invitation reste valable plus longtemps.
     *
     * @param {object} invite
     */
    refresh(invite) {
        invite.at = Date.now();
    }

    #purge() {
        for (const guest of this.received.keys()) {
            if (!this.of(guest).length) {
                this.received.delete(guest);
            }
        }
    }
}
