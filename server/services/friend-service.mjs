// Amis : liste et présence, demandes d'ami (par code d'ami), invitations en duel.

import {
    forgetPseudo,
    hasRequestFrom,
    isFriend,
    makeFriends,
    MAX_PENDING_REQUESTS,
    normalizeFriendCode,
    randomFriendCode,
    requestFriendship,
    separate,
} from '../domain/friends.mjs';
import { isValidPseudo } from '../domain/pseudo.mjs';
import { fail, ok } from '../domain/result.mjs';
import { roomView } from '../domain/room.mjs';

/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */

/** Contre la devinette des codes d'ami : 20 codes faux par tranche de 10 minutes au plus. */
const WRONG_CODE_WINDOW_MS = 10 * 60_000;
const WRONG_CODE_MAX = 20;

export class FriendService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {import('./presence.mjs').Presence} deps.presence
     * @param {import('./presence.mjs').Invitations} deps.invitations
     * @param {import('./room-service.mjs').RoomService} deps.rooms
     */
    constructor({ repos, presence, invitations, rooms }) {
        this.users = repos.users;
        this.events = repos.events;
        this.roomRepo = repos.rooms;
        this.presence = presence;
        this.invitations = invitations;
        this.roomService = rooms;

        /** Codes faux récents, par pseudo. @type {Map<string, number[]>} */
        this.wrongCodes = new Map();
    }

    /**
     * Signe de vie du joueur, et tout ce que l'écran des amis affiche : son code, ses amis (en ligne d'abord),
     * les demandes reçues et envoyées, les invitations en duel encore valables.
     *
     * @param {User} user
     * @param {{ where?: unknown }} input  'game' pendant une partie.
     */
    async overview(user, { where = 'menu' }) {
        this.presence.ping(user.pseudo, where);

        const friends = (user.friends ?? [])
            .map((pseudo) => ({ pseudo, ...this.presence.statusOf(pseudo) }))
            .sort((a, b) => Number(b.online) - Number(a.online) || a.pseudo.localeCompare(b.pseudo));

        return {
            code: await this.#ensureFriendCode(user),
            friends,
            incoming: user.friendIn ?? [],
            outgoing: user.friendOut ?? [],
            invites: (await this.#openInvitations(user)).map((invite) => ({ from: invite.from, code: invite.code })),
        };
    }

    /**
     * Ajoute un ami par son code (la demande devient une amitié si l'autre nous avait déjà demandé).
     *
     * @param {User} user
     * @param {unknown} code
     * @returns {Promise<ServiceResult>}
     */
    async addByCode(user, code) {
        const recentWrong = this.#recentWrongCodes(user.pseudo);
        if (recentWrong.length >= WRONG_CODE_MAX) {
            return fail('too_many_codes');
        }

        const cleanCode = normalizeFriendCode(code);
        const owner = cleanCode ? await this.users.pseudoByFriendCode(cleanCode) : undefined;

        if (!owner) {
            this.wrongCodes.set(user.pseudo, [...recentWrong, Date.now()]);
            return fail('code_unknown');
        }
        if (owner === user.pseudo) {
            return fail('own_code');
        }

        return this.#befriend(user, owner, false);
    }

    /**
     * Accepte la demande d'ami d'un joueur.
     *
     * @param {User} user
     * @param {unknown} pseudo
     * @returns {Promise<ServiceResult>}
     */
    async accept(user, pseudo) {
        return this.#befriend(user, String(pseudo).trim(), true);
    }

    /**
     * Refuse une demande, ou retire un ami (les deux reviennent au même : plus aucun lien).
     *
     * @param {User} user
     * @param {unknown} pseudo
     * @returns {Promise<ServiceResult>}
     */
    async unfriend(user, pseudo) {
        const typed = String(pseudo).trim();
        const target = await this.#findOther(typed);

        if (!target) {
            // compte supprimé entre-temps : on nettoie seulement chez soi
            forgetPseudo(user, typed);
            await this.users.save(user);
            return ok({ ok: true });
        }
        if (target.pseudo === user.pseudo) {
            return fail('player_unknown');
        }

        separate(user, target);
        await this.#saveBoth(user, target);

        return ok({ ok: true });
    }

    /**
     * Invite un ami en ligne (et pas en pleine partie) dans un nouveau salon.
     *
     * @param {User} user
     * @param {{ pseudo?: unknown, deck?: unknown, hero?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async invite(user, { pseudo = '', deck, hero }) {
        const guest = String(pseudo).trim();
        const problem = this.#invitationProblem(user, guest) ?? this.roomService.armyProblem(user, deck, hero);

        if (problem) {
            return fail(problem, undefined, { pseudo: guest });
        }

        const room = await this.roomService.open(user, deck, hero);
        this.invitations.add(guest, user.pseudo, room.code);
        this.events.log('invite', user.pseudo, { to: guest });

        return ok(roomView(room, user.pseudo));
    }

    /**
     * Refuse une invitation en duel.
     *
     * @param {User} user
     * @param {unknown} code
     */
    async decline(user, code) {
        await this.roomService.decline(user, code);

        return ok({ ok: true });
    }

    // ---------- aides internes ----------

    /**
     * Ajoute ou accepte : amis tout de suite si l'autre avait déjà demandé, sinon demande envoyée.
     *
     * @param {User} user
     * @param {string} pseudo
     * @param {boolean} mustHaveRequest  true pour « accepter » : il faut une demande de sa part.
     */
    async #befriend(user, pseudo, mustHaveRequest) {
        const target = await this.#findOther(pseudo);

        if (!target || target.pseudo === user.pseudo) {
            return fail('player_unknown');
        }
        if (isFriend(user, target.pseudo)) {
            return ok({ ok: true, state: 'ami', pseudo: target.pseudo });
        }

        if (mustHaveRequest || hasRequestFrom(user, target.pseudo)) {
            return this.#acceptRequest(user, target);
        }

        return this.#sendRequest(user, target);
    }

    async #acceptRequest(user, target) {
        if (!hasRequestFrom(user, target.pseudo)) {
            return fail('no_request');
        }

        makeFriends(user, target);
        await this.#saveBoth(user, target);

        return ok({ ok: true, state: 'ami', pseudo: target.pseudo });
    }

    async #sendRequest(user, target) {
        if ((target.friendIn ?? []).length >= MAX_PENDING_REQUESTS) {
            return fail('too_many_requests');
        }

        requestFriendship(user, target);
        await this.#saveBoth(user, target);

        return ok({ ok: true, state: 'demande', pseudo: target.pseudo });
    }

    /** Pourquoi on ne peut pas inviter ce joueur ('not_friend', 'offline', 'in_game'), ou null. */
    #invitationProblem(user, guest) {
        if (!isFriend(user, guest)) {
            return 'not_friend';
        }

        const status = this.presence.statusOf(guest);

        if (!status.online) {
            return 'offline';
        }

        return status.inGame ? 'in_game' : null;
    }

    /** Invitations reçues dont le salon attend toujours (les autres sont oubliées). */
    async #openInvitations(user) {
        const waiting = new Set();

        for (const invite of this.invitations.of(user.pseudo)) {
            const room = await this.roomRepo.get(invite.code);
            if (room?.status === 'waiting') {
                waiting.add(invite.code);
            }
        }

        return this.invitations.keepOnly(user.pseudo, (invite) => waiting.has(invite.code));
    }

    /** Code d'ami du joueur, créé à la première demande. */
    async #ensureFriendCode(user) {
        if (user.friendCode && (await this.users.pseudoByFriendCode(user.friendCode)) === user.pseudo) {
            return user.friendCode;
        }

        let code;
        do {
            code = randomFriendCode();
        } while (await this.users.pseudoByFriendCode(code));

        user.friendCode = code;
        await this.users.save(user);

        return code;
    }

    /** Codes faux tapés par ce joueur ces 10 dernières minutes. */
    #recentWrongCodes(pseudo) {
        const now = Date.now();

        return (this.wrongCodes.get(pseudo) ?? []).filter((at) => now - at < WRONG_CODE_WINDOW_MS);
    }

    async #findOther(pseudo) {
        return isValidPseudo(pseudo) ? this.users.get(pseudo) : null;
    }

    async #saveBoth(user, target) {
        await this.users.save(user);
        await this.users.save(target);
    }
}
