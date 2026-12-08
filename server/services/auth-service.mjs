// Connexion : inscription, connexion, reconnaissance d'une session, mot de passe oublié (par e-mail ou par
// question secrète). Tout ce qui se fait SANS être déjà connecté, plus la vérification des sessions.

import { accountView, markSeen, sessionView } from '../domain/account-view.mjs';
import { checkMailCode, codeRecentlySent, issueMailCode, normalizeEmail } from '../domain/email.mjs';
import {
    checkPassword,
    hashSecret,
    isValidPassword,
    matchesHash,
    newSalt,
    normalizeAnswer,
    setPassword,
} from '../domain/password.mjs';
import { isValidPseudo } from '../domain/pseudo.mjs';
import { fail, ok } from '../domain/result.mjs';
import { closeSessions, findSession, noteVisit, openSession, parseAuthorization } from '../domain/session.mjs';

/**
 * Contexte d'une requête, fourni par le contrôleur.
 *
 * @typedef {object} RequestContext
 * @property {string} ip
 * @property {string} device   Navigateur et système, en clair (« Chrome · Windows »).
 * @property {boolean} english Le joueur a le jeu en anglais.
 * @property {string} site     Adresse publique du site (liens des e-mails).
 */

/** @typedef {import('../domain/types.mjs').User} User */
/** @typedef {import('../domain/types.mjs').ServiceResult} ServiceResult */

export class AuthService {
    /**
     * @param {object} deps
     * @param {import('../repositories/index.mjs').Repos} deps.repos
     * @param {ReturnType<import('./mailer.mjs').createMailer>} deps.mailer
     * @param {number} deps.maxSessions  Sessions ouvertes par compte (appareils).
     */
    constructor({ repos, mailer, maxSessions }) {
        this.users = repos.users;
        this.events = repos.events;
        this.mailer = mailer;
        this.maxSessions = maxSessions;
    }

    /**
     * Session correspondant à l'en-tête Authorization, ou null (absente, inconnue, compte suspendu).
     *
     * @param {string|undefined} header
     * @returns {Promise<import('../domain/types.mjs').Session|null>}
     */
    async authenticate(header) {
        const token = parseAuthorization(header);
        const user = token ? await this.users.get(token.pseudo) : null;

        const session = user && !user.banned ? findSession(user, token.secret) : null;
        if (!session) {
            return null;
        }

        if (noteVisit(user, session)) {
            await this.users.save(user);
        }

        return { user, secret: token.secret };
    }

    /**
     * Ce que le jeu sait du compte connecté (sans la sauvegarde).
     *
     * @param {User} user
     */
    view(user) {
        return accountView(user, this.mailer.enabled());
    }

    /**
     * Pseudo / adresse libres ? (vérifié pendant la saisie du formulaire d'inscription)
     *
     * @param {{ pseudo?: unknown, email?: unknown }} input
     * @returns {Promise<object>} Pour chaque champ demandé : 'invalid', 'taken' ou 'free'.
     */
    async available({ pseudo, email }) {
        const answer = {};

        if (pseudo !== undefined) {
            answer.pseudo = await this.#pseudoAvailability(pseudo);
        }
        if (email !== undefined) {
            answer.email = await this.#emailAvailability(email);
        }

        return answer;
    }

    /**
     * Inscription : pseudo, adresse e-mail (confirmée ensuite par code) et mot de passe.
     *
     * @param {{ pseudo?: unknown, email?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async register({ pseudo = '', email = '', mdp = '' }, context) {
        const typedPseudo = String(pseudo).trim();
        const address = normalizeEmail(email);
        const password = String(mdp);

        const problem = await this.#registrationProblem(typedPseudo, address, password);
        if (problem) {
            return fail(problem);
        }

        const user = newUser(typedPseudo, address, password);
        const code = issueMailCode(user, 'verify');
        const view = await this.#openSessionFor(user, 'register', where(context), context);

        this.mailer.sendCode(user, 'verify', address, code, context);

        return ok(view);
    }

    /**
     * Jouer en invité : un compte avec seulement un pseudo, sans adresse ni mot de passe. La progression est gardée
     * sur le serveur, mais le compte n'est retrouvé que par la session de ce navigateur ; il devient un compte complet
     * en ajoutant une adresse et un mot de passe (voir AccountService.upgradeGuest).
     *
     * @param {{ pseudo?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async guest({ pseudo = '' }, context) {
        const typedPseudo = String(pseudo).trim();

        if (!isValidPseudo(typedPseudo)) {
            return fail('pseudo_invalid');
        }
        if (await this.users.get(typedPseudo)) {
            return fail('pseudo_taken');
        }

        const user = newGuest(typedPseudo);

        return ok(await this.#openSessionFor(user, 'guest', where(context), context));
    }

    /**
     * Connexion par pseudo ou adresse e-mail.
     *
     * @param {{ pseudo?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async login({ pseudo = '', mdp = '' }, context) {
        const user = await this.#findByLogin(pseudo);

        if (!user || !checkPassword(user, mdp)) {
            // seulement pour un compte existant : on ne journalise pas les pseudos inventés
            if (user) {
                this.events.log('login_fail', user.pseudo, where(context));
            }
            return fail('login');
        }

        if (user.banned) {
            this.events.log('login_fail', user.pseudo, { ...where(context), banned: true });
            return fail('banned');
        }

        return ok(await this.#openSessionFor(user, 'login', where(context), context));
    }

    /**
     * Mot de passe oublié : envoie un code à l'adresse confirmée.
     * Même réponse que le compte existe ou non (on ne révèle pas quels comptes existent).
     *
     * @param {{ login?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async forgot({ login = '' }, context) {
        const user = await this.#findByLogin(login);
        const canReceive = user && user.email && user.emailOk && !user.banned;

        if (canReceive && !codeRecentlySent(user, 'reset')) {
            const code = issueMailCode(user, 'reset');
            await this.users.save(user);

            this.mailer.sendCode(user, 'reset', user.email, code, context);
            this.events.log('forgot', user.pseudo, { ip: context.ip });
        }

        return ok({ ok: true, mail: this.mailer.enabled() });
    }

    /**
     * Nouveau mot de passe grâce au code reçu par e-mail. Toutes les anciennes sessions sont fermées.
     *
     * @param {{ login?: unknown, code?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async reset({ login = '', code = '', mdp = '' }, context) {
        if (!isValidPassword(mdp)) {
            return fail('password_invalid');
        }

        const user = await this.#findByLogin(login);
        const problem = user ? await this.useMailCode(user, 'reset', code) : 'code_bad';

        if (problem) {
            return fail(problem);
        }
        if (user.banned) {
            return fail('banned');
        }

        setPassword(user, mdp);
        closeSessions(user);

        return ok(await this.#openSessionFor(user, 'recover', { ...where(context), by: 'email' }, context));
    }

    /**
     * Question secrète d'un compte (première étape de la récupération par question).
     *
     * @param {{ pseudo?: unknown }} input
     * @returns {Promise<ServiceResult>}
     */
    async question({ pseudo = '' }) {
        const user = await this.#findByPseudo(pseudo);

        if (!user || !user.secretQ) {
            return fail('no_question');
        }

        return ok({ question: user.secretQ });
    }

    /**
     * Nouveau mot de passe grâce à la réponse secrète. Toutes les anciennes sessions sont fermées.
     *
     * @param {{ pseudo?: unknown, answer?: unknown, mdp?: unknown }} input
     * @param {RequestContext} context
     * @returns {Promise<ServiceResult>}
     */
    async recover({ pseudo = '', answer = '', mdp = '' }, context) {
        const user = await this.#findByPseudo(pseudo);

        if (!user || !user.secretQ || !user.secretA) {
            return fail('no_question');
        }
        if (!isValidPassword(mdp)) {
            return fail('password_invalid_plain');
        }
        if (!matchesHash(normalizeAnswer(answer), user.secretSalt, user.secretA)) {
            this.events.log('recover_fail', user.pseudo, { ip: context.ip });
            return fail('answer_wrong');
        }
        if (user.banned) {
            return fail('banned');
        }

        setPassword(user, mdp);
        closeSessions(user);

        return ok(await this.#openSessionFor(user, 'recover', where(context), context));
    }

    /**
     * Vérifie un code reçu par e-mail et enregistre le compte si un essai a été compté.
     *
     * @param {User} user
     * @param {'verify'|'reset'} kind
     * @param {unknown} code
     * @returns {Promise<'code_bad'|'code_expired'|null>} null si le code est bon (il est alors consommé).
     */
    async useMailCode(user, kind, code) {
        const check = checkMailCode(user, kind, code);

        if (check.status === 'ok') {
            return null;
        }
        if (check.changed) {
            await this.users.save(user);
        }

        return check.status === 'bad' ? 'code_bad' : 'code_expired';
    }

    // ---------- aides internes ----------

    /** Première règle d'inscription non respectée, ou null. */
    async #registrationProblem(pseudo, address, password) {
        if (!isValidPseudo(pseudo)) {
            return 'pseudo_invalid';
        }
        if (!address) {
            return 'email_invalid';
        }
        if (!isValidPassword(password)) {
            return 'password_invalid';
        }
        if (await this.users.get(pseudo)) {
            return 'pseudo_taken';
        }
        if (await this.users.getByEmail(address)) {
            return 'email_taken';
        }

        return null;
    }

    async #pseudoAvailability(pseudo) {
        const typed = String(pseudo).trim();

        if (!isValidPseudo(typed)) {
            return 'invalid';
        }

        return (await this.users.get(typed)) ? 'taken' : 'free';
    }

    async #emailAvailability(email) {
        const address = normalizeEmail(email);

        if (!address) {
            return 'invalid';
        }

        return (await this.users.getByEmail(address)) ? 'taken' : 'free';
    }

    /** Compte à partir de ce qu'on tape pour se connecter : son pseudo, ou son adresse e-mail. */
    async #findByLogin(login) {
        const typed = String(login ?? '').trim();

        if (typed.includes('@')) {
            const address = normalizeEmail(typed);
            return address ? this.users.getByEmail(address) : null;
        }

        return isValidPseudo(typed) ? this.users.get(typed) : null;
    }

    /** Compte désigné par un pseudo tapé (null si le format est invalide ou le compte absent). */
    async #findByPseudo(pseudo) {
        const typed = String(pseudo).trim();

        return isValidPseudo(typed) ? this.users.get(typed) : null;
    }

    /** Ouvre une session, note la visite, enregistre, journalise ; renvoie ce que le jeu reçoit. */
    async #openSessionFor(user, eventType, details, context) {
        const secret = openSession(user, this.maxSessions);
        markSeen(user, context.ip);

        await this.users.save(user);
        this.events.log(eventType, user.pseudo, details);

        return sessionView(user, secret, this.mailer.enabled());
    }
}

/**
 * Adresse et appareil, pour le journal.
 *
 * @param {RequestContext} context
 */
function where(context) {
    return { ip: context.ip, device: context.device };
}

/**
 * Nouveau compte invité : un mot de passe aléatoire que personne ne connaît (on ne peut pas s'y connecter par le
 * formulaire), sans adresse ni sauvegarde.
 *
 * @param {string} pseudo
 * @returns {User}
 */
function newGuest(pseudo) {
    const user = newUser(pseudo, '', newSalt());

    delete user.email;
    delete user.emailOk;
    user.guest = true;

    return user;
}

/**
 * Nouveau compte, adresse pas encore confirmée, sans sauvegarde.
 *
 * @param {string} pseudo
 * @param {string} email
 * @param {string} password
 * @returns {User}
 */
function newUser(pseudo, email, password) {
    const salt = newSalt();

    return {
        pseudo,
        email,
        emailOk: false,
        salt,
        hash: hashSecret(password, salt),
        created: new Date().toISOString(),
        tokens: [],
        save: null,
    };
}
