// Gestion des salons, des parties et de leur horloge.
import { applyAction, cloneState, mulberry32, mulligan, newGame } from '../../src/engine.ts';
import { isValidDeck } from '../../src/sim.ts';
import { CARD_BY_ID } from '../../src/cards/index.ts';
import { HERO_BY_ID } from '../../src/heroes.ts';

const TURN_MS = 60_000;
const TURN_GRACE = 4_000;
const EMOTES = ['salut', 'bravo', 'merci', 'oups', 'wow', 'grr', 'attends', 'hein'];

/**
 * Construit la vue publique du salon.
 * @param {object} room Salon à présenter.
 * @param {string} pseudo Pseudo du joueur.
 * @returns {Promise<object>} Vue publique du salon.
 */
async function pub(room, pseudo) {
    const index = room.players.findIndex((player) => player.pseudo === pseudo);

    return {
        code: room.code,
        status: room.status,
        version: room.version,
        seat: index >= 0 && room.seats ? room.seats[index] : null,
        players: room.players.map((player, index) => ({
            pseudo: player.pseudo,
            faction: player.faction,
            hero: player.hero,
            seat: room.seats ? room.seats[index] : null,
        })),
        winner: room.g?.winner ?? null,
        preparing:
            room.status === 'waiting' && room.preparing && Date.now() - room.preparing.at < 45_000
                ? room.preparing.pseudo
                : null,
        trophies: room.trophies?.[pseudo] ?? null,
        turnLeft: room.status === 'playing' && room.turnAt ? Math.max(0, TURN_MS - (Date.now() - room.turnAt)) : null,
    };
}

/**
 * Vérifie le deck et son héros.
 * @param {Array} deck Cartes du deck.
 * @param {string} hero Identifiant du héros.
 * @returns {Promise<string|null>} Code d’erreur éventuel.
 */
async function checkDeck(deck, hero) {
    if (!Array.isArray(deck) || !deck.length || !CARD_BY_ID[deck[0]]) {
        return 'deck';
    }
    const faction = CARD_BY_ID[deck[0]].faction;
    if (!isValidDeck({ faction, cards: deck })) {
        return 'deck';
    }
    if (!HERO_BY_ID[hero] || HERO_BY_ID[hero].faction !== faction) {
        return 'hero';
    }
    return null;
}

/**
 * Génère un code de salon disponible.
 * @param {object} context Dépendances et opérations du service.
 * @returns {*} Résultat de l’opération.
 */
async function newCode(context) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code;
    do {
        code = Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
    } while (await context.repos.rooms.get(code));
    return code;
}

/**
 * Enregistre le salon et réveille les requêtes en attente.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @returns {*} Résultat de l’opération.
 */
async function saveRoom(context, room) {
    room.updated = Date.now();
    await context.repos.rooms.save(room);

    for (const wake of context.waiters.get(room.code) ?? []) {
        wake();
    }
    context.waiters.delete(room.code);
}

/**
 * Crée et enregistre un nouveau salon.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} user Joueur concerné.
 * @param {*} deck Cartes du deck.
 * @param {*} hero Identifiant du héros.
 * @returns {*} Résultat de l’opération.
 */
async function makeRoom(context, user, deck, hero) {
    const room = {
        code: await context.newCode(),
        status: 'waiting',
        created: Date.now(),
        version: 0,
        actions: [],
        g: null,
        seats: null,
        players: [{ pseudo: user.pseudo, faction: CARD_BY_ID[deck[0]].faction, hero, deck }],
    };
    await context.repos.rooms.cache(room);
    await context.saveRoom(room);

    return room;
}

/**
 * Arrête le chronomètre du salon.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @returns {*} Résultat de l’opération.
 */
function clearTurnClock(context, room) {
    clearTimeout(context.turnTimers.get(room.code));
    context.turnTimers.delete(room.code);
}

/**
 * Démarre le chronomètre du tour.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @returns {*} Résultat de l’opération.
 */
function startTurnClock(context, room) {
    room.turnAt = Date.now();
    context.clearTurnClock(room);
    context.turnTimers.set(
        room.code,
        setTimeout(
            async () => {
                await context.checkTurnClock(await context.repos.rooms.get(room.code));
            },
            TURN_MS + TURN_GRACE + 50,
        ),
    );
}

/**
 * Démarre la partie après le mulligan.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} force Indique si le mulligan doit être terminé.
 * @returns {*} Résultat de l’opération.
 */
async function endMulligan(context, room, force = false) {
    if (room.status !== 'mulligan' || (!force && !(room.mull[0] && room.mull[1]))) {
        return;
    }
    room.start = cloneState(room.g);
    room.status = 'playing';
    room.version = 1;
    context.startTurnClock(room);
}

/**
 * Inscrit les résultats de chaque joueur dans le journal.
 * @param {object} context Dépendances du service.
 * @param {object} room Salon terminé.
 * @returns {Promise<void>} Fin des écritures du journal.
 */
async function logPlayers(context, room) {
    const winner = room.g.winner;
    for (const [index, player] of room.players.entries()) {
        const seat = room.seats[index];
        const opponent = room.players[1 - index];
        let result = 'défaite';
        if (winner === 'draw') {
            result = 'égalité';
        } else if (winner === seat) {
            result = 'victoire';
        }
        await context.repos.events.log('game', player.pseudo, {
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
    }
}

/**
 * Applique les trophées et journalise la fin de partie.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @returns {*} Résultat de l’opération.
 */
async function logRoomEnd(context, room) {
    context.clearTurnClock(room);
    if (!room.g || room.logged) {
        return;
    }
    room.logged = true;
    try {
        await context.ranking.applyTrophies(room);
    } catch {
        // Une erreur de trophées ne doit pas bloquer la fin de partie.
    }
    await logPlayers(context, room);
}

/**
 * Défausse les cartes nécessaires après expiration du tour.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} seat Place du joueur.
 * @returns {*} Résultat de l’opération.
 */
function discardOnTimeout(context, room, seat) {
    const player = room.g.players[seat];
    while (player.discardDue && player.hand.length) {
        const action = { type: 'discard', handIdx: player.hand.length - 1 };
        try {
            applyAction(room.g, action);
        } catch {
            break;
        }
        room.actions.push({ seat, action, timeout: true });
        room.version++;
    }
}

/**
 * Termine un tour dont le délai a expiré.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @returns {*} Résultat de l’opération.
 */
async function checkTurnClock(context, room) {
    if (!room || room.status !== 'playing' || !room.g || room.g.winner !== null) {
        return false;
    }
    if (Date.now() - (room.turnAt ?? Date.now()) < TURN_MS + TURN_GRACE) {
        return false;
    }
    const seat = room.g.active;
    context.discardOnTimeout(room, seat);
    try {
        applyAction(room.g, { type: 'endTurn' });
    } catch {
        return false;
    }
    room.actions.push({ seat, action: { type: 'endTurn' }, timeout: true });
    room.version++;
    if (room.g.winner !== null) {
        room.status = 'done';
        await context.logRoomEnd(room);
    } else {
        context.startTurnClock(room);
    }
    await context.saveRoom(room);

    return true;
}

/**
 * Enregistre la préparation d’une invitation.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} user Joueur concerné.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function prepare(context, user, { code = '' }) {
    const normalized = String(code).toUpperCase();
    const room = await context.repos.rooms.get(normalized);
    if (!room || room.status !== 'waiting') {
        return { error: 'unavailable' };
    }
    if (!(await (0, context.prepareInvite)(user.pseudo, normalized))) {
        return { error: 'invitation' };
    }
    const first = !room.preparing || room.preparing.pseudo !== user.pseudo || Date.now() - room.preparing.at >= 45_000;
    room.preparing = { pseudo: user.pseudo, at: Date.now() };
    if (first) {
        await context.saveRoom(room);
    } else {
        await context.repos.rooms.cache(room);
    }
    return { data: { ok: true } };
}

/**
 * Valide les cartes et crée un salon.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} user Joueur concerné.
 * @param {*} deck Cartes du deck.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function create(context, user, { deck, hero }) {
    const error = await checkDeck(deck, hero);

    if (error) {
        return { error };
    }
    return { data: await pub(await context.makeRoom(user, deck, hero), user.pseudo) };
}

/**
 * Initialise la partie et le mulligan.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @returns {*} Résultat de l’opération.
 */
function startGame(context, room) {
    room.seats = Math.random() < 0.5 ? [0, 1] : [1, 0];
    const bySeat = [0, 1].map((seat) => room.players[room.seats.indexOf(seat)]);
    const random = mulberry32((Math.random() * 2 ** 32) >>> 0);
    room.g = newGame(bySeat[0].deck, bySeat[1].deck, random, [bySeat[0].hero, bySeat[1].hero]);
    room.status = 'mulligan';
    room.mull = [false, false];
    room.mullAt = Date.now();
    room.mullSeed = (Math.random() * 2 ** 32) >>> 0;
    room.version = 0;
}

/**
 * Ajoute un joueur et démarre la partie.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} user Joueur concerné.
 * @param {*} code Code du salon.
 * @param {*} deck Cartes du deck.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function join(context, user, { code = '', deck, hero }) {
    const room = await context.repos.rooms.get(String(code).toUpperCase().trim());
    if (!room) {
        return { error: 'code_missing' };
    }
    if (room.players.some((player) => player.pseudo === user.pseudo)) {
        return { data: await pub(room, user.pseudo) };
    }
    if (room.status !== 'waiting') {
        return { error: 'already_started' };
    }
    const error = await checkDeck(deck, hero);

    if (error) {
        return { error };
    }

    room.players.push({ pseudo: user.pseudo, faction: CARD_BY_ID[deck[0]].faction, hero, deck });
    context.startGame(room);
    await context.saveRoom(room);

    return { data: await pub(room, user.pseudo) };
}

/**
 * Recherche un salon accessible au joueur.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} user Joueur concerné.
 * @param {*} code Code du salon.
 * @returns {*} Résultat de l’opération.
 */
async function findRoom(context, user, code) {
    const room = await context.repos.rooms.get(String(code ?? '').toUpperCase());
    if (!room || !room.players.some((player) => player.pseudo === user.pseudo)) {
        return null;
    }
    return room;
}

/**
 * Applique le choix de mulligan du joueur.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} seat Place du joueur.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function chooseMulligan(context, room, seat, { idx }) {
    if (room.status !== 'mulligan') {
        return { error: 'mulligan_started' };
    }
    if (!room.mull[seat]) {
        const ids = (Array.isArray(idx) ? idx : []).map(Number).filter((index) => Number.isInteger(index));
        mulligan(room.g, seat, ids, mulberry32((room.mullSeed + 7919 * (seat + 1)) >>> 0));
        room.mull[seat] = true;
    }
    await context.endMulligan(room);
    await context.saveRoom(room);

    return { data: { ok: true } };
}

/**
 * Attend une modification du salon ou l’expiration du délai.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} code Code du salon.
 * @returns {*} Résultat de l’opération.
 */
async function waitForRoom(context, code) {
    await new Promise((resolve) => {
        const pending = context.waiters.get(code) ?? [];
        pending.push(resolve);
        context.waiters.set(code, pending);
        setTimeout(() => {
            const remaining = (context.waiters.get(code) ?? []).filter((wake) => wake !== resolve);
            if (remaining.length) {
                context.waiters.set(code, remaining);
            } else {
                context.waiters.delete(code);
            }
            resolve();
        }, 20000);
    });
}

/**
 * Construit l’état demandé par le joueur.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} user Joueur concerné.
 * @param {*} seat Place du joueur.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function state(context, room, user, seat, { v: requestedVersion = -1, e: requestedEmote = -1 }) {
    const version = Number(requestedVersion);
    if (room.status === 'mulligan' && Date.now() - room.mullAt > 90_000) {
        await context.endMulligan(room, true);
        await context.saveRoom(room);
    }
    await context.checkTurnClock(room);
    if (room.version <= version && (room.emoteN ?? 0) <= Number(requestedEmote)) {
        await context.waitForRoom(room.code);
    }
    const result = await pub(room, user.pseudo);
    if (room.status === 'mulligan') {
        result.hand = room.g.players[seat].hand;
        result.mullDone = room.mull[seat];
    }
    if (version < 1 && room.start) {
        result.start = room.start;
    }
    result.actions = room.actions.slice(Math.max(0, version - 1));
    result.from = Math.max(1, version);
    result.emotes = room.emotes ?? [];
    return { data: result };
}

/**
 * Enregistre une émoticône du joueur.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} seat Place du joueur.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function emote(context, room, seat, { id }) {
    if (!EMOTES.includes(id) || room.status !== 'playing' || seat === null) {
        return { error: 'emote' };
    }
    const now = Date.now();
    room.emoteAt ??= [0, 0];
    if (now - room.emoteAt[seat] < 2500) {
        return { error: 'emote_rate' };
    }
    room.emoteAt[seat] = now;
    room.emoteN = (room.emoteN ?? 0) + 1;
    room.emotes = [...(room.emotes ?? []).slice(-5), { seat, id, n: room.emoteN }];
    await context.saveRoom(room);

    return { data: { ok: true } };
}

/**
 * Annule le salon en attente.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} user Joueur concerné.
 * @returns {*} Résultat de l’opération.
 */
async function cancel(context, room, user) {
    if (room.status !== 'waiting' || room.players[0].pseudo !== user.pseudo) {
        return { error: 'cancel' };
    }
    room.status = 'cancelled';
    context.clearTurnClock(room);
    await context.saveRoom(room);
    await context.repos.rooms.delete(room.code);
    return { data: { ok: true } };
}

/**
 * Enregistre l’abandon du joueur.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} seat Place du joueur.
 * @param {*} action Action du joueur.
 * @returns {*} Résultat de l’opération.
 */
async function concede(context, room, seat, action) {
    room.g.winner = 1 - seat;
    room.g.endReason = 'abandon';
    room.actions.push({ seat, action });
    room.version++;
    room.status = 'done';
    await context.logRoomEnd(room);
    await context.saveRoom(room);

    return { data: { ok: true, version: room.version } };
}

/**
 * Enregistre une action appliquée et met à jour la partie.
 * @param {object} context Dépendances du service.
 * @param {object} room Salon concerné.
 * @param {number} seat Place du joueur.
 * @param {object} action Action appliquée.
 * @param {number} before Place active avant l’action.
 * @returns {Promise<object>} Version enregistrée.
 */
async function recordAction(context, room, seat, action, before) {
    room.actions.push({ seat, action });
    room.version++;
    if (room.g.winner !== null) {
        room.status = 'done';
        await context.logRoomEnd(room);
    } else if (room.g.active !== before) {
        context.startTurnClock(room);
    }
    await context.saveRoom(room);

    return { data: { ok: true, version: room.version } };
}

/**
 * Valide et applique une action de jeu.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} room Salon concerné.
 * @param {*} seat Place du joueur.
 * @param {object} input Paramètres de l’opération.
 * @returns {*} Résultat de l’opération.
 */
async function act(context, room, seat, { action, v: requestedVersion }) {
    if (room.status !== 'playing') {
        return { error: 'game_over' };
    }
    if (action?.type === 'concede') {
        return context.concede(room, seat, action);
    }
    if (room.g.active !== seat) {
        return { error: 'not_turn', version: room.version };
    }
    if (await context.checkTurnClock(room)) {
        return { error: 'timeout', version: room.version };
    }
    if (Number(requestedVersion) !== room.version) {
        return { error: 'out_of_sync', version: room.version };
    }

    const before = room.g.active;
    try {
        applyAction(room.g, action);
    } catch {
        return { error: 'move' };
    }
    return recordAction(context, room, seat, action, before);
}

/**
 * Exécute une opération dans un salon accessible.
 * @param {object} context Dépendances et opérations du service.
 * @param {*} user Joueur concerné.
 * @param {*} code Code du salon.
 * @param {*} operation Opération à exécuter.
 * @returns {*} Résultat de l’opération.
 */
async function withRoom(context, user, code, operation) {
    const room = await context.findRoom(user, code);
    if (!room) {
        return { error: 'missing' };
    }
    const seat = (await pub(room, user.pseudo)).seat;
    return operation(room, seat);
}

const ROOM_FUNCTIONS = {
    newCode,
    saveRoom,
    makeRoom,
    clearTurnClock,
    startTurnClock,
    endMulligan,
    logRoomEnd,
    discardOnTimeout,
    checkTurnClock,
    prepare,
    create,
    startGame,
    join,
    findRoom,
    chooseMulligan,
    waitForRoom,
    state,
    emote,
    cancel,
    concede,
    act,
    withRoom,
};
const ROOM_OPERATIONS = Object.keys(ROOM_FUNCTIONS);

/**
 * Assemble les opérations exposées aux contrôleurs.
 * @param {object} context Dépendances et opérations du service.
 * @returns {object} Interface publique du service.
 */
function publicOperations(context) {
    return {
        newCode: context.newCode,
        makeRoom: context.makeRoom,
        saveRoom: context.saveRoom,
        endMulligan: context.endMulligan,
        checkTurnClock: context.checkTurnClock,
        logRoomEnd: context.logRoomEnd,
        prepare: context.prepare,
        create: context.create,
        join: context.join,
        findRoom: context.findRoom,
        pub,
        checkDeck,
        mulligan: (user, code, input) =>
            context.withRoom(user, code, (room, seat) => context.chooseMulligan(room, seat, input)),
        state: (user, code, input) =>
            context.withRoom(user, code, (room, seat) => context.state(room, user, seat, input)),
        emote: (user, code, input) => context.withRoom(user, code, (room, seat) => context.emote(room, seat, input)),
        act: (user, code, input) => context.withRoom(user, code, (room, seat) => context.act(room, seat, input)),
        cancel: (user, code) => context.withRoom(user, code, (room) => context.cancel(room, user)),
        unknown: (user, code) => context.withRoom(user, code, () => ({ error: 'unknown' })),
    };
}

/**
 * Assemble le service des salons.
 * @param {object} deps Dépôts, classement et validation des invitations.
 * @returns {object} Opérations sur les salons.
 */
export function createRoomService({ repos, ranking, prepareInvite }) {
    const context = { repos, ranking, prepareInvite, waiters: new Map(), turnTimers: new Map() };
    Object.assign(
        context,
        Object.fromEntries(ROOM_OPERATIONS.map((name) => [name, ROOM_FUNCTIONS[name].bind(null, context)])),
    );
    return publicOperations(context);
}
