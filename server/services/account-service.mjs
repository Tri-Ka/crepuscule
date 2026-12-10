// Compte du joueur connecté : adresse e-mail (confirmer, renvoyer le code, changer), mot de passe,
// question secrète, déconnexion.

import { codeRecentlySent, issueMailCode, normalizeEmail } from '../domain/email.mjs';
import {
    checkPassword,
    hashSecret,
    isValidPassword,
    newSalt,
    normalizeAnswer,
    setPassword,
} from '../domain/password.mjs';
import { forgetPseudo } from '../domain/friends.mjs';
import { samePseudo } from '../domain/pseudo.mjs';
import { fail, ok } from '../domain/result.mjs';
import { closeSession, closeSessions } from '../domain/session.mjs';

/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */
/** @typedef {import('./auth-service.mjs').RequestContext} RequestContext */

const QUESTION_MAX_LENGTH = 120;
const QUESTION_MIN_LENGTH = 5;
const ANSWER_MIN_LENGTH = 2;

export class AccountService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {ReturnType<import('./mailer.mjs').createMailer>} deps.mailer
     * @param {import('./auth-service.mjs').AuthService} deps.auth
     */
    constructor({ repos, mailer, auth }) {
        this.users = repos.users;
        this.events = repos.events;
        this.mailer = mailer;
        this.auth = auth;
    }

    /**
     * Fiche du compte pour l'écran « Mon compte ».
     *
     * @param {User} user
     */
    info(user) {
        return { ...this.auth.view(user), question: user.secretQ ?? null, trophies: user.trophies ?? 0 };
    }

    /**
     * Confirme l'adresse e-mail avec le code reçu.
     *
     * @param {User} user
     * @param {{ code?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async verifyEmail(user, { code = '' }, context) {
        if (user.emailOk) {
            return ok(this.auth.view(user));
        }

        const problem = await this.auth.useMailCode(user, 'verify', code);
        if (problem) {
            return fail(problem);
        }

        user.emailOk = true;
        await this.users.save(user);
        this.events.log('email_ok', user.pseudo, { ip: context.ip });

        return ok(this.auth.view(user));
    }

    /**
     * Renvoie le code de confirmation (une fois par minute au plus).
     *
     * @param {User} user
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async resendCode(user, context) {
        if (!user.email || user.emailOk) {
            return ok(this.auth.view(user));
        }
        if (codeRecentlySent(user, 'verify')) {
            return fail('resend_too_soon');
        }

        await this.#sendVerifyCode(user, user.email, context);

        return ok(this.auth.view(user));
    }

    /**
     * Ajoute ou change l'adresse e-mail. Changer une adresse déjà confirmée demande le mot de passe ;
     * corriger une adresse pas encore confirmée, non.
     *
     * @param {User} user
     * @param {{ email?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async changeEmail(user, { email = '', mdp }, context) {
        if (user.emailOk && !checkPassword(user, mdp ?? '')) {
            return fail('password_wrong');
        }

        const address = normalizeEmail(email);
        if (!address) {
            return fail('email_invalid');
        }

        const problem = await this.#emailChangeProblem(user, address);
        if (problem === 'unchanged') {
            return ok(this.auth.view(user));
        }
        if (problem) {
            return fail(problem);
        }

        user.email = address;
        user.emailOk = false;
        await this.#sendVerifyCode(user, address, context, 'email');

        return ok(this.auth.view(user));
    }

    /**
     * Un invité devient un compte complet : adresse e-mail (confirmée ensuite par code) et mot de passe.
     * Pseudo, sauvegarde et session restent les mêmes : rien n'est perdu.
     *
     * @param {User} user
     * @param {{ email?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async upgradeGuest(user, { email = '', mdp = '' }, context) {
        if (!user.guest) {
            return fail('not_guest');
        }

        const address = normalizeEmail(email);
        if (!address) {
            return fail('email_invalid');
        }
        if (!isValidPassword(mdp)) {
            return fail('upgrade_password_invalid');
        }
        if (await this.users.getByEmail(address)) {
            return fail('email_used');
        }

        user.email = address;
        user.emailOk = false;
        setPassword(user, mdp);
        delete user.guest;
        await this.#sendVerifyCode(user, address, context, 'upgrade');

        return ok(this.auth.view(user));
    }

    /**
     * Change le mot de passe ; les autres appareils sont déconnectés.
     *
     * @param {import('../domain/types.mjs').Session} session
     * @param {{ old?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async changePassword({ user, secret }, { old = '', mdp = '' }, context) {
        if (!checkPassword(user, old)) {
            return fail('old_password_wrong');
        }
        if (!isValidPassword(mdp)) {
            return fail('new_password_invalid');
        }

        setPassword(user, mdp);
        closeSessions(user, secret);
        await this.users.save(user);
        this.events.log('password', user.pseudo, { ip: context.ip, device: context.device });

        return ok({ ok: true });
    }

    /**
     * Choisit la question secrète et sa réponse (seule l'empreinte de la réponse est gardée).
     *
     * @param {User} user
     * @param {{ mdp?: unknown, question?: unknown, answer?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async setSecretQuestion(user, { mdp = '', question = '', answer = '' }, context) {
        if (!checkPassword(user, mdp)) {
            return fail('password_wrong_plain');
        }

        const cleanQuestion = String(question).trim().slice(0, QUESTION_MAX_LENGTH);
        const cleanAnswer = normalizeAnswer(answer);

        if (cleanQuestion.length < QUESTION_MIN_LENGTH) {
            return fail('question_short');
        }
        if (cleanAnswer.length < ANSWER_MIN_LENGTH) {
            return fail('answer_short');
        }

        user.secretQ = cleanQuestion;
        user.secretSalt = newSalt();
        user.secretA = hashSecret(cleanAnswer, user.secretSalt);
        await this.users.save(user);
        this.events.log('secret', user.pseudo, { ip: context.ip });

        return ok({ ok: true });
    }

    /**
     * Ferme la session utilisée (les autres appareils restent connectés).
     *
     * @param {import('../domain/types.mjs').Session} session
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async logout({ user, secret }, context) {
        closeSession(user, secret);
        await this.users.save(user);
        this.events.log('logout', user.pseudo, { ip: context.ip });

        return ok({ ok: true });
    }

    /**
     * Le joueur supprime son propre compte, définitivement. Un compte complet confirme par son mot de passe ; un invité
     * (qui n'en a pas) en retapant son pseudo. Le pseudo est retiré des listes d'amis et des demandes des autres joueurs.
     *
     * @param {User} user
     * @param {{ mdp?: unknown, pseudo?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async deleteOwnAccount(user, { mdp = '', pseudo = '' }, context) {
        if (user.guest && !samePseudo(String(pseudo).trim(), user.pseudo)) {
            return fail('delete_pseudo_wrong');
        }
        if (!user.guest && !checkPassword(user, mdp)) {
            return fail('password_wrong');
        }

        await this.#forgetInFriendLists(user);
        await this.users.delete(user.pseudo);
        this.events.log('delete_self', user.pseudo, {
            ip: context.ip,
            device: context.device,
            guest: Boolean(user.guest),
        });

        return ok({ ok: true });
    }

    // ---------- aides internes ----------

    /**
     * Retire le pseudo d'un compte supprimé des listes des joueurs qui le connaissaient (amis, demandes reçues ou
     * envoyées). Un compte qui n'existe plus est simplement ignoré.
     *
     * @param {User} user
     */
    async #forgetInFriendLists(user) {
        const known = new Set([...(user.friends ?? []), ...(user.friendIn ?? []), ...(user.friendOut ?? [])]);

        for (const pseudo of known) {
            const other = await this.users.get(pseudo);
            if (other) {
                forgetPseudo(other, user.pseudo);
                await this.users.save(other);
            }
        }
    }

    /**
     * Pourquoi l'adresse ne peut pas être prise : 'email_used' (autre compte), 'unchanged' (rien à faire), ou null.
     *
     * @param {User} user
     * @param {string} address
     */
    async #emailChangeProblem(user, address) {
        if (address === user.email && user.emailOk) {
            return 'unchanged';
        }

        const owner = await this.users.getByEmail(address);
        if (owner && owner.pseudo !== user.pseudo) {
            return 'email_used';
        }

        // même adresse pas encore confirmée, code envoyé il y a moins d'une minute : on n'en renvoie pas
        if (address === user.email && codeRecentlySent(user, 'verify')) {
            return 'unchanged';
        }

        return null;
    }

    /**
     * Crée un code de confirmation, enregistre le compte, journalise si demandé, puis envoie le code.
     *
     * @param {User} user
     * @param {string} address
     * @param {RequestContext} context
     * @param {string} [eventType]  Événement à journaliser avant l'envoi.
     */
    async #sendVerifyCode(user, address, context, eventType) {
        const code = issueMailCode(user, 'verify');
        await this.users.save(user);

        if (eventType) {
            this.events.log(eventType, user.pseudo, { ip: context.ip });
        }

        this.mailer.sendCode(user, 'verify', address, code, context);
    }
}
