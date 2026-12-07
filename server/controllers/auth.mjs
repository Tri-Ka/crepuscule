// Contrôleur des accès aux comptes.
import { sendResult, send, readBody, ipOf, deviceOf, isEnglish, siteOf } from '../http/respond.mjs';

const AUTH_ERRORS = {
    pseudo_invalid: [
        400,
        'pseudo',
        'Pseudo : 3 à 20 lettres, chiffres, - ou _.',
        'Username: 3 to 20 letters, digits, - or _.',
    ],
    email_invalid: [400, 'email', 'Cette adresse e-mail n’est pas valide.', 'That email address isn’t valid.'],
    password_invalid_field: [400, 'mdp', 'Mot de passe : au moins 6 caractères.', 'Password: at least 6 characters.'],
    pseudo_taken: [409, 'pseudo', 'Ce pseudo est déjà pris.', 'That username is already taken.'],
    email_taken: [
        409,
        'email',
        'Cette adresse a déjà un compte : connecte-toi, ou « Mot de passe oublié ».',
        'That address already has an account: log in, or use “Forgot your password”.',
    ],
    login: [401, null, 'Pseudo ou mot de passe incorrect.', 'Wrong username or password.'],
    banned: [403, null, 'Ce compte est suspendu.', 'This account is suspended.'],
    code_bad_field: [401, 'code', 'Code incorrect.', 'Wrong code.'],
    code_expired_field: [410, 'code', 'Code périmé : demandes-en un nouveau.', 'Code expired: ask for a new one.'],
    code_bad: [401, null, 'Code incorrect.', 'Wrong code.'],
    code_expired: [410, null, 'Code périmé : demandes-en un nouveau.', 'Code expired: ask for a new one.'],
    no_question: [
        404,
        null,
        'Pas de question secrète pour ce compte : contacte un admin.',
        'No security question for this account: contact an admin.',
    ],
    password_invalid: [400, null, 'Mot de passe : au moins 6 caractères.', 'Password: at least 6 characters.'],
    answer_wrong: [401, null, 'Mauvaise réponse.', 'Wrong answer.'],
    recent: [
        429,
        null,
        'Code déjà envoyé : attends une minute avant d’en redemander un.',
        'Code already sent: wait a minute before asking again.',
    ],
    password_wrong_field: [401, 'mdp', 'Mot de passe incorrect.', 'Wrong password.'],
    email_used: [
        409,
        'email',
        'Cette adresse est déjà utilisée par un autre compte.',
        'That address is already used by another account.',
    ],
    old_wrong: [401, null, 'Mot de passe actuel incorrect.', 'Current password is wrong.'],
    new_password_invalid: [
        400,
        null,
        'Nouveau mot de passe : au moins 6 caractères.',
        'New password: at least 6 characters.',
    ],
    password_wrong: [401, null, 'Mot de passe incorrect.', 'Wrong password.'],
    question_short: [400, null, 'Choisis une question.', 'Pick a question.'],
    answer_short: [400, null, 'Réponse trop courte.', 'Answer too short.'],
};

/** Crée les gestionnaires d'authentification. @param {object} services Services. @returns {object} Gestionnaires. */
export function createAuthController(services) {
    const auth = services.auth;
    function context(req) {
        return {
            ip: ipOf(req),
            device: deviceOf(req),
            mail: { en: isEnglish(req), site: siteOf(req) },
        };
    }
    async function publicRequest(req, res, action) {
        const body = await readBody(req);
        return sendResult(req, res, await action(body, context(req)), AUTH_ERRORS);
    }

    async function available(req, res) {
        return send(res, 200, await auth.available(await readBody(req)));
    }

    async function verify(req, res, { auth: session }) {
        const ctx = context(req);
        const body = session.u.emailOk ? {} : await readBody(req);
        return sendResult(req, res, await auth.verify(session.u, body, ctx), AUTH_ERRORS);
    }

    async function resend(req, res, { auth: session }) {
        return sendResult(req, res, await auth.resend(session.u, context(req)), AUTH_ERRORS);
    }

    async function logout(req, res, { auth: session }) {
        return sendResult(req, res, await auth.logout(session.u, session.secret, context(req)), AUTH_ERRORS);
    }

    async function password(req, res, { auth: session }) {
        const ctx = context(req);
        return sendResult(
            req,
            res,
            await auth.password(session.u, session.secret, await readBody(req), ctx),
            AUTH_ERRORS,
        );
    }

    async function secret(req, res, { auth: session }) {
        const ctx = context(req);
        return sendResult(req, res, await auth.secret(session.u, await readBody(req), ctx), AUTH_ERRORS);
    }

    async function email(req, res, { auth: session }) {
        const ctx = context(req);
        return sendResult(req, res, await auth.email(session.u, await readBody(req), ctx), AUTH_ERRORS);
    }

    return {
        register: (req, res) => publicRequest(req, res, auth.register),
        login: (req, res) => publicRequest(req, res, auth.login),
        forgot: (req, res) => publicRequest(req, res, auth.forgot),
        reset: (req, res) => publicRequest(req, res, auth.reset),
        question: (req, res) => publicRequest(req, res, auth.question),
        recover: (req, res) => publicRequest(req, res, auth.recover),
        available,
        verify,
        resend,
        logout,
        password,
        secret,
        email,
    };
}
