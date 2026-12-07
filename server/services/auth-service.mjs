// Authentification, sessions et gestion des identifiants des comptes.
import { randomBytes, timingSafeEqual } from 'node:crypto';
import {
    hashOf,
    checkPassword,
    setPassword,
    validPassword,
    newToken,
    tokenFor,
    normEmail,
    normAnswer,
    newMailCode,
    recentlySent,
    touch,
    PSEUDO_RE,
} from '../domain/auth.mjs';
import { codeMail, mailEnabled, sendMail } from '../mail.mjs';

const CODE_TRIES = 5;

/**
 * Identifie la session correspondant à un en-tête Bearer.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {string} authorization En-tête d’autorisation.
 * @returns {Promise<import('../domain/types.mjs').Session|null>} Session trouvée ou null si le jeton est invalide.
 */
async function userFromAuth(repos, authorization) {
    const match = /^Bearer (.+)\.([0-9a-f]{64})$/.exec(authorization ?? '');
    if (!match) {
        return null;
    }

    const user = await repos.users.get(decodeURIComponent(match[1]));
    if (!user || user.banned) {
        return null;
    }

    const matches = (user.tokens ?? []).some(
        (entry) => entry.t.length === match[2].length && timingSafeEqual(Buffer.from(entry.t), Buffer.from(match[2])),
    );
    return matches ? { u: user, secret: match[2] } : null;
}

/**
 * Vérifie la disponibilité du pseudo et du courriel.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @returns {Promise<object>} État de disponibilité de chaque champ fourni.
 */
async function available(repos, { pseudo, email }) {
    const result = {};
    if (pseudo !== undefined) {
        const value = String(pseudo).trim();
        if (!PSEUDO_RE.test(value)) {
            result.pseudo = 'invalid';
        } else {
            result.pseudo = (await repos.users.get(value)) ? 'taken' : 'free';
        }
    }

    if (email !== undefined) {
        const value = normEmail(email);
        if (!value) {
            result.email = 'invalid';
        } else {
            result.email = (await repos.users.getByEmail(value)) ? 'taken' : 'free';
        }
    }

    return result;
}

/**
 * Actualise la session, la journalise et retourne la sauvegarde.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} ip Adresse IP de la demande.
 * @param {string} device Appareil de la demande.
 * @returns {Promise<object>} Profil, trophées et sauvegarde du compte.
 */
async function loadSave(repos, user, ip, device) {
    touch(user, ip);
    await repos.users.save(user);
    await repos.events.log('session', user.pseudo, { ip, device });

    return { ...me(user), trophies: user.trophies ?? 0, save: user.save, ver: user.saveVer ?? 0 };
}

/**
 * Recherche un compte par pseudo ou courriel.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {string} login Pseudo ou courriel du compte.
 * @returns {Promise<import('../domain/types.mjs').User|null>} Compte correspondant ou null.
 */
async function userByLogin(repos, login) {
    const normalizedLogin = String(login ?? '').trim();
    if (normalizedLogin.includes('@')) {
        const normalizedEmail = normEmail(normalizedLogin);
        return normalizedEmail ? await repos.users.getByEmail(normalizedEmail) : null;
    }

    return PSEUDO_RE.test(normalizedLogin) ? await repos.users.get(normalizedLogin) : null;
}

/**
 * Vérifie un code et enregistre les tentatives incorrectes.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} kind Type de code.
 * @param {string} code Code transmis.
 * @returns {Promise<string>} État du code : ok, bad ou expired.
 */
async function useCode(repos, user, kind, code) {
    const storedCode = user.codes?.[kind];
    if (!storedCode || Date.now() > storedCode.exp || storedCode.tries >= CODE_TRIES) {
        return 'expired';
    }

    const answerValue = Buffer.from(
        hashOf(
            String(code ?? '')
                .replace(/\D/g, '')
                .slice(0, 6),
            storedCode.salt,
        ),
        'hex',
    );
    const storedValue = Buffer.from(storedCode.h, 'hex');
    if (answerValue.length === storedValue.length && timingSafeEqual(answerValue, storedValue)) {
        delete user.codes[kind];
        return 'ok';
    }

    storedCode.tries++;
    await repos.users.save(user);

    return storedCode.tries >= CODE_TRIES ? 'expired' : 'bad';
}

/**
 * Lance l’envoi du code et journalise son résultat.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} kind Type de code.
 * @param {string} to Adresse destinataire.
 * @param {string} code Code transmis.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {void} Fin de la mise à jour.
 */
function mailCode(repos, user, kind, to, code, { en, site }) {
    if (!mailEnabled()) {
        console.log(`[mail] désactivé : code ${kind} pour ${user.pseudo} non envoyé`);
        return;
    }
    sendMail(codeMail({ to, pseudo: user.pseudo, code, kind, en, site }))
        .then(() => repos.events.log('mail', user.pseudo, { kind }))
        .catch(async (error) => {
            console.error('[mail]', error.message);
            await repos.events.log('mail_fail', user.pseudo, {
                kind,
                error: String(error.message).slice(0, 200),
            });
        });
}

/**
 * Prépare les informations publiques du compte.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @returns {object} Profil public et disponibilité du courriel.
 */
function me(user) {
    return {
        pseudo: user.pseudo,
        role: user.role ?? 'joueur',
        secret: !!user.secretQ,
        email: user.email ?? null,
        emailOk: !!user.emailOk,
        mail: mailEnabled(),
    };
}

/**
 * Prépare les données de connexion et la sauvegarde.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} secret Secret de session.
 * @returns {object} Jeton, profil public et sauvegarde.
 */
function sessionPayload(user, secret) {
    return {
        token: tokenFor(user, secret),
        ...me(user),
        save: user.save,
        ver: user.saveVer ?? 0,
    };
}

/**
 * Valide les identifiants et prépare un nouveau compte.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {string} pseudo Pseudo du compte.
 * @param {string} email Adresse de courriel.
 * @param {string} password Mot de passe fourni.
 * @returns {Promise<object>} Compte et code préparés, ou code d’erreur.
 */
async function createAccount(repos, pseudo, email, password) {
    if (!PSEUDO_RE.test(pseudo)) {
        return { error: 'pseudo_invalid' };
    }

    const normalizedEmail = normEmail(email);
    if (!normalizedEmail) {
        return { error: 'email_invalid' };
    }

    if (!validPassword(password)) {
        return { error: 'password_invalid_field' };
    }

    if (await repos.users.get(pseudo)) {
        return { error: 'pseudo_taken' };
    }

    if (await repos.users.getByEmail(normalizedEmail)) {
        return { error: 'email_taken' };
    }

    const user = { pseudo, email: normalizedEmail, emailOk: false };
    setPassword(user, password);
    Object.assign(user, { created: new Date().toISOString(), tokens: [], save: null });
    const code = newMailCode(user, 'verify');

    return { user, code };
}

/**
 * Vérifie les identifiants et journalise un échec connu.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {string} pseudo Pseudo du compte.
 * @param {string} password Mot de passe fourni.
 * @param {string} ip Adresse IP de la demande.
 * @param {string} device Appareil de la demande.
 * @returns {Promise<object>} Compte identifié ou code d’erreur.
 */
async function findLoginAccount(repos, pseudo, password, ip, device) {
    const user = await userByLogin(repos, pseudo);
    if (!user || !checkPassword(user, password)) {
        if (user) {
            await repos.events.log('login_fail', user.pseudo, { ip, device });
        }
        return { error: 'login' };
    }

    return { user };
}

/**
 * Ouvre une session après inscription ou connexion.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {string} route Type de connexion à journaliser.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {object} context Adresse, appareil et options de courriel.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function authenticate(repos, route, { pseudo = '', mdp = '', email = '' }, context) {
    const { ip, device, mail } = context;
    const password = String(mdp);
    const account =
        route === 'register'
            ? await createAccount(repos, String(pseudo).trim(), email, password)
            : await findLoginAccount(repos, pseudo, password, ip, device);
    if (account.error) {
        return account;
    }

    const { user, code } = account;
    if (user.banned) {
        await repos.events.log('login_fail', user.pseudo, { ip, device, banned: true });
        return { error: 'banned' };
    }

    const secret = newToken(user);
    touch(user, ip);
    await repos.users.save(user);
    await repos.events.log(route, user.pseudo, { ip, device });
    if (code) {
        await mailCode(repos, user, 'verify', user.email, code, mail);
    }

    return { data: sessionPayload(user, secret) };
}

/**
 * Inscrit un compte et ouvre sa session.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {object} body Identifiants transmis.
 * @param {object} context Adresse, appareil et options de courriel.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
function register(repos, body, context) {
    return authenticate(repos, 'register', body, context);
}

/**
 * Connecte un compte et ouvre sa session.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {object} body Identifiants transmis.
 * @param {object} context Adresse, appareil et options de courriel.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
function login(repos, body, context) {
    return authenticate(repos, 'login', body, context);
}

/**
 * Déclenche si possible un code de récupération.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function forgot(repos, { login = '' }, { ip, mail }) {
    const user = await userByLogin(repos, login);
    if (user && user.email && user.emailOk && !user.banned && !recentlySent(user, 'reset')) {
        const code = newMailCode(user, 'reset');
        await repos.users.save(user);
        await mailCode(repos, user, 'reset', user.email, code, mail);
        await repos.events.log('forgot', user.pseudo, { ip });
    }

    return { data: { ok: true, mail: mailEnabled() } };
}

/**
 * Réinitialise le mot de passe à l’aide du code reçu.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function reset(repos, { login = '', code = '', mdp = '' }, { ip, device }) {
    if (!validPassword(mdp)) {
        return { error: 'password_invalid_field' };
    }

    const user = await userByLogin(repos, login);
    const codeResult = user ? await useCode(repos, user, 'reset', code) : 'bad';
    if (codeResult !== 'ok') {
        return { error: `code_${codeResult}_field` };
    }

    if (user.banned) {
        return { error: 'banned' };
    }

    setPassword(user, mdp);
    user.tokens = [];
    const secret = newToken(user);
    touch(user, ip);
    await repos.users.save(user);
    await repos.events.log('recover', user.pseudo, { ip, device, by: 'email' });

    return { data: sessionPayload(user, secret) };
}

/**
 * Retourne la question secrète du compte.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function question(repos, { pseudo = '' }) {
    const normalizedPseudo = String(pseudo).trim();
    const user = PSEUDO_RE.test(normalizedPseudo) ? await repos.users.get(normalizedPseudo) : null;
    if (!user || !user.secretQ) {
        return { error: 'no_question' };
    }

    return { data: { question: user.secretQ } };
}

/**
 * Vérifie la réponse secrète avant récupération du compte.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function recover(repos, { pseudo = '', answer = '', mdp = '' }, { ip, device }) {
    const normalizedPseudo = String(pseudo).trim();
    const user = PSEUDO_RE.test(normalizedPseudo) ? await repos.users.get(normalizedPseudo) : null;
    if (!user || !user.secretQ || !user.secretA) {
        return { error: 'no_question' };
    }

    if (!validPassword(mdp)) {
        return { error: 'password_invalid' };
    }

    const answerValue = Buffer.from(hashOf(normAnswer(answer), user.secretSalt), 'hex');
    const storedValue = Buffer.from(user.secretA, 'hex');
    if (answerValue.length !== storedValue.length || !timingSafeEqual(answerValue, storedValue)) {
        await repos.events.log('recover_fail', user.pseudo, { ip });
        return { error: 'answer_wrong' };
    }

    if (user.banned) {
        return { error: 'banned' };
    }

    return finishRecovery(repos, user, mdp, ip, device);
}

/**
 * Renouvelle le mot de passe et la session après récupération.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} mdp Mot de passe fourni.
 * @param {string} ip Adresse IP de la demande.
 * @param {string} device Appareil de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function finishRecovery(repos, user, mdp, ip, device) {
    setPassword(user, mdp);
    user.tokens = [];
    const secret = newToken(user);
    touch(user, ip);
    await repos.users.save(user);
    await repos.events.log('recover', user.pseudo, { ip, device });

    return { data: sessionPayload(user, secret) };
}

/**
 * Confirme le courriel avec un code.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function verify(repos, user, { code = '' }, { ip }) {
    if (user.emailOk) {
        return { data: me(user) };
    }

    const codeResult = await useCode(repos, user, 'verify', code);
    if (codeResult !== 'ok') {
        return { error: `code_${codeResult}` };
    }

    user.emailOk = true;
    await repos.users.save(user);
    await repos.events.log('email_ok', user.pseudo, { ip });

    return { data: me(user) };
}

/**
 * Renvoie un code de confirmation si possible.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function resend(repos, user, { mail }) {
    if (!user.email || user.emailOk) {
        return { data: me(user) };
    }

    if (recentlySent(user, 'verify')) {
        return { error: 'recent' };
    }

    const code = newMailCode(user, 'verify');
    await repos.users.save(user);
    await mailCode(repos, user, 'verify', user.email, code, mail);
    return { data: me(user) };
}

/**
 * Modifie le courriel et prépare sa confirmation.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function email(repos, user, { email = '', mdp }, { ip, mail }) {
    if (user.emailOk && !checkPassword(user, String(mdp ?? ''))) {
        return { error: 'password_wrong_field' };
    }

    const normalizedEmail = normEmail(email);
    if (!normalizedEmail) {
        return { error: 'email_invalid' };
    }

    if (normalizedEmail === user.email && user.emailOk) {
        return { data: me(user) };
    }

    const other = await repos.users.getByEmail(normalizedEmail);
    if (other && other.pseudo !== user.pseudo) {
        return { error: 'email_used' };
    }
    if (normalizedEmail === user.email && recentlySent(user, 'verify')) {
        return { data: me(user) };
    }

    user.email = normalizedEmail;
    user.emailOk = false;
    const code = newMailCode(user, 'verify');
    await repos.users.save(user);
    await repos.events.log('email', user.pseudo, { ip });
    await mailCode(repos, user, 'verify', normalizedEmail, code, mail);
    return { data: me(user) };
}

/**
 * Modifie le mot de passe en conservant la session courante.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} secret Secret de session.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function password(repos, user, secret, { old = '', mdp = '' }, { ip, device }) {
    if (!checkPassword(user, String(old))) {
        return { error: 'old_wrong' };
    }

    if (!validPassword(mdp)) {
        return { error: 'new_password_invalid' };
    }

    setPassword(user, mdp);
    user.tokens = (user.tokens ?? []).filter((entry) => entry.t === secret);
    await repos.users.save(user);
    await repos.events.log('password', user.pseudo, { ip, device });

    return { data: { ok: true } };
}

/**
 * Enregistre une question et une réponse secrètes.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {{pseudo?: string, email?: string, login?: string, code?: string, mdp?: string,
 *   old?: string, question?: string, answer?: string}} identifiants Champs reçus de la requête.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function secret(repos, user, { mdp = '', question = '', answer = '' }, { ip }) {
    if (!checkPassword(user, String(mdp))) {
        return { error: 'password_wrong' };
    }

    const normalizedQuestion = String(question).trim().slice(0, 120);
    const answerValue = normAnswer(answer);
    if (normalizedQuestion.length < 5) {
        return { error: 'question_short' };
    }

    if (answerValue.length < 2) {
        return { error: 'answer_short' };
    }

    user.secretQ = normalizedQuestion;
    user.secretSalt = randomBytes(16).toString('hex');
    user.secretA = hashOf(answerValue, user.secretSalt);
    await repos.users.save(user);
    await repos.events.log('secret', user.pseudo, { ip });

    return { data: { ok: true } };
}

/**
 * Supprime le jeton de la session et journalise la déconnexion.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @param {import('../domain/types.mjs').User} user Compte concerné.
 * @param {string} secret Secret de session.
 * @param {{ip?: string, device?: string, mail?: object, en?: boolean, site?: string}} contexte Contexte de la demande.
 * @returns {Promise<import('../domain/types.mjs').ServiceResult>} Données demandées ou code d’erreur métier.
 */
async function logout(repos, user, secret, { ip }) {
    user.tokens = (user.tokens ?? []).filter((entry) => entry.t !== secret);
    await repos.users.save(user);
    await repos.events.log('logout', user.pseudo, { ip });

    return { data: { ok: true } };
}

const sharedMethods = {
    hashOf,
    checkPassword,
    setPassword,
    validPassword,
    newToken,
    tokenFor,
    normEmail,
    normAnswer,
    newMailCode,
    recentlySent,
    me,
    touch,
    sessionPayload,
};

const repositoryMethods = {
    available,
    loadSave,
    userFromAuth,
    useCode,
    mailCode,
    register,
    login,
    forgot,
    reset,
    question,
    recover,
    verify,
    resend,
    email,
    password,
    secret,
    logout,
};

/**
 * Lie chaque opération aux dépôts du service.
 * @param {ReturnType<import('../repositories/index.mjs').createRepos>} repos Dépôts des comptes et des événements.
 * @returns {object} Méthodes associées aux dépôts.
 */
function bindRepositoryMethods(repos) {
    return Object.fromEntries(
        Object.entries(repositoryMethods).map(([name, method]) => [name, method.bind(null, repos)]),
    );
}

/**
 * Assemble le service d’authentification avec ses dépôts.
 * @param {object} dependances Dépôts nécessaires au service.
 * @returns {object} Méthodes du service d’authentification.
 */
export function createAuthService({ repos }) {
    return { ...sharedMethods, ...bindRepositoryMethods(repos) };
}
