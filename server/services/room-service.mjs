// Parties en ligne : salons à code, main de départ, coups joués, temps par tour, émotes, fin de partie.
// Le serveur applique chaque coup avec le moteur du jeu (il fait foi) ; les navigateurs rejouent les coups reçus.
// Les joueurs attendent les nouveautés par « attente longue » : la requête reste ouverte jusqu'au prochain changement.
//
// Les parties contre l'ordinateur sont des salons comme les autres (room.bot) : le jeu envoie ses coups, le serveur
// fait jouer l'ordinateur (bot-brain.mjs) et paie la victoire. Pas de sablier : le joueur prend son temps.

import { applyAction, cloneState, isLegalAction, mulberry32, mulligan, newGame } from '../../src/engine.ts';
import { createBotGame, imposedDeck } from '../../src/game/bot-game.ts';
import { hiddenZones, redactFor, revealsOf } from '../../src/hidden.ts';
import { countsForHardQuests, replayGame } from '../../src/game/game-tally.ts';
import { botMode, botStartProblem, readBotStart } from '../domain/bot-game.mjs';
import { fail, ok } from '../domain/result.mjs';
import { BotBrain } from './bot-brain.mjs';
import { walletOf } from '../domain/wallet.mjs';
import {
    armyProblem,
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

/** Un salon fini (partie terminée, invitation refusée) est effacé 10 min après : le temps que le jeu lise la fin. */
const FINISHED_ROOM_KEEP_MS = 10 * 60_000;

/** Un salon où plus rien ne bouge depuis 2 jours (joueurs partis) est effacé, sans résultat. */
const IDLE_ROOM_KEEP_MS = 2 * 24 * 3_600_000;

/** Statuts d'un salon dont il ne reste plus rien à jouer. */
const FINISHED_STATUSES = new Set(['done', 'cancelled', 'declined']);

/** Pseudo de l'ordinateur (le « # » est interdit dans les pseudos des joueurs). */
const BOT_PSEUDO = '#ordinateur';

/**
 * Cartes du deck et cartes posées pendant la partie, pour le journal (bilans par carte de l'admin).
 * Posées = deck de départ moins ce qui reste dans la pioche et en main à la fin (une carte rappelée puis
 * rejouée compte une fois ; une carte défaussée par un effet adverse compte aussi).
 *
 * @param {unknown} deck  liste des cartes du deck de départ
 * @param {{ deck: string[], hand: string[] } | undefined} side  état du joueur en fin de partie
 * @returns {{ deck?: string[], played?: string[] }}
 */
function deckFields(deck, side) {
    if (!Array.isArray(deck) || !deck.length) {
        return {};
    }

    const left = new Map();
    for (const id of [...(side?.deck ?? []), ...(side?.hand ?? [])]) {
        left.set(id, (left.get(id) ?? 0) + 1);
    }

    const played = [];
    for (const id of deck) {
        const n = left.get(id) ?? 0;
        if (n > 0) {
            left.set(id, n - 1);
        } else {
            played.push(id);
        }
    }

    return side ? { deck, played } : { deck };
}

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

        /** L'ordinateur, et les salons où il est en train de jouer son tour. */
        this.brain = new BotBrain();
        this.botTurns = new Set();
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
        const problem = this.armyProblem(user, deck, hero);
        if (problem) {
            return fail(problem);
        }

        return ok(roomView(await this.open(user, deck, hero), user.pseudo));
    }

    /**
     * Pourquoi ce joueur ne peut pas jouer ce deck et ce héros (deck invalide, héros verrouillé, cartes non possédées),
     * ou null.
     *
     * @param {User} user
     * @param {unknown} deck
     * @param {unknown} hero
     * @returns {string|null}
     */
    armyProblem(user, deck, hero) {
        return deckProblem(deck, hero) ?? armyProblem(deck, hero, walletOf(user).owned, this.economy.claimsOf(user));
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
     * Partie contre l'ordinateur (libre, campagne, histoire ou défi). Remplace la précédente si elle n'était pas finie.
     *
     * @param {User} user
     * @param {{ deck?: unknown, hero?: unknown, campaign?: unknown, challenge?: unknown, opp?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async createBot(user, input) {
        const start = readBotStart(input);
        const imposed = imposedDeck(start);
        const deck = imposed?.cards ?? input.deck;
        const hero = imposed?.hero ?? input.hero;

        const problem =
            (imposed ? null : this.armyProblem(user, deck, hero)) ??
            botStartProblem(start, hero, this.economy.claimsOf(user));
        if (problem) {
            return fail(problem);
        }

        await this.#dropBotRoom(user);

        const game = createBotGame(start, deck, hero, mulberry32((Math.random() * 2 ** 32) >>> 0));
        const botSeat = 1 - game.me;
        const room = {
            code: await this.#unusedCode(),
            bot: { start, mode: botMode(start) },
            status: 'mulligan',
            created: Date.now(),
            version: 0,
            actions: [],
            g: game.g,
            seats: [game.me, botSeat],
            players: [
                { pseudo: user.pseudo, faction: factionOf(game.deck), hero: game.hero, deck: game.deck },
                { pseudo: BOT_PSEUDO, faction: game.oppFaction, hero: game.g.players[botSeat].hero, deck: [] },
            ],
            // l'ordinateur a déjà choisi sa main (createBotGame)
            mull: game.me === 0 ? [false, true] : [true, false],
            mullAt: Date.now(),
            mullSeed: (Math.random() * 2 ** 32) >>> 0,
        };

        await this.#save(room);
        user.botRoom = room.code;
        await this.users.save(user);

        return ok(stateView(room, user.pseudo, 0));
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

        const problem = this.armyProblem(user, deck, hero);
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
            this.#forgetLater(room);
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
            await this.#waitForChange(room.code, this.#mulliganLeft(room));
            await this.#settleOverdue(room);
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
            playAndRecord(room, seat, action);
        } catch {
            return fail('move_refused');
        }

        // version de CE coup : contre l'ordinateur, ses coups suivants arrivent par l'attente longue
        const version = room.version;
        // ce que le coup dévoile au joueur (les cartes qu'il pioche), posé chez lui avant de le rejouer
        const reveal = playedFor(room.actions.at(-1), seat).reveal;

        if (room.g.winner !== null) {
            await this.#finish(room);
        } else if (room.g.active !== activeBefore) {
            this.#startTurnClock(room);
        }

        await this.#save(room);

        return ok({ ok: true, version, ...(reveal ? { reveal } : {}) });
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
        if (room.bot) {
            this.#playBotTurn(room);
            return false;
        }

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
            playAndRecord(room, seat, { type: 'endTurn' }, true);
        } catch {
            return false;
        }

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

    /**
     * Démarre le sablier du tour ; à l'échéance, le tour est fini d'office même si personne ne demande rien.
     * Contre l'ordinateur, pas de sablier : si c'est son tour, il joue.
     */
    #startTurnClock(room) {
        if (room.bot) {
            this.#playBotTurn(room);
            return;
        }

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

    // ---------- aides internes : l'ordinateur ----------

    /**
     * Si c'est au tour de l'ordinateur, il joue jusqu'à la fin de son tour (un coup à la fois, chacun enregistré
     * aussitôt : le jeu du joueur les reçoit et les anime à son rythme). Un seul tour en cours par salon.
     */
    async #playBotTurn(room) {
        const seat = room.seats?.[1];

        if (this.botTurns.has(room.code) || !isBotTurn(room, seat)) {
            return;
        }
        this.botTurns.add(room.code);

        try {
            // laisse l'appelant enregistrer le coup du joueur avant celui de l'ordinateur
            await Promise.resolve();

            while (isBotTurn(room, seat)) {
                const action = await this.brain.nextMove(room.g);

                if (!isBotTurn(room, seat) || !this.#playBotMove(room, seat, action)) {
                    break;
                }
                if (room.g.winner !== null) {
                    await this.#finish(room);
                }
                await this.#save(room);
            }
        } finally {
            this.botTurns.delete(room.code);
        }
    }

    /**
     * Joue un coup de l'ordinateur ; s'il n'est pas permis (ne devrait pas arriver), il finit son tour à la place.
     *
     * @returns {boolean} false si même la fin du tour a échoué.
     */
    #playBotMove(room, seat, action) {
        const move = isLegalAction(room.g, action) ? action : { type: 'endTurn' };

        if (move.type === 'endTurn') {
            discardForcedCards(room, seat);
        }

        try {
            playAndRecord(room, seat, move);
        } catch (error) {
            console.error('coup de l’ordinateur refusé par le moteur :', JSON.stringify(move), error?.message);
            return false;
        }

        return true;
    }

    /** Efface la partie contre l'ordinateur pas finie que le joueur laisse pour une nouvelle (ni gain ni perte). */
    async #dropBotRoom(user) {
        const previous = user.botRoom ? await this.rooms.get(user.botRoom) : null;

        if (previous?.bot && previous.status !== 'done') {
            previous.status = 'cancelled';
            await this.#save(previous);
            await this.rooms.delete(previous.code);
        }
    }

    /**
     * Fin d'une partie contre l'ordinateur : le serveur paie la victoire (il a arbitré chaque coup), applique les
     * trophées d'une partie libre, note la partie, et efface le salon un peu plus tard.
     */
    async #finishBotGame(room) {
        const [player] = room.players;
        const user = await this.users.get(player.pseudo);
        const won = room.g.winner === room.seats[0];
        const result = room.g.winner === 'draw' ? 'égalité' : won ? 'victoire' : 'défaite';
        const turns = Math.ceil(room.g.turn / 2);

        if (user && won) {
            room.reward = await this.economy.payBotWin(user, room.bot.start);
        }
        if (user && room.bot.mode === 'libre') {
            const trophies = await this.ranking.applyBotGame(user, { result, turns });
            room.trophies = trophies ? { [player.pseudo]: trophies } : null;
        }

        const opponent = room.players[1];
        this.events.log('game', player.pseudo, {
            // même format que les parties autrefois déclarées par le jeu (lu par le profil et les statistiques)
            mode: 'bot',
            code: room.code,
            result,
            faction: player.faction,
            hero: player.hero,
            oppFaction: opponent.faction,
            oppHero: opponent.hero,
            turns,
            reason: room.g.endReason ?? '',
            // histoire de faction : le chapitre joué ; campagne : seulement le fait d'y être (le héros adverse suffit)
            ...(room.bot.mode === 'histoire' ? { story: room.bot.start.campaign } : {}),
            ...(room.bot.mode === 'campagne' ? { campaign: true } : {}),
            ...(room.bot.start.challenge ? { challenge: room.bot.start.challenge } : {}),
            ...(room.reward ? { gems: room.reward.gems } : {}),
            ...(room.trophies ? { trophies: room.trophies[player.pseudo].delta } : {}),
            // cartes du deck et cartes posées : bilans par carte de l'espace admin
            ...deckFields(player.deck, room.g.players[room.seats[0]]),
        });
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
        this.#forgetLater(room);

        try {
            await this.#countQuests(room);
        } catch (error) {
            console.error('quêtes de fin de partie :', error);
        }

        if (room.bot) {
            try {
                await this.#finishBotGame(room);
            } catch (error) {
                console.error('fin de partie contre l’ordinateur :', error);
            }
            return;
        }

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

    /**
     * Quêtes : le serveur rejoue la partie qu'il a arbitrée et ajoute sa progression au carnet de chaque joueur
     * (créatures posées, sorts, dégâts au Cœur, victoires…), avec le même calcul que le jeu (src/game/game-tally.ts).
     */
    async #countQuests(room) {
        const humans = room.bot ? [0] : [0, 1];

        for (const index of humans) {
            const user = await this.users.get(room.players[index].pseudo);
            if (!user || !room.start) {
                continue;
            }

            const tally = replayGame(room.start, room.actions, room.seats[index], {
                online: !room.bot,
                hardOk: room.bot ? countsForHardQuests(room.bot.start) : true,
            });
            await this.economy.recordGame(user, tally);
        }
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
                ...deckFields(player.deck, room.g.players[seat]),
            });
        });
    }

    /** Efface le salon fini un peu plus tard (s'il est encore là ; sinon le prochain ménage s'en charge). */
    #forgetLater(room) {
        setTimeout(() => this.rooms.delete(room.code), FINISHED_ROOM_KEEP_MS).unref();
    }

    /**
     * Ménage des salons enregistrés (au démarrage puis toutes les heures) : efface les salons finis depuis plus de
     * 10 min (un redémarrage a pu annuler leur effacement prévu) et ceux où plus rien ne bouge depuis 2 jours.
     *
     * @returns {Promise<number>} Nombre de salons effacés.
     */
    async sweepRooms() {
        const now = Date.now();
        let removed = 0;

        for (const code of await this.rooms.codes()) {
            const room = await this.rooms.get(code);
            const idle = now - (room?.updated ?? 0);
            const finished = FINISHED_STATUSES.has(room?.status) && idle > FINISHED_ROOM_KEEP_MS;

            if (!room || finished || idle > IDLE_ROOM_KEEP_MS) {
                await this.rooms.delete(code);
                removed++;
            }
        }

        return removed;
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

    /**
     * Attend le prochain enregistrement du salon (20 s au plus, ou moins si `limitMs` est plus court).
     *
     * @param {string} code
     * @param {number} [limitMs]
     */
    #waitForChange(code, limitMs = LONG_POLL_MS) {
        return new Promise((resolve) => {
            const waiting = this.waiters.get(code) ?? [];

            waiting.push(resolve);
            this.waiters.set(code, waiting);
            setTimeout(resolve, Math.max(0, Math.min(LONG_POLL_MS, limitMs)));
        });
    }

    /** Temps restant pour choisir sa main de départ (pour ne pas attendre au-delà) ; sans limite hors de ce moment. */
    #mulliganLeft(room) {
        return room.status === 'mulligan' && !room.bot ? room.mullAt + MULLIGAN_MS - Date.now() + 50 : LONG_POLL_MS;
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
 * Est-ce à l'ordinateur de jouer ?
 *
 * @param {Room} room
 * @param {number} seat  Place de l'ordinateur.
 */
function isBotTurn(room, seat) {
    return room.status === 'playing' && room.g.winner === null && room.g.active === seat;
}

/**
 * Ajoute un coup à l'historique du salon.
 *
 * @param {Room} room
 * @param {number} seat
 * @param {object} action
 * @param {boolean} [timeout]  Coup joué d'office (temps écoulé).
 */
/**
 * Joue un coup sur la partie du salon et l'enregistre, avec ce qu'il dévoile à chaque joueur (src/hidden.ts).
 * Lève une erreur si le moteur refuse le coup (rien n'est alors enregistré).
 *
 * @param {Room} room
 * @param {number} seat
 * @param {object} action
 * @param {boolean} [timeout]  Coup joué d'office (temps écoulé).
 */
function playAndRecord(room, seat, action, timeout = false) {
    const before = hiddenZones(room.g);

    applyAction(room.g, action);
    record(room, seat, action, timeout);
    room.actions.at(-1).reveal = revealsOf(before, room.g, seat, action);
}

function record(room, seat, action, timeout = false) {
    room.actions.push(timeout ? { seat, action, timeout: true } : { seat, action });
    room.version++;
}

/**
 * Coup enregistré, tel qu'on l'envoie à un joueur : avec ce qu'il lui dévoile, sans ce qu'il dévoile à l'autre.
 *
 * @param {object} entry  Coup enregistré (room.actions).
 * @param {number} seat   Place du joueur.
 */
function playedFor(entry, seat) {
    const { reveal, ...played } = entry;
    const mine = reveal?.[seat];

    return mine && (mine.deck || mine.hand) ? { ...played, reveal: mine } : played;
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
            playAndRecord(room, seat, action, true);
        } catch {
            return;
        }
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
    // vue de la partie sans les cartes cachées (main et pioche adverses, ordre de sa pioche) : le jeu s'y recale
    if (room.g && room.status !== 'mulligan') {
        view.state = redactFor(room.g, seat);
    }

    if (room.bot) {
        view.bot = room.bot.mode;
        // contre l'ordinateur : la partie dès le choix de la main (plateau et héros affichés derrière le récit)
        if (room.status === 'mulligan') {
            view.preview = redactFor(room.g, seat);
        }
        view.reward = room.reward ?? null;
    }

    // au premier appel, la vue suffit (pas de coups à rejouer) ; ensuite, chaque coup avec ce qu'il dévoile à ce joueur
    const from = v < 1 ? room.version : Math.max(1, v);
    view.actions = room.actions.slice(from - 1).map((entry) => playedFor(entry, seat));
    view.from = from;
    view.emotes = room.emotes ?? [];

    return view;
}
