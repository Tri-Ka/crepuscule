// Espace admin : consulter les comptes et le journal, agir sur un compte (rôle, suspension, sessions,
// mot de passe, gemmes, suppression). Chaque action est notée dans le journal avec le nom de l'admin.
// Un admin ne peut ni se retirer le rôle, ni se suspendre, ni se supprimer (pour ne pas se fermer la porte).

import { CARD_BY_ID } from '../../src/cards/index.ts';
import { isValidPassword, setPassword } from '../domain/password.mjs';
import { samePseudo } from '../domain/pseudo.mjs';
import { fail, ok } from '../domain/result.mjs';
import { closeSessions } from '../domain/session.mjs';
import { clip, toInteger } from '../domain/text.mjs';

/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').Session} Session */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */

const MAX_GEMS = 99_999_999;
const MAX_CARD_CHANGE = 99;
const STATS_DAYS = 14;
const EVENTS_PAGE_MAX = 100;

export class AdminService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {import('./profile-service.mjs').ProfileService} deps.profiles
     * @param {import('./stats-service.mjs').StatsService} deps.stats
     * @param {import('./save-service.mjs').SaveService} deps.saves
     * @param {import('./analytics-service.mjs').AnalyticsService} deps.analytics
     */
    constructor({ repos, profiles, stats, saves, analytics }) {
        this.users = repos.users;
        this.events = repos.events;
        this.profiles = profiles;
        this.stats = stats;
        this.saves = saves;
        this.analytics = analytics;
    }

    // ---------- consultation ----------

    /** Tous les comptes, les plus récemment vus d'abord. */
    async listUsers() {
        const users = (await this.users.list()).map((user) => this.profiles.summary(user));

        users.sort((a, b) => String(b.lastSeen ?? '').localeCompare(String(a.lastSeen ?? '')));

        return ok({ users });
    }

    /**
     * Fiche d'un compte et son bilan tiré du journal.
     *
     * @param {string} pseudo
     * @returns {Promise<ServiceResult>}
     */
    async userDetail(pseudo) {
        const user = await this.users.get(pseudo);
        if (!user) {
            return fail('account_missing');
        }

        return ok({ user: this.profiles.detail(user), totals: await this.stats.playerTotals(user.pseudo) });
    }

    /**
     * Une page du journal (10 événements par défaut, 100 au plus).
     *
     * @param {{ type?: string|null, pseudo?: string|null, offset?: unknown, limit?: unknown }} filters
     */
    async listEvents({ type, pseudo, offset, limit }) {
        const page = await this.events.query({
            pseudo: pseudo || undefined,
            types: type ? type.split(',') : undefined,
            offset: Math.max(0, Number(offset) || 0),
            limit: Math.min(EVENTS_PAGE_MAX, Math.max(1, Number(limit) || 10)),
        });

        return ok(page);
    }

    /** Tableau de bord : activité des 14 derniers jours, nombre de comptes, d'admins et de comptes suspendus. */
    async dashboard() {
        const users = await this.users.list();

        return ok({
            ...(await this.stats.recentActivity(STATS_DAYS)),
            accounts: users.length,
            admins: users.filter((user) => user.role === 'admin').length,
            banned: users.filter((user) => user.banned).length,
        });
    }

    /** Vue d'ensemble d'une période (graphiques du tableau de bord). */
    async overview(days) {
        return ok(await this.analytics.overview(days));
    }

    /** Équilibrage des peuples sur une période. */
    async balance(days) {
        return ok(await this.analytics.balance(days));
    }

    /** Économie sur une période. */
    async economy(days) {
        return ok(await this.analytics.economy(days));
    }

    async campaign() {
        return ok({ heroes: await this.stats.campaign() });
    }

    async challenges() {
        return ok({ challenges: await this.stats.challenges() });
    }

    async stories() {
        return ok({ chapters: await this.stats.stories() });
    }

    // ---------- actions sur un compte ----------

    /**
     * Compte visé par une action, ou null s'il n'existe pas.
     *
     * @param {unknown} pseudo
     * @returns {Promise<User|null>}
     */
    async target(pseudo) {
        return this.users.get(String(pseudo ?? ''));
    }

    /**
     * Donne ou retire le rôle admin.
     *
     * @param {Session} admin
     * @param {User} user
     * @param {{ role?: unknown }} input
     */
    async setRole(admin, user, { role }) {
        const newRole = role === 'admin' ? 'admin' : 'joueur';

        if (isSelf(admin, user) && newRole !== 'admin') {
            return fail('self_role');
        }

        if (newRole === 'admin') {
            user.role = 'admin';
        } else {
            delete user.role;
        }

        return this.#done(admin, user, 'rôle', { role: newRole });
    }

    /**
     * Suspend un compte (toutes ses sessions sont fermées) ou le réactive.
     *
     * @param {Session} admin
     * @param {User} user
     * @param {{ banned?: unknown, reason?: unknown }} input
     */
    async setBanned(admin, user, { banned, reason }) {
        if (isSelf(admin, user)) {
            return fail('self_ban');
        }

        if (!banned) {
            delete user.banned;
            return this.#done(admin, user, 'réactivation', {});
        }

        const cleanReason = clip(reason, 200);
        user.banned = { at: new Date().toISOString(), by: admin.user.pseudo, reason: cleanReason };
        closeSessions(user);

        return this.#done(admin, user, 'suspension', { reason: cleanReason });
    }

    /**
     * Ferme toutes les sessions du compte (pour soi-même : toutes sauf celle en cours).
     *
     * @param {Session} admin
     * @param {User} user
     */
    async kick(admin, user) {
        closeSessions(user, isSelf(admin, user) ? admin.secret : undefined);

        return this.#done(admin, user, 'déconnexion forcée', {});
    }

    /**
     * Donne un nouveau mot de passe (les sessions du joueur sont fermées).
     *
     * @param {Session} admin
     * @param {User} user
     * @param {{ mdp?: unknown }} input
     */
    async resetPassword(admin, user, { mdp }) {
        const password = String(mdp ?? '');

        if (!isValidPassword(password)) {
            return fail('password_invalid');
        }

        setPassword(user, password);
        if (!isSelf(admin, user)) {
            closeSessions(user);
        }

        return this.#done(admin, user, 'mot de passe', {});
    }

    /**
     * Fixe le solde de gemmes. Les sessions du joueur sont fermées : il se reconnecte et recharge sa sauvegarde.
     *
     * @param {Session} admin
     * @param {User} user
     * @param {{ gems?: unknown }} input
     */
    async setGems(admin, user, { gems }) {
        const amount = toInteger(gems);

        if (amount === null || amount < 0 || amount > MAX_GEMS) {
            return fail('gems_invalid');
        }

        const change = this.saves.setGems(user, amount);
        if (!change) {
            return fail('no_save');
        }

        if (!isSelf(admin, user)) {
            closeSessions(user);
        }

        return this.#done(admin, user, 'gemmes', { before: change.before, after: amount });
    }

    /**
     * Donne (ou retire) des exemplaires d'une carte. Les sessions du joueur sont fermées : il recharge sa sauvegarde.
     *
     * @param {Session} admin
     * @param {User} user
     * @param {{ card?: unknown, count?: unknown }} input
     */
    async changeCards(admin, user, { card, count }) {
        const cardId = String(card ?? '');
        const delta = toInteger(count);

        if (!CARD_BY_ID[cardId]) {
            return fail('card_missing');
        }
        if (delta === null || delta === 0 || Math.abs(delta) > MAX_CARD_CHANGE) {
            return fail('count_invalid');
        }

        const change = this.saves.changeCards(user, cardId, delta);
        if (!change) {
            return fail('no_save');
        }

        if (!isSelf(admin, user)) {
            closeSessions(user);
        }

        return this.#done(admin, user, delta > 0 ? 'cartes données' : 'cartes retirées', { card: cardId, ...change });
    }

    /**
     * Supprime un compte.
     *
     * @param {Session} admin
     * @param {User} user
     */
    async deleteAccount(admin, user) {
        if (isSelf(admin, user)) {
            return fail('self_delete');
        }

        await this.users.delete(user.pseudo);
        this.#note(admin, user, 'suppression', {});

        return ok({ ok: true });
    }

    // ---------- aides internes ----------

    /** Enregistre le compte modifié, note l'action, renvoie le nouveau résumé du compte. */
    async #done(admin, user, action, details) {
        await this.users.save(user);
        this.#note(admin, user, action, details);

        return ok({ ok: true, user: this.profiles.summary(user) });
    }

    #note(admin, user, action, details) {
        this.events.log('admin', user.pseudo, { by: admin.user.pseudo, action, ...details });
    }
}

/**
 * L'admin agit-il sur son propre compte ?
 *
 * @param {Session} admin
 * @param {User} user
 */
function isSelf(admin, user) {
    return samePseudo(admin.user.pseudo, user.pseudo);
}
