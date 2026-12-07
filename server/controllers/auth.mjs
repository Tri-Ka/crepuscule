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

/**
 * Construit le contexte de la requête.
 * @param {object} request Requête HTTP.
 * @returns {object} Contexte transmis au service.
 */
function context(request) {
    return {
        ip: ipOf(request),
        device: deviceOf(request),
        mail: { en: isEnglish(request), site: siteOf(request) },
    };
}

/**
 * Traite une action accessible sans session.
 * @param {object} auth Service d'authentification.
 * @param {string} method Nom de l'action.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function publicRequest(auth, method, request, response) {
    const action = auth[method];
    const body = await readBody(request);

    return sendResult(request, response, await action(body, context(request)), AUTH_ERRORS);
}

/**
 * Vérifie la disponibilité des données du compte.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function available(auth, request, response) {
    return send(response, 200, await auth.available(await readBody(request)));
}

/**
 * Vérifie l'adresse du compte connecté.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} access Données de la session.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function verify(auth, request, response, { auth: session }) {
    const requestContext = context(request);
    const body = session.u.emailOk ? {} : await readBody(request);

    return sendResult(request, response, await auth.verify(session.u, body, requestContext), AUTH_ERRORS);
}

/**
 * Renvoie le code de vérification du compte.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} access Données de la session.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function resend(auth, request, response, { auth: session }) {
    return sendResult(request, response, await auth.resend(session.u, context(request)), AUTH_ERRORS);
}

/**
 * Déconnecte la session courante.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} access Données de la session.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function logout(auth, request, response, { auth: session }) {
    return sendResult(request, response, await auth.logout(session.u, session.secret, context(request)), AUTH_ERRORS);
}

/**
 * Modifie le mot de passe du compte connecté.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} access Données de la session.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function password(auth, request, response, { auth: session }) {
    const requestContext = context(request);

    return sendResult(
        request,
        response,
        await auth.password(session.u, session.secret, await readBody(request), requestContext),
        AUTH_ERRORS,
    );
}

/**
 * Modifie la question secrète du compte connecté.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} access Données de la session.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function secret(auth, request, response, { auth: session }) {
    const requestContext = context(request);

    return sendResult(
        request,
        response,
        await auth.secret(session.u, await readBody(request), requestContext),
        AUTH_ERRORS,
    );
}

/**
 * Modifie l'adresse du compte connecté.
 * @param {object} auth Service d'authentification.
 * @param {object} request Requête HTTP.
 * @param {object} response Réponse HTTP.
 * @param {object} access Données de la session.
 * @returns {Promise<*>} Résultat de l'envoi.
 */
async function email(auth, request, response, { auth: session }) {
    const requestContext = context(request);

    return sendResult(
        request,
        response,
        await auth.email(session.u, await readBody(request), requestContext),
        AUTH_ERRORS,
    );
}

/**
 * Assemble les gestionnaires d'authentification.
 * @param {object} services Services de l'application.
 * @returns {object} Gestionnaires HTTP.
 */
export function createAuthController(services) {
    const auth = services.auth;

    return {
        register: publicRequest.bind(null, auth, 'register'),
        login: publicRequest.bind(null, auth, 'login'),
        forgot: publicRequest.bind(null, auth, 'forgot'),
        reset: publicRequest.bind(null, auth, 'reset'),
        question: publicRequest.bind(null, auth, 'question'),
        recover: publicRequest.bind(null, auth, 'recover'),
        available: available.bind(null, auth),
        verify: verify.bind(null, auth),
        resend: resend.bind(null, auth),
        logout: logout.bind(null, auth),
        password: password.bind(null, auth),
        secret: secret.bind(null, auth),
        email: email.bind(null, auth),
    };
}
