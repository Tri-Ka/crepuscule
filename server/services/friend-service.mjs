// Gestion des amis, de leur présence et des invitations en duel.
import { randomInt } from 'node:crypto';

const CODE_ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;
const ONLINE_MS = 40_000;
const INVITE_MS = 120_000;
const TRIES_MS = 10 * 60_000;

function normCode(value) {
    const code = String(value)
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
    return code.length === 5 ? code : '';
}

function add(list, value) {
    return [...new Set([...(list ?? []), value])];
}

function del(list, value) {
    return (list ?? []).filter((item) => item !== value);
}

function unlink(user, target) {
    user.friends = del(user.friends, target.pseudo);
    target.friends = del(target.friends, user.pseudo);
    user.friendIn = del(user.friendIn, target.pseudo);
    target.friendOut = del(target.friendOut, user.pseudo);
    user.friendOut = del(user.friendOut, target.pseudo);
    target.friendIn = del(target.friendIn, user.pseudo);
}

function link(user, target) {
    user.friends = add(user.friends, target.pseudo);
    target.friends = add(target.friends, user.pseudo);
    user.friendIn = del(user.friendIn, target.pseudo);
    target.friendOut = del(target.friendOut, user.pseudo);
    user.friendOut = del(user.friendOut, target.pseudo);
    target.friendIn = del(target.friendIn, user.pseudo);
}

/** Crée le service des amis. @param {object} deps Dépôts et fonctions de salon. @returns {object} Service des amis. */
export function createFriendService({ repos, rooms }) {
    const presence = new Map();
    const invites = new Map();
    const codeTries = new Map();

    function purge() {
        const now = Date.now();
        for (const [pseudo, entry] of presence) {
            if (now - entry.at >= ONLINE_MS) {
                presence.delete(pseudo);
            }
        }
        for (const [pseudo, entries] of invites) {
            const active = entries.filter((entry) => now - entry.at < INVITE_MS);
            if (active.length) {
                invites.set(pseudo, active);
            } else {
                invites.delete(pseudo);
            }
        }
        for (const [pseudo, entries] of codeTries) {
            const active = entries.filter((at) => now - at < TRIES_MS);
            if (active.length) {
                codeTries.set(pseudo, active);
            } else {
                codeTries.delete(pseudo);
            }
        }
    }
    setInterval(purge, INVITE_MS).unref();

    async function ensureCode(user) {
        if (user.friendCode && (await repos.users.getByFriendCode(user.friendCode)) === user.pseudo) {
            return user.friendCode;
        }
        let code;
        do {
            code = normCode(Array.from({ length: 5 }, () => CODE_ABC[randomInt(CODE_ABC.length)]).join(''));
        } while (await repos.users.hasFriendCode(code));
        user.friendCode = code;
        await repos.users.save(user);
        return code;
    }

    function status(pseudo) {
        const entry = presence.get(pseudo);
        const online = !!entry && Date.now() - entry.at < ONLINE_MS;
        return { pseudo, online, inGame: online && entry.where === 'game' };
    }

    async function friends(user, { where = 'menu' }) {
        presence.set(user.pseudo, { at: Date.now(), where: where === 'game' ? 'game' : 'menu' });
        const active = [];
        for (const invite of invites.get(user.pseudo) ?? []) {
            if (Date.now() - invite.at < INVITE_MS && (await repos.rooms.get(invite.code))?.status === 'waiting') {
                active.push(invite);
            }
        }
        invites.set(user.pseudo, active);
        return {
            code: await ensureCode(user),
            friends: (user.friends ?? [])
                .map(status)
                .sort((a, b) => Number(b.online) - Number(a.online) || a.pseudo.localeCompare(b.pseudo)),
            incoming: user.friendIn ?? [],
            outgoing: user.friendOut ?? [],
            invites: active.map((invite) => ({ from: invite.from, code: invite.code })),
        };
    }

    async function findCodeOwner(user, code) {
        const now = Date.now();
        const tries = (codeTries.get(user.pseudo) ?? []).filter((at) => now - at < TRIES_MS);
        if (tries.length >= 20) {
            return { error: 'tries' };
        }
        const normalized = normCode(code);
        const owner = normalized ? await repos.users.getByFriendCode(normalized) : undefined;
        if (!owner) {
            codeTries.set(user.pseudo, [...tries, now]);
            return { error: 'code' };
        }
        if (owner === user.pseudo) {
            return { error: 'own_code' };
        }
        return { pseudo: owner };
    }

    async function savePair(user, target) {
        await repos.users.save(user);
        await repos.users.save(target);
    }

    async function addFriend(user, target, action) {
        if ((user.friends ?? []).includes(target.pseudo)) {
            return { ok: true, state: 'ami', pseudo: target.pseudo };
        }
        if (action === 'accept' || (user.friendIn ?? []).includes(target.pseudo)) {
            if (!(user.friendIn ?? []).includes(target.pseudo)) {
                return { error: 'no_request' };
            }
            link(user, target);
            await savePair(user, target);
            return { ok: true, state: 'ami', pseudo: target.pseudo };
        }
        if ((target.friendIn ?? []).length >= 50) {
            return { error: 'too_many_requests' };
        }
        target.friendIn = add(target.friendIn, user.pseudo);
        user.friendOut = add(user.friendOut, target.pseudo);
        await savePair(user, target);
        return { ok: true, state: 'demande', pseudo: target.pseudo };
    }

    async function friend(user, { action = '', pseudo = '', code = '' }) {
        let name = String(pseudo).trim();
        if (action === 'add') {
            const result = await findCodeOwner(user, code);
            if (result.error) {
                return result;
            }
            name = result.pseudo;
        }
        const target = PSEUDO_RE.test(name) ? await repos.users.get(name) : null;
        if (!target && (action === 'remove' || action === 'refuse')) {
            user.friends = del(user.friends, name);
            user.friendIn = del(user.friendIn, name);
            user.friendOut = del(user.friendOut, name);
            await repos.users.save(user);
            return { ok: true };
        }
        if (!target || target.pseudo === user.pseudo) {
            return { error: 'pseudo' };
        }
        if (action === 'add' || action === 'accept') {
            return addFriend(user, target, action);
        }
        if (action === 'refuse' || action === 'remove') {
            unlink(user, target);
            await savePair(user, target);
            return { ok: true };
        }
        return { error: 'action' };
    }

    async function invite(user, { pseudo = '', deck, hero }) {
        const name = String(pseudo).trim();
        if (!(user.friends ?? []).includes(name)) {
            return { error: 'not_friend' };
        }
        const entry = presence.get(name);
        if (!entry || Date.now() - entry.at >= ONLINE_MS) {
            return { error: 'offline', pseudo: name };
        }
        if (entry.where === 'game') {
            return { error: 'in_game', pseudo: name };
        }
        const error = await rooms.checkDeck(deck, hero);
        if (error) {
            return { error };
        }
        const room = await rooms.makeRoom(user, deck, hero);
        invites.set(name, [
            ...(invites.get(name) ?? []).filter((item) => item.from !== user.pseudo),
            { from: user.pseudo, code: room.code, at: Date.now() },
        ]);
        await repos.events.log('invite', user.pseudo, { to: name });
        return { data: await rooms.pub(room, user.pseudo) };
    }

    async function decline(user, { code = '' }) {
        const normalized = String(code).toUpperCase();
        const mine = (invites.get(user.pseudo) ?? []).find((item) => item.code === normalized);
        invites.set(
            user.pseudo,
            (invites.get(user.pseudo) ?? []).filter((item) => item.code !== normalized),
        );
        const room = mine ? await repos.rooms.get(normalized) : null;
        if (room && room.status === 'waiting') {
            room.status = 'declined';
            room.declinedBy = user.pseudo;
            await rooms.saveRoom(room);
        }
        return { ok: true };
    }

    async function prepare(pseudo, code) {
        const invite = (invites.get(pseudo) ?? []).find((item) => item.code === code);
        if (!invite) {
            return false;
        }
        invite.at = Date.now();
        return true;
    }

    return { friends, friend, invite, decline, prepare };
}
