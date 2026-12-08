// Routes publiques des comptes : inscription, connexion, mot de passe oublié.

import { contextOf, readBody, send, sendResult } from '../http/respond.mjs';
import { BANNED, PASSWORD_TOO_SHORT } from './messages.mjs';

const MESSAGES = {
    pseudo_invalid: {
        status: 400,
        field: 'pseudo',
        fr: 'Pseudo : 3 à 20 lettres, chiffres, - ou _.',
        en: 'Username: 3 to 20 letters, digits, - or _.',
    },
    email_invalid: {
        status: 400,
        field: 'email',
        fr: 'Cette adresse e-mail n’est pas valide.',
        en: 'That email address isn’t valid.',
    },
    password_invalid: { status: 400, field: 'mdp', ...PASSWORD_TOO_SHORT },
    password_invalid_plain: { status: 400, ...PASSWORD_TOO_SHORT },
    pseudo_taken: {
        status: 409,
        field: 'pseudo',
        fr: 'Ce pseudo est déjà pris.',
        en: 'That username is already taken.',
    },
    email_taken: {
        status: 409,
        field: 'email',
        fr: 'Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».',
        en: 'That address already has an account: log in, or use “Forgot your password”.',
    },
    login: { status: 401, fr: 'Pseudo ou mot de passe incorrect.', en: 'Wrong username or password.' },
    banned: BANNED,
    code_bad: { status: 401, field: 'code', fr: 'Code incorrect.', en: 'Wrong code.' },
    code_expired: {
        status: 410,
        field: 'code',
        fr: 'Code périmé : demandes-en un nouveau.',
        en: 'Code expired: ask for a new one.',
    },
    no_question: {
        status: 404,
        fr: 'Pas de question secrète pour ce compte : contacte un admin.',
        en: 'No security question for this account: contact an admin.',
    },
    answer_wrong: { status: 401, fr: 'Mauvaise réponse.', en: 'Wrong answer.' },
};

export class AuthController {
    /**
     * @param {import('../services/index.mjs').Services} services
     */
    constructor({ auth }) {
        this.auth = auth;
    }

    /** POST /api/register {pseudo, email, mdp} → {token, …compte, save, ver} */
    register = async (req, res) => {
        const result = await this.auth.register(await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/guest {pseudo} → {token, …compte, save, ver} (compte invité, sans adresse ni mot de passe) */
    guest = async (req, res) => {
        const result = await this.auth.guest(await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/login {pseudo (ou e-mail), mdp} → {token, …compte, save, ver} */
    login = async (req, res) => {
        const result = await this.auth.login(await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/available {pseudo?, email?} → {pseudo?: 'free'|'taken'|'invalid', email?: …} */
    available = async (req, res) => {
        send(res, 200, await this.auth.available(await readBody(req)));
    };

    /** POST /api/forgot {login} → {ok, mail} (même réponse que le compte existe ou non) */
    forgot = async (req, res) => {
        const result = await this.auth.forgot(await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/reset {login, code, mdp} → nouvelle session */
    reset = async (req, res) => {
        const result = await this.auth.reset(await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };

    /** POST /api/question {pseudo} → {question} */
    question = async (req, res) => {
        sendResult(req, res, await this.auth.question(await readBody(req)), MESSAGES);
    };

    /** POST /api/recover {pseudo, answer, mdp} → nouvelle session */
    recover = async (req, res) => {
        const result = await this.auth.recover(await readBody(req), contextOf(req));
        sendResult(req, res, result, MESSAGES);
    };
}
