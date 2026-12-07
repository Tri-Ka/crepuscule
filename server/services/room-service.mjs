// Gestion des salons, des parties et de leur horloge.
import { applyAction, cloneState, mulberry32, mulligan, newGame } from '../../src/engine.ts';
import { isValidDeck } from '../../src/sim.ts';
import { CARD_BY_ID } from '../../src/cards/index.ts';
import { HERO_BY_ID } from '../../src/heroes.ts';

const TURN_MS = 60_000;
const TURN_GRACE = 4_000;
const EMOTES = ['salut', 'bravo', 'merci', 'oups', 'wow', 'grr', 'attends', 'hein'];

async function pub(room, pseudo) {
    const index = room.players.findIndex((player) => player.pseudo === pseudo);
    return {
        code: room.code,
        status: room.status,
        version: room.version,
        seat: index >= 0 && room.seats ? room.seats[index] : null,
        players: room.players.map((player, i) => ({
            pseudo: player.pseudo,
            faction: player.faction,
            hero: player.hero,
            seat: room.seats ? room.seats[i] : null,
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
 * Crée le service des salons.
 * @param {object} deps Dépôts, classement et validation des invitations.
 * @returns {object} Opérations sur les salons.
 */
export function createRoomService({ repos, ranking, prepareInvite }) {
    const waiters = new Map();
    const turnTimers = new Map();

    async function newCode() {
        const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code;
        do {
            code = Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
        } while (await repos.rooms.get(code));
        return code;
    }

    async function saveRoom(room) {
        room.updated = Date.now();
        await repos.rooms.save(room);
        for (const wake of waiters.get(room.code) ?? []) {
            wake();
        }
        waiters.delete(room.code);
    }

    async function makeRoom(user, deck, hero) {
        const room = {
            code: await newCode(),
            status: 'waiting',
            created: Date.now(),
            version: 0,
            actions: [],
            g: null,
            seats: null,
            players: [{ pseudo: user.pseudo, faction: CARD_BY_ID[deck[0]].faction, hero, deck }],
        };
        await repos.rooms.cache(room);
        await saveRoom(room);
        return room;
    }

    function clearTurnClock(room) {
        clearTimeout(turnTimers.get(room.code));
        turnTimers.delete(room.code);
    }

    function startTurnClock(room) {
        room.turnAt = Date.now();
        clearTurnClock(room);
        turnTimers.set(
            room.code,
            setTimeout(
                async () => {
                    await checkTurnClock(await repos.rooms.get(room.code));
                },
                TURN_MS + TURN_GRACE + 50,
            ),
        );
    }

    async function endMulligan(room, force = false) {
        if (room.status !== 'mulligan' || (!force && !(room.mull[0] && room.mull[1]))) {
            return;
        }
        room.start = cloneState(room.g);
        room.status = 'playing';
        room.version = 1;
        startTurnClock(room);
    }

    async function logRoomEnd(room) {
        clearTurnClock(room);
        if (!room.g || room.logged) {
            return;
        }
        room.logged = true;
        try {
            await ranking.applyTrophies(room);
        } catch {
            // Une erreur de trophées ne doit pas bloquer la fin de partie.
        }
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
            await repos.events.log('game', player.pseudo, {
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

    function discardOnTimeout(room, seat) {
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

    async function checkTurnClock(room) {
        if (!room || room.status !== 'playing' || !room.g || room.g.winner !== null) {
            return false;
        }
        if (Date.now() - (room.turnAt ?? Date.now()) < TURN_MS + TURN_GRACE) {
            return false;
        }
        const seat = room.g.active;
        discardOnTimeout(room, seat);
        try {
            applyAction(room.g, { type: 'endTurn' });
        } catch {
            return false;
        }
        room.actions.push({ seat, action: { type: 'endTurn' }, timeout: true });
        room.version++;
        if (room.g.winner !== null) {
            room.status = 'done';
            await logRoomEnd(room);
        } else {
            startTurnClock(room);
        }
        await saveRoom(room);
        return true;
    }

    async function prepare(user, { code = '' }) {
        const normalized = String(code).toUpperCase();
        const room = await repos.rooms.get(normalized);
        if (!room || room.status !== 'waiting') {
            return { error: 'unavailable' };
        }
        if (!(await prepareInvite(user.pseudo, normalized))) {
            return { error: 'invitation' };
        }
        const first =
            !room.preparing || room.preparing.pseudo !== user.pseudo || Date.now() - room.preparing.at >= 45_000;
        room.preparing = { pseudo: user.pseudo, at: Date.now() };
        if (first) {
            await saveRoom(room);
        } else {
            await repos.rooms.cache(room);
        }
        return { data: { ok: true } };
    }

    async function create(user, { deck, hero }) {
        const error = await checkDeck(deck, hero);
        if (error) {
            return { error };
        }
        return { data: await pub(await makeRoom(user, deck, hero), user.pseudo) };
    }

    function startGame(room) {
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

    async function join(user, { code = '', deck, hero }) {
        const room = await repos.rooms.get(String(code).toUpperCase().trim());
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
        startGame(room);
        await saveRoom(room);
        return { data: await pub(room, user.pseudo) };
    }

    async function findRoom(user, code) {
        const room = await repos.rooms.get(String(code ?? '').toUpperCase());
        if (!room || !room.players.some((player) => player.pseudo === user.pseudo)) {
            return null;
        }
        return room;
    }

    async function chooseMulligan(room, seat, { idx }) {
        if (room.status !== 'mulligan') {
            return { error: 'mulligan_started' };
        }
        if (!room.mull[seat]) {
            const ids = (Array.isArray(idx) ? idx : []).map(Number).filter((i) => Number.isInteger(i));
            mulligan(room.g, seat, ids, mulberry32((room.mullSeed + 7919 * (seat + 1)) >>> 0));
            room.mull[seat] = true;
        }
        await endMulligan(room);
        await saveRoom(room);
        return { data: { ok: true } };
    }

    async function waitForRoom(code) {
        await new Promise((resolve) => {
            const pending = waiters.get(code) ?? [];
            pending.push(resolve);
            waiters.set(code, pending);
            setTimeout(() => {
                const remaining = (waiters.get(code) ?? []).filter((wake) => wake !== resolve);
                if (remaining.length) {
                    waiters.set(code, remaining);
                } else {
                    waiters.delete(code);
                }
                resolve();
            }, 20000);
        });
    }

    async function state(room, user, seat, { v = -1, e = -1 }) {
        const version = Number(v);
        if (room.status === 'mulligan' && Date.now() - room.mullAt > 90_000) {
            await endMulligan(room, true);
            await saveRoom(room);
        }
        await checkTurnClock(room);
        if (room.version <= version && (room.emoteN ?? 0) <= Number(e)) {
            await waitForRoom(room.code);
        }
        const out = await pub(room, user.pseudo);
        if (room.status === 'mulligan') {
            out.hand = room.g.players[seat].hand;
            out.mullDone = room.mull[seat];
        }
        if (version < 1 && room.start) {
            out.start = room.start;
        }
        out.actions = room.actions.slice(Math.max(0, version - 1));
        out.from = Math.max(1, version);
        out.emotes = room.emotes ?? [];
        return { data: out };
    }

    async function emote(room, seat, { id }) {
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
        await saveRoom(room);
        return { data: { ok: true } };
    }

    async function cancel(room, user) {
        if (room.status !== 'waiting' || room.players[0].pseudo !== user.pseudo) {
            return { error: 'cancel' };
        }
        room.status = 'cancelled';
        clearTurnClock(room);
        await saveRoom(room);
        await repos.rooms.delete(room.code);
        return { data: { ok: true } };
    }

    async function concede(room, seat, action) {
        room.g.winner = 1 - seat;
        room.g.endReason = 'abandon';
        room.actions.push({ seat, action });
        room.version++;
        room.status = 'done';
        await logRoomEnd(room);
        await saveRoom(room);
        return { data: { ok: true, version: room.version } };
    }

    async function act(room, seat, { action, v }) {
        if (room.status !== 'playing') {
            return { error: 'game_over' };
        }
        if (action?.type === 'concede') {
            return concede(room, seat, action);
        }
        if (room.g.active !== seat) {
            return { error: 'not_turn', version: room.version };
        }
        if (await checkTurnClock(room)) {
            return { error: 'timeout', version: room.version };
        }
        if (Number(v) !== room.version) {
            return { error: 'out_of_sync', version: room.version };
        }
        const before = room.g.active;
        try {
            applyAction(room.g, action);
        } catch {
            return { error: 'move' };
        }
        room.actions.push({ seat, action });
        room.version++;
        if (room.g.winner !== null) {
            room.status = 'done';
            await logRoomEnd(room);
        } else if (room.g.active !== before) {
            startTurnClock(room);
        }
        await saveRoom(room);
        return { data: { ok: true, version: room.version } };
    }

    async function withRoom(user, code, operation) {
        const room = await findRoom(user, code);
        if (!room) {
            return { error: 'missing' };
        }
        const seat = (await pub(room, user.pseudo)).seat;
        return operation(room, seat);
    }

    return {
        newCode,
        pub,
        checkDeck,
        makeRoom,
        saveRoom,
        endMulligan,
        checkTurnClock,
        logRoomEnd,
        prepare,
        create,
        join,
        findRoom,
        mulligan: (user, code, input) => withRoom(user, code, (room, seat) => chooseMulligan(room, seat, input)),
        state: (user, code, input) => withRoom(user, code, (room, seat) => state(room, user, seat, input)),
        emote: (user, code, input) => withRoom(user, code, (room, seat) => emote(room, seat, input)),
        act: (user, code, input) => withRoom(user, code, (room, seat) => act(room, seat, input)),
        cancel: (user, code) => withRoom(user, code, (room) => cancel(room, user)),
        unknown: (user, code) => withRoom(user, code, () => ({ error: 'unknown' })),
    };
}
