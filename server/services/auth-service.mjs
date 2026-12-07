// Authentification, sessions et gestion des identifiants des comptes.
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import { codeMail, mailEnabled, sendMail } from '../mail.mjs';
import { MAX_TOKENS } from '../config.mjs';

const PSEUDO_RE = /^[\p{L}\p{N}_-]{3,20}$/u;
const EMAIL_RE = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;
const CODE_MS = 30 * 60_000;
const CODE_TRIES = 5;
const RESEND_MS = 60_000;

/**
 * Calcule le condensat salé d’une valeur.
 * @param {*} mdp Donnée utilisée par l’opération.
 * @param {*} salt Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function hashOf(mdp, salt) {
    return scryptSync(mdp, Buffer.from(salt, 'hex'), 64).toString('hex');
}

/**
 * Vérifie le mot de passe du compte.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} mdp Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function checkPassword(user, mdp) {
    const answerValue = Buffer.from(await hashOf(mdp, user.salt), 'hex');
    const storedValue = Buffer.from(user.hash, 'hex');

    return answerValue.length === storedValue.length && timingSafeEqual(answerValue, storedValue);
}

/**
 * Remplace le mot de passe du compte.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} mdp Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function setPassword(user, mdp) {
    user.salt = randomBytes(16).toString('hex');
    user.hash = await hashOf(String(mdp), user.salt);
}

/**
 * Vérifie la longueur du mot de passe.
 * @param {*} mdp Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function validPassword(mdp) {
    return String(mdp).length >= 6 && String(mdp).length <= 200;
}

/**
 * Crée un jeton et limite les sessions du compte.
 * @param {*} user Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function newToken(user) {
    const token = randomBytes(32).toString('hex');
    user.tokens = [{ t: token, at: Date.now() }, ...(user.tokens ?? [])].slice(0, MAX_TOKENS);
    return token;
}

/**
 * Formate le jeton public du compte.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} secret Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function tokenFor(user, secret) {
    return `${encodeURIComponent(user.pseudo)}.${secret}`;
}

/**
 * Retrouve une session depuis son en-tête d’autorisation.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} authorization Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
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
        /**
         * Compare un jeton enregistré au secret présenté.
         * @param {object} entry Jeton enregistré.
         * @returns {boolean} Indique si les secrets correspondent.
         */
        (entry) => entry.t.length === match[2].length && timingSafeEqual(Buffer.from(entry.t), Buffer.from(match[2])),
    );
    return matches ? { u: user, secret: match[2] } : null;
}

/**
 * Vérifie la disponibilité du pseudo et du courriel.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} options2 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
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
        const value = await normEmail(email);
        if (!value) {
            result.email = 'invalid';
        } else {
            result.email = (await repos.users.getByEmail(value)) ? 'taken' : 'free';
        }
    }
    return result;
}

/**
 * Charge la sauvegarde et journalise la session.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} ip Donnée utilisée par l’opération.
 * @param {*} device Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function loadSave(repos, user, ip, device) {
    await touch(user, ip);
    await repos.users.save(user);
    await repos.events.log('session', user.pseudo, { ip, device });

    return { ...(await me(user)), trophies: user.trophies ?? 0, save: user.save, ver: user.saveVer ?? 0 };
}

/**
 * Normalise et valide une adresse de courriel.
 * @param {*} normalizedEmail Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function normEmail(normalizedEmail) {
    const entry = String(normalizedEmail ?? '')
        .trim()
        .toLowerCase();
    return entry.length <= 120 && EMAIL_RE.test(entry) ? entry : '';
}

/**
 * Normalise une réponse secrète.
 * @param {*} answerValue Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function normAnswer(answerValue) {
    return String(answerValue)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 100);
}

/**
 * Retrouve un compte par pseudo ou courriel.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} login Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function userByLogin(repos, login) {
    const normalizedLogin = String(login ?? '').trim();
    if (normalizedLogin.includes('@')) {
        const normalizedEmail = await normEmail(normalizedLogin);
        return normalizedEmail ? await repos.users.getByEmail(normalizedEmail) : null;
    }
    return PSEUDO_RE.test(normalizedLogin) ? await repos.users.get(normalizedLogin) : null;
}

/**
 * Crée un code de vérification ou de récupération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} kind Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function newMailCode(user, kind) {
    const code = String(randomInt(1_000_000)).padStart(6, '0');
    const salt = randomBytes(16).toString('hex');
    user.codes = {
        ...(user.codes ?? {}),
        [kind]: { salt, h: await hashOf(code, salt), exp: Date.now() + CODE_MS, tries: 0, sent: Date.now() },
    };
    return code;
}

/**
 * Vérifie un code et enregistre les tentatives incorrectes.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} kind Donnée utilisée par l’opération.
 * @param {*} code Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function useCode(repos, user, kind, code) {
    const storedCode = user.codes?.[kind];
    if (!storedCode || Date.now() > storedCode.exp || storedCode.tries >= CODE_TRIES) {
        return 'expired';
    }
    const answerValue = Buffer.from(
        await hashOf(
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
 * Vérifie si un code a été envoyé récemment.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} kind Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function recentlySent(user, kind) {
    return Date.now() - (user.codes?.[kind]?.sent ?? 0) < RESEND_MS;
}

/**
 * Envoie un code et journalise le résultat.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} kind Donnée utilisée par l’opération.
 * @param {*} to Donnée utilisée par l’opération.
 * @param {*} code Donnée utilisée par l’opération.
 * @param {*} options6 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function mailCode(repos, user, kind, to, code, { en, site }) {
    if (!mailEnabled()) {
        console.log(`[mail] désactivé : code ${kind} pour ${user.pseudo} non envoyé`);
        return;
    }
    sendMail(codeMail({ to, pseudo: user.pseudo, code, kind, en, site }))
        .then(
            /**
             * Journalise un envoi réussi.
             * @returns {Promise<*>} Résultat de la journalisation.
             */
            async () => await repos.events.log('mail', user.pseudo, { kind }),
        )
        .catch(
            /**
             * Journalise un échec d’envoi.
             * @param {Error} error Erreur d’envoi.
             * @returns {Promise<void>} Fin de la journalisation.
             */
            async (error) => {
                console.error('[mail]', error.message);
                await repos.events.log('mail_fail', user.pseudo, {
                    kind,
                    error: String(error.message).slice(0, 200),
                });
            },
        );
}

/**
 * Prépare les informations publiques du compte.
 * @param {*} user Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function me(user) {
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
 * Prépare les données de la session.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} secret Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function sessionPayload(user, secret) {
    return {
        token: await tokenFor(user, secret),
        ...(await me(user)),
        save: user.save,
        ver: user.saveVer ?? 0,
    };
}

/**
 * Actualise la dernière activité du compte.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} ip Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function touch(user, ip) {
    user.lastSeen = new Date().toISOString();
    user.lastIp = ip;
}

/**
 * Valide et prépare un nouveau compte.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} pseudo Donnée utilisée par l’opération.
 * @param {*} email Donnée utilisée par l’opération.
 * @param {*} password Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function createAccount(repos, pseudo, email, password) {
    if (!PSEUDO_RE.test(pseudo)) {
        return { error: 'pseudo_invalid' };
    }
    const normalizedEmail = await normEmail(email);
    if (!normalizedEmail) {
        return { error: 'email_invalid' };
    }
    if (!(await validPassword(password))) {
        return { error: 'password_invalid_field' };
    }
    if (await repos.users.get(pseudo)) {
        return { error: 'pseudo_taken' };
    }
    if (await repos.users.getByEmail(normalizedEmail)) {
        return { error: 'email_taken' };
    }
    const user = { pseudo, email: normalizedEmail, emailOk: false };
    await setPassword(user, password);
    Object.assign(user, { created: new Date().toISOString(), tokens: [], save: null });
    const code = await newMailCode(user, 'verify');
    return { user, code };
}

/**
 * Vérifie les identifiants de connexion.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} pseudo Donnée utilisée par l’opération.
 * @param {*} password Donnée utilisée par l’opération.
 * @param {*} ip Donnée utilisée par l’opération.
 * @param {*} device Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function findLoginAccount(repos, pseudo, password, ip, device) {
    const user = await userByLogin(repos, pseudo);
    if (!user || !(await checkPassword(user, password))) {
        if (user) {
            await repos.events.log('login_fail', user.pseudo, { ip, device });
        }
        return { error: 'login' };
    }
    return { user };
}

/**
 * Crée une session après inscription ou connexion.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} route Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @param {*} context Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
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
    const secret = await newToken(user);
    await touch(user, ip);
    await repos.users.save(user);
    await repos.events.log(route, user.pseudo, { ip, device });
    if (code) {
        await mailCode(repos, user, 'verify', user.email, code, mail);
    }
    return { data: await sessionPayload(user, secret) };
}

/**
 * Inscrit un compte et ouvre sa session.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} body Donnée utilisée par l’opération.
 * @param {*} context Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function register(repos, body, context) {
    return authenticate(repos, 'register', body, context);
}

/**
 * Connecte un compte et ouvre sa session.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} body Donnée utilisée par l’opération.
 * @param {*} context Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function login(repos, body, context) {
    return authenticate(repos, 'login', body, context);
}

/**
 * Déclenche si possible l’envoi d’un code de récupération.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} options2 Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function forgot(repos, { login = '' }, { ip, mail }) {
    const user = await userByLogin(repos, login);
    if (user && user.email && user.emailOk && !user.banned && !(await recentlySent(user, 'reset'))) {
        const code = await newMailCode(user, 'reset');
        await repos.users.save(user);
        await mailCode(repos, user, 'reset', user.email, code, mail);
        await repos.events.log('forgot', user.pseudo, { ip });
    }
    return { data: { ok: true, mail: mailEnabled() } };
}

/**
 * Réinitialise le mot de passe avec un code de courriel.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} options2 Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function reset(repos, { login = '', code = '', mdp = '' }, { ip, device }) {
    if (!(await validPassword(mdp))) {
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
    await setPassword(user, mdp);
    user.tokens = [];
    const secret = await newToken(user);
    await touch(user, ip);
    await repos.users.save(user);
    await repos.events.log('recover', user.pseudo, { ip, device, by: 'email' });
    return { data: await sessionPayload(user, secret) };
}

/**
 * Retourne la question secrète du compte.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} options2 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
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
 * Vérifie la réponse secrète pour récupérer le compte.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} options2 Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function recover(repos, { pseudo = '', answer = '', mdp = '' }, { ip, device }) {
    const normalizedPseudo = String(pseudo).trim();
    const user = PSEUDO_RE.test(normalizedPseudo) ? await repos.users.get(normalizedPseudo) : null;
    if (!user || !user.secretQ || !user.secretA) {
        return { error: 'no_question' };
    }
    if (!(await validPassword(mdp))) {
        return { error: 'password_invalid' };
    }
    const answerValue = Buffer.from(await hashOf(await normAnswer(answer), user.secretSalt), 'hex');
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
 * Renouvelle le mot de passe et la session après la réponse secrète.
 * @param {object} repos Dépôts des comptes et des événements.
 * @param {object} user Compte à modifier.
 * @param {string} mdp Nouveau mot de passe.
 * @param {string} ip Adresse de la demande.
 * @param {string} device Appareil de la demande.
 * @returns {Promise<object>} Données de la nouvelle session.
 */
async function finishRecovery(repos, user, mdp, ip, device) {
    await setPassword(user, mdp);
    user.tokens = [];
    const secret = await newToken(user);
    await touch(user, ip);
    await repos.users.save(user);
    await repos.events.log('recover', user.pseudo, { ip, device });
    return { data: await sessionPayload(user, secret) };
}

/**
 * Confirme le courriel avec un code.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @param {*} options4 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function verify(repos, user, { code = '' }, { ip }) {
    if (user.emailOk) {
        return { data: await me(user) };
    }
    const codeResult = await useCode(repos, user, 'verify', code);
    if (codeResult !== 'ok') {
        return { error: `code_${codeResult}` };
    }

    user.emailOk = true;
    await repos.users.save(user);
    await repos.events.log('email_ok', user.pseudo, { ip });
    return { data: await me(user) };
}

/**
 * Renvoie un code de confirmation si possible.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function resend(repos, user, { mail }) {
    if (!user.email || user.emailOk) {
        return { data: await me(user) };
    }
    if (await recentlySent(user, 'verify')) {
        return { error: 'recent' };
    }
    const code = await newMailCode(user, 'verify');
    await repos.users.save(user);
    await mailCode(repos, user, 'verify', user.email, code, mail);
    return { data: await me(user) };
}

/**
 * Modifie le courriel et prépare sa confirmation.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @param {*} options4 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function email(repos, user, { email = '', mdp }, { ip, mail }) {
    if (user.emailOk && !(await checkPassword(user, String(mdp ?? '')))) {
        return { error: 'password_wrong_field' };
    }
    const normalizedEmail = await normEmail(email);
    if (!normalizedEmail) {
        return { error: 'email_invalid' };
    }
    if (normalizedEmail === user.email && user.emailOk) {
        return { data: await me(user) };
    }
    const other = await repos.users.getByEmail(normalizedEmail);
    if (other && other.pseudo !== user.pseudo) {
        return { error: 'email_used' };
    }
    if (normalizedEmail === user.email && (await recentlySent(user, 'verify'))) {
        return { data: await me(user) };
    }

    user.email = normalizedEmail;
    user.emailOk = false;
    const code = await newMailCode(user, 'verify');
    await repos.users.save(user);
    await repos.events.log('email', user.pseudo, { ip });
    await mailCode(repos, user, 'verify', normalizedEmail, code, mail);
    return { data: await me(user) };
}

/**
 * Modifie le mot de passe en conservant la session courante.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} secret Donnée utilisée par l’opération.
 * @param {*} options4 Donnée utilisée par l’opération.
 * @param {*} options5 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function password(repos, user, secret, { old = '', mdp = '' }, { ip, device }) {
    if (!(await checkPassword(user, String(old)))) {
        return { error: 'old_wrong' };
    }
    if (!(await validPassword(mdp))) {
        return { error: 'new_password_invalid' };
    }

    await setPassword(user, mdp);
    user.tokens = (user.tokens ?? []).filter(
        /**
         * Identifie la session à conserver.
         * @param {object} entry Jeton enregistré.
         * @returns {boolean} Indique si le jeton correspond.
         */
        (entry) => entry.t === secret,
    );
    await repos.users.save(user);
    await repos.events.log('password', user.pseudo, { ip, device });
    return { data: { ok: true } };
}

/**
 * Enregistre une question et une réponse secrètes.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} options3 Donnée utilisée par l’opération.
 * @param {*} options4 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function secret(repos, user, { mdp = '', question = '', answer = '' }, { ip }) {
    if (!(await checkPassword(user, String(mdp)))) {
        return { error: 'password_wrong' };
    }
    const normalizedQuestion = String(question).trim().slice(0, 120);
    const answerValue = await normAnswer(answer);
    if (normalizedQuestion.length < 5) {
        return { error: 'question_short' };
    }
    if (answerValue.length < 2) {
        return { error: 'answer_short' };
    }

    user.secretQ = normalizedQuestion;
    user.secretSalt = randomBytes(16).toString('hex');
    user.secretA = await hashOf(answerValue, user.secretSalt);
    await repos.users.save(user);
    await repos.events.log('secret', user.pseudo, { ip });
    return { data: { ok: true } };
}

/**
 * Supprime le jeton de la session.
 * @param {*} repos Donnée utilisée par l’opération.
 * @param {*} user Donnée utilisée par l’opération.
 * @param {*} secret Donnée utilisée par l’opération.
 * @param {*} options4 Donnée utilisée par l’opération.
 * @returns {Promise<*>} Résultat de l’opération.
 */
async function logout(repos, user, secret, { ip }) {
    user.tokens = (user.tokens ?? []).filter(
        /**
         * Identifie les sessions à conserver.
         * @param {object} entry Jeton enregistré.
         * @returns {boolean} Indique si le jeton doit être conservé.
         */
        (entry) => entry.t !== secret,
    );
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
 * Lie les opérations aux dépôts du service.
 * @param {object} repos Dépôts utilisés par les opérations.
 * @returns {object} Opérations liées aux dépôts.
 */
function bindRepositoryMethods(repos) {
    return Object.fromEntries(
        Object.entries(repositoryMethods).map(
            /**
             * Associe une méthode à ses dépôts.
             * @param {Array} entry Nom et méthode à lier.
             * @returns {Array} Nom et méthode liée.
             */
            ([name, method]) => [name, method.bind(null, repos)],
        ),
    );
}

/**
 * Assemble le service d’authentification avec ses dépôts.
 * @param {object} deps Dépendances du service.
 * @returns {object} Méthodes du service.
 */
export function createAuthService({ repos }) {
    return { ...sharedMethods, ...bindRepositoryMethods(repos) };
}
