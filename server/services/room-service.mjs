// Parties en ligne : salons à code, main de départ, coups joués, temps par tour, émotes, fin de partie.
// Le serveur applique chaque coup avec le moteur du jeu (il fait foi) ; les navigateurs rejouent les coups reçus.
// Les joueurs attendent les nouveautés par « attente longue » : la requête reste ouverte jusqu'au prochain changement.

import { applyAction, cloneState, isLegalAction, mulberry32, mulligan, newGame } from '../../src/engine.ts';
import { fail, ok } from '../domain/result.mjs';
import {
    deckProblem,
    EMOTE_INTERVAL_MS,
    EMOTES,
    factionOf,
    MULLIGAN_MS,
    PREPARING_MS,
    randomRoomCode,
    roomView,
    seatOf,
    TURN_GRACE_MS,
    TURN_MS,
} from '../domain/room.mjs';

/** @typedef {import('../domain/types.mjs').Room} Room */
/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */

/** Une attente longue répond au plus tard au bout de 20 s (le navigateur relance aussitôt). */
const LONG_POLL_MS = 20_000;

export class RoomService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {import('./ranking-service.mjs').RankingService} deps.ranking
     * @param {import('./economy-service.mjs').EconomyService} deps.economy
     * @param {import('./presence.mjs').Invitations} deps.invitations
     */
    constructor({ repos, ranking, economy, invitations }) {
        this.rooms = repos.rooms;
        this.users = repos.users;
        this.events = repos.events;
        this.ranking = ranking;
        this.economy = economy;
        this.invitations = invitations;

        /** Attentes longues en cours, par code de salon. @type {Map<string, Function[]>} */
        this.waiters = new Map();

        /** Minuteurs de fin de tour, par code de salon. @type {Map<string, NodeJS.Timeout>} */
        this.turnTimers = new Map();
    }

    // ---------- créer, rejoindre, quitter ----------

    /**
     * Ouvre un salon et attend un adversaire.
     *
     * @param {User} user
     * @param {{ deck?: unknown, hero?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async create(user, { deck, hero }) {
        const problem = deckProblem(deck, hero);
        if (problem) {
            return fail(problem);
        }

        return ok(roomView(await this.open(user, deck, hero), user.pseudo));
    }

    /**
     * Nouveau salon en attente d'un adversaire (deck déjà vérifié par l'appelant).
     *
     * @param {User} user
     * @param {string[]} deck
     * @param {string} hero
     * @returns {Promise<Room>}
     */
    async open(user, deck, hero) {
        const room = {
            code: await this.#unusedCode(),
            status: 'waiting',
            created: Date.now(),
            version: 0,
            actions: [],
            g: null,
            seats: null,
            players: [{ pseudo: user.pseudo, faction: factionOf(deck), hero, deck }],
        };

        await this.#save(room);

        return room;
    }

    /**
     * Rejoint un salon par son code ; la partie commence par le choix des mains de départ.
     *
     * @param {User} user
     * @param {{ code?: unknown, deck?: unknown, hero?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async join(user, { code = '', deck, hero }) {
        const room = await this.rooms.get(String(code).toUpperCase().trim());

        if (!room) {
            return fail('code_missing');
        }
        if (isPlayer(room, user)) {
            return ok(roomView(room, user.pseudo));
        }
        if (room.status !== 'waiting') {
            return fail('already_started');
        }

        const problem = deckProblem(deck, hero);
        if (problem) {
            return fail(problem);
        }

        room.players.push({ pseudo: user.pseudo, faction: factionOf(deck), hero, deck });
        startMulligan(room);
        await this.#save(room);

        return ok(roomView(room, user.pseudo));
    }

    /**
     * L'invité a accepté et prépare son armée : l'invitation reste valable et l'hôte est prévenu.
     *
     * @param {User} user
     * @param {{ code?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async prepare(user, { code = '' }) {
        const roomCode = String(code).toUpperCase();
        const room = await this.rooms.get(roomCode);

        if (!room || room.status !== 'waiting') {
            return fail('unavailable');
        }

        const invite = this.invitations.find(user.pseudo, roomCode);
        if (!invite) {
            return fail('invitation_missing');
        }

        this.invitations.refresh(invite);

        const firstSignal = !room.preparing || room.preparing.pseudo !== user.pseudo || isStale(room.preparing);
        room.preparing = { pseudo: user.pseudo, at: Date.now() };

        // l'hôte est réveillé la première fois ; ensuite, c'est un simple signe de vie
        if (firstSignal) {
            await this.#save(room);
        }

        return ok({ ok: true });
    }

    /**
     * L'invité refuse une invitation : l'hôte qui attend dans le salon est prévenu.
     *
     * @param {User} user
     * @param {unknown} code
     */
    async decline(user, code) {
        const roomCode = String(code).toUpperCase();
        const invite = this.invitations.find(user.pseudo, roomCode);

        this.invitations.keepOnly(user.pseudo, (other) => other.code !== roomCode);

        const room = invite ? await this.rooms.get(roomCode) : null;
        if (room && room.status === 'waiting') {
            room.status = 'declined';
            room.declinedBy = user.pseudo;
            await this.#save(room);
        }
    }

    /**
     * Salon où le joueur est assis, ou null.
     *
     * @param {User} user
     * @param {string} code
     * @returns {Promise<Room|null>}
     */
    async findForPlayer(user, code) {
        const room = await this.rooms.get(String(code).toUpperCase());

        return room && isPlayer(room, user) ? room : null;
    }

    /**
     * L'hôte annule un salon où personne n'est encore venu.
     *
     * @param {Room} room
     * @param {User} user
     * @returns {Promise<ServiceResult>}
     */
    async cancel(room, user) {
        if (room.status !== 'waiting' || room.players[0].pseudo !== user.pseudo) {
            return fail('cancel_refused');
        }

        room.status = 'cancelled';
        await this.#save(room);
        await this.rooms.delete(room.code);

        return ok({ ok: true });
    }

    // ---------- pendant la partie ----------

    /**
     * Le joueur choisit les cartes de sa main de départ à remplacer.
     *
     * @param {Room} room
     * @param {User} user
     * @param {{ idx?: unknown }} input  Positions des cartes à remplacer dans la main.
     * @returns {Promise<ServiceResult>}
     */
    async mulligan(room, user, { idx }) {
        if (room.status !== 'mulligan') {
            return fail('mulligan_over');
        }

        const seat = seatOf(room, user.pseudo);

        if (!room.mull[seat]) {
            const positions = (Array.isArray(idx) ? idx : []).map(Number).filter(Number.isInteger);
            const rng = mulberry32((room.mullSeed + 7919 * (seat + 1)) >>> 0);

            mulligan(room.g, seat, positions, rng);
            room.mull[seat] = true;
        }

        this.#endMulligan(room, false);
        await this.#save(room);

        return ok({ ok: true });
    }

    /**
     * État du salon vu par le joueur, avec les coups joués depuis la version `v`.
     * Si rien n'a changé depuis `v` (ni émote depuis `e`), attend un changement (20 s au plus).
     *
     * @param {Room} room
     * @param {User} user
     * @param {{ v: number, e: number }} seen  Dernière version et dernière émote vues par le joueur.
     * @returns {Promise<ServiceResult>}
     */
    async state(room, user, { v, e }) {
        await this.#settleOverdue(room);

        if (room.version <= v && (room.emoteN ?? 0) <= e) {
            await this.#waitForChange(room.code);
        }

        return ok(stateView(room, user.pseudo, v));
    }

    /**
     * Joue un coup (ou abandonne). Refusé hors de son tour, après le temps imparti ou si le joueur est désynchronisé.
     *
     * @param {Room} room
     * @param {User} user
     * @param {{ action?: object, v?: unknown }} input  `v` : version sur laquelle le joueur a joué.
     * @returns {Promise<ServiceResult>}
     */
    async act(room, user, { action, v }) {
        if (room.status !== 'playing') {
            return fail('game_over');
        }

        const seat = seatOf(room, user.pseudo);

        if (action?.type === 'concede') {
            return this.#concede(room, seat, action);
        }

        const problem = await this.#moveProblem(room, seat, v);
        if (problem) {
            return fail(problem, { version: room.version });
        }

        return this.#playMove(room, seat, action);
    }

    /**
     * Émote (bulle « Bien joué ! »…) : ne fait pas partie des coups ; une toutes les 2,5 s par joueur.
     *
     * @param {Room} room
     * @param {User} user
     * @param {{ id?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async emote(room, user, { id }) {
        const seat = seatOf(room, user.pseudo);

        if (!EMOTES.includes(id) || room.status !== 'playing' || seat === null) {
            return fail('emote_refused');
        }

        const now = Date.now();
        room.emoteAt ??= [0, 0];

        if (now - room.emoteAt[seat] < EMOTE_INTERVAL_MS) {
            return fail('emote_too_fast');
        }

        room.emoteAt[seat] = now;
        room.emoteN = (room.emoteN ?? 0) + 1;
        room.emotes = [...(room.emotes ?? []).slice(-5), { seat, id, n: room.emoteN }];
        await this.#save(room);

        return ok({ ok: true });
    }

    // ---------- aides internes : coups ----------

    /** Pourquoi le coup est refusé ('not_turn', 'timeout', 'out_of_sync'), ou null. */
    async #moveProblem(room, seat, version) {
        if (room.g.active !== seat) {
            return 'not_turn';
        }
        if (await this.#settleOverdue(room)) {
            return 'timeout';
        }
        if (Number(version) !== room.version) {
            return 'out_of_sync';
        }

        return null;
    }

    /** Applique un coup, seulement s'il est permis (le jeu de l'adversaire peut avoir été modifié). */
    async #playMove(room, seat, action) {
        const activeBefore = room.g.active;

        if (!isLegalAction(room.g, action)) {
            return fail('move_refused');
        }

        try {
            applyAction(room.g, action);
        } catch {
            return fail('move_refused');
        }

        record(room, seat, action);

        if (room.g.winner !== null) {
            await this.#finish(room);
        } else if (room.g.active !== activeBefore) {
            this.#startTurnClock(room);
        }

        await this.#save(room);

        return ok({ ok: true, version: room.version });
    }

    /** Le joueur abandonne : l'adversaire gagne. */
    async #concede(room, seat, action) {
        room.g.winner = 1 - seat;
        room.g.endReason = 'abandon';
        record(room, seat, action);

        await this.#finish(room);
        await this.#save(room);

        return ok({ ok: true, version: room.version });
    }

    // ---------- aides internes : temps ----------

    /** Les deux mains sont choisies (ou `force` : le temps est écoulé) : la partie commence. */
    #endMulligan(room, force) {
        const bothReady = room.mull[0] && room.mull[1];

        if (room.status !== 'mulligan' || (!force && !bothReady)) {
            return;
        }

        room.start = cloneState(room.g);
        room.status = 'playing';
        room.version = 1;
        this.#startTurnClock(room);
    }

    /**
     * Règle ce qui a dépassé son temps (choix de la main, tour). Utile aussi après un redémarrage du serveur.
     *
     * @returns {Promise<boolean>} true si un tour a été fini d'office.
     */
    async #settleOverdue(room) {
        if (room.status === 'mulligan' && Date.now() - room.mullAt > MULLIGAN_MS) {
            this.#endMulligan(room, true);
            await this.#save(room);
        }

        return this.#endOverdueTurn(room);
    }

    /** Tour dépassé : la défausse imposée puis la « fin du tour » sont jouées d'office pour le joueur actif. */
    async #endOverdueTurn(room) {
        if (!room || room.status !== 'playing' || !room.g || room.g.winner !== null) {
            return false;
        }
        if (Date.now() - (room.turnAt ?? Date.now()) < TURN_MS + TURN_GRACE_MS) {
            return false;
        }

        const seat = room.g.active;
        discardForcedCards(room, seat);

        try {
            applyAction(room.g, { type: 'endTurn' });
        } catch {
            return false;
        }

        record(room, seat, { type: 'endTurn' }, true);
        await this.#afterForcedTurn(room);

        return true;
    }

    /** Après un tour fini d'office : fin de partie, ou tour suivant. */
    async #afterForcedTurn(room) {
        if (room.g.winner !== null) {
            await this.#finish(room);
        } else {
            this.#startTurnClock(room);
        }

        await this.#save(room);
    }

    /** Démarre le sablier du tour ; à l'échéance, le tour est fini d'office même si personne ne demande rien. */
    #startTurnClock(room) {
        room.turnAt = Date.now();
        clearTimeout(this.turnTimers.get(room.code));

        const timer = setTimeout(
            async () => {
                this.turnTimers.delete(room.code);
                await this.#endOverdueTurn(await this.rooms.get(room.code));
            },
            TURN_MS + TURN_GRACE_MS + 50,
        );

        this.turnTimers.set(room.code, timer);
    }

    // ---------- aides internes : fin de partie, stockage ----------

    /** Fin de partie : trophées, gemmes du vainqueur, puis une ligne d'historique par joueur. */
    async #finish(room) {
        room.status = 'done';
        clearTimeout(this.turnTimers.get(room.code));
        this.turnTimers.delete(room.code);

        if (room.logged) {
            return;
        }
        room.logged = true;

        try {
            room.trophies = (await this.ranking.applyOnlineGame(room)) ?? room.trophies;
        } catch {
            // un souci de trophées ne doit pas bloquer la fin de partie
        }

        try {
            await this.#payWinner(room);
        } catch {
            // ni un souci de gemmes
        }

        this.#logGame(room);
    }

    /** Le vainqueur d'une partie en ligne reçoit ses gemmes (c'est le serveur qui a arbitré : rien à vérifier). */
    async #payWinner(room) {
        const index = room.seats.indexOf(room.g.winner);
        const winner = index >= 0 ? await this.users.get(room.players[index].pseudo) : null;

        if (winner) {
            await this.economy.payOnlineWin(winner);
        }
    }

    /** Une ligne « game » par joueur dans le journal. */
    #logGame(room) {
        const winner = room.g.winner;

        room.players.forEach((player, index) => {
            const seat = room.seats[index];
            const opponent = room.players[1 - index];
            const result = winner === 'draw' ? 'égalité' : winner === seat ? 'victoire' : 'défaite';

            this.events.log('game', player.pseudo, {
                mode: 'en ligne',
                code: room.code,
                result,
                faction: player.faction,
                hero: player.hero,
                opp: opponent.pseudo,
                oppFaction: opponent.faction,
                oppHero: opponent.hero,
                turns: Math.ceil(room.g.turn / 2),
                reason: room.g.endReason ?? '',
            });
        });
    }

    /** Enregistre le salon et réveille les joueurs qui attendent un changement. */
    async #save(room) {
        room.updated = Date.now();
        await this.rooms.save(room);

        for (const wake of this.waiters.get(room.code) ?? []) {
            wake();
        }
        this.waiters.delete(room.code);
    }

    /** Attend le prochain enregistrement du salon (20 s au plus). */
    #waitForChange(code) {
        return new Promise((resolve) => {
            const waiting = this.waiters.get(code) ?? [];

            waiting.push(resolve);
            this.waiters.set(code, waiting);
            setTimeout(resolve, LONG_POLL_MS);
        });
    }

    /** Code de salon qui n'est pas déjà pris. */
    async #unusedCode() {
        let code;

        do {
            code = randomRoomCode();
        } while (await this.rooms.get(code));

        return code;
    }
}

/**
 * Le joueur est-il dans ce salon ?
 *
 * @param {Room} room
 * @param {User} user
 */
function isPlayer(room, user) {
    return room.players.some((player) => player.pseudo === user.pseudo);
}

/**
 * Le signe de vie de l'invité est-il trop ancien ?
 *
 * @param {{ at: number }} preparing
 */
function isStale(preparing) {
    return Date.now() - preparing.at >= PREPARING_MS;
}

/**
 * Le deuxième joueur est arrivé : places tirées au sort (la place 0 commence), partie créée,
 * puis chaque joueur choisit les cartes de départ à remplacer (90 s au plus, sinon il garde sa main).
 *
 * @param {Room} room
 */
function startMulligan(room) {
    room.seats = Math.random() < 0.5 ? [0, 1] : [1, 0];

    const bySeat = [0, 1].map((seat) => room.players[room.seats.indexOf(seat)]);
    const rng = mulberry32((Math.random() * 2 ** 32) >>> 0);

    room.g = newGame(bySeat[0].deck, bySeat[1].deck, rng, [bySeat[0].hero, bySeat[1].hero]);
    room.status = 'mulligan';
    room.mull = [false, false];
    room.mullAt = Date.now();
    room.mullSeed = (Math.random() * 2 ** 32) >>> 0;
    room.version = 0;
}

/**
 * Ajoute un coup à l'historique du salon.
 *
 * @param {Room} room
 * @param {number} seat
 * @param {object} action
 * @param {boolean} [timeout]  Coup joué d'office (temps écoulé).
 */
function record(room, seat, action, timeout = false) {
    room.actions.push(timeout ? { seat, action, timeout: true } : { seat, action });
    room.version++;
}

/**
 * Défausse imposée pas faite à temps : les dernières cartes de la main partent d'office.
 *
 * @param {Room} room
 * @param {number} seat
 */
function discardForcedCards(room, seat) {
    const player = room.g.players[seat];

    while (player.discardDue && player.hand.length) {
        const action = { type: 'discard', handIdx: player.hand.length - 1 };

        try {
            applyAction(room.g, action);
        } catch {
            return;
        }

        record(room, seat, action, true);
    }
}

/**
 * État du salon renvoyé à un joueur : vue publique, sa main pendant le choix de départ, coups depuis `v`.
 *
 * @param {Room} room
 * @param {string} pseudo
 * @param {number} v  Dernière version vue par le joueur.
 */
function stateView(room, pseudo, v) {
    const view = roomView(room, pseudo);
    const seat = seatOf(room, pseudo);

    if (room.status === 'mulligan') {
        view.hand = room.g.players[seat].hand;
        view.mullDone = room.mull[seat];
    }
    if (v < 1 && room.start) {
        view.start = room.start;
    }

    view.actions = room.actions.slice(Math.max(0, v - 1));
    view.from = Math.max(1, v);
    view.emotes = room.emotes ?? [];

    return view;
}
